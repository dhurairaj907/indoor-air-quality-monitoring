import { useState, useEffect, useRef } from "react";

const FIREBASE_CONFIG = {
  projectId: "airwatch-pro-738f2",
  apiKey: "AIzaSyAYFiMWNwVRsTn4Jtduq5vVzFAbWNHlCeI",
  databaseURL: "https://airwatch-pro-738f2-default-rtdb.asia-southeast1.firebasedatabase.app",
};

const FIREBASE_URL = `${FIREBASE_CONFIG.databaseURL}/airquality/latest.json?auth=${FIREBASE_CONFIG.apiKey}`;

const DEMO_DATA = {
  aqi: 152.3, co2ppm: 1804, humidity: 65,
  temperature: 34.1, heatIndex: 35.2, mq135Raw: 1247,
};

function getAQIInfo(aqi) {
  if (aqi <= 50)  return { label: "Good",          color: "#00e676", bg: "rgba(0,230,118,0.12)",  risk: "low" };
  if (aqi <= 100) return { label: "Moderate",       color: "#ffea00", bg: "rgba(255,234,0,0.12)",  risk: "low" };
  if (aqi <= 150) return { label: "Unhealthy*",     color: "#ff9100", bg: "rgba(255,145,0,0.12)",  risk: "medium" };
  if (aqi <= 200) return { label: "Unhealthy",      color: "#ff3d00", bg: "rgba(255,61,0,0.12)",   risk: "high" };
  if (aqi <= 300) return { label: "Very Unhealthy", color: "#d500f9", bg: "rgba(213,0,249,0.12)",  risk: "high" };
  return           { label: "Hazardous",            color: "#b71c1c", bg: "rgba(183,28,28,0.15)",  risk: "critical" };
}

function getCO2Info(ppm) {
  if (ppm < 800)  return { label: "Fresh",    color: "#00e676" };
  if (ppm < 1200) return { label: "Moderate", color: "#ffea00" };
  if (ppm < 2000) return { label: "High",     color: "#ff9100" };
  return           { label: "Danger",         color: "#ff3d00" };
}

function RadialGauge({ value, max, color, size = 160 }) {
  const radius = size / 2 - 14;
  const circumference = Math.PI * radius;
  const pct = Math.min(value / max, 1);
  const offset = circumference * (1 - pct);
  return (
    <svg width={size} height={size / 2 + 20} style={{ overflow: "visible" }}>
      <path d={`M 14,${size / 2} A ${radius},${radius} 0 0,1 ${size - 14},${size / 2}`} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" strokeLinecap="round" />
      <path d={`M 14,${size / 2} A ${radius},${radius} 0 0,1 ${size - 14},${size / 2}`} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 1s cubic-bezier(.4,0,.2,1)", filter: `drop-shadow(0 0 6px ${color})` }} />
    </svg>
  );
}

function LiveDot({ live }) {
  return (
    <span style={{ position: "relative", display: "inline-block", width: 10, height: 10, marginRight: 6 }}>
      <span style={{ display: "block", width: 10, height: 10, borderRadius: "50%", background: live ? "#00e676" : "#ff3d00", animation: live ? "pulse 1.6s ease-in-out infinite" : "none" }} />
    </span>
  );
}

function MetricCard({ label, value, unit, sub, color, bg, icon, children }) {
  return (
    <div style={{ background: bg || "rgba(255,255,255,0.04)", border: `1px solid ${color}33`, borderRadius: 20, padding: "22px 24px", display: "flex", flexDirection: "column", gap: 6, position: "relative", overflow: "hidden", backdropFilter: "blur(12px)", transition: "transform 0.2s, box-shadow 0.2s" }}
      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = `0 12px 40px ${color}22`; }}
      onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}>
      <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: color, opacity: 0.07, filter: "blur(30px)", pointerEvents: "none" }} />
      <div style={{ fontSize: 22, marginBottom: 2 }}>{icon}</div>
      <div style={{ fontSize: 12, letterSpacing: "0.12em", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", fontFamily: "'Space Mono', monospace" }}>{label}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={{ fontSize: 42, fontWeight: 700, color, fontFamily: "'Syne', sans-serif", lineHeight: 1, textShadow: `0 0 20px ${color}88` }}>{typeof value === "number" ? value.toFixed(value >= 100 ? 0 : 1) : "--"}</span>
        <span style={{ fontSize: 14, color: "rgba(255,255,255,0.4)", fontFamily: "'Space Mono', monospace" }}>{unit}</span>
      </div>
      {sub && <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", fontFamily: "'Space Mono', monospace" }}>{sub}</div>}
      {children}
    </div>
  );
}

function Sparkline({ history, color, height = 40 }) {
  if (!history || history.length < 2) return null;
  const min = Math.min(...history);
  const max = Math.max(...history);
  const range = max - min || 1;
  const w = 200, h = height;
  const pts = history.map((v, i) => `${(i / (history.length - 1)) * w},${h - ((v - min) / range) * h}`).join(" ");
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ marginTop: 8 }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
    </svg>
  );
}

