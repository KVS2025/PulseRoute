import { motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  BellRing,
  Clock3,
  Navigation2,
  Radio,
  ShieldCheck,
  Siren,
  Truck,
} from "lucide-react";
import { Link } from "react-router-dom";
import CityMap from "../components/CityMap";
import type { Ambulance, Hospital, Overview, PreAlert } from "../lib/api";

type Props = {
  hospitals: Hospital[];
  ambulances: Ambulance[];
  overview: Overview | null;
  alerts: PreAlert[];
  onRefresh: () => void;
};

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.075 } } };
const rise = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.38 } },
};

export default function DashboardPage({ hospitals, ambulances, overview, alerts, onRefresh }: Props) {
  const metrics = [
    { label: "Active incidents", value: overview?.active_emergencies ?? "—", meta: "Live coordination", icon: Siren, tone: "red" },
    { label: "Available units", value: overview?.available_ambulances ?? "—", meta: "Across Mumbai", icon: Truck, tone: "cyan" },
    { label: "Hospital network", value: overview?.hospital_count ?? "—", meta: "Demo facilities", icon: ShieldCheck, tone: "green" },
    { label: "Avg. readiness", value: overview ? `${overview.average_readiness}%` : "—", meta: "Latest reported", icon: Activity, tone: "amber" },
  ];

  return (
    <motion.div className="page-stack" variants={stagger} initial="hidden" animate="show">
      <motion.section className="dashboard-hero" variants={rise}>
        <div>
          <div className="eyebrow"><span className="eyebrow-mark" /> RESPONSE NETWORK <span className="eyebrow-muted">/ MUMBAI</span></div>
          <h1>Every minute.<br /><span>More informed.</span></h1>
          <p>Coordinate emergency response with a live view of simulated hospital readiness across the city.</p>
        </div>
        <div className="hero-actions">
          <div className="hero-clock"><span>LOCAL TIME</span><strong>{new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date())}</strong><small>IST · Mumbai</small></div>
          <Link className="button button--primary" to="/dispatch"><Siren size={16} /> Create incident <ArrowUpRight size={15} /></Link>
        </div>
        <div className="hero-grid-line" />
      </motion.section>

      <motion.section className="metric-grid" variants={rise} aria-label="Operations summary">
        {metrics.map(({ label, value, meta, icon: Icon, tone }) => (
          <article className="metric-card" key={label}>
            <span className={`metric-icon metric-icon--${tone}`}><Icon size={17} /></span>
            <div className="metric-copy"><span>{label}</span><strong>{value}</strong><small>{meta}</small></div>
            <span className="metric-spark" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
          </article>
        ))}
      </motion.section>

      <motion.section className="operations-grid" variants={rise}>
        <article className="panel map-panel">
          <div className="panel-heading">
            <div><div className="panel-kicker"><Radio size={13} /> OPERATIONS MAP</div><h2>Greater Mumbai <span className="heading-subtle">/ Network overview</span></h2></div>
            <Link to="/map" className="text-link">Explore map <ArrowUpRight size={14} /></Link>
          </div>
          <CityMap hospitals={hospitals} ambulances={ambulances} compact />
          <div className="map-footer">
            <div className="map-footer-stat"><span className="map-live-dot" /><span><b>{hospitals.length} facilities</b><small>Connected to network</small></span></div>
            <div className="map-footer-stat"><span className="map-stat-symbol">A</span><span><b>{ambulances.length} tracked units</b><small>Locations are simulated</small></span></div>
            <button className="icon-button" onClick={onRefresh} aria-label="Refresh map data"><Activity size={15} /></button>
          </div>
        </article>

        <article className="panel incident-panel">
          <div className="panel-heading">
            <div><div className="panel-kicker"><BellRing size={13} /> INCOMING SIGNALS</div><h2>Pre-alert queue</h2></div>
            <span className="count-pill">{alerts.filter((item) => item.status === "awaiting_acknowledgement").length.toString().padStart(2, "0")}</span>
          </div>
          {alerts.length === 0 ? (
            <div className="empty-state"><span className="empty-icon"><Radio size={18} /></span><strong>All channels clear</strong><p>New hospital pre-alerts will appear here.</p><Link to="/dispatch" className="text-link">Start a coordination flow <ArrowUpRight size={14} /></Link></div>
          ) : (
            <div className="signal-list">
              {alerts.slice(0, 4).map((alert) => (
                <Link to="/alerts" className="signal-row" key={alert.id}>
                  <span className={`signal-dot signal-dot--${alert.status === "accepted" ? "green" : alert.status === "declined" ? "red" : "amber"}`} />
                  <span className="signal-info"><strong>{alert.hospital_name}</strong><small>{alert.emergency_id} · {alert.status.replaceAll("_", " ")}</small></span>
                  <span className="signal-time"><Clock3 size={11} /> {new Date(alert.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                </Link>
              ))}
              <Link to="/alerts" className="signal-all">Open pre-alert centre <ArrowUpRight size={13} /></Link>
            </div>
          )}
        </article>
      </motion.section>

      <motion.section className="bottom-grid" variants={rise}>
        <article className="panel bottom-note">
          <div className="note-icon"><Navigation2 size={17} /></div>
          <div><div className="panel-kicker">DECISION SUPPORT</div><strong>Readiness before proximity.</strong><p>Recommendations weigh reported capabilities, resource status and estimated travel time. A dispatcher always confirms the destination.</p></div>
          <Link to="/dispatch" aria-label="Open dispatch" className="round-arrow"><ArrowUpRight size={17} /></Link>
        </article>
        <div className="simulation-note"><span className="simulation-dot" /><span><b>SIMULATION MODE</b><small>All facility, staffing and response data is synthetic and for demonstration only.</small></span></div>
      </motion.section>
    </motion.div>
  );
}
