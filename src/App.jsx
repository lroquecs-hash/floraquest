const markers = [
  { id: 1, type: 'ipe', color: 'gray', label: 'Ipê sem floração' },
  { id: 2, type: 'ipe', color: 'pink', label: 'Ipê comum em floração' },
  { id: 3, type: 'ipe', color: 'yellow', label: 'Ipê raro em floração' },
  { id: 4, type: 'ipe', color: 'white', label: 'Ipê épico em floração' },
  { id: 5, type: 'colosso', color: 'green', label: 'Colosso' },
]

function TreeMarker({ color }) {
  return <span className={`tree-marker tree-marker-${color}`} aria-hidden="true">●</span>
}

export default function App() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <div className="brand">FLORA QUEST</div>
          <div className="subtitle">explore as árvores extraordinárias da cidade</div>
        </div>
        <button className="login-button">Entrar com Google</button>
      </header>

      <section className="map-placeholder" aria-label="Mapa do Flora Quest">
        <div className="map-grid" />
        <div className="map-label map-label-one">TIMÓTEO</div>
        <div className="map-label map-label-two">CENTRO</div>
        {markers.map((marker) => (
          <button
            className={`map-marker marker-${marker.id}`}
            key={marker.id}
            title={marker.label}
            aria-label={marker.label}
          >
            <TreeMarker color={marker.color} />
          </button>
        ))}
        <div className="map-message">O mapa entra aqui.</div>
      </section>

      <nav className="bottom-nav" aria-label="Navegação principal">
        <button className="nav-item active"><span>⌖</span><small>Mapa</small></button>
        <button className="add-button" aria-label="Adicionar árvore">+</button>
        <button className="nav-item"><span>♛</span><small>Ranking</small></button>
      </nav>
    </main>
  )
}