// Smart rule-based alert engine (works fully offline)
function analyzeData(data) {
  const aqi  = data.aqi || 0;
  const co2  = data.co2ppm || 0;
  const temp = data.temperature || 0;
  const hum  = data.humidity || 0;
  const hi   = data.heatIndex || 0;

  // Collect all issues
  const issues = [];
  if (aqi > 200)       issues.push({ sev: 4, text: "Air quality is very unhealthy", emoji: "☠️" });
  else if (aqi > 150)  issues.push({ sev: 3, text: "Air quality is unhealthy", emoji: "😷" });
  else if (aqi > 100)  issues.push({ sev: 2, text: "Air quality is moderate", emoji: "😐" });
  if (co2 > 2000)      issues.push({ sev: 4, text: "CO₂ levels are dangerously high", emoji: "💨" });
  else if (co2 > 1500) issues.push({ sev: 3, text: "CO₂ levels are elevated", emoji: "💨" });
  else if (co2 > 1000) issues.push({ sev: 2, text: "CO₂ levels are rising", emoji: "💨" });
  if (hi > 40)         issues.push({ sev: 4, text: "Heat index is dangerously high", emoji: "🔥" });
  else if (hi > 35)    issues.push({ sev: 3, text: "Heat index is very uncomfortable", emoji: "🌡️" });
  if (hum < 20)        issues.push({ sev: 2, text: "Air is very dry", emoji: "🏜️" });
  else if (hum > 80)   issues.push({ sev: 2, text: "Humidity is very high", emoji: "💧" });

  const maxSev = issues.length ? Math.max(...issues.map(i => i.sev)) : 0;
  const level  = maxSev >= 4 ? "critical" : maxSev === 3 ? "danger" : maxSev === 2 ? "warning" : "safe";

  // Build message & actions
  let title, message, actions, emoji;

  if (level === "safe") {
    emoji   = "✅";
    title   = "Air Quality is Good";
    message = `All readings are within healthy ranges. AQI is ${aqi.toFixed(0)}, CO₂ is ${co2} ppm, temperature is ${temp.toFixed(1)}°C with ${hum.toFixed(0)}% humidity. Your environment is safe to breathe.`;
    actions = ["Keep windows open for fresh air", "Stay hydrated", "Continue normal activities"];
  } else {
    const topIssue = issues.sort((a, b) => b.sev - a.sev)[0];
    emoji   = topIssue.emoji;
    title   = topIssue.text;
    const parts = issues.map(i => i.text).join(", ");
    message = `Detected: ${parts}. AQI is ${aqi.toFixed(0)}, CO₂ is ${co2} ppm, heat index is ${hi.toFixed(1)}°C. Take action to improve air quality.`;

    actions = [];
    if (aqi > 100)  actions.push("Open windows or turn on ventilation fan");
    if (co2 > 1000) actions.push("Ventilate the room — open doors and windows");
    if (hi > 35)    actions.push("Move to a cooler area or use a fan/AC");
    if (hum > 80)   actions.push("Use a dehumidifier or increase ventilation");
    if (hum < 20)   actions.push("Use a humidifier to add moisture to the air");
    if (aqi > 150)  actions.push("Avoid prolonged outdoor exposure");
    if (aqi > 200)  actions.push("Wear a mask if going outside");
    if (!actions.length) actions.push("Monitor the situation closely");
  }

  return { level, title, message, actions, emoji, timestamp: new Date() };
}

