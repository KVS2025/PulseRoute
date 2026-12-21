import { ArrowUpRight, Clock3, MapPin, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Recommendation } from "../lib/api";

type Props = {
  recommendation: Recommendation;
  selected: boolean;
  onSelect: () => void;
};

export default function HospitalCard({ recommendation, selected, onSelect }: Props) {
  const { eligible, status, readiness, confidence, distance_km, eta_minutes, warnings } =
    recommendation;
  const verificationLabel = status !== "verified"
    ? "Verify"
    : eligible
      ? "Verified"
      : "Capability unavailable";
  return (
    <button
      className={`recommendation-card ${selected ? "recommendation-card--selected" : ""} ${!eligible ? "recommendation-card--blocked" : ""}`}
      onClick={onSelect}
      type="button"
    >
      <span className="recommendation-card__top">
        <span className={`recommendation-symbol ${eligible ? "recommendation-symbol--ok" : ""}`}>
          {eligible ? "H" : "!"}
        </span>
        <span className="recommendation-name">
          <strong>{recommendation.name}</strong>
          <small><MapPin size={12} /> {recommendation.ward} · {distance_km} km</small>
        </span>
        <ArrowUpRight size={16} className="recommendation-arrow" />
      </span>
      <span className="recommendation-tags">
        <span className={`status-tag ${eligible ? "status-tag--good" : "status-tag--muted"}`}>
          {eligible ? "Suitable" : "Not eligible"}
        </span>
        <span className={`status-tag ${status !== "verified" ? "status-tag--warning" : eligible ? "status-tag--good" : "status-tag--muted"}`}>
          {status !== "verified" ? <ShieldAlert size={12} /> : <ShieldCheck size={12} />}
          {verificationLabel}
        </span>
      </span>
      <span className="recommendation-metrics">
        <span><Clock3 size={13} /> {eta_minutes} min est.</span>
        <span>Readiness <b>{readiness}%</b></span>
        <span>Confidence <b>{confidence}%</b></span>
      </span>
      {warnings.length > 0 && (
        <span className="recommendation-warning">{warnings[0]}</span>
      )}
    </button>
  );
}
