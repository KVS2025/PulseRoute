import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import {
  ChevronDown,
  ChevronUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Layers,
  LocateFixed,
  Minus,
  MoveUp,
  Navigation,
  Plus,
  RotateCcw,
  Route,
  Search,
  Undo2,
  X,
} from "lucide-react";
import type { Ambulance, Hospital, Recommendation } from "../lib/api";
import {
  buildDirectRoute,
  fetchRoadRoute,
  formatDistance,
  haversineKm,
  isValidCoord,
  type LatLng,
  type RoadRoute,
} from "../lib/routing";

type MapStyle = "map" | "dark" | "satellite";
type FilterMode = "all" | "hospitals" | "ambulances";

type Props = {
  hospitals: Hospital[];
  ambulances: Ambulance[];
  pickup?: LatLng;
  recommendations?: Recommendation[];
  selectedHospital?: Recommendation | null;
  compact?: boolean;
  onSelectHospital?: (hospitalId: string) => void;
  focusHospitalId?: string | null;
};

const MUMBAI_CENTER: LatLng = [19.076, 72.8777];
const MUMBAI_ZOOM = 11;

const TILE_LAYERS: Record<
  MapStyle,
  {
    label: string;
    url: string;
    labelsUrl?: string;
    attribution: string;
    maxZoom: number;
    maxNativeZoom: number;
  }
> = {
  map: {
    label: "Default",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution:
      "Tiles &copy; Esri &mdash; Source: Esri, TomTom, Garmin, FAO, NOAA, USGS, &copy; OpenStreetMap",
    maxZoom: 20,
    maxNativeZoom: 19,
  },
  dark: {
    label: "Dark",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    labelsUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
    maxZoom: 20,
    maxNativeZoom: 16,
  },
  satellite: {
    label: "Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    labelsUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    attribution:
      "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, USDA, USGS",
    maxZoom: 20,
    maxNativeZoom: 18,
  },
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function teardropIcon(
  variant: "hospital" | "hospital-warn" | "hospital-muted" | "destination" | "pickup",
  size: "md" | "lg" = "md",
) {
  const colors = {
    hospital: { fill: "#1a73e8", stroke: "#ffffff", ring: "#1557b0" },
    "hospital-warn": { fill: "#e37400", stroke: "#ffffff", ring: "#b05a00" },
    "hospital-muted": { fill: "#5f6368", stroke: "#ffffff", ring: "#3c4043" },
    destination: { fill: "#188038", stroke: "#ffffff", ring: "#0d652d" },
    pickup: { fill: "#d93025", stroke: "#ffffff", ring: "#a50e0e" },
  }[variant];

  const glyph =
    variant === "pickup"
      ? `<circle cx="16" cy="14" r="4.5" fill="#fff"/>`
      : variant === "destination"
        ? `<path d="M13 18v-9h1.5v3.5H19V14h-4.5v4z" fill="#fff"/><path d="M14.5 9h5l-1.2 2.2L19.5 13.5h-5z" fill="#fff"/>`
        : `<path d="M14.6 9.5h2.8v3.1h3.1v2.8h-3.1v3.1h-2.8v-3.1h-3.1v-2.8h3.1z" fill="#fff"/>`;

  const w = size === "lg" ? 38 : 32;
  const h = size === "lg" ? 48 : 40;
  const pulse = variant === "pickup" ? `<span class="gm-pin-pulse"></span>` : "";

  return L.divIcon({
    className: "gm-div-icon",
    html: `<div class="gm-pin gm-pin--${variant}" style="width:${w}px;height:${h}px">
      ${pulse}
      <svg viewBox="0 0 32 40" width="${w}" height="${h}" aria-hidden="true">
        <path d="M16 1C8.27 1 2 7.27 2 15c0 9.8 11.4 21.8 13.26 23.68a1.05 1.05 0 0 0 1.48 0C18.6 36.8 30 24.8 30 15 30 7.27 23.73 1 16 1z" fill="${colors.fill}" stroke="${colors.stroke}" stroke-width="2"/>
        ${glyph}
      </svg>
    </div>`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h - 2],
    popupAnchor: [0, -(h - 6)],
  });
}

