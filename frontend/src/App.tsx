import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Ambulance as AmbulanceIcon,
  BellRing,
  ChevronDown,
  Contrast,
  LayoutDashboard,
  Map,
  Menu,
  Radio,
  Settings2,
  ShieldCheck,
  Siren,
} from "lucide-react";
import {
  Link,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useOutletContext,
} from "react-router-dom";
import CityMap from "./components/CityMap";
import AlertsPage from "./pages/AlertsPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import DashboardPage from "./pages/DashboardPage";
import DispatchPage from "./pages/DispatchPage";
import HospitalsPage from "./pages/HospitalsPage";
import SettingsPage from "./pages/SettingsPage";
import { api, type Ambulance, type Hospital, type Overview, type PreAlert } from "./lib/api";

type Theme = "dark" | "light";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dispatch", label: "Dispatch", icon: Siren },
  { to: "/map", label: "Operations map", icon: Map },
  { to: "/hospitals", label: "Hospitals", icon: ShieldCheck },
  { to: "/alerts", label: "Pre-alert centre", icon: BellRing },
  { to: "/analytics", label: "Analytics", icon: Activity },
];

const pageMeta: Record<string, { title: string; caption: string }> = {
  "/": { title: "Operations overview", caption: "Greater Mumbai response network" },
  "/dispatch": { title: "Dispatch centre", caption: "Emergency matching & destination coordination" },
  "/ambulance": { title: "Ambulance console", caption: "Field response · mobile workflow" },
  "/map": { title: "Live network map", caption: "Greater Mumbai · open map data" },
  "/hospitals": { title: "Hospital intelligence", caption: "Facility readiness & verification" },
  "/alerts": { title: "Hospital coordination", caption: "Pre-alerts & acknowledgements" },
  "/analytics": { title: "Network analytics", caption: "Readiness signals · simulated statistics" },
  "/settings": { title: "System preferences", caption: "Display & integration settings" },
};

function Shell({
  hospitals,
  ambulances,
  overview,
  alerts,
  loading,
  apiError,
  onRefresh,
  theme,
  onThemeChange,
}: {
  hospitals: Hospital[];
  ambulances: Ambulance[];
  overview: Overview | null;
  alerts: PreAlert[];
  loading: boolean;
  apiError: string;
  onRefresh: () => void;
  theme: Theme;
  onThemeChange: (value: Theme) => void;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const meta = pageMeta[location.pathname] ?? pageMeta["/"];
  const pendingAlerts = alerts.filter((item) => item.status === "awaiting_acknowledgement").length;
  const pathname = location.pathname;

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    const updateProgress = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      const progress = height > 0 ? (window.scrollY / height) * 100 : 0;
      document.documentElement.style.setProperty("--scroll-progress", `${progress}%`);
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
    return () => window.removeEventListener("scroll", updateProgress);
  }, []);

  return (
    <div className="app-shell" data-theme={theme}>
      <div className="scroll-progress" />
      {sidebarOpen && <button className="mobile-backdrop" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar--open" : ""}`}>
        <Link to="/" className="brand-lockup" aria-label="PulseRoute home">
          <span className="brand-mark"><span /><span /><span /></span>
          <span className="brand-copy"><b>pulse<span>route</span></b><small>EMERGENCY INTELLIGENCE</small></span>
        </Link>
        <div className="sidebar-section-label">COMMAND</div>
        <nav className="primary-nav" aria-label="Primary navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? "nav-item--active" : ""}`}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
              {to === "/alerts" && pendingAlerts > 0 && <span className="nav-count">{pendingAlerts}</span>}
              {to === "/dispatch" && <span className="nav-live-dot" />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-divider" />
        <div className="sidebar-section-label">FIELD ACCESS</div>
        <NavLink to="/ambulance" className={({ isActive }) => `field-link ${isActive ? "field-link--active" : ""}`}>
          <span className="field-link-icon"><AmbulanceIcon size={16} /></span>
          <span><b>Ambulance console</b><small>Touch-first field view</small></span>
          <ChevronDown size={14} className="field-link-arrow" />
        </NavLink>
        <div className="sidebar-spacer" />
        <div className="sidebar-footer">
          <div className="network-health"><span className={`network-health-dot ${apiError ? "network-health-dot--warning" : ""}`} /><span><b>{apiError ? "RECONNECT REQUIRED" : "NETWORK ONLINE"}</b><small>{apiError ? "Using last loaded data" : loading ? "Syncing records…" : "API connection established"}</small></span><Radio size={14} /></div>
          <NavLink to="/settings" className={({ isActive }) => `nav-item nav-item--settings ${isActive ? "nav-item--active" : ""}`}><Settings2 size={17} /><span>Settings</span></NavLink>
          <div className="operator-card"><span className="operator-avatar">DP</span><span><b>Dispatch operator</b><small>Control room · Mumbai</small></span><span className="operator-more">•••</span></div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
          <div className="breadcrumbs"><span>PULSEROUTE</span><i>/</i><b>{meta.title}</b><small>{meta.caption}</small></div>
          <div className="topbar-actions">
            <span className="connection-status"><i /> {apiError ? "RECONNECT" : "SYSTEM NOMINAL"}</span>
            <span className="topbar-divider" />
            <button className="icon-button" onClick={() => onThemeChange(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "daylight" : "night"} theme`} title="Toggle contrast theme"><Contrast size={17} /></button>
            <NavLink to="/alerts" className="topbar-alert-button" aria-label={`${pendingAlerts} pending alerts`}><BellRing size={17} />{pendingAlerts > 0 && <i />}</NavLink>
            <span className="topbar-time">{new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date())}<small>IST</small></span>
          </div>
        </header>

        <main className="main-content" id="main-content">
          {apiError && <div className="connection-banner" role="status"><Radio size={15} /><span><b>API connection interrupted.</b> {apiError} The screen keeps its last loaded data.</span><button onClick={onRefresh}>Retry</button></div>}
          <Outlet context={{ hospitals, ambulances, overview, alerts, onRefresh, theme, onThemeChange, loading }} />
          <footer className="app-footer"><span>PulseRoute <b>0.1.0</b> <i>·</i> Mumbai demo network</span><span>DATA MODE <b>SIMULATED</b><i>·</i> NOT FOR CLINICAL USE</span></footer>
        </main>
      </div>
      <Link to="/ambulance" className="mobile-field-button" aria-label="Open ambulance field console"><AmbulanceIcon size={18} /><span>Ambulance</span></Link>
    </div>
  );
}

function RouteViews() {
  const {
    hospitals,
    ambulances,
    overview,
    alerts,
    onRefresh,
    theme,
    onThemeChange,
  } = useOutletContext<{
    hospitals: Hospital[];
    ambulances: Ambulance[];
    overview: Overview | null;
    alerts: PreAlert[];
    onRefresh: () => void;
    theme: Theme;
    onThemeChange: (theme: Theme) => void;
  }>();
  const location = useLocation();

  if (location.pathname === "/") {
    return <DashboardPage hospitals={hospitals} ambulances={ambulances} overview={overview} alerts={alerts} onRefresh={onRefresh} />;
  }
  if (location.pathname === "/dispatch" || location.pathname === "/ambulance") {
    return <DispatchPage hospitals={hospitals} ambulances={ambulances} onWorkflowUpdate={onRefresh} standalone={location.pathname === "/ambulance"} />;
  }
  if (location.pathname === "/map") {
    return <div className="page-stack"><section className="page-title-row"><div><div className="eyebrow"><span className="eyebrow-mark" /> GEOSPATIAL INTELLIGENCE</div><h1>Greater Mumbai network</h1><p>Hospital, ambulance and route overlays · route service availability is shown on-map.</p></div><span className="simulation-label"><span className="simulation-dot" /> SIMULATED COORDINATES</span></section><article className="panel full-map-panel"><CityMap hospitals={hospitals} ambulances={ambulances} /></article></div>;
  }
  if (location.pathname === "/hospitals") return <HospitalsPage hospitals={hospitals} ambulances={ambulances} />;
  if (location.pathname === "/alerts") return <AlertsPage alerts={alerts} onRefresh={onRefresh} />;
  if (location.pathname === "/analytics") return <AnalyticsPage hospitals={hospitals} overview={overview} />;
  if (location.pathname === "/settings") return <SettingsPage theme={theme} onThemeChange={onThemeChange} />;
  return <div className="panel route-not-found"><h1>Page not found</h1><Link to="/">Return to overview</Link></div>;
}

export default function App() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [alerts, setAlerts] = useState<PreAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem("pulseroute-theme") === "light" ? "light" : "dark"));

  const onRefresh = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      api<Hospital[]>("/api/hospitals"),
      api<Ambulance[]>("/api/ambulances"),
      api<Overview>("/api/overview"),
      api<PreAlert[]>("/api/alerts"),
    ]);
    const errors: string[] = [];
    if (results[0].status === "fulfilled") setHospitals(results[0].value);
    else errors.push(results[0].reason instanceof Error ? results[0].reason.message : "Hospital data could not be loaded.");
    if (results[1].status === "fulfilled") setAmbulances(results[1].value);
    else errors.push(results[1].reason instanceof Error ? results[1].reason.message : "Ambulance data could not be loaded.");
    if (results[2].status === "fulfilled") setOverview(results[2].value);
    else errors.push(results[2].reason instanceof Error ? results[2].reason.message : "Overview data could not be loaded.");
    if (results[3].status === "fulfilled") setAlerts(results[3].value);
    else errors.push(results[3].reason instanceof Error ? results[3].reason.message : "Pre-alert data could not be loaded.");
    setApiError(errors[0] ?? "");
    setLoading(false);
  }, []);

  useEffect(() => {
    void onRefresh();
    const intervalId = window.setInterval(() => void onRefresh(), 30_000);
    return () => window.clearInterval(intervalId);
  }, [onRefresh]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("pulseroute-theme", theme);
  }, [theme]);

  const changeTheme = useCallback((value: Theme) => setTheme(value), []);
  const shellProps = useMemo(() => ({
    hospitals,
    ambulances,
    overview,
    alerts,
    loading,
    apiError,
    onRefresh,
    theme,
    onThemeChange: changeTheme,
  }), [hospitals, ambulances, overview, alerts, loading, apiError, onRefresh, theme, changeTheme]);

  return (
    <Routes>
      <Route element={<Shell {...shellProps} />}>
        <Route path="*" element={<RouteViews />} />
      </Route>
    </Routes>
  );
}

