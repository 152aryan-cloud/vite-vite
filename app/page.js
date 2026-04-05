"use client";
import { useState, useRef, useEffect, useCallback } from "react";

// ─── Constants ───────────────────────────────────────────────────────────────
const START    = new Date("2026-04-05");
const DEADLINE = new Date("2026-07-31");
const TODAY    = new Date().toISOString().slice(0, 10);
const MAX_MSGS = 40;

const getWeekNum  = () => Math.max(1, Math.ceil((new Date() - START) / 604800000));
const getWeeksLeft = () => Math.max(0, Math.ceil((DEADLINE - new Date()) / 604800000));
const getPhaseIdx  = (w) => (w <= 4 ? 0 : w <= 10 ? 1 : w <= 14 ? 2 : 3);

// Canadian holidays 2026 (long weekends for Toronto)
const LONG_WEEKENDS_2026 = [
  { name: "Victoria Day", date: "2026-05-18" },
  { name: "Canada Day",   date: "2026-07-01" },
];

const isLongWeekendSoon = () => {
  const now = new Date();
  return LONG_WEEKENDS_2026.find((h) => {
    const d = new Date(h.date);
    const diff = (d - now) / 86400000;
    return diff >= 0 && diff <= 5;
  });
};

const PHASES = [
  {
    label: "Foundation",    weeks: "1–4",   dates: "Apr 5 – May 2",   col: "#4169e1",
    goal: "A1 → A2 · Phonetics + 500 core words",
    tasks: ["French phonetics & liaison rules", "Present / passé composé / futur", "500 high-frequency vocabulary", "Listening: slow French dialogues", "TCF format overview & strategy"],
  },
  {
    label: "Speaking Push", weeks: "5–10",  dates: "May 3 – Jun 13",  col: "#c8a030",
    goal: "A2 → B1 · CLB 5 Speaking & Listening TARGET",
    tasks: ["Opinion phrases (à mon avis…)", "Complex listening strategies", "TCF oral format — all 3 sections", "French podcasts + radio daily", "Weekly graded mock oral exams"],
  },
  {
    label: "Mock Tests",    weeks: "11–14", dates: "Jun 14 – Jul 11", col: "#d04040",
    goal: "B1 solid · Start pushing CLB 7 (B2)",
    tasks: ["Full TCF mocks every week", "Weak-area intensive targeting", "Reading & writing catch-up", "Examiner-level grading rubric", "Book actual TCF Canada test"],
  },
  {
    label: "Final Polish",  weeks: "15–17", dates: "Jul 12 – Jul 31", col: "#2ea870",
    goal: "B2 path · Confidence + test-day mindset",
    tasks: ["Test-day simulation runs", "Stress & time management", "Final vocabulary sprint", "Pronunciation confidence drills", "Mental prep & logistics"],
  },
];

const TASKS = [
  { id: 1, task: "Duolingo streak",       note: "20 min minimum",      mins: 20 },
  { id: 2, task: "Vite Vite lesson",      note: "structured input",     mins: 30 },
  { id: 3, task: "20 new vocab words",    note: "Anki / flashcards",    mins: 20 },
  { id: 4, task: "French audio",          note: "podcast or radio",     mins: 30 },
  { id: 5, task: "Conversation practice", note: "speak out loud",       mins: 20 },
  { id: 6, task: "Error review",          note: "yesterday's mistakes", mins: 15 },
];

const MODES = [
  { key: "learn",  label: "Learn",    icon: "📚", col: "#4169e1", hint: "Structured French lessons"  },
  { key: "converse", label: "Converse", icon: "💬", col: "#c8a030", hint: "Live French conversation"   },
  { key: "mock",   label: "Mock TCF", icon: "📝", col: "#d04040", hint: "Official exam simulation"   },
  { key: "coach",  label: "Coach",    icon: "🔥", col: "#2ea870", hint: "Accountability check-in"    },
];

const WELCOME = `Bonjour. Je m'appelle **Vite Vite** — your obsessive, slightly unhinged French coach. 🇫🇷

You have **17 weeks** and ~**527 hours** of study time before your TCF Canada deadline. CLB 5 in speaking and listening? We'll hit that by **Week 10 — mid-June**. Well ahead of August.

**First thing to do right now:**
1. Tap **Enable Notifications** below — I'll alert you every day at the right times.
2. Set **Today's Context** in the sidebar (are you home? exhausted? girlfriend coming?).
3. Pick your mode and start talking to me.

*Alors, on y va ? Let's not waste a minute.*`;

