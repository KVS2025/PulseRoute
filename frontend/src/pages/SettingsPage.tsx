import { motion } from "framer-motion";
import { Check, Contrast, Globe2, Map, ShieldCheck } from "lucide-react";

type Props = { theme: "dark" | "light"; onThemeChange: (theme: "dark" | "light") => void };

export default function SettingsPage({ theme, onThemeChange }: Props) {
  return (
    <motion.div className="page-stack" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <section className="page-title-row"><div><div className="eyebrow"><span className="eyebrow-mark" /> OPERATOR PREFERENCES</div><h1>System settings</h1><p>Interface preferences and integration disclosures for this demo environment.</p></div></section>
      <section className="settings-grid">
        <article className="panel settings-card">
          <div className="settings-card-icon"><Contrast size={17} /></div><div><div className="panel-kicker">DISPLAY</div><h2>Contrast theme</h2><p>Choose the high-contrast night console or a bright daylight appearance. Your choice is saved on this device.</p></div>
          <div className="theme-choices">
            {(["dark", "light"] as const).map((item) => <button key={item} className={`theme-choice ${theme === item ? "theme-choice--active" : ""}`} onClick={() => onThemeChange(item)}><span className={`theme-swatch theme-swatch--${item}`} /> <span><b>{item === "dark" ? "Night console" : "Daylight"}</b><small>{item === "dark" ? "Midnight navy · cyan signal" : "Warm white · ink contrast"}</small></span>{theme === item && <Check size={15} />}</button>)}
          </div>
        </article>
        <article className="panel settings-card">
          <div className="settings-card-icon"><Globe2 size={17} /></div><div><div className="panel-kicker">LANGUAGE</div><h2>Operator language</h2><p>Language preference control for the prototype. Clinical and facility labels remain in English to avoid ambiguity.</p></div>
          <label className="field-label" htmlFor="language">Interface language</label>
          <select id="language" defaultValue={localStorage.getItem("pulseroute-language") ?? "en"} onChange={(event) => localStorage.setItem("pulseroute-language", event.target.value)}>
            <option value="en">English</option><option value="hi">हिन्दी · Hindi</option><option value="mr">मराठी · Marathi</option><option value="gu">ગુજરાતી · Gujarati</option>
          </select>
          <small className="settings-note">Preference is stored locally. Translated labels are not included in this demo build.</small>
        </article>
        <article className="panel settings-card settings-card--wide">
          <div className="settings-card-icon"><Map size={17} /></div><div><div className="panel-kicker">MAP & ROUTING</div><h2>Geospatial sources</h2><p>Esri World Street Map, Dark Gray Canvas, and World Imagery satellite tiles provide visual context with switchable layers (no API key required). Road route geometry and turn-by-turn steps are requested from the public OSRM server (falling back to a dashed direct line if unreachable). Coordinates sent to OSRM are synthetic demo inputs.</p></div>
          <div className="settings-status-list"><span><i className="status-indicator status-indicator--ok" /> Switchable map layers (Default / Dark / Satellite)</span><span><i className="status-indicator status-indicator--ok" /> Road routing via OSRM with direct-line fallback</span><span><i className="status-indicator status-indicator--warning" /> Live traffic feeds are not connected</span></div>
        </article>
        <article className="panel settings-card settings-card--wide">
          <div className="settings-card-icon"><ShieldCheck size={17} /></div><div><div className="panel-kicker">SAFETY & DATA</div><h2>Simulation disclosure</h2><p>All hospital, resource and ambulance records in this build are synthetic. PulseRoute is a coordination prototype, not a medical diagnosis or validated triage system. Confirm decisions with trained personnel.</p></div>
          <div className="privacy-badges"><span><Check size={12} /> No patient name collected</span><span><Check size={12} /> Dispatcher review supported</span><span><Check size={12} /> Hospital acknowledgement tracked</span></div>
          <a className="icon-attribution" href="https://www.flaticon.com/free-icons/pulse" target="_blank" rel="noreferrer">Pulse icons created by IYAHICON - Flaticon</a>
        </article>
      </section>
    </motion.div>
  );
}
