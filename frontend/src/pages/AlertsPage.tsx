import { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, BellRing, Check, Clock3, RotateCcw, ShieldAlert } from "lucide-react";
import { api, type PreAlert, type Recommendation } from "../lib/api";

type Props = { alerts: PreAlert[]; onRefresh: () => void };

const statusNames: Record<string, string> = {
  awaiting_acknowledgement: "Awaiting acknowledgement",
  accepted: "Accepted",
  verification_required: "Verification requested",
  declined: "Declined · dispatcher review",
};

export default function AlertsPage({ alerts, onRefresh }: Props) {
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [declined, setDeclined] = useState<string | null>(null);
  const [alternatives, setAlternatives] = useState<Recommendation[]>([]);
  const verifiedAlternatives = alternatives.filter((item) => item.eligible && item.status === "verified");

  async function respond(alert: PreAlert, status: string) {
    setError("");
    setBusyId(alert.id);
    try {
      await api(`/api/alerts/${alert.id}/acknowledge`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          message: status === "declined" ? "Resources unavailable; dispatcher review requested." : "",
        }),
      });
      if (status === "declined") {
        setDeclined(alert.emergency_id);
        const result = await api<{ recommendations: Recommendation[] }>(
          `/api/emergencies/${alert.emergency_id}/alternatives`,
        );
        setAlternatives(result.recommendations);
      }
      onRefresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update this pre-alert.");
    } finally {
      setBusyId("");
    }
  }

  async function sendAlternative(emergencyId: string, hospitalId: string) {
    setError("");
    setBusyId(emergencyId);
    try {
      await api(`/api/emergencies/${emergencyId}/confirm`, {
        method: "POST",
        body: JSON.stringify({ hospital_id: hospitalId }),
      });
      setDeclined(null);
      setAlternatives([]);
      onRefresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to send the alternative pre-alert.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <motion.div className="page-stack" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <section className="page-title-row">
        <div><div className="eyebrow"><span className="eyebrow-mark" /> HOSPITAL COORDINATION</div><h1>Pre-alert centre</h1><p>Review incoming cases and explicitly acknowledge each destination request.</p></div>
        <span className="count-pill count-pill--large">{alerts.filter((item) => item.status === "awaiting_acknowledgement").length} awaiting</span>
      </section>
      {error && <div className="inline-alert inline-alert--error" role="alert"><AlertTriangle size={15} />{error}</div>}
      {declined && <div className="inline-alert inline-alert--warning" role="status"><RotateCcw size={15} />{declined} requires dispatcher review. Destination was not changed automatically.</div>}
      {declined && (
        <section className="panel alternatives-panel">
          <div className="panel-heading"><div><div className="panel-kicker"><RotateCcw size={13} /> DISPATCHER REVIEW</div><h2>Alternative facilities for {declined}</h2></div></div>
          <p>Review and explicitly select an alternative. No ambulance destination changes until a dispatcher confirms.</p>
          <div className="alternatives-list">
            {verifiedAlternatives.slice(0, 4).map((item) => (
              <div className="alternative-row" key={item.hospital_id}>
                <span><b>{item.name}</b><small>{item.ward} · {item.eta_minutes} min estimate · {item.status === "verified" ? "verified" : "requires verification"}</small></span>
                <button className="button button--quiet button--small" disabled={busyId === declined || item.status !== "verified"} onClick={() => sendAlternative(declined, item.hospital_id)}>Confirm alternative</button>
              </div>
            ))}
            {verifiedAlternatives.length === 0 && <span className="no-alternatives">No verified alternatives available. Contact dispatch/clinical personnel for a decision.</span>}
          </div>
        </section>
      )}
      <section className="alert-list">
        {alerts.length === 0 ? (
          <article className="panel alerts-empty"><span className="empty-icon"><BellRing size={18} /></span><strong>No pre-alerts yet</strong><p>When an ambulance confirms a destination, its pre-alert will arrive here.</p></article>
        ) : alerts.map((alert, index) => (
          <motion.article className="panel alert-card" key={alert.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
            <div className={`alert-status-rail alert-status-rail--${alert.status === "accepted" ? "good" : alert.status === "declined" ? "bad" : alert.status === "awaiting_acknowledgement" ? "pending" : "neutral"}`} />
            <div className="alert-card-head"><span className="alert-icon"><BellRing size={17} /></span><div><div className="panel-kicker">{alert.id} · {alert.emergency_id}</div><h2>{alert.hospital_name}</h2></div><span className={`status-tag ${alert.status === "accepted" ? "status-tag--good" : alert.status === "declined" ? "status-tag--danger" : "status-tag--warning"}`}>{statusNames[alert.status] ?? alert.status}</span></div>
            <div className="alert-details">
              <span><Clock3 size={13} /> {new Date(alert.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              <span><ShieldAlert size={13} /> Hospital response is required before arrival is considered accepted</span>
            </div>
            <div className="alert-case-grid">
              <span><small>AMBULANCE</small><b>{alert.ambulance_id}</b></span>
              <span><small>REPORTED CONCERN</small><b>{alert.speciality}</b></span>
              <span><small>SEVERITY</small><b>{alert.severity}</b></span>
              <span><small>EST. ARRIVAL</small><b>{alert.eta_minutes} min</b></span>
              <span className="alert-case-condition"><small>CONDITION NOTE</small><b>{alert.condition || "Not provided"}</b></span>
              <span className="alert-case-condition"><small>REQUIREMENTS TO VERIFY</small><b>{alert.required_resources.length ? alert.required_resources.join(" · ") : "General emergency capability"}</b></span>
            </div>
            {alert.message && <p className="alert-message"><AlertTriangle size={13} />{alert.message}</p>}
            {alert.status === "awaiting_acknowledgement" && (
              <div className="alert-actions">
                <button className="button button--primary button--small" disabled={busyId === alert.id} onClick={() => respond(alert, "accepted")}><Check size={14} /> Accept</button>
                <button className="button button--quiet button--small" disabled={busyId === alert.id} onClick={() => respond(alert, "verification_required")}>Request verification</button>
                <button className="button button--danger-quiet button--small" disabled={busyId === alert.id} onClick={() => respond(alert, "declined")}><ShieldAlert size={14} /> Decline</button>
              </div>
            )}
          </motion.article>
        ))}
      </section>
      <div className="simulation-note"><span className="simulation-dot" /><span><b>DEMO WORKFLOW</b><small>Responses change simulated status only. A decline flags dispatcher review and never silently redirects an ambulance.</small></span></div>
    </motion.div>
  );
}