function ambulanceIcon(id: string) {
  const short = id.replace("AMB-", "");
  return L.divIcon({
    className: "gm-div-icon",
    html: `<div class="gm-amb-pill">
      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10 10H6"/><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
        <path d="M19 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-1.923-.641a1 1 0 0 1-.578-.502l-1.539-3.076A1 1 0 0 0 16.382 8H14"/>
        <path d="M8 8v4"/><path d="M9 18h6"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>
      </svg>
      <span>${escapeHtml(short)}</span>
    </div>`,
    iconSize: [52, 26],
    iconAnchor: [26, 13],
    popupAnchor: [0, -14],
  });
}

function routeEtaIcon(durationMinutes: number, distanceKm: number, source: "osrm" | "direct") {
  const badgeClass = source === "osrm" ? "gm-eta-bubble" : "gm-eta-bubble gm-eta-bubble--direct";
  return L.divIcon({
    className: "gm-div-icon",
    html: `<div class="${badgeClass}">
      <strong>${durationMinutes} min</strong>
      <span>${distanceKm.toFixed(1)} km</span>
    </div>`,
    iconSize: [108, 28],
    iconAnchor: [54, 14],
  });
}

function StepIcon({ type, modifier }: { type: string; modifier: string }) {
  const mod = modifier.toLowerCase();
  if (type === "arrive") return <Flag size={13} />;
  if (mod.includes("uturn")) return <Undo2 size={13} />;
  if (mod.includes("left")) return <CornerUpLeft size={13} />;
  if (mod.includes("right")) return <CornerUpRight size={13} />;
  if (type === "roundabout" || type === "rotary") return <RotateCcw size={13} />;
  return <MoveUp size={13} />;
}

function MapLifecycle({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const map = useMap();
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(() => map.invalidateSize());
    if (typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(raf);
    }
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [map, containerRef]);
  return null;
}

function CameraController({
  fitKey,
  fitPoints,
  routeCoords,
  flyTarget,
}: {
  fitKey: string;
  fitPoints: LatLng[];
  routeCoords: LatLng[] | null;
  flyTarget: { center: LatLng; zoom: number; token: number } | null;
}) {
  const map = useMap();
  const lastFitKeyRef = useRef("");
  const lastFlyTokenRef = useRef(0);

  useEffect(() => {
    if (!fitKey || fitKey === lastFitKeyRef.current) return;
    const pts = routeCoords && routeCoords.length > 1 ? routeCoords : fitPoints;
    if (pts.length === 0) return;
    lastFitKeyRef.current = fitKey;
    if (pts.length === 1) {
      map.flyTo(pts[0], 13, { duration: 0.55 });
    } else {
      map.fitBounds(pts, {
        paddingTopLeft: [48, 64],
        paddingBottomRight: [48, 56],
        maxZoom: 15,
        animate: true,
        duration: 0.55,
      });
    }
  }, [map, fitKey, fitPoints, routeCoords]);

  useEffect(() => {
    if (!flyTarget || flyTarget.token === lastFlyTokenRef.current) return;
    lastFlyTokenRef.current = flyTarget.token;
    map.flyTo(flyTarget.center, flyTarget.zoom, { duration: 0.65 });
  }, [map, flyTarget]);

  return null;
}

function MapControls({
  hasRoute,
  routeCoords,
  allPoints,
}: {
  hasRoute: boolean;
  routeCoords: LatLng[] | null;
  allPoints: LatLng[];
}) {
  const map = useMap();

  const recenter = () => {
    if (hasRoute && routeCoords && routeCoords.length > 1) {
      map.fitBounds(routeCoords, {
        paddingTopLeft: [48, 64],
        paddingBottomRight: [48, 56],
        maxZoom: 15,
      });
    } else if (allPoints.length > 1) {
      map.fitBounds(allPoints, { padding: [40, 40], maxZoom: 12 });
    } else {
      map.flyTo(MUMBAI_CENTER, MUMBAI_ZOOM, { duration: 0.5 });
    }
  };

  return (
    <div className="gm-controls" aria-label="Map controls">
      <button
        type="button"
        className="gm-control-btn"
        onClick={recenter}
        title={hasRoute ? "Fit route" : "Recenter on Mumbai"}
        aria-label={hasRoute ? "Fit route" : "Recenter on Mumbai"}
      >
        <LocateFixed size={17} />
      </button>
      <div className="gm-zoom-stack">
        <button
          type="button"
          className="gm-control-btn"
          onClick={() => map.zoomIn()}
          title="Zoom in"
          aria-label="Zoom in"
        >
          <Plus size={17} />
        </button>
        <span className="gm-zoom-divider" />
        <button
          type="button"
          className="gm-control-btn"
          onClick={() => map.zoomOut()}
          title="Zoom out"
          aria-label="Zoom out"
        >
          <Minus size={17} />
        </button>
      </div>
    </div>
  );
}

