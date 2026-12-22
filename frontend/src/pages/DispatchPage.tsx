import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Crosshair,
  MapPin,
  Navigation,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
} from "lucide-react";
import CityMap from "../components/CityMap";
import HospitalCard from "../components/HospitalCard";
import VoiceIntakeBar from "../components/VoiceIntakeBar";
import { api, type Ambulance, type Hospital, type Recommendation } from "../lib/api";
import type { VoiceParseResult } from "../lib/voiceIntake";

const specialities = [
  ["Cardiology", "Heart-related concern"],
  ["Neurology", "Brain or nervous system"],
  ["Gastroenterology", "Liver or digestive-system concern"],
  ["Trauma", "Road accident or major injury"],
  ["Orthopedics", "Bone or joint injury"],
  ["Pulmonology", "Breathing or lung concern"],
  ["Nephrology", "Kidney-related concern"],
  ["Obstetrics", "Pregnancy-related concern"],
  ["Pediatrics", "Child emergency"],
  ["Burns", "Serious burn injury"],
  ["General Emergency", "Unclassified emergency"],
  ["Not Sure / Unknown", "Let the receiving team assess"],
];

type Props = {
  hospitals: Hospital[];
  ambulances: Ambulance[];
  onWorkflowUpdate: () => void;
  standalone?: boolean;
};