// Smart Alert Panel
function AIAlertPanel({ data }) {
  const [alert, setAlert] = useState(null);
  const prevAQIRef = useRef(null);

  useEffect(() => {
    if (!data?.aqi) return;
    const currentAQI = Math.round(data.aqi);
    if (prevAQIRef.current === null || Math.abs(currentAQI - prevAQIRef.current) >= 5) {
      prevAQIRef.current = currentAQI;
      setAlert(analyzeData(data));
    }
  }, [data]);

  // Force refresh manually
  const refresh = () => setAlert(analyzeData(data));

  const levelColors = {
    safe:     { color: "#00e676", bg: "rgba(0,230,118,0.08)",  border: "rgba(0,230,118,0.25)" },
    warning:  { color: "#ffea00", bg: "rgba(255,234,0,0.08)",  border: "rgba(255,234,0,0.25)" },
    danger:   { color: "#ff9100", bg: "rgba(255,145,0,0.08)",  border: "rgba(255,145,0,0.25)" },
    critical: { color: "#ff3d00", bg: "rgba(255,61,0,0.08)",   border: "rgba(255,61,0,0.25)" },
  };
  const colors = levelColors[alert?.level] || levelColors.safe;

  return (
    <div style={{ background: alert ? colors.bg : "rgba(255,255,255,0.03)", border: `1px solid ${alert ? colors.border : "rgba(255,255,255,0.07)"}`, borderRadius: 20, padding: "24px", marginBottom: 20, transition: "all 0.5s ease" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ fontSize: 20 }}>🤖</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.9)", fontFamily: "'Syne', sans-serif", letterSpacing: "0.05em" }}>SMART ALERT ENGINE</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'Space Mono', monospace" }}>
              {alert ? `Updated: ${alert.timestamp.toLocaleTimeString()}` : "Waiting for data..."}
            </div>
          </div>
        </div>
        <button onClick={refresh}
          style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 999, padding: "6px 16px", color: "rgba(255,255,255,0.7)", fontSize: 11, fontFamily: "'Space Mono', monospace", cursor: "pointer", letterSpacing: "0.08em" }}
          onMouseEnter={e => e.target.style.background = "rgba(255,255,255,0.12)"}
          onMouseLeave={e => e.target.style.background = "rgba(255,255,255,0.06)"}>
          ↻ REFRESH
        </button>
      </div>

      {alert && (
        <div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 16 }}>
            <div style={{ fontSize: 32, lineHeight: 1 }}>{alert.emoji}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: colors.color, fontFamily: "'Syne', sans-serif", marginBottom: 6, textShadow: `0 0 20px ${colors.color}66` }}>{alert.title}</div>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.65)", lineHeight: 1.7, fontFamily: "'Space Mono', monospace" }}>{alert.message}</div>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, letterSpacing: "0.12em", color: "rgba(255,255,255,0.3)", marginBottom: 10, textTransform: "uppercase", fontFamily: "'Space Mono', monospace" }}>Recommended Actions</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {alert.actions.map((action, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div style={{ width: 20, height: 20, borderRadius: "50%", background: colors.color + "22", border: `1px solid ${colors.color}44`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: colors.color, fontWeight: 700, flexShrink: 0 }}>{i + 1}</div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", fontFamily: "'Space Mono', monospace" }}>{action}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AirWatchPro() {
  const [data, setData] = useState(DEMO_DATA);
  const [isLive, setIsLive] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState({ aqi: [], temperature: [], humidity: [], co2ppm: [] });
  const intervalRef = useRef(null);

  const fetchData = async () => {
    try {
      const res = await fetch(FIREBASE_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (!json) throw new Error("No data in Firebase yet");
      setData(json);
      setIsLive(true);
      setError(null);
      setLastUpdate(new Date());
      setHistory(prev => {
        const push = (arr, val) => [...arr.slice(-29), val];
        return { aqi: push(prev.aqi, json.aqi), temperature: push(prev.temperature, json.temperature), humidity: push(prev.humidity, json.humidity), co2ppm: push(prev.co2ppm, json.co2ppm) };
      });
    } catch (e) {
      setIsLive(false);
      setError(e.message);
    }
  };

  useEffect(() => {
    fetchData();
    intervalRef.current = setInterval(fetchData, 5000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const aqiInfo = getAQIInfo(data.aqi || 0);
  const co2Info = getCO2Info(data.co2ppm || 0);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Space+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080c14; }
        @keyframes pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(0,230,118,0.6); } 50% { box-shadow: 0 0 0 8px rgba(0,230,118,0); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes loadBar { 0% { width: 0%; margin-left: 0; } 50% { width: 60%; margin-left: 20%; } 100% { width: 0%; margin-left: 100%; } }
        .card { animation: fadeUp 0.5s ease both; }
        .card:nth-child(1){animation-delay:0.05s} .card:nth-child(2){animation-delay:0.10s} .card:nth-child(3){animation-delay:0.15s} .card:nth-child(4){animation-delay:0.20s}
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-track{background:#0d1220} ::-webkit-scrollbar-thumb{background:#1e2d50;border-radius:4px}
      `}</style>

      <div style={{ minHeight: "100vh", background: "radial-gradient(ellipse 80% 60% at 50% -10%, #0d2240 0%, #080c14 70%)", fontFamily: "'Space Mono', monospace", color: "#fff", padding: "32px 24px 60px", maxWidth: 960, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ marginBottom: 36, animation: "fadeUp 0.4s ease" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h1 style={{ fontFamily: "'Syne', sans-serif", fontSize: "clamp(28px, 5vw, 44px)", fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1, background: "linear-gradient(135deg, #60a5fa, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>INDOOR AIR QUALITY MONITORING</h1>
              <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", marginTop: 4, letterSpacing: "0.1em" }}>ESP32 · MQ135 · DHT11 · FIREBASE · AI ALERTS</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
              <div style={{ display: "flex", alignItems: "center", background: isLive ? "rgba(0,230,118,0.1)" : "rgba(255,61,0,0.1)", border: `1px solid ${isLive ? "#00e67644" : "#ff3d0044"}`, borderRadius: 999, padding: "6px 14px", fontSize: 12, fontWeight: 700, letterSpacing: "0.1em" }}>
                <LiveDot live={isLive} />
                {isLive ? "FIREBASE LIVE" : "DEMO MODE"}
              </div>
              {lastUpdate && <span style={{ fontSize: 10, color: "rgba(255,255,255,0.25)" }}>Updated {lastUpdate.toLocaleTimeString()}</span>}
            </div>
          </div>
          {error && <div style={{ marginTop: 14, padding: "10px 16px", borderRadius: 10, background: "rgba(255,61,0,0.08)", border: "1px solid rgba(255,61,0,0.2)", fontSize: 12, color: "#ff7043" }}>⚠ Firebase: {error} — showing demo data.</div>}
        </div>

        {/* AI Alert Panel */}
        <AIAlertPanel data={data} isLive={isLive} />

        {/* AQI Hero */}
        <div className="card" style={{ background: aqiInfo.bg, border: `1px solid ${aqiInfo.color}44`, borderRadius: 24, padding: "28px 32px", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 20, backdropFilter: "blur(16px)" }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: "0.15em", color: "rgba(255,255,255,0.4)", marginBottom: 8, textTransform: "uppercase" }}>Air Quality Index</div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: "clamp(56px,10vw,88px)", fontWeight: 800, color: aqiInfo.color, lineHeight: 1, textShadow: `0 0 40px ${aqiInfo.color}66` }}>{data.aqi ? data.aqi.toFixed(0) : "--"}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: aqiInfo.color, marginTop: 4 }}>{aqiInfo.label}</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 8 }}>MQ135 Raw: {data.mq135Raw || "--"}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <RadialGauge value={data.aqi || 0} max={300} color={aqiInfo.color} size={180} />
            <div style={{ marginTop: -8, fontSize: 11, color: "rgba(255,255,255,0.3)" }}>0 — 300</div>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 20 }}>
          <div className="card"><MetricCard label="Temperature" value={data.temperature} unit="°C" icon="🌡️" color="#f97316" bg="rgba(249,115,22,0.06)"><Sparkline history={history.temperature} color="#f97316" /></MetricCard></div>
          <div className="card"><MetricCard label="Heat Index" value={data.heatIndex} unit="°C" icon="🔥" color="#ef4444" bg="rgba(239,68,68,0.06)" sub="Feels like" /></div>
          <div className="card"><MetricCard label="Humidity" value={data.humidity} unit="%" icon="💧" color="#38bdf8" bg="rgba(56,189,248,0.06)"><Sparkline history={history.humidity} color="#38bdf8" /></MetricCard></div>
          <div className="card"><MetricCard label="CO₂ Level" value={data.co2ppm} unit="ppm" icon="💨" color={co2Info.color} bg="rgba(0,0,0,0.1)" sub={co2Info.label}><Sparkline history={history.co2ppm} color={co2Info.color} /></MetricCard></div>
        </div>

        {/* AQI Scale */}
        <div className="card" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 20, padding: "20px 24px" }}>
          <div style={{ fontSize: 11, letterSpacing: "0.12em", color: "rgba(255,255,255,0.35)", marginBottom: 14, textTransform: "uppercase" }}>AQI Scale</div>
          <div style={{ display: "flex", borderRadius: 8, overflow: "hidden" }}>
            {[{label:"Good",range:"0–50",color:"#00e676"},{label:"Moderate",range:"51–100",color:"#ffea00"},{label:"USG*",range:"101–150",color:"#ff9100"},{label:"Unhealthy",range:"151–200",color:"#ff3d00"},{label:"Very",range:"201–300",color:"#d500f9"},{label:"Hazardous",range:"300+",color:"#b71c1c"}].map((s,i) => (
              <div key={i} style={{ flex: 1, background: s.color+"22", borderTop: `3px solid ${s.color}`, padding: "8px 4px", textAlign: "center", opacity: getAQIInfo(data.aqi||0).color===s.color?1:0.45, transition:"opacity 0.3s" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: s.color }}>{s.label}</div>
                <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>{s.range}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 28, textAlign: "center", fontSize: 11, color: "rgba(255,255,255,0.18)", letterSpacing: "0.08em" }}>
          INDOOR AIR QUALITY MONITOR · AI POWERED · ESP32 + MQ135 + DHT11
        </div>
      </div>
    </>
  );
}