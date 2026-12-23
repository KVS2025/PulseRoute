const DEFAULT_API_URL = "https://pulseroute-d5vo.onrender.com";

export const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, "");

export type Hospital = {
  id: string;
  name: string;
  address: string;
  ward: string;
  latitude: number;
  longitude: number;
  emergency_department: boolean;
  general_emergency_verified: boolean;
  specialities: string[];
  readiness: number;
  confidence: number;
  updated_at: string;
  stale: boolean;
  resources: Record<string, number>;
};

export type Recommendation = {
  hospital_id: string;
  name: string;
  ward: string;
  address: string;
  latitude: number;
  longitude: number;
  eligible: boolean;
  status: "verified" | "verification_required";
  score: number | null;
  readiness: number;
  confidence: number;
  distance_km: number;
  eta_minutes: number;
  resources: Record<string, number>;
  required_resources: string[];
  updated_at: string;
  warnings: string[];
  reasons: string[];
};

export type Ambulance = {
  id: string;
  call_sign: string;
  latitude: number;
  longitude: number;
  status: string;
};

export type PreAlert = {
  id: string;
  emergency_id: string;
  hospital_id: string;
  hospital_name: string;
  ambulance_id: string;
  speciality: string;
  condition: string;
  severity: string;
  eta_minutes: number;
  required_resources: string[];
  status: string;
  message: string;
  created_at: string;
};

export type Overview = {
  hospital_count: number;
  available_ambulances: number;
  active_emergencies: number;
  pending_alerts: number;
  average_readiness: number;
  data_mode: "SIMULATED";
};

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
  } catch {
    throw new Error("PulseRoute API is unavailable. If the Render server is waking up, wait ~30 seconds and retry.");
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: string };
      message = body.detail ?? message;
    } catch {
      // Use the HTTP status when the server does not return a JSON error body.
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export function timeAgo(value: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