export default function DispatchPage({ hospitals, ambulances, onWorkflowUpdate, standalone = false }: Props) {
  const [ambulanceId, setAmbulanceId] = useState(ambulances[0]?.id ?? "");
  const selectedAmbulance = ambulances.find((item) => item.id === ambulanceId);
  const [latitude, setLatitude] = useState(selectedAmbulance?.latitude ?? 19.076);
  const [longitude, setLongitude] = useState(selectedAmbulance?.longitude ?? 72.8777);
  const [speciality, setSpeciality] = useState("Not Sure / Unknown");
  const [condition, setCondition] = useState("");
  const [severity, setSeverity] = useState("Unknown");
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<Recommendation | null>(null);
  const [emergencyId, setEmergencyId] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const verifiedCount = recommendations.filter((item) => item.eligible && item.status === "verified").length;
  const pickup: [number, number] | undefined = useMemo(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : undefined;
  }, [latitude, longitude]);

  useEffect(() => {
    if (ambulanceId || ambulances.length === 0) return;
    setAmbulanceId(ambulances[0].id);
    setLatitude(ambulances[0].latitude);
    setLongitude(ambulances[0].longitude);
  }, [ambulanceId, ambulances]);

  function chooseAmbulance(value: string) {
    setAmbulanceId(value);
    const unit = ambulances.find((item) => item.id === value);
    if (unit) {
      setLatitude(unit.latitude);
      setLongitude(unit.longitude);
    }
  }

  function useLocation() {
    setError("");
    if (!navigator.geolocation) {
      setError("Location access is not available in this browser. Enter a pickup point manually.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(Number(position.coords.latitude.toFixed(5)));
        setLongitude(Number(position.coords.longitude.toFixed(5)));
      },
      () => setError("Location permission was denied. Enter the pickup point manually."),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  }

  function applyVoiceInput(parsed: VoiceParseResult) {
    if (parsed.ambulanceId) chooseAmbulance(parsed.ambulanceId);
    if (parsed.speciality) setSpeciality(parsed.speciality);
    if (parsed.severity) setSeverity(parsed.severity);
    if (parsed.condition) setCondition(parsed.condition);
    if (parsed.useGps) useLocation();
  }

  async function findHospitals(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    setConfirmed(false);
    try {
      const result = await api<{ emergency_id: string; recommendations: Recommendation[] }>(
        "/api/matching/recommend",
        {
          method: "POST",
          body: JSON.stringify({
            ambulance_id: ambulanceId,
            latitude: Number(latitude),
            longitude: Number(longitude),
            speciality: speciality === "Not Sure / Unknown" ? "Unknown" : speciality,
            condition,
            severity,
          }),
        },
      );
      setEmergencyId(result.emergency_id);
      setRecommendations(result.recommendations);
      setSelectedHospital(result.recommendations.find((item) => item.eligible) ?? result.recommendations[0] ?? null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to evaluate hospitals.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDestination() {
    if (!selectedHospital || !emergencyId) return;
    setError("");
    setBusy(true);
    try {
      await api(`/api/emergencies/${emergencyId}/confirm`, {
        method: "POST",
        body: JSON.stringify({ hospital_id: selectedHospital.hospital_id }),
      });
      setConfirmed(true);
      onWorkflowUpdate();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to send the pre-alert.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div className={`page-stack dispatch-page ${standalone ? "dispatch-page--standalone" : ""}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <section className="page-title-row">
        <div><div className="eyebrow"><span className="eyebrow-mark" /> FIELD COORDINATION</div><h1>{standalone ? "Ambulance console" : "New emergency"}</h1><p>Report what you observe. Clinical teams verify the care requirements.</p></div>
        <div className="secure-label"><ShieldAlert size={14} /> No patient identity collected</div>
      </section>

      {error && <div className="inline-alert inline-alert--error" role="alert"><AlertTriangle size={16} />{error}</div>}
      {confirmed && <div className="inline-alert inline-alert--success" role="status"><Check size={16} />Pre-alert sent to {selectedHospital?.name}. The destination is not confirmed until the hospital responds.</div>}

      <div className="dispatch-layout">
        <form className="panel dispatch-form" onSubmit={findHospitals}>
          <VoiceIntakeBar ambulances={ambulances} onApply={applyVoiceInput} disabled={busy} />
          <div className="form-divider" />
          <div className="form-section">
            <div className="form-step"><span>01</span><div><h2>Pickup & unit</h2><p>Use the assigned unit location or enter pickup coordinates.</p></div></div>
            <label className="field-label" htmlFor="ambulance">Assigned ambulance</label>
            <select id="ambulance" value={ambulanceId} onChange={(event) => chooseAmbulance(event.target.value)} required>
              {ambulances.map((unit) => <option value={unit.id} key={unit.id}>{unit.id} · {unit.call_sign}</option>)}
              {ambulances.length === 0 && <option value="">No ambulance units loaded</option>}
            </select>
            <div className="coordinate-row">
              <label><span>Latitude</span><input type="number" step="any" value={latitude} onChange={(event) => setLatitude(event.target.valueAsNumber)} required /></label>
              <label><span>Longitude</span><input type="number" step="any" value={longitude} onChange={(event) => setLongitude(event.target.valueAsNumber)} required /></label>
              <button type="button" className="icon-button location-button" onClick={useLocation} aria-label="Use current GPS location"><Crosshair size={16} /></button>
            </div>
            <p className="field-hint"><MapPin size={12} /> GPS can be approximate. Manual location entry is always available.</p>
          </div>

          <div className="form-divider" />
          <div className="form-section">
            <div className="form-step"><span>02</span><div><h2>Reported concern</h2><p>Select what best describes the situation. This is not a diagnosis.</p></div></div>
            <div className="speciality-grid">
              {specialities.map(([name, description]) => (
                <button key={name} type="button" className={`speciality-option ${speciality === name ? "speciality-option--active" : ""} ${name === "Not Sure / Unknown" ? "speciality-option--unknown" : ""}`} onClick={() => setSpeciality(name)}>
                  <span className="speciality-option__check">{speciality === name ? <Check size={12} /> : <span />}</span>
                  <span><b>{name}</b><small>{description}</small></span>
                </button>
              ))}
            </div>
            <label className="field-label" htmlFor="condition">What is happening? <span>OPTIONAL</span></label>
            <input id="condition" maxLength={240} placeholder="e.g. chest pain, difficulty breathing, unknown" value={condition} onChange={(event) => setCondition(event.target.value)} />
            <div className="severity-row"><span>Reported severity</span><div>{["Critical", "Serious", "Stable", "Unknown"].map((item) => <button key={item} type="button" className={severity === item ? "severity-option severity-option--active" : "severity-option"} onClick={() => setSeverity(item)}>{item}</button>)}</div></div>
          </div>
          <div className="form-footer">
            <span><Sparkles size={14} /> No clinical diagnosis is made</span>
            <button className="button button--primary" disabled={busy || !ambulanceId} type="submit">{busy && !confirmed ? "Evaluating…" : <><Siren size={16} /> Find suitable hospitals</>}</button>
          </div>
        </form>

        <div className="dispatch-side">
          <article className="panel route-panel">
            <div className="panel-heading panel-heading--compact"><div><div className="panel-kicker"><Navigation size={13} /> MUMBAI ROUTE INTELLIGENCE</div><h2>{selectedHospital ? "Destination preview" : "Pickup area"}</h2></div><span className="simulated-chip">SIMULATED DATA</span></div>
            <CityMap
              hospitals={hospitals}
              ambulances={ambulances}
              pickup={pickup}
              recommendations={recommendations}
              selectedHospital={selectedHospital}
              onSelectHospital={(id) => {
                const match = recommendations.find((item) => item.hospital_id === id);
                if (match) setSelectedHospital(match);
              }}
            />
            <div className="route-panel__footer"><span><span className="map-live-dot" />Road routing via OSRM</span><span>Direct-line fallback if offline</span><span>No live traffic feed</span></div>
          </article>

          {recommendations.length > 0 ? (
            <article className="panel recommendations-panel">
              <div className="panel-heading panel-heading--compact">
                <div><div className="panel-kicker"><ShieldCheck size={13} /> MATCHING RESULTS</div><h2>Recommended facilities</h2></div>
                <span className="count-pill">{verifiedCount} verified</span>
              </div>
              {speciality === "Not Sure / Unknown" && <div className="fallback-note"><AlertTriangle size={14} /> Unknown speciality fallback: ordered by estimated travel time among verified general emergency facilities.</div>}
              <div className="recommendation-list">
                {recommendations.map((item) => (
                  <HospitalCard key={item.hospital_id} recommendation={item} selected={selectedHospital?.hospital_id === item.hospital_id} onSelect={() => setSelectedHospital(item)} />
                ))}
              </div>
              {selectedHospital && !confirmed && <button className="button button--primary button--wide" disabled={busy} onClick={confirmDestination} type="button"><Check size={16} /> {selectedHospital.eligible && selectedHospital.status === "verified" ? "Confirm destination & send pre-alert" : "Dispatcher override & send pre-alert"}</button>}
              {selectedHospital && (!selectedHospital.eligible || selectedHospital.status !== "verified") && <p className="form-hint-danger">This facility needs dispatcher verification. Proceed only after trained review; it is not presented as clinically suitable.</p>}
              {confirmed && <div className="confirmation-track"><span className="track-check"><Check size={13} /></span><span><b>Pre-alert sent</b><small>{emergencyId} · Awaiting hospital acknowledgement</small></span></div>}
              <p className="prototype-disclaimer">Decision-support prototype only. Recommendations must be reviewed by trained dispatch and clinical personnel.</p>
            </article>
          ) : (
            <article className="panel empty-recommendations"><span className="empty-icon"><MapPin size={17} /></span><div><strong>Hospital options appear here</strong><p>Submit an incident to compare reported readiness, capability and estimated travel time.</p></div></article>
          )}
        </div>
      </div>
    </motion.div>
  );
}
