import { useEffect, useRef, useState } from 'react'
import Map from './Map'
import { categories, cityCenter, preparePhoto } from './trees'
import { listTrees, saveTree, supabase, publicPhotoUrl } from './storage'

function Photo({ blob, url, alt }) {
  const [objectUrl, setObjectUrl] = useState(null)
  useEffect(() => {
    if (!blob) { setObjectUrl(null); return }
    const link = URL.createObjectURL(blob)
    setObjectUrl(link)
    return () => URL.revokeObjectURL(link)
  }, [blob])
  return (url || objectUrl) ? <img className="tree-photo" src={url || objectUrl} alt={alt} /> : null
}

function newDraft(pos) {
  return { lat: pos?.lat ?? cityCenter[0], lng: pos?.lng ?? cityCenter[1], category: 'pink', species: '', notes: '' }
}
const errorText = e => e?.message || 'Ocorreu um erro. Tente novamente.'

export default function App() {
  const [trees, setTrees] = useState([])
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(!supabase)
  const [position, setPosition] = useState(null)
  const [mapCenter, setMapCenter] = useState({ lat: cityCenter[0], lng: cityCenter[1] })
  const [recenter, setRecenter] = useState(0)
  const [locating, setLocating] = useState(false)
  const [gpsError, setGpsError] = useState('')
  const [message, setMessage] = useState('')
  const [draft, setDraft] = useState(null)
  const [selected, setSelected] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [consent, setConsent] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const watch = useRef(null)
  const busy = useRef(false)
  const firstFix = useRef(false)
  const photoVersion = useRef(0)

  useEffect(() => {
    let active = true
    listTrees().then(rows => { if (active) setTrees(rows) })
      .catch(e => { if (active) setMessage('Erro ao carregar árvores: ' + errorText(e)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
      setAuthReady(true)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current)
  }, [])

  function locate() {
    setGpsError('')
    if (!navigator.geolocation || !window.isSecureContext) {
      setGpsError('GPS indisponível: use HTTPS ou localhost e permita a localização.')
      return
    }
    if (position) setRecenter(n => n + 1)
    if (watch.current !== null) return
    setLocating(true)
    firstFix.current = true
    watch.current = navigator.geolocation.watchPosition(p => {
      setPosition({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy })
      setLocating(false)
      setGpsError('')
      if (firstFix.current) { firstFix.current = false; setRecenter(n => n + 1) }
    }, e => {
      setLocating(false)
      if (e.code === 1) {
        setGpsError('Localização negada. Ative a permissão no navegador ou escolha a posição no mapa.')
        if (watch.current !== null) navigator.geolocation.clearWatch(watch.current)
        watch.current = null
        setPosition(null)
      } else {
        setGpsError('Não foi possível obter a posição agora. Você pode marcar manualmente.')
        setPosition(null)
        if (watch.current !== null) navigator.geolocation.clearWatch(watch.current)
        watch.current = null
      }
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 })
  }

  async function signIn() {
    if (!supabase) return
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname },
      })
      if (error) throw error
    } catch (e) { setMessage(errorText(e)) }
  }
  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) setMessage(errorText(error))
  }

  function start() {
    if (draft || saving) return
    if (supabase && !user) { setMessage('Entre com Google para registrar uma descoberta.'); return }
    setSelected(null); setPhoto(null); setConsent(false); setMessage('')
    setDraft(newDraft(position || mapCenter))
  }
  function cancel() {
    if (saving) return
    photoVersion.current++
    setDraft(null); setPhoto(null); setConsent(false); setPreparing(false)
  }
  function pick(p) { setDraft(d => d ? { ...d, lat: p.lat, lng: p.lng } : d) }
  function update(field, value) { setDraft(d => d ? { ...d, [field]: value } : d) }
  async function choosePhoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const version = ++photoVersion.current
    setPreparing(true); setMessage('')
    try {
      const prepared = await preparePhoto(file)
      if (version === photoVersion.current) setPhoto(prepared)
    } catch (err) {
      if (version === photoVersion.current) setMessage(errorText(err))
    } finally {
      if (version === photoVersion.current) setPreparing(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (busy.current || !draft || !photo || !consent || preparing) return
    busy.current = true
    setSaving(true); setMessage('')
    try {
      const tree = await saveTree(draft, photo, user)
      setTrees(old => [...old, tree])
      setDraft(null); setPhoto(null); setConsent(false); setSelected(tree)
      setMessage(supabase ? 'Descoberta publicada.' : 'Descoberta salva neste navegador.')
    } catch (err) { setMessage('Não foi possível salvar: ' + errorText(err)) }
    finally { busy.current = false; setSaving(false) }
  }

  return <main className="app-shell">
    <header className="topbar">
      <div><div className="brand">FLORA QUEST</div><div className="subtitle">explore as árvores extraordinárias da cidade</div></div>
      {supabase ? <button className="login-button" disabled={!authReady || saving || !!draft} onClick={user ? signOut : signIn}>{user ? 'Sair' : 'Entrar com Google'}</button> : <span className="mode-label">Teste local</span>}
    </header>
    <div className="mode-banner">{supabase ? 'Mapa público e colaborativo' : 'Teste local: os registros ficam apenas neste navegador.'} {loading && ' Carregando…'}</div>
    <Map trees={trees} position={position} draft={draft} onPick={pick} onSelect={setSelected} onLocate={locate} onCenter={setMapCenter} recenter={recenter} locating={locating} />
    {gpsError && <div className="notice" role="status">{gpsError}</div>}
    {message && <div className="notice" role="status">{message}<button onClick={() => setMessage('')} aria-label="Fechar mensagem">×</button></div>}
    {draft && <form className="sheet" onSubmit={submit}>
      <div className="sheet-heading"><h2>Nova descoberta</h2><button type="button" disabled={saving} onClick={cancel}>Cancelar</button></div>
      <p>Toque no mapa ou arraste o pin verde até a árvore. {draft.lat.toFixed(6)}, {draft.lng.toFixed(6)}</p>
      <button type="button" disabled={!position || saving} onClick={() => pick(position)}>Usar minha posição</button>
      {position && <small>Precisão estimada do GPS: {Math.round(position.accuracy)} m.</small>}
      <label>Classificação<select disabled={saving} value={draft.category} onChange={e => update('category', e.target.value)}>
        {Object.entries(categories).map(([key, item]) => <option value={key} key={key}>{item.label}</option>)}
      </select></label>
      <label>Espécie (opcional)<input disabled={saving} maxLength={120} value={draft.species} onChange={e => update('species', e.target.value)} /></label>
      <label>Observações (opcional)<textarea disabled={saving} maxLength={1000} rows={2} value={draft.notes} onChange={e => update('notes', e.target.value)} /></label>
      <div className="photo-actions">
        <label className="file-button">Tirar foto<input type="file" accept="image/*" capture="environment" disabled={saving || preparing} onChange={choosePhoto} /></label>
        <label className="file-button">Escolher da galeria<input type="file" accept="image/*" disabled={saving || preparing} onChange={choosePhoto} /></label>
      </div>
      {preparing && <p role="status">Preparando imagem…</p>}
      <Photo blob={photo} alt="Prévia da fotografia escolhida" />
      <label className="consent"><input type="checkbox" checked={consent} disabled={saving} onChange={e => setConsent(e.target.checked)} /> {supabase ? 'Concordo em publicar a foto e a localização da árvore. Evitei fotografar pessoas, placas e endereços privados.' : 'Confirmo a localização e a foto para este teste local.'}</label>
      <button className="primary" type="submit" disabled={saving || preparing || !photo || !consent}>{saving ? 'Salvando…' : 'Registrar descoberta'}</button>
    </form>}
    {selected && !draft && <section className="sheet detail">
      <div className="sheet-heading"><h2>{categories[selected.category]?.label}</h2><button onClick={() => setSelected(null)} aria-label="Fechar ficha">Fechar</button></div>
      <Photo blob={selected.photo} url={publicPhotoUrl(selected)} alt="Fotografia da árvore cadastrada" />
      {selected.species && <p>Espécie: {selected.species}</p>}
      {selected.notes && <p>{selected.notes}</p>}
      <p>{Number(selected.lat).toFixed(6)}, {Number(selected.lng).toFixed(6)}</p>
      <small>Registrada em {new Date(selected.created_at).toLocaleDateString('pt-BR')}</small>
    </section>}
    <nav className="bottom-nav" aria-label="Navegação principal">
      <button className="nav-item active" onClick={() => { cancel(); setSelected(null) }} disabled={saving}><span>⌖</span><small>Mapa</small></button>
      <button className="add-button" onClick={start} disabled={saving || !!draft || loading} aria-label="Adicionar árvore">+</button>
      <button className="nav-item" disabled title="Ranking em etapa futura"><span>♛</span><small>Ranking</small></button>
    </nav>
  </main>
}