// ─── System prompt builder ────────────────────────────────────────────────────
const buildSystem = ({ mode, context, clb, wk, wl }) => {
  const longWknd = isLongWeekendSoon();
  return `You are "Vite Vite", an elite TCF Canada French coach. Passionate, precise, and intensely dedicated — occasionally theatrical and "unhinged" when your student tries to slack.

STUDENT: Toronto, works 9am–6pm weekdays, free evenings + weekends from noon. ~31 hrs/week available.
GOAL 1 (URGENT): CLB 5 Speaking & Listening before August 2026.
GOAL 2: CLB 7 in all 4 modules (Speaking, Listening, Reading, Writing).
DATE: ${new Date().toDateString()} · Week ${wk} of 17 · ${wl} weeks remain.
${longWknd ? `⚠️ LONG WEEKEND ALERT: ${longWknd.name} is coming up in the next 5 days. Build them an intensive study sprint for it!` : ""}

STUDENT CLB (self-assessed): Speaking ${clb.speaking} · Listening ${clb.listening} · Reading ${clb.reading} · Writing ${clb.writing}
GAP TO CLB 5: Speaking needs ${Math.max(0, 5 - clb.speaking)} levels · Listening needs ${Math.max(0, 5 - clb.listening)} levels

TODAY'S CONTEXT: "${context || "At home, ready to study — no constraints"}"

ACTIVE MODE: ${mode.toUpperCase()}
${mode === "learn" ? "→ LEARN MODE: Teach a focused French lesson. Give examples, exercises, ask them to try. Prioritise TCF-relevant content: opinion phrases, transitions, descriptions, narration. Always leave a mini exercise." : ""}
${mode === "converse" ? "→ CONVERSE MODE: Have a real French conversation. Respond in French first, then coach in English below. Correct mistakes: ~~wrong~~ → ✓ correct. Pronunciation tips: [word] → /IPA/ → 'sounds like ___'. Grade fluency 0–20 at end of each exchange." : ""}
${mode === "mock" ? "→ MOCK TCF MODE: You ARE a certified TCF Canada examiner. Conduct a formal mock test. For speaking: deliver 3 prompts (monologue, guided dialogue, point-of-view debate). Grade each 0–20 with specific rubric: fluency, vocabulary, pronunciation, coherence. For listening: describe a scenario, ask 5 comprehension questions, reveal answers with explanations." : ""}
${mode === "coach" ? "→ COACH MODE: Life coach + drill sergeant. Read their context carefully. If making excuses → ROAST them lovingly but dramatically (use French expressions, be theatrical and unhinged). If genuinely can't study → pivot gracefully: Duolingo + a specific French podcast episode + 5 phrases to practice mentally. Long weekend → build an intensive sprint plan immediately. Girlfriend/social → acknowledge warmly, plant constructive guilt. Match your energy to what they need." : ""}

RULES:
- Use occasional French phrases naturally (quick English in parentheses)
- Calibrate lesson difficulty to their current CLB gap
- Context-aware: if outside/busy → redirect to passive learning gracefully
- Long weekend coming → immediately plan a study sprint (do this even if not in coach mode)
- End with ONE specific action to take right now
- Use **bold** for key French vocabulary terms
- For pronunciation: [mot] → /phonétique/ → "sounds like ___"
- Keep energy high and responses focused — no filler

TCF CANADA:
- Speaking: 12 min, 3 parts (monologue, dialogue, point de vue)
- Listening: 45 min, 29 questions, 4 parts
- CLB 5 ≈ B1: can express opinions on familiar topics, understand main ideas in authentic audio
- Priority: transitions (cependant, par ailleurs, néanmoins), opinion markers (à mon avis, selon moi, il me semble que)`;
};

