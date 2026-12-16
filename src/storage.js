import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const supabase = url && key ? createClient(url, key) : null
const bucket = 'tree-photos'

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('floraquest', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('trees', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function localOperation(mode, operation) {
  const db = await openDb()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('trees', mode)
      const request = operation(tx.objectStore('trees'))
      tx.oncomplete = () => resolve(request.result)
      tx.onerror = () => reject(tx.error || request.error)
      tx.onabort = () => reject(tx.error || new Error('Armazenamento interrompido.'))
    })
  } finally { db.close() }
}

export async function listTrees() {
  if (!supabase) return localOperation('readonly', store => store.getAll())
  const rows = []
  for (let start = 0; ; start += 500) {
    const { data, error } = await supabase.from('trees')
      .select('id,lat,lng,category,species,notes,created_at,photo_path')
      .order('id').range(start, start + 499)
    if (error) throw error
    rows.push(...data)
    if (data.length < 500) return rows
  }
}

export async function saveTree(draft, photo, user) {
  const tree = {
    id: crypto.randomUUID(), lat: draft.lat, lng: draft.lng,
    category: draft.category, species: draft.species.trim(), notes: draft.notes.trim(),
  }
  if (!supabase) {
    const local = { ...tree, photo, created_at: new Date().toISOString() }
    await localOperation('readwrite', store => store.add(local))
    return local
  }
  if (!user) throw new Error('Entre com Google para registrar uma árvore.')
  const path = user.id + '/' + tree.id + '.jpg'
  const { error: uploadError } = await supabase.storage.from(bucket).upload(path, photo, {
    contentType: 'image/jpeg', upsert: false,
  })
  if (uploadError) throw uploadError
  const { data, error } = await supabase.from('trees')
    .insert({ ...tree, created_by: user.id, photo_path: path })
    .select('id,lat,lng,category,species,notes,created_at,photo_path').single()
  if (error) {
    // Se a inserção for rejeitada, tentar remover o arquivo órfão.
    // Um erro de rede pode ter resposta ambígua: não apagar nesse caso.
    if (error.code && /^\d{5}$/.test(error.code)) {
      await supabase.storage.from(bucket).remove([path])
    }
    throw error
  }
  return data
}

export function publicPhotoUrl(tree) {
  return tree.photo_path && supabase
    ? supabase.storage.from(bucket).getPublicUrl(tree.photo_path).data.publicUrl
    : null
}
