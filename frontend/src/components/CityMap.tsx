import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { LocateFixed, Minus, Plus } from "lucide-react";
import type { Ambulance, Hospital, Recommendation } from "../lib/api";

type Props = {
  hospitals: Hospital[];
  ambulances: Ambulance[];
  pickup?: [number, number];
  recommendations?: Recommendation[];
  selectedHospital?: Recommendation | null;
  compact?: boolean;
};

function FitMap({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [32, 32], maxZoom: 12 });
    else if (points.length === 1) map.setView(points[0], 12);
  }, [map, points]);
  return null;
}

function MapActions() {
  const map = useMap();
  return (
    <div className="map-zoom-controls" aria-label="Map controls">
      <button onClick={() => map.zoomIn()} aria-label="Zoom in"><Plus size={16} /></button>
      <button onClick={() => map.zoomOut()} aria-label="Zoom out"><Minus size={16} /></button>
      <button onClick={() => map.setView([19.076, 72.8777], 10)} aria-label="Recenter on Mumbai"><LocateFixed size={16} /></button>
    </div>
  );
}

function pinIcon(type: "hospital" | "ambulance" | "pickup" | "destination") {
  const classes = {
    hospital: "map-pin map-pin--hospital",
    ambulance: "map-pin map-pin--ambulance",
    pickup: "map-pin map-pin--pickup",
    destination: "map-pin map-pin--destination",
  };
  const glyph = type === "hospital" ? "H" : type === "ambulance" ? "A" : type === "pickup" ? "P" : "D";
  return L.divIcon({
    className: "",
    html: `<span class="${classes[type]}">${glyph}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export default function CityMap({
  hospitals,
  ambulances,
  pickup,
  recommendations = [],
  selectedHospital,
  compact = false,
}: Props) {
  const [route, setRoute] = useState<[number, number][] | null>(null);
  const [routeSource, setRouteSource] = useState("Select a destination to preview a route");
  const hospitalIndex = useMemo(() => new Map(hospitals.map((item) => [item.id, item])), [hospitals]);
  const focusPoints = useMemo(() => {
    const points: [number, number][] = [];
    if (pickup) points.push(pickup);
    if (selectedHospital) points.push([selectedHospital.latitude, selectedHospital.longitude]);
    if (!points.length) {
      points.push(
        ...hospitals.map((hospital) => [hospital.latitude, hospital.longitude] as [number, number]),
        ...ambulances.map((ambulance) => [ambulance.latitude, ambulance.longitude] as [number, number]),
      );
    }
    return points;
  }, [pickup, selectedHospital, hospitals, ambulances]);

  useEffect(() => {
    if (!pickup || !selectedHospital) {
      setRoute(null);
      setRouteSource("Select a destination to preview a route");
      return;
    }
    setRoute([pickup, [selectedHospital.latitude, selectedHospital.longitude]]);
    setRouteSource("Direct-line preview · navigation not connected");
  }, [pickup, selectedHospital]);

  return (
    <div className={`city-map ${compact ? "city-map--compact" : ""}`}>
      <MapContainer
        center={[19.076, 72.8777]}
        zoom={10}
        scrollWheelZoom={false}
        zoomControl={false}
        preferCanvas
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <FitMap points={focusPoints} />
        <MapActions />
        {hospitals.map((hospital) => {
          const option = recommendations.find((item) => item.hospital_id === hospital.id);
          const destination = selectedHospital?.hospital_id === hospital.id;
          return (
            <Marker
              key={hospital.id}
              position={[hospital.latitude, hospital.longitude]}
              icon={pinIcon(destination ? "destination" : "hospital")}
            >
              <Popup>
                <strong>{hospital.name}</strong>
                <br />
                {hospital.ward} · readiness {hospital.readiness}%
                {option ? <><br />{option.eta_minutes} min estimate</> : null}
                {hospital.stale ? <><br /><span>Readiness data requires verification</span></> : null}
              </Popup>
            </Marker>
          );
        })}
        {ambulances.map((ambulance) => (
          <Marker key={ambulance.id} position={[ambulance.latitude, ambulance.longitude]} icon={pinIcon("ambulance")}>
            <Popup>{ambulance.call_sign}<br />{ambulance.status.replace("_", " ")}</Popup>
          </Marker>
        ))}
        {pickup && (
          <CircleMarker center={pickup} radius={7} pathOptions={{ color: "#ffb547", fillColor: "#ffb547", fillOpacity: 0.9 }}>
            <Popup>Emergency pickup location</Popup>
          </CircleMarker>
        )}
        {route && <Polyline positions={route} pathOptions={{ color: "#27d9f2", weight: 5, opacity: 0.9 }} />}
      </MapContainer>
      <div className="map-overlay map-overlay--top">
        <span className="map-live-dot" />
        <span>GREATER MUMBAI</span>
        <span className="map-overlay-divider" />
        <span>LIVE COORDINATION</span>
      </div>
      <div className="map-legend">
        <span><i className="legend-dot legend-dot--hospital" /> Hospitals</span>
        <span><i className="legend-dot legend-dot--ambulance" /> Ambulances</span>
        {pickup && <span><i className="legend-dot legend-dot--pickup" /> Pickup</span>}
      </div>
      <div className="map-route-source">
        <span>{routeSource}</span>
      </div>
      {recommendations.length > 0 && (
        <div className="map-recommendation-count">
          {recommendations.filter((item) => item.eligible).length} VERIFIED OPTIONS
        </div>
      )}
      {selectedHospital && !hospitalIndex.has(selectedHospital.hospital_id) && (
        <span className="sr-only">Selected destination: {selectedHospital.name}</span>
      )}
    </div>
  );
}