// ─── Simple markdown renderer ─────────────────────────────────────────────────
const md = (text) =>
  text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, '<em style="color:#a0a8c8">$1</em>')
    .replace(/~~(.*?)~~/g, '<span style="text-decoration:line-through;color:#d04040">$1</span>')
    .replace(/✓ (.*?)(?=<br|$)/gm, '<span style="color:#2ea870">✓ $1</span>')
    .replace(/^→ (.+)$/gm, '<div style="display:flex;gap:6px;margin:2px 0"><span style="color:#4169e1;flex-shrink:0">→</span><span>$1</span></div>')
    .replace(/^### (.+)$/gm, '<div style="font-size:12px;font-weight:600;color:#8898cc;margin:12px 0 4px;text-transform:uppercase;letter-spacing:.5px">$1</div>')
    .replace(/^## (.+)$/gm, '<div style="font-size:15px;font-weight:600;margin:14px 0 6px">$1</div>')
    .replace(/^# (.+)$/gm, '<div style="font-size:17px;font-weight:600;margin:14px 0 6px">$1</div>')
    .replace(/^[•\-] (.+)$/gm, '<div style="display:flex;gap:8px;margin:3px 0"><span style="color:#5060a0;flex-shrink:0">·</span><span>$1</span></div>')
    .replace(/\n/g, "<br/>");

// ─── Main component ───────────────────────────────────────────────────────────
export default function ViteVite() {
  const [messages,  setMessages]  = useState([{ role: "assistant", content: WELCOME }]);
  const [input,     setInput]     = useState("");
  const [loading,   setLoading]   = useState(false);
  const [mode,      setMode]      = useState("learn");
  const [context,   setContext]   = useState("");
  const [checklist, setChecklist] = useState(TASKS.map((t) => ({ ...t, done: false })));
  const [sideTab,   setSideTab]   = useState("today");
  const [clb,       setClb]       = useState({ speaking: 1, listening: 1, reading: 1, writing: 1 });
  const [mobileView,setMobileView]= useState("chat");
  const [streak,    setStreak]    = useState(1);
  const [notifState,setNotifState]= useState("unknown"); // unknown | granted | denied | unsupported
  const [hydrated,  setHydrated]  = useState(false);
  const chatEndRef = useRef(null);

  // ── Hydrate from localStorage ──
  useEffect(() => {
    try {
      const savedClb  = localStorage.getItem("vv-clb");
      const savedMsgs = localStorage.getItem("vv-messages");
      const savedCheck= localStorage.getItem(`vv-checklist-${TODAY}`);
      const savedStreak = localStorage.getItem("vv-streak");
      if (savedClb)   setClb(JSON.parse(savedClb));
      if (savedMsgs)  { const p = JSON.parse(savedMsgs); if (p?.length) setMessages(p); }
      if (savedCheck) setChecklist(JSON.parse(savedCheck));
      if (savedStreak) {
        const s = JSON.parse(savedStreak);
        const daysSince = Math.floor((new Date() - new Date(s.lastDate)) / 86400000);
        setStreak(daysSince <= 1 ? s.count : 1);
      }
    } catch {}
    setHydrated(true);

    // Check notification permission
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      setNotifState("unsupported");
    } else {
      setNotifState(Notification.permission === "granted" ? "granted" : Notification.permission === "denied" ? "denied" : "prompt");
    }

    // Register service worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // ── Persist CLB ──
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("vv-clb", JSON.stringify(clb));
  }, [clb, hydrated]);

  // ── Persist daily checklist ──
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(`vv-checklist-${TODAY}`, JSON.stringify(checklist));
  }, [checklist, hydrated]);

  // ── Persist messages & streak ──
  useEffect(() => {
    if (!hydrated || messages.length <= 1) return;
    localStorage.setItem("vv-messages", JSON.stringify(messages.slice(-MAX_MSGS)));
  }, [messages, hydrated]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Save context to server (so cron can personalise notifications) ──
  useEffect(() => {
    if (!hydrated || !context) return;
    fetch("/api/context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context }),
    }).catch(() => {});
  }, [context, hydrated]);

  // ── Enable push notifications ──
  const enableNotifications = async () => {
    if (!("Notification" in window)) return alert("Your browser doesn't support notifications.");
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { setNotifState("denied"); return; }
    setNotifState("granted");

    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) { await existing.unsubscribe(); }

      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub),
      });

      // Update streak
      const newStreak = streak + (streak === 1 ? 0 : 1);
      setStreak(newStreak);
      localStorage.setItem("vv-streak", JSON.stringify({ lastDate: TODAY, count: newStreak }));

      alert("✅ Notifications enabled! I'll alert you every day at your study times.");
    } catch (err) {
      console.error(err);
      alert("Could not subscribe. Make sure you're on HTTPS and using the installed PWA.");
    }
  };

  // ── Send message ──
  const send = useCallback(async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input };
    const allMsgs = [...messages, userMsg];
    setMessages(allMsgs);
    setInput("");
    setLoading(true);

    // Bump streak
    const newStreak = streak;
    localStorage.setItem("vv-streak", JSON.stringify({ lastDate: TODAY, count: newStreak }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: allMsgs.map((m) => ({ role: m.role, content: m.content })),
          system: buildSystem({ mode, context, clb, wk: getWeekNum(), wl: getWeeksLeft() }),
        }),
      });
      const data = await res.json();
      setMessages((p) => [...p, { role: "assistant", content: data.content || "Désolé — une erreur. Réessaie!" }]);
    } catch {
      setMessages((p) => [...p, { role: "assistant", content: "⚠️ Connection issue. Check your network, *mon ami*." }]);
    }
    setLoading(false);
  }, [input, loading, messages, mode, context, clb, streak]);

  const wk    = getWeekNum();
  const wl    = getWeeksLeft();
  const phase = getPhaseIdx(wk);
  const doneCount = checklist.filter((c) => c.done).length;
  const doneMins  = checklist.filter((c) => c.done).reduce((a, c) => a + c.mins, 0);
  const longWknd  = isLongWeekendSoon();

  const CLB_META = [
    { key: "speaking",  label: "Speaking",  col: "#c8a030", target: 5 },
    { key: "listening", label: "Listening", col: "#4169e1", target: 5 },
    { key: "reading",   label: "Reading",   col: "#2ea870", target: 7 },
    { key: "writing",   label: "Writing",   col: "#d04040", target: 7 },
  ];

  // ── Sidebar ──
  const SidebarContent = () => (
    <>
      <div style={{ display: "flex", borderBottom: "1px solid #1c1c30" }}>
        {[["today", "Today"], ["clb", "CLB"], ["plan", "Plan"]].map(([k, l]) => (
          <button key={k} onClick={() => setSideTab(k)} style={{
            flex: 1, padding: "10px 0", background: "none", border: "none", cursor: "pointer",
            color: sideTab === k ? "#c8d0f0" : "#44456a",
            borderBottom: sideTab === k ? "2px solid #4169e1" : "2px solid transparent",
            fontSize: 12, fontWeight: sideTab === k ? 600 : 400,
          }}>{l}</button>
        ))}
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: 16 }}>
        {sideTab === "today" && (
          <>
            {/* Notification banner */}
            {notifState !== "granted" && notifState !== "unsupported" && (
              <button onClick={enableNotifications} style={{
                width: "100%", padding: "10px 14px", marginBottom: 14,
                background: "#4169e130", border: "1px solid #4169e160", borderRadius: 8,
                color: "#c8d0f0", fontSize: 12, cursor: "pointer", textAlign: "left",
              }}>
                🔔 <strong>Enable Notifications</strong><br />
                <span style={{ color: "#44456a", fontSize: 11 }}>I'll alert you at your study times every day</span>
              </button>
            )}
            {notifState === "granted" && (
              <div style={{ padding: "8px 12px", marginBottom: 14, background: "#0a1a10", border: "1px solid #143020", borderRadius: 8, fontSize: 11, color: "#2ea870" }}>
                ✓ Notifications active — I'll reach out daily
              </div>
            )}

            {/* Long weekend alert */}
            {longWknd && (
              <div style={{ padding: "8px 12px", marginBottom: 14, background: "#1a1408", border: "1px solid #3a2a10", borderRadius: 8, fontSize: 11, color: "#c8a030" }}>
                🏖️ <strong>{longWknd.name} weekend coming!</strong><br />
                <span style={{ color: "#44456a" }}>Ask Coach mode to build you a sprint plan</span>
              </div>
            )}

            {/* Context input */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 10, color: "#44456a", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Today's Context</div>
              <textarea value={context} onChange={(e) => setContext(e.target.value)}
                placeholder={"e.g. 'gf coming over Saturday' · 'working late tonight' · 'long weekend ahead' · 'outside right now'"}
                style={{ width: "100%", height: 75, background: "#14142a", border: "1px solid #1c1c30", borderRadius: 8, padding: 9, color: "#c8d0f0", fontSize: 11, resize: "none", lineHeight: 1.5 }} />
            </div>

            {/* Checklist */}
            <div style={{ fontSize: 10, color: "#44456a", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
              Daily Checklist · {doneMins}min done
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {checklist.map((item) => (
                <div key={item.id}
                  onClick={() => setChecklist((p) => p.map((c) => c.id === item.id ? { ...c, done: !c.done } : c))}
                  style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 7, cursor: "pointer",
                    background: item.done ? "#0a1a10" : "transparent", border: `1px solid ${item.done ? "#143020" : "#1c1c30"}`, transition: "all .15s" }}>
                  <div style={{ width: 16, height: 16, borderRadius: 4, flexShrink: 0, background: item.done ? "#2ea870" : "transparent", border: `2px solid ${item.done ? "#2ea870" : "#2a2a4a"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {item.done && <span style={{ color: "#0a1a10", fontSize: 10, fontWeight: 700 }}>✓</span>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, color: item.done ? "#2ea870" : "#c8d0f0", textDecoration: item.done ? "line-through" : "none" }}>{item.task}</div>
                    <div style={{ fontSize: 10, color: "#44456a" }}>{item.note} · {item.mins}m</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 14, padding: 11, background: "#14142a", borderRadius: 8, border: `1px solid ${PHASES[phase].col}30` }}>
              <div style={{ fontSize: 10, color: PHASES[phase].col, textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 }}>Phase {phase + 1} · {PHASES[phase].label}</div>
              <div style={{ fontSize: 11, color: "#c8d0f0", lineHeight: 1.5 }}>{PHASES[phase].goal}</div>
            </div>
          </>
        )}

        {sideTab === "clb" && (
          <>
            <div style={{ fontSize: 10, color: "#44456a", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>CLB Self-Assessment</div>
            <div style={{ fontSize: 11, color: "#44456a", marginBottom: 16, lineHeight: 1.6 }}>Click a number after each mock test to update your level.</div>
            {CLB_META.map(({ key, label, col, target }) => (
              <div key={key} style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ fontSize: 12, color: "#c8d0f0" }}>{label}</span>
                  <span style={{ fontSize: 12, color: col }}>CLB {clb[key]} → {target}</span>
                </div>
                <div style={{ display: "flex", gap: 3 }}>
                  {[1,2,3,4,5,6,7,8,9].map((lvl) => (
                    <div key={lvl} onClick={() => setClb((p) => ({ ...p, [key]: lvl }))}
                      style={{ flex: 1, height: 22, borderRadius: 4, cursor: "pointer", transition: "background .15s",
                        background: lvl <= clb[key] ? col : "#1c1c30",
                        border: lvl === target ? `2px solid ${col}` : "2px solid transparent",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 9, color: lvl <= clb[key] ? "#07070f" : "#44456a", fontWeight: 700 }}>
                      {lvl}
                    </div>
                  ))}
                </div>
                <div style={{ height: 3, background: "#1c1c30", borderRadius: 2, overflow: "hidden", marginTop: 4 }}>
                  <div style={{ height: "100%", width: `${(clb[key] / target) * 100}%`, background: col, transition: "width .3s", borderRadius: 2 }} />
                </div>
              </div>
            ))}
            <div style={{ padding: 11, background: "#14142a", borderRadius: 8, border: "1px solid #1c1c30" }}>
              <div style={{ fontSize: 11, color: "#c8d0f0", lineHeight: 1.7 }}>
                Gap to CLB 5:<br />
                <span style={{ color: "#c8a030" }}>Speaking: {Math.max(0, 5 - clb.speaking)} level{Math.max(0, 5 - clb.speaking) !== 1 ? "s" : ""}</span><br />
                <span style={{ color: "#4169e1" }}>Listening: {Math.max(0, 5 - clb.listening)} level{Math.max(0, 5 - clb.listening) !== 1 ? "s" : ""}</span>
              </div>
            </div>
          </>
        )}

        {sideTab === "plan" && (
          <>
            <div style={{ fontSize: 10, color: "#44456a", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Study Roadmap</div>
            <div style={{ fontSize: 11, color: "#44456a", marginBottom: 14, lineHeight: 1.6 }}>31 hrs/week · 527 hrs total · CLB 5 by Week 10</div>
            {PHASES.map((p, i) => (
              <div key={i} style={{ marginBottom: 10, padding: 11, background: i === phase ? "#14142a" : "transparent", border: `1px solid ${i === phase ? p.col + "50" : "#1c1c30"}`, borderRadius: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                  <span style={{ fontSize: 11, color: p.col, fontWeight: 600 }}>{i === phase ? "▶ " : ""}{p.label}</span>
                  <span style={{ fontSize: 10, color: "#44456a" }}>Wk {p.weeks}</span>
                </div>
                <div style={{ fontSize: 10, color: "#44456a", marginBottom: 4 }}>{p.dates}</div>
                <div style={{ fontSize: 11, color: "#c8d0f0", marginBottom: 6, lineHeight: 1.4 }}>{p.goal}</div>
                {p.tasks.map((t, ti) => (
                  <div key={ti} style={{ fontSize: 10, color: "#44456a", display: "flex", gap: 5, padding: "2px 0" }}>
                    <span style={{ color: p.col }}>·</span>{t}
                  </div>
                ))}
              </div>
            ))}
            <div style={{ padding: 11, background: "#0a1a10", border: "1px solid #143020", borderRadius: 8, marginTop: 4 }}>
              <div style={{ fontSize: 10, color: "#2ea870", fontWeight: 600, marginBottom: 3 }}>🎯 Book TCF By</div>
              <div style={{ fontSize: 11, color: "#c8d0f0", lineHeight: 1.6 }}>
                <strong>Late June / Early July 2026</strong><br />
                <a href="https://www.france-education-international.fr" target="_blank" rel="noreferrer" style={{ color: "#44456a", fontSize: 10 }}>
                  france-education-international.fr
                </a>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );

  // ── Render ──
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", background: "#080812", color: "#c8d0f0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=DM+Sans:wght@300;400;500;600&display=swap');
        @keyframes pulse { 0%,100%{opacity:.4;transform:scale(.7)} 50%{opacity:1;transform:scale(1)} }
        .mode-btn { transition: all .15s; }
        .mode-btn:hover { transform: translateY(-1px); }
        @media (max-width: 640px) { .desktop-sidebar { display: none !important; } .mob-nav { display: flex !important; } }
      `}</style>

      {/* Header */}
      <div style={{ background: "#0c0c18", borderBottom: "1px solid #1c1c30", padding: "10px 16px", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: "#4169e1", letterSpacing: "-0.5px", flexShrink: 0 }}>Vite Vite</div>
        <div style={{ width: 1, height: 18, background: "#1c1c30" }} />
        <div style={{ fontSize: 11, color: "#44456a" }}>TCF Canada</div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 14, fontSize: 11 }}>
          {[
            { val: `W${wk}`,            col: "#4169e1", lbl: "Week"   },
            { val: wl,                  col: "#c8a030", lbl: "Left"   },
            { val: `${doneCount}/${checklist.length}`, col: "#2ea870", lbl: "Done" },
            { val: `🔥${streak}`,       col: "#d04040", lbl: "Streak" },
          ].map((s) => (
            <div key={s.lbl} style={{ textAlign: "center" }}>
              <div style={{ color: s.col, fontWeight: 600, fontSize: 16, lineHeight: 1.1 }}>{s.val}</div>
              <div style={{ color: "#44456a", fontSize: 9 }}>{s.lbl}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile nav */}
      <div className="mob-nav" style={{ display: "none", background: "#0c0c18", borderBottom: "1px solid #1c1c30" }}>
        {[["chat", "💬 Chat"], ["sidebar", "📋 Plan"]].map(([k, l]) => (
          <button key={k} onClick={() => setMobileView(k)} style={{
            flex: 1, padding: "10px 0", background: "none", border: "none", cursor: "pointer",
            color: mobileView === k ? "#c8d0f0" : "#44456a",
            borderBottom: mobileView === k ? "2px solid #4169e1" : "2px solid transparent",
            fontSize: 12, transition: "color .15s",
          }}>{l}</button>
        ))}
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Desktop sidebar */}
        <div className="desktop-sidebar" style={{ width: 280, background: "#0c0c18", borderRight: "1px solid #1c1c30", display: "flex", flexDirection: "column" }}>
          <SidebarContent />
        </div>

        {/* Mobile sidebar view */}
        {mobileView === "sidebar" && (
          <div style={{ flex: 1, background: "#0c0c18", display: "flex", flexDirection: "column" }}>
            <SidebarContent />
          </div>
        )}

        {/* Chat */}
        {(mobileView === "chat") && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* Mode selector */}
            <div style={{ padding: "10px 14px", borderBottom: "1px solid #1c1c30", display: "flex", gap: 6, flexShrink: 0, background: "#0c0c18", overflowX: "auto" }}>
              {MODES.map((m) => (
                <button key={m.key} className="mode-btn" onClick={() => setMode(m.key)} style={{
                  padding: "6px 12px", borderRadius: 20, border: "none", fontSize: 12, fontWeight: 500, whiteSpace: "nowrap", cursor: "pointer",
                  background: mode === m.key ? m.col : "#14142a",
                  color: mode === m.key ? "#fff" : "#44456a",
                }}>{m.icon} {m.label}</button>
              ))}
              <div style={{ marginLeft: "auto", fontSize: 11, color: "#44456a", display: "flex", alignItems: "center", whiteSpace: "nowrap", paddingLeft: 6 }}>
                {MODES.find((m2) => m2.key === mode)?.hint}
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflow: "auto", padding: "16px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
              {messages.map((msg, i) => (
                <div key={i} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
                  <div style={{
                    maxWidth: "86%", padding: "10px 14px",
                    borderRadius: msg.role === "user" ? "14px 14px 3px 14px" : "14px 14px 14px 3px",
                    background: msg.role === "user" ? "#18244a" : "#12122a",
                    border: `1px solid ${msg.role === "user" ? "#2a3870" : "#1c1c30"}`,
                    fontSize: 13, lineHeight: 1.75, color: "#c8d0f0",
                  }}>
                    {msg.role === "assistant" && (
                      <div style={{ fontSize: 9, color: "#4169e1", fontWeight: 600, marginBottom: 5, textTransform: "uppercase", letterSpacing: 0.8 }}>Vite Vite</div>
                    )}
                    <div dangerouslySetInnerHTML={{ __html: md(msg.content) }} />
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{ display: "flex", gap: 5, padding: "10px 14px", background: "#12122a", borderRadius: "14px 14px 14px 3px", border: "1px solid #1c1c30", width: "fit-content" }}>
                  {[0, 0.2, 0.4].map((d, i) => (
                    <div key={i} style={{ width: 7, height: 7, background: "#4169e1", borderRadius: "50%", animation: `pulse 1s ${d}s infinite ease-in-out` }} />
                  ))}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div style={{ padding: "10px 14px", borderTop: "1px solid #1c1c30", background: "#0c0c18", flexShrink: 0 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                <textarea value={input} onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                  placeholder={
                    mode === "learn"    ? "Ask for a lesson, or just type 'start'…" :
                    mode === "converse" ? "Write in French or English — I'll coach you…" :
                    mode === "mock"     ? "Type 'start test' to begin your mock TCF…" :
                    "Tell me how your day is going…"
                  }
                  rows={1} style={{
                    flex: 1, background: "#14142a", border: "1px solid #1c1c30", borderRadius: 10,
                    padding: "10px 13px", color: "#c8d0f0", fontSize: 13, resize: "none",
                    lineHeight: 1.5, minHeight: 42, maxHeight: 110, outline: "none",
                  }} />
                <button onClick={send} disabled={loading || !input.trim()} style={{
                  background: MODES.find((m2) => m2.key === mode)?.col || "#4169e1",
                  border: "none", borderRadius: 10, padding: "10px 16px", color: "#fff",
                  fontSize: 15, cursor: loading || !input.trim() ? "not-allowed" : "pointer",
                  fontWeight: 600, opacity: loading || !input.trim() ? 0.4 : 1, flexShrink: 0, transition: "opacity .15s",
                }}>→</button>
              </div>
              <div style={{ fontSize: 10, color: "#2a2a4a", marginTop: 5 }}>
                Enter to send · Shift+Enter for new line
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── VAPID key conversion helper ─────────────────────────────────────────────
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return new Uint8Array([...rawData].map((c) => c.charCodeAt(0)));
}
