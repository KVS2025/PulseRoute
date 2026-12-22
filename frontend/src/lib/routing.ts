export type LatLng = [number, number];

export type RouteStep = {
  instruction: string;
  street: string;
  distanceM: number;
  durationS: number;
  type: string;
  modifier: string;
};

export type RoadRoute = {
  coordinates: LatLng[];
  distanceKm: number;
  durationMinutes: number;
  steps: RouteStep[];
  source: "osrm" | "direct";
};

export function isValidCoord(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function haversineKm(from: LatLng, to: LatLng): number {
  const earthRadiusKm = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to[0] - from[0]);
  const dLng = toRad(to[1] - from[1]);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from[0])) * Math.cos(toRad(to[0])) * Math.sin(dLng / 2) ** 2;
  return earthRadiusKm * 2 * Math.asin(Math.sqrt(a));
}

export function buildDirectRoute(from: LatLng, to: LatLng): RoadRoute {
  const distanceKm = haversineKm(from, to);
  const durationMinutes = Math.max(4, Math.round(distanceKm / 0.42));
  return {
    coordinates: [from, to],
    distanceKm: Number(distanceKm.toFixed(1)),
    durationMinutes,
    steps: [],
    source: "direct",
  };
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${hours} hr ${rem} min` : `${hours} hr`;
}

function buildInstruction(type: string, modifier: string, street: string): string {
  const road = street ? ` onto ${street}` : "";
  const mod = modifier ? modifier.replaceAll("-", " ") : "";

  switch (type) {
    case "depart":
      return street ? `Head ${mod || "out"} on ${street}` : `Depart${mod ? ` ${mod}` : ""}`;
    case "arrive":
      return "Arrive at destination";
    case "turn":
      if (mod.includes("uturn")) return `Make a U-turn${road}`;
      return `Turn ${mod || "ahead"}${road}`;
    case "new name":
    case "continue":
      return mod && mod !== "straight" ? `Continue ${mod}${road}` : `Continue${road}`;
    case "merge":
      return `Merge ${mod || "ahead"}${road}`;
    case "on ramp":
    case "off ramp":
      return `Take the ramp${mod ? ` ${mod}` : ""}${road}`;
    case "fork":
      return `Keep ${mod || "straight"}${road}`;
    case "end of road":
      return `Turn ${mod || "ahead"} at the end of the road${road}`;
    case "roundabout":
    case "rotary":
      return `At the roundabout, exit${road}`;
    default:
      return street ? `Proceed${road}` : "Continue along route";
  }
}

type OsrmStep = {
  distance: number;
  duration: number;
  name: string;
  maneuver?: { type?: string; modifier?: string };
};

type OsrmResponse = {
  code?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry?: { coordinates?: Array<[number, number]> };
    legs?: Array<{ steps?: OsrmStep[] }>;
  }>;
};

const routeCache = new Map<string, RoadRoute>();

function cacheKey(from: LatLng, to: LatLng): string {
  return `${from[0].toFixed(4)},${from[1].toFixed(4)}->${to[0].toFixed(4)},${to[1].toFixed(4)}`;
}

export async function fetchRoadRoute(
  from: LatLng,
  to: LatLng,
  signal?: AbortSignal,
): Promise<RoadRoute> {
  const key = cacheKey(from, to);
  const cached = routeCache.get(key);
  if (cached) return cached;

  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${from[1]},${from[0]};${to[1]},${to[0]}` +
    `?overview=full&geometries=geojson&steps=true`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Routing service returned ${response.status}`);
  }
  const data = (await response.json()) as OsrmResponse;
  const first = data.routes?.[0];
  const rawCoords = first?.geometry?.coordinates;
  if (data.code !== "Ok" || !first || !rawCoords || rawCoords.length < 2) {
    throw new Error("No road route found");
  }

  const coordinates: LatLng[] = rawCoords.map(([lng, lat]) => [lat, lng]);
  const rawSteps = first.legs?.[0]?.steps ?? [];
  const steps: RouteStep[] = rawSteps
    .filter((step) => step.maneuver?.type !== "arrive" || step.distance >= 0)
    .map((step) => {
      const type = step.maneuver?.type ?? "continue";
      const modifier = step.maneuver?.modifier ?? "";
      const street = step.name?.trim() ?? "";
      return {
        instruction: buildInstruction(type, modifier, street),
        street,
        distanceM: step.distance,
        durationS: step.duration,
        type,
        modifier,
      };
    });

  const route: RoadRoute = {
    coordinates,
    distanceKm: Number((first.distance / 1000).toFixed(1)),
    durationMinutes: Math.max(1, Math.round(first.duration / 60)),
    steps,
    source: "osrm",
  };
  routeCache.set(key, route);
  return route;
}
