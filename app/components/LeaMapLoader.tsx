"use client";

import dynamic from "next/dynamic";
import type { MapPoint } from "./LeaMap";

const LeaMap = dynamic(() => import("./LeaMap"), { ssr: false, loading: () => <div className="map" aria-hidden="true" /> });

export default function LeaMapLoader({ points }: { points: MapPoint[] }) {
  return <LeaMap points={points} />;
}
