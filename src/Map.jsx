import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { categories, cityCenter } from './trees'

const coords = p => [p.lat, p.lng]

export default function Map({ trees, position, draft, onPick, onSelect, onLocate, onCenter, recenter, locating }) {
  const element = useRef(null)
  const map = useRef(null)
  const treeLayer = useRef(null)
  const positionLayer = useRef(null)
  const draftLayer = useRef(null)
  const callbacks = useRef({})
  callbacks.current = { onPick, onSelect, onCenter, drafting: Boolean(draft) }

  useEffect(() => {
    const m = L.map(element.current, { zoomControl: false }).setView(cityCenter, 14)
    map.current = m
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m)
    L.control.zoom({ position: 'bottomright' }).addTo(m)
    treeLayer.current = L.layerGroup().addTo(m)
    positionLayer.current = L.layerGroup().addTo(m)
    draftLayer.current = L.layerGroup().addTo(m)
    m.on('click', e => {
      if (callbacks.current.drafting) callbacks.current.onPick(e.latlng)
    })
    m.on('moveend', () => { const c = m.getCenter(); callbacks.current.onCenter({ lat: c.lat, lng: c.lng }) })
    const observer = new ResizeObserver(() => m.invalidateSize())
    observer.observe(element.current)
    return () => { observer.disconnect(); m.remove(); map.current = null }
  }, [])

  useEffect(() => {
    const layer = treeLayer.current
    if (!layer) return
    layer.clearLayers()
    for (const tree of trees) {
      const kind = categories[tree.category]
      if (!kind) continue
      const marker = L.marker(coords(tree), {
        title: kind.label, alt: kind.label,
        icon: L.divIcon({
          className: 'tree-icon',
          html: '<span class="tree-dot tree-dot-' + tree.category + '"></span>',
          iconSize: [32, 32], iconAnchor: [16, 16],
        }),
      }).addTo(layer)
      marker.on('click', () => {
        if (callbacks.current.drafting) callbacks.current.onPick({ lat: tree.lat, lng: tree.lng })
        else callbacks.current.onSelect(tree)
      })
    }
  }, [trees])

  useEffect(() => {
    const layer = positionLayer.current
    if (!layer) return
    layer.clearLayers()
    if (!position) return
    L.circle(coords(position), { radius: position.accuracy, color: '#2979d5', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(layer)
    L.circleMarker(coords(position), { radius: 7, color: '#fff', weight: 2, fillColor: '#2979d5', fillOpacity: 1, interactive: false }).addTo(layer)
  }, [position])

  useEffect(() => {
    if (recenter && position && map.current) map.current.setView(coords(position), Math.max(map.current.getZoom(), 17))
    // Recenter somente por solicitação explícita ou primeira posição.
  }, [recenter])

  useEffect(() => {
    if (draft && map.current && !map.current.getBounds().contains(coords(draft))) map.current.panTo(coords(draft))
  }, [Boolean(draft)])

  useEffect(() => {
    const layer = draftLayer.current
    if (!layer) return
    layer.clearLayers()
    if (!draft) return
    const marker = L.marker(coords(draft), {
      draggable: true, zIndexOffset: 1000, title: 'Posição da nova árvore',
      icon: L.divIcon({ className: 'draft-icon', html: '<span></span>', iconSize: [32, 40], iconAnchor: [16, 40] }),
    }).addTo(layer)
    marker.on('dragend', () => callbacks.current.onPick(marker.getLatLng()))
  }, [draft?.lat, draft?.lng])

  return <section className="map-wrap" aria-label="Mapa interativo">
    <div ref={element} className="map-canvas" />
    <button className="locate-button" onClick={onLocate} aria-label="Mostrar minha localização" title="Mostrar minha localização">⌖</button>
    {locating && <span className="gps-status" role="status">Buscando GPS…</span>}
  </section>
}
