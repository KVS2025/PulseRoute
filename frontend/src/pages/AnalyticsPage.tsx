import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, AlertTriangle, ChartNoAxesCombined, Clock3, ShieldCheck } from "lucide-react";
import type { Hospital, Overview } from "../lib/api";

type Props = { hospitals: Hospital[]; overview: Overview | null };

export default function AnalyticsPage({ hospitals, overview }: Props) {
  const chartData = hospitals.map((hospital) => ({
    name: hospital.ward,
    readiness: hospital.readiness,
    confidence: hospital.confidence,
  }));
  const verified = hospitals.filter((hospital) => hospital.general_emergency_verified && !hospital.stale).length;
  return (
    <motion.div className="page-stack" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <section className="page-title-row">
        <div><div className="eyebrow"><span className="eyebrow-mark" /> NETWORK PERFORMANCE</div><h1>Readiness signals</h1><p>A transparent view of demo network inputs—not operational performance claims.</p></div>
        <span className="simulation-label"><span className="simulation-dot" /> SIMULATED STATISTICS</span>
      </section>
      <section className="metric-grid analytics-metrics">
        <article className="metric-card"><span className="metric-icon metric-icon--cyan"><ShieldCheck size={17} /></span><div className="metric-copy"><span>Facilities reporting</span><strong>{overview?.hospital_count ?? "—"}</strong><small>In demo network</small></div></article>
        <article className="metric-card"><span className="metric-icon metric-icon--green"><Activity size={17} /></span><div className="metric-copy"><span>Avg. readiness index</span><strong>{overview ? `${overview.average_readiness}%` : "—"}</strong><small>Prototype indicator</small></div></article>
        <article className="metric-card"><span className="metric-icon metric-icon--amber"><AlertTriangle size={17} /></span><div className="metric-copy"><span>Require verification</span><strong>{hospitals.length - verified}</strong><small>Stale or unverified inputs</small></div></article>
        <article className="metric-card"><span className="metric-icon metric-icon--red"><Clock3 size={17} /></span><div className="metric-copy"><span>Active coordination</span><strong>{overview?.active_emergencies ?? "—"}</strong><small>Open emergencies</small></div></article>
      </section>
      <article className="panel chart-panel">
        <div className="panel-heading"><div><div className="panel-kicker"><ChartNoAxesCombined size={13} /> FACILITY SNAPSHOT</div><h2>Readiness & confidence</h2></div><div className="chart-legend"><span><i className="chart-key chart-key--cyan" /> Readiness</span><span><i className="chart-key chart-key--muted" /> Confidence</span></div></div>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 16, right: 12, bottom: 4, left: -20 }} barGap={5}>
              <CartesianGrid stroke="rgba(169,184,202,.10)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#91a4ba", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: "#73879f", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "rgba(41,217,242,.05)" }} contentStyle={{ background: "#111f30", border: "1px solid rgba(145,164,186,.2)", borderRadius: 10, color: "#edf5fb", fontSize: 12 }} />
              <Bar dataKey="readiness" name="Readiness" radius={[4, 4, 0, 0]} maxBarSize={20}>
                {chartData.map((item) => <Cell key={item.name} fill={item.readiness > 80 ? "#29d9f2" : "#ffb547"} />)}
              </Bar>
              <Bar dataKey="confidence" name="Confidence" fill="#657c95" radius={[4, 4, 0, 0]} maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-footnote"><AlertTriangle size={13} /> Synthetic seed data only. Do not use for clinical or dispatch decisions.</div>
      </article>
    </motion.div>
  );
}