export default function CityMap({
  hospitals,
  ambulances,
  pickup,
  recommendations = [],
  selectedHospital,
  compact = false,
  onSelectHospital,
  focusHospitalId,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const markerRefs = useRef<Record<string, L.Marker | null>>({});

  const [mapStyle, setMapStyle] = useState<MapStyle>("map");
  const [layersOpen, setLayersOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  // Interactive routing state (used when user clicks "Directions" on /map or /hospitals)
  const [interactiveOriginId, setInteractiveOriginId] = useState<string>("");
  const [interactiveDestId, setInteractiveDestId] = useState<string>("");
  const [stepsExpanded, setStepsExpanded] = useState(false);
  const [route, setRoute] = useState<RoadRoute | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [flyTarget, setFlyTarget] = useState<{ center: LatLng; zoom: number; token: number } | null>(null);

  const validPickup: LatLng | null =
    pickup && isValidCoord(pickup[0], pickup[1]) ? pickup : null;

  const hospitalById = useMemo(
    () => new Map(hospitals.map((item) => [item.id, item])),
    [hospitals],
  );
  const ambulanceById = useMemo(
    () => new Map(ambulances.map((item) => [item.id, item])),
    [ambulances],
  );
  const recById = useMemo(
    () => new Map(recommendations.map((item) => [item.hospital_id, item])),
    [recommendations],
  );

  // Determine active route origin & destination (prop-driven in Dispatch, interactive on Map/Hospitals)
  const routeOrigin: LatLng | null = useMemo(() => {
    if (validPickup && selectedHospital) return validPickup;
    if (interactiveOriginId) {
      const amb = ambulanceById.get(interactiveOriginId);
      if (amb && isValidCoord(amb.latitude, amb.longitude)) return [amb.latitude, amb.longitude];
    }
    if (validPickup && interactiveDestId) return validPickup;
    return null;
  }, [validPickup, selectedHospital, interactiveOriginId, interactiveDestId, ambulanceById]);

  const activeDestInfo = useMemo(() => {
    if (selectedHospital && isValidCoord(selectedHospital.latitude, selectedHospital.longitude)) {
      return {
        id: selectedHospital.hospital_id,
        name: selectedHospital.name,
        ward: selectedHospital.ward,
        coords: [selectedHospital.latitude, selectedHospital.longitude] as LatLng,
        isInteractive: false,
      };
    }
    if (interactiveDestId) {
      const h = hospitalById.get(interactiveDestId);
      if (h && isValidCoord(h.latitude, h.longitude)) {
        return {
          id: h.id,
          name: h.name,
          ward: h.ward,
          coords: [h.latitude, h.longitude] as LatLng,
          isInteractive: true,
        };
      }
    }
    return null;
  }, [selectedHospital, interactiveDestId, hospitalById]);

  const routeOriginLabel = useMemo(() => {
    if (validPickup && selectedHospital) return "Pickup location";
    if (interactiveOriginId) {
      const amb = ambulanceById.get(interactiveOriginId);
      if (amb) return `${amb.id} · ${amb.call_sign}`;
    }
    if (validPickup) return "Pickup location";
    return "Origin";
  }, [validPickup, selectedHospital, interactiveOriginId, ambulanceById]);

  // Fetch road route from OSRM whenever origin/destination changes
  const routePairKey =
    routeOrigin && activeDestInfo
      ? `${routeOrigin[0].toFixed(4)},${routeOrigin[1].toFixed(4)}->${activeDestInfo.coords[0].toFixed(4)},${activeDestInfo.coords[1].toFixed(4)}`
      : "";

  useEffect(() => {
    if (!routeOrigin || !activeDestInfo || !routePairKey) {
      setRoute(null);
      setRouteLoading(false);
      setStepsExpanded(false);
      return;
    }

    const controller = new AbortController();
    setRouteLoading(true);
    setRoute(buildDirectRoute(routeOrigin, activeDestInfo.coords));

    fetchRoadRoute(routeOrigin, activeDestInfo.coords, controller.signal)
      .then((road) => {
        if (!controller.signal.aborted) {
          setRoute(road);
          setRouteLoading(false);
        }
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === "AbortError") return;
        setRoute(buildDirectRoute(routeOrigin, activeDestInfo.coords));
        setRouteLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routePairKey]);

  // Focus a specific hospital when requested externally (e.g., from HospitalsPage)
  useEffect(() => {
    if (!focusHospitalId) return;
    const h = hospitalById.get(focusHospitalId);
    if (!h || !isValidCoord(h.latitude, h.longitude)) return;
    setFlyTarget({ center: [h.latitude, h.longitude], zoom: 14, token: Date.now() });
    window.setTimeout(() => {
      markerRefs.current[h.id]?.openPopup();
    }, 450);
  }, [focusHospitalId, hospitalById]);

  const allPoints = useMemo<LatLng[]>(() => {
    const pts: LatLng[] = [];
    for (const h of hospitals) {
      if (isValidCoord(h.latitude, h.longitude)) pts.push([h.latitude, h.longitude]);
    }
    for (const a of ambulances) {
      if (isValidCoord(a.latitude, a.longitude)) pts.push([a.latitude, a.longitude]);
    }
    return pts;
  }, [hospitals, ambulances]);

  // Stable fit key prevents 30s background polls from resetting user pan/zoom
  const fitKey = useMemo(() => {
    if (routePairKey) return `route:${routePairKey}`;
    if (validPickup && recommendations.length === 0) {
      return `pickup:${validPickup[0].toFixed(3)},${validPickup[1].toFixed(3)}`;
    }
    if (allPoints.length > 0) {
      return `init:${hospitals.length}:${ambulances.length}`;
    }
    return "";
  }, [routePairKey, validPickup, recommendations.length, allPoints.length, hospitals.length, ambulances.length]);

  const fitPoints = useMemo<LatLng[]>(() => {
    if (routeOrigin && activeDestInfo) return [routeOrigin, activeDestInfo.coords];
    if (validPickup) return [validPickup];
    return allPoints;
  }, [routeOrigin, activeDestInfo, validPickup, allPoints]);

  const midpoint = useMemo<LatLng | null>(() => {
    if (!route || route.coordinates.length < 2) return null;
    return route.coordinates[Math.floor(route.coordinates.length / 2)];
  }, [route]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matchedHospitals = hospitals
      .filter((h) => `${h.name} ${h.ward} ${h.specialities.join(" ")}`.toLowerCase().includes(q))
      .slice(0, 5)
      .map((h) => ({ kind: "hospital" as const, id: h.id, title: h.name, sub: `${h.ward} · ${h.readiness}% readiness`, coords: [h.latitude, h.longitude] as LatLng }));
    const matchedAmbulances = ambulances
      .filter((a) => `${a.id} ${a.call_sign}`.toLowerCase().includes(q))
      .slice(0, 3)
      .map((a) => ({ kind: "ambulance" as const, id: a.id, title: a.call_sign, sub: `${a.id} · ${a.status.replaceAll("_", " ")}`, coords: [a.latitude, a.longitude] as LatLng }));
    return [...matchedHospitals, ...matchedAmbulances];
  }, [searchQuery, hospitals, ambulances]);

  function startDirectionsTo(hospital: Hospital) {
    if (onSelectHospital && recommendations.length > 0) {
      onSelectHospital(hospital.id);
    }
    if (!validPickup && ambulances.length > 0) {
      // Pick the nearest available ambulance (or nearest overall)
      const pool = ambulances.filter((a) => a.status === "available");
      const candidates = pool.length > 0 ? pool : ambulances;
      let nearest = candidates[0];
      let bestDist = haversineKm([nearest.latitude, nearest.longitude], [hospital.latitude, hospital.longitude]);
      for (const a of candidates.slice(1)) {
        const d = haversineKm([a.latitude, a.longitude], [hospital.latitude, hospital.longitude]);
        if (d < bestDist) {
          bestDist = d;
          nearest = a;
        }
      }
      setInteractiveOriginId(nearest.id);
    }
    setInteractiveDestId(hospital.id);
    setStepsExpanded(true);
    markerRefs.current[hospital.id]?.closePopup();
  }

  function clearInteractiveRoute() {
    setInteractiveOriginId("");
    setInteractiveDestId("");
    setStepsExpanded(false);
  }

  function jumpToResult(item: { kind: "hospital" | "ambulance"; id: string; coords: LatLng }) {
    setSearchOpen(false);
    setSearchQuery("");
    if (item.kind === "hospital") setFilterMode((prev) => (prev === "ambulances" ? "all" : prev));
    if (item.kind === "ambulance") setFilterMode((prev) => (prev === "hospitals" ? "all" : prev));
    setFlyTarget({ center: item.coords, zoom: 14, token: Date.now() });
    window.setTimeout(() => {
      markerRefs.current[item.id]?.openPopup();
    }, 450);
  }

  const activeLayer = TILE_LAYERS[mapStyle];
  const showHospitals = filterMode === "all" || filterMode === "hospitals";
  const showAmbulances = filterMode === "all" || filterMode === "ambulances";
  const verifiedCount = recommendations.filter((item) => item.eligible && item.status === "verified").length;

  return (
    <div
      ref={containerRef}
      className={`city-map gm-map ${compact ? "city-map--compact" : ""} ${mapStyle === "dark" ? "gm-map--dark" : ""}`}
    >
      <MapContainer
        center={MUMBAI_CENTER}
        zoom={MUMBAI_ZOOM}
        scrollWheelZoom
        doubleClickZoom
        zoomControl={false}
        preferCanvas
      >
        <TileLayer
          key={mapStyle}
          url={activeLayer.url}
          attribution={activeLayer.attribution}
          maxZoom={activeLayer.maxZoom}
          maxNativeZoom={activeLayer.maxNativeZoom}
        />
        {activeLayer.labelsUrl && (
          <TileLayer
            key={`${mapStyle}-labels`}
            url={activeLayer.labelsUrl}
            maxZoom={activeLayer.maxZoom}
            maxNativeZoom={activeLayer.maxNativeZoom}
            zIndex={2}
            pane="overlayPane"
          />
        )}
        <MapLifecycle containerRef={containerRef} />
        <CameraController
          fitKey={fitKey}
          fitPoints={fitPoints}
          routeCoords={route?.source === "osrm" ? route.coordinates : null}
          flyTarget={flyTarget}
        />
        <MapControls
          hasRoute={Boolean(route && route.coordinates.length > 1)}
          routeCoords={route?.coordinates ?? null}
          allPoints={allPoints}
        />

        {showHospitals &&
          hospitals.map((hospital) => {
            if (!isValidCoord(hospital.latitude, hospital.longitude)) return null;
            const rec = recById.get(hospital.id);
            const isDestination = activeDestInfo?.id === hospital.id;
            let variant: "hospital" | "hospital-warn" | "hospital-muted" | "destination" =
              "hospital";
            if (isDestination) variant = "destination";
            else if (rec && !rec.eligible) variant = "hospital-muted";
            else if (hospital.stale || !hospital.general_emergency_verified || (rec && rec.status !== "verified"))
              variant = "hospital-warn";

            const topResources = Object.entries(hospital.resources).slice(0, 3);

            return (
              <Marker
                key={hospital.id}
                ref={(el) => {
                  markerRefs.current[hospital.id] = el;
                }}
                position={[hospital.latitude, hospital.longitude]}
                icon={teardropIcon(variant, isDestination ? "lg" : "md")}
                zIndexOffset={isDestination ? 600 : 100}
                eventHandlers={
                  onSelectHospital
                    ? {
                        click: () => onSelectHospital(hospital.id),
                      }
                    : undefined
                }
              >
                <Popup className="gm-popup" maxWidth={260} minWidth={210}>
                  <div className="gm-place-card">
                    <div className="gm-place-head">
                      <strong>{hospital.name}</strong>
                      <span
                        className={`gm-place-badge ${
                          variant === "hospital-warn"
                            ? "gm-place-badge--warn"
                            : variant === "hospital-muted"
                              ? "gm-place-badge--muted"
                              : "gm-place-badge--ok"
                        }`}
                      >
                        {variant === "hospital-warn"
                          ? "Verify"
                          : variant === "hospital-muted"
                            ? "Unavailable"
                            : "Ready"}
                      </span>
                    </div>
                    <div className="gm-place-sub">
                      {hospital.ward} · {hospital.address}
                    </div>
                    <div className="gm-place-stats">
                      <div>
                        <small>Readiness</small>
                        <b>{hospital.readiness}%</b>
                      </div>
                      <div>
                        <small>Confidence</small>
                        <b>{hospital.confidence}%</b>
                      </div>
                      {rec && (
                        <div>
                          <small>Est. ETA</small>
                          <b>{rec.eta_minutes}m</b>
                        </div>
                      )}
                    </div>
                    {topResources.length > 0 && (
                      <div className="gm-place-resources">
                        {topResources.map(([name, count]) => (
                          <span key={name} className={count > 0 ? "" : "is-zero"}>
                            {name}: <b>{count}</b>
                          </span>
                        ))}
                      </div>
                    )}
                    {hospital.stale && (
                      <div className="gm-place-warn">Data older than 24h — verify before routing</div>
                    )}
                    {!compact && (
                      <button
                        type="button"
                        className="gm-directions-btn"
                        onClick={() => startDirectionsTo(hospital)}
                      >
                        <Navigation size={12} /> Directions
                      </button>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}

        {showAmbulances &&
          ambulances.map((ambulance) => {
            if (!isValidCoord(ambulance.latitude, ambulance.longitude)) return null;
            return (
              <Marker
                key={ambulance.id}
                ref={(el) => {
                  markerRefs.current[ambulance.id] = el;
                }}
                position={[ambulance.latitude, ambulance.longitude]}
                icon={ambulanceIcon(ambulance.id)}
                zIndexOffset={200}
              >
                <Popup className="gm-popup" maxWidth={220}>
                  <div className="gm-place-card">
                    <div className="gm-place-head">
                      <strong>{ambulance.call_sign}</strong>
                      <span className="gm-place-badge gm-place-badge--amb">
                        {ambulance.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <div className="gm-place-sub">{ambulance.id} · Simulated unit location</div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

        {validPickup && (
          <Marker position={validPickup} icon={teardropIcon("pickup", "lg")} zIndexOffset={700}>
            <Popup className="gm-popup">
              <div className="gm-place-card">
                <strong>Pickup location</strong>
                <div className="gm-place-sub">
                  {validPickup[0].toFixed(4)}, {validPickup[1].toFixed(4)}
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {route && route.coordinates.length > 1 && (
          <>
            {route.source === "osrm" ? (
              <>
                <Polyline
                  positions={route.coordinates}
                  pathOptions={{
                    color: "#174ea6",
                    weight: 9,
                    opacity: 0.9,
                    lineCap: "round",
                    lineJoin: "round",
                  }}
                />
                <Polyline
                  positions={route.coordinates}
                  pathOptions={{
                    color: "#4285f4",
                    weight: 5,
                    opacity: 1,
                    lineCap: "round",
                    lineJoin: "round",
                  }}
                />
              </>
            ) : (
              <Polyline
                positions={route.coordinates}
                pathOptions={{
                  color: "#1a73e8",
                  weight: 4,
                  opacity: 0.85,
                  dashArray: "7 8",
                  lineCap: "round",
                }}
              />
            )}
            {midpoint && (
              <Marker
                position={midpoint}
                icon={routeEtaIcon(route.durationMinutes, route.distanceKm, route.source)}
                interactive={false}
                zIndexOffset={500}
              />
            )}
          </>
        )}
      </MapContainer>

      {/* Top-left floating chrome */}
      {compact ? (
        <div className="gm-compact-badge">
          <span className="map-live-dot" />
          <span>Mumbai · {hospitals.length} facilities</span>
        </div>
      ) : (
        <div className="gm-top-left">
          <div className="gm-search-wrap">
            <div className="gm-search-bar">
              <Search size={15} className="gm-search-icon" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => window.setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search hospitals, wards, or units"
                aria-label="Search map"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="gm-search-clear"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            {searchOpen && searchResults.length > 0 && (
              <div className="gm-search-dropdown" role="listbox">
                {searchResults.map((item) => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    className="gm-search-item"
                    onMouseDown={() => jumpToResult(item)}
                  >
                    <span className={`gm-search-dot gm-search-dot--${item.kind}`} />
                    <span>
                      <b>{item.title}</b>
                      <small>{item.sub}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="gm-chip-row">
            {(["all", "hospitals", "ambulances"] as FilterMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`gm-chip ${filterMode === mode ? "gm-chip--active" : ""}`}
                onClick={() => setFilterMode(mode)}
              >
                {mode === "all" ? "All" : mode === "hospitals" ? "Hospitals" : "Ambulances"}
              </button>
            ))}
            {recommendations.length > 0 && (
              <span className="gm-chip gm-chip--status">{verifiedCount} verified</span>
            )}
          </div>

          {/* Collapsible Google Maps Directions card */}
          {route && activeDestInfo && (
            <div className="gm-directions-card">
              <div className="gm-directions-head">
                <div className="gm-directions-summary">
                  <span className="gm-route-badge">
                    <Route size={13} />
                    <strong>{route.durationMinutes} min</strong>
                    <span>({route.distanceKm.toFixed(1)} km)</span>
                  </span>
                  <small>
                    {routeLoading
                      ? "Finding road route…"
                      : route.source === "osrm"
                        ? "Via OSRM roads · no live traffic"
                        : "Direct-line fallback · routing unavailable"}
                  </small>
                </div>
                <div className="gm-directions-actions">
                  {route.steps.length > 0 && (
                    <button
                      type="button"
                      className="gm-icon-tiny"
                      onClick={() => setStepsExpanded((v) => !v)}
                      title={stepsExpanded ? "Hide steps" : "Show steps"}
                      aria-label={stepsExpanded ? "Hide turn-by-turn steps" : "Show turn-by-turn steps"}
                    >
                      {stepsExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  )}
                  {activeDestInfo.isInteractive && (
                    <button
                      type="button"
                      className="gm-icon-tiny"
                      onClick={clearInteractiveRoute}
                      title="Close directions"
                      aria-label="Close directions"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
              <div className="gm-directions-endpoints">
                <span>
                  <i className="gm-ep-dot gm-ep-dot--origin" /> {routeOriginLabel}
                </span>
                <span>
                  <i className="gm-ep-dot gm-ep-dot--dest" /> {activeDestInfo.name}
                </span>
              </div>
              {stepsExpanded && route.steps.length > 0 && (
                <ol className="gm-steps-list">
                  {route.steps.slice(0, 14).map((step, idx) => (
                    <li key={`${idx}-${step.instruction}`}>
                      <span className="gm-step-icon">
                        <StepIcon type={step.type} modifier={step.modifier} />
                      </span>
                      <span className="gm-step-text">{step.instruction}</span>
                      <span className="gm-step-dist">
                        {step.type === "arrive" ? "" : formatDistance(step.distanceM)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bottom-left Google Maps layer switcher */}
      <div className="gm-layers">
        <button
          type="button"
          className="gm-layers-btn"
          onClick={() => setLayersOpen((open) => !open)}
          aria-expanded={layersOpen}
          aria-label="Switch map layers"
        >
          <span className={`gm-layer-thumb gm-layer-thumb--${mapStyle}`} />
          <span className="gm-layers-label">
            <Layers size={11} /> Layers
          </span>
        </button>
        {layersOpen && (
          <div className="gm-layers-popover" role="menu">
            {(["map", "dark", "satellite"] as MapStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                className={`gm-layer-option ${mapStyle === style ? "gm-layer-option--active" : ""}`}
                onClick={() => {
                  setMapStyle(style);
                  setLayersOpen(false);
                }}
              >
                <span className={`gm-layer-thumb gm-layer-thumb--${style}`} />
                <small>{TILE_LAYERS[style].label}</small>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Compact legend when not on tiny dashboard preview */}
      {!compact && (
        <div className="gm-legend">
          <span>
            <i className="legend-dot legend-dot--gm-hospital" /> Hospital
          </span>
          <span>
            <i className="legend-dot legend-dot--gm-amb" /> Ambulance
          </span>
          <span>
            <i className="legend-dot legend-dot--gm-warn" /> Verify
          </span>
          {validPickup && (
            <span>
              <i className="legend-dot legend-dot--gm-pickup" /> Pickup
            </span>
          )}
        </div>
      )}
    </div>
  );
}
