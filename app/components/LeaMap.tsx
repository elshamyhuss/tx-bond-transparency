"use client";

import { useEffect, useRef } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";

export type MapPoint = { cdn: string; name: string; lat: number; lng: number; type: "district" | "charter"; detail: string };

// Leaflet + OpenStreetMap tiles: open source and no licence cost. Every marker is also reachable from the list below the map,
// so keyboard and screen-reader users never depend on the map.
export default function LeaMap({ points }: { points: MapPoint[] }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !el.current) return;
      if (!map.current) {
        map.current = L.map(el.current, { scrollWheelZoom: false }).setView([31.2, -99.3], 6);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 12, attribution: "&copy; OpenStreetMap contributors",
        }).addTo(map.current);
      }
      layer.current?.remove();
      layer.current = L.layerGroup().addTo(map.current);
      for (const p of points) {
        L.circleMarker([p.lat, p.lng], {
          radius: 8, weight: 2, color: p.type === "charter" ? "#8b1303" : "#162e51", fillColor: p.type === "charter" ? "#d54309" : "#005ea2", fillOpacity: 0.8,
        })
          .bindPopup(`<strong><a href="/lea/${p.cdn}">${p.name}</a></strong><br>${p.detail}`)
          .addTo(layer.current);
      }
    })();
    return () => { cancelled = true; };
  }, [points]);

  return <div ref={el} className="map" role="img" aria-label={`Map of ${points.length} matching districts and charter schools. The same results are listed below.`} />;
}
