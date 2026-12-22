import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Activity, AlertTriangle, ArrowUpRight, MapPinned, Search, ShieldCheck } from "lucide-react";
import CityMap from "../components/CityMap";
import type { Ambulance, Hospital } from "../lib/api";
import { timeAgo } from "../lib/api";

type Props = { hospitals: Hospital[]; ambulances: Ambulance[] };

export default function HospitalsPage({ hospitals, ambulances }: Props) {
  const [query, setQuery] = useState("");
  const [focusHospitalId, setFocusHospitalId] = useState<string | null>(null);
  const mapPanelRef = useRef<HTMLElement | null>(null);

  function viewOnMap(hospitalId: string) {
    setFocusHospitalId(hospitalId);
    mapPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  const filtered = hospitals.filter((hospital) =>
    `${hospital.name} ${hospital.ward} ${hospital.specialities.join(" ")}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <motion.div className="page-stack" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <section className="page-title-row">
        <div><div className="eyebrow"><span className="eyebrow-mark" /> FACILITY INTELLIGENCE</div><h1>Hospital network</h1><p>Readiness snapshots for simulated facilities across Greater Mumbai.</p></div>
        <span className="simulation-label"><span className="simulation-dot" /> SIMULATED FACILITIES</span>
      </section>
      <article className="panel hospitals-map-panel" ref={mapPanelRef}>
        <div className="panel-heading"><div><div className="panel-kicker"><MapPinned size={13} /> GEOSPATIAL OVERVIEW</div><h2>Connected care network</h2></div><span className="count-pill">{hospitals.length} facilities</span></div>
        <CityMap hospitals={hospitals} ambulances={ambulances} focusHospitalId={focusHospitalId} />
      </article>
      <section className="panel hospital-directory">
        <div className="directory-heading">
          <div><div className="panel-kicker"><Activity size={13} /> READINESS REGISTER</div><h2>Facility readiness</h2></div>
          <label className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search facility or ward" aria-label="Search facilities" /></label>
        </div>
        <div className="hospital-list">
          {filtered.map((hospital, index) => (
            <motion.article className="hospital-row" key={hospital.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.035 }}>
              <span className={`hospital-row-icon ${hospital.stale ? "hospital-row-icon--warning" : ""}`}>{hospital.stale ? <AlertTriangle size={17} /> : <ShieldCheck size={17} />}</span>
              <div className="hospital-row-name"><strong>{hospital.name}</strong><span>{hospital.ward} · {hospital.address}</span></div>
              <div className="hospital-specialities">{hospital.specialities.slice(0, 3).map((item) => <span key={item}>{item}</span>)}</div>
              <div className="readiness-cell"><span><i className={`readiness-dot ${hospital.readiness > 80 ? "readiness-dot--good" : "readiness-dot--mid"}`} /> {hospital.readiness}%</span><small>Readiness</small></div>
              <div className="readiness-cell"><strong>{hospital.confidence}%</strong><small>Confidence</small></div>
              <div className="readiness-cell"><strong>{timeAgo(hospital.updated_at)}</strong><small>Updated</small></div>
              <span className={`status-tag ${hospital.stale || !hospital.general_emergency_verified ? "status-tag--warning" : "status-tag--good"}`}>{hospital.stale || !hospital.general_emergency_verified ? "Verify" : "Reported"}</span>
              <button className="icon-button" onClick={() => viewOnMap(hospital.id)} aria-label={`View ${hospital.name} on map`} title="Focus on map"><ArrowUpRight size={15} /></button>
            </motion.article>
          ))}
          {filtered.length === 0 && <div className="empty-directory">No facilities match “{query}”.</div>}
        </div>
        <p className="table-footnote"><AlertTriangle size={13} /> Capacity and readiness values are synthetic demo data, not current hospital operations.</p>
      </section>
    </motion.div>
  );
}
