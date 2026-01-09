import React, { useEffect, useMemo, useRef, useState } from "react";

/**
 * Family Homework Assistant — Interactive Prototype (React single-file)
 * - Child mode: Today -> Task Focus (visual timer) -> Done
 * - Parent mode: Week -> Details/Time -> Weekly recap
 * This is intentionally "prototype-UX": minimal, very visual, not a full product.
 */

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const initialWeekPlan = {
  Lun: [
    { id: "m1", label: "Maths - Ex. 3", estMin: 15, status: "todo" },
    { id: "f1", label: "Français - Lecture", estMin: 10, status: "todo" },
    { id: "h1", label: "Histoire - Résumé", estMin: 15, status: "todo" },
  ],
  Mar: [
    { id: "a1", label: "Anglais - Vocab", estMin: 10, status: "todo" },
    { id: "m2", label: "Maths - Problème", estMin: 15, status: "todo" },
    { id: "s1", label: "Sciences - Fiche", estMin: 10, status: "todo" },
  ],
  Mer: [
    { id: "f2", label: "Français - Dictée", estMin: 10, status: "todo" },
    { id: "p1", label: "Projet - Dessin", estMin: 15, status: "todo" },
  ],
  Jeu: [
    { id: "a2", label: "Anglais - Phrases", estMin: 10, status: "todo" },
    { id: "m3", label: "Maths - Révision", estMin: 10, status: "todo" },
  ],
  Ven: [{ id: "r1", label: "Ranger le cartable", estMin: 5, status: "todo" }],
  Sam: [
    {
      id: "opt1",
      label: "Option : avancer un devoir",
      estMin: 20,
      status: "todo",
    },
  ],
  Dim: [],
};

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function formatMin(min) {
  if (min <= 0) return "0 min";
  return `${min} min`;
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function computeWeekStats(weekPlan) {
  let total = 0;
  let done = 0;
  let estTotal = 0;
  let estDone = 0;

  for (const d of Object.keys(weekPlan)) {
    for (const t of weekPlan[d]) {
      total += 1;
      estTotal += t.estMin || 0;
      if (t.status === "done") {
        done += 1;
        estDone += t.estMin || 0;
      }
    }
  }

  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return { totalTasks: total, doneTasks: done, pct, estTotal, estDone };
}

function computeDayStats(dayTasks) {
  const total = dayTasks.length;
  const done = dayTasks.filter((t) => t.status === "done").length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, pct };
}

function StatusPill({ status }) {
  const label =
    status === "done" ? "Fait" : status === "doing" ? "En cours" : "À faire";
  const bg =
    status === "done"
      ? "#E8F7EE"
      : status === "doing"
      ? "#EEF4FF"
      : "#FFF3E6";
  const border =
    status === "done"
      ? "#B7E4C7"
      : status === "doing"
      ? "#C7D2FE"
      : "#FFD7AE";

  return (
    <span
      style={{
        display: "inline-block",
        padding: "4px 10px",
        borderRadius: 999,
        background: bg,
        border: `1px solid ${border}`,
        fontSize: 12,
        lineHeight: "16px",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
  );
}

function ProgressBar({ value }) {
  return (
    <div
      style={{
        width: "100%",
        height: 10,
        background: "#F1F5F9",
        borderRadius: 999,
        overflow: "hidden",
        border: "1px solid #E2E8F0",
      }}
    >
      <div
        style={{
          width: `${clamp(value, 0, 100)}%`,
          height: "100%",
          background: "#0EA5E9",
        }}
      />
    </div>
  );
}

function Card({ title, children, right }) {
  return (
    <div
      style={{
        background: "white",
        border: "1px solid #E5E7EB",
        borderRadius: 16,
        padding: 14,
        boxShadow: "0 4px 12px rgba(0,0,0,0.04)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 10,
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
        {right}
      </div>
      {children}
    </div>
  );
}

function Button({ children, onClick, kind = "primary", disabled }) {
  const style =
    kind === "primary"
      ? {
          background: disabled ? "#94A3B8" : "#111827",
          color: "white",
          border: "1px solid #111827",
        }
      : kind === "ghost"
      ? {
          background: "transparent",
          color: "#111827",
          border: "1px solid #E5E7EB",
        }
      : {
          background: "#F8FAFC",
          color: "#111827",
          border: "1px solid #E5E7EB",
        };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...style,
        padding: "10px 12px",
        borderRadius: 12,
        cursor: disabled ? "not-allowed" : "pointer",
        fontWeight: 650,
        fontSize: 13,
      }}
    >
      {children}
    </button>
  );
}

function Segmented({ value, onChange, options }) {
  return (
    <div
      style={{
        display: "inline-flex",
        gap: 6,
        background: "#F1F5F9",
        padding: 6,
        borderRadius: 14,
        border: "1px solid #E2E8F0",
      }}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            style={{
              padding: "8px 10px",
              borderRadius: 12,
              border: "1px solid transparent",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 12,
              background: active ? "white" : "transparent",
              color: "#111827",
              boxShadow: active ? "0 2px 8px rgba(0,0,0,0.06)" : "none",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function App() {
  const [mode, setMode] = useState("child"); // 'child' | 'parent'
  const [weekPlan, setWeekPlan] = useState(() => deepClone(initialWeekPlan));
  const [weekScope, setWeekScope] = useState("mon_fri"); // mon_fri | mon_sun
  const [selectedDay, setSelectedDay] = useState("Lun");

  const [childScreen, setChildScreen] = useState("today"); // today | focus | done
  const [activeTaskId, setActiveTaskId] = useState(null);

  const [timerRunning, setTimerRunning] = useState(false);
  const [timerProgress, setTimerProgress] = useState(0); // 0..100
  const timerRef = useRef(null);

  const scopedDays = useMemo(() => {
    if (weekScope === "mon_fri") return ["Lun", "Mar", "Mer", "Jeu", "Ven"];
    return DAYS;
  }, [weekScope]);

  const dayTasks = weekPlan[selectedDay] || [];
  const dayStats = computeDayStats(dayTasks);

  const weekStatsAll = computeWeekStats(
    Object.fromEntries(
      Object.entries(weekPlan).filter(([d]) => scopedDays.includes(d))
    )
  );

  const isWednesday = selectedDay === "Mer";
  const isSunday = selectedDay === "Dim";

  useEffect(() => {
    if (!timerRunning) return;

    timerRef.current = window.setInterval(() => {
      setTimerProgress((p) => {
        const next = p + 2;
        if (next >= 100) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
          setTimerRunning(false);
          return 100;
        }
        return next;
      });
    }, 150);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [timerRunning]);

  function setTaskStatus(day, taskId, status) {
    setWeekPlan((prev) => {
      const next = deepClone(prev);
      next[day] = (next[day] || []).map((t) =>
        t.id === taskId ? { ...t, status } : t
      );
      return next;
    });
  }

  function startTask(taskId) {
    setActiveTaskId(taskId);
    setTaskStatus(selectedDay, taskId, "doing");
    setTimerProgress(0);
    setTimerRunning(false);
    setChildScreen("focus");
  }

  function completeActiveTask() {
    if (!activeTaskId) return;
    setTaskStatus(selectedDay, activeTaskId, "done");
    setChildScreen("done");
  }

  function goBackToToday() {
    setActiveTaskId(null);
    setTimerRunning(false);
    setTimerProgress(0);
    setChildScreen("today");
  }

  const activeTask = useMemo(() => {
    if (!activeTaskId) return null;
    return (
      (weekPlan[selectedDay] || []).find((t) => t.id === activeTaskId) || null
    );
  }, [activeTaskId, selectedDay, weekPlan]);

  const remainingThisWeek = useMemo(() => {
    const remaining = [];
    for (const d of scopedDays) {
      for (const t of weekPlan[d] || []) {
        if (t.status !== "done") remaining.push({ day: d, ...t });
      }
    }
    return remaining;
  }, [weekPlan, scopedDays]);

  return (
    <div
      style={{
        fontFamily:
          '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Inter,Arial,sans-serif',
        background: "#F8FAFC",
        minHeight: "100vh",
        padding: 18,
        color: "#111827",
      }}
    >
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            alignItems: "center",
            marginBottom: 14,
          }}
        >
          <div>
            <div style={{ fontWeight: 900, fontSize: 18 }}>
              Assistant Devoirs — Prototype
            </div>
            <div style={{ color: "#64748B", fontSize: 13 }}>
              Visuel • Progression • Rappels doux • Timer visuel • Deux espaces
              (enfant/parent)
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Segmented
              value={mode}
              onChange={(v) => {
                setMode(v);
                setChildScreen("today");
                setActiveTaskId(null);
                setTimerRunning(false);
                setTimerProgress(0);
              }}
              options={[
                { value: "child", label: "Espace enfant" },
                { value: "parent", label: "Espace parent" },
              ]}
            />

            <Segmented
              value={weekScope}
              onChange={setWeekScope}
              options={[
                { value: "mon_fri", label: "Semaine Lun–Ven" },
                { value: "mon_sun", label: "Semaine Lun–Dim" },
              ]}
            />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 14,
          }}
        >
          {scopedDays.map((d) => {
            const active = selectedDay === d;
            const stats = computeDayStats(weekPlan[d] || []);
            return (
              <button
                key={d}
                onClick={() => {
                  setSelectedDay(d);
                  setChildScreen("today");
                  setActiveTaskId(null);
                  setTimerRunning(false);
                  setTimerProgress(0);
                }}
                style={{
                  padding: "10px 12px",
                  borderRadius: 14,
                  border: `1px solid ${active ? "#111827" : "#E5E7EB"}`,
                  background: active ? "white" : "#FFFFFFAA",
                  cursor: "pointer",
                  fontWeight: 800,
                  fontSize: 12,
                  display: "flex",
                  gap: 8,
                  alignItems: "center",
                }}
                title={`Progression ${stats.pct}%`}
              >
                {d}
                <span style={{ color: "#64748B", fontWeight: 700 }}>
                  {stats.pct}%
                </span>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.1fr 0.9fr",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {mode === "child" ? (
              <>
                <Card
                  title={
                    childScreen === "today"
                      ? "Aujourd’hui (enfant)"
                      : childScreen === "focus"
                      ? "Tâche en cours (enfant)"
                      : "Terminé (enfant)"
                  }
                  right={
                    <StatusPill
                      status={childScreen === "focus" ? "doing" : "todo"}
                    />
                  }
                >
                  {childScreen === "today" && (
                    <>
                      <div style={{ marginBottom: 10 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: 6,
                            fontSize: 12,
                            color: "#64748B",
                            fontWeight: 700,
                          }}
                        >
                          <span>Progression du jour</span>
                          <span>{dayStats.pct}%</span>
                        </div>
                        <ProgressBar value={dayStats.pct} />
                      </div>

                      {isWednesday && (
                        <div
                          style={{
                            padding: 12,
                            borderRadius: 14,
                            background: "#EEF2FF",
                            border: "1px solid #C7D2FE",
                            marginBottom: 10,
                            fontSize: 13,
                            color: "#111827",
                          }}
                        >
                          <b>Petit rappel (mercredi)</b> : tu as déjà fait{" "}
                          {dayStats.pct}% aujourd’hui. On continue étape par
                          étape 🙂
                        </div>
                      )}

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        {(weekPlan[selectedDay] || [])
                          .slice(0, 5)
                          .map((t, idx) => (
                            <div
                              key={t.id}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                padding: 12,
                                borderRadius: 14,
                                border: "1px solid #E5E7EB",
                                background: "white",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  gap: 10,
                                  alignItems: "center",
                                }}
                              >
                                <div
                                  style={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: 10,
                                    background: "#F1F5F9",
                                    border: "1px solid #E2E8F0",
                                    display: "grid",
                                    placeItems: "center",
                                    fontWeight: 900,
                                    fontSize: 12,
                                  }}
                                >
                                  {idx + 1}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 850 }}>
                                    {t.label}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 12,
                                      color: "#64748B",
                                      fontWeight: 700,
                                    }}
                                  >
                                    {t.status === "done"
                                      ? "Bravo, c’est fait"
                                      : t.status === "doing"
                                      ? "En cours"
                                      : "Prêt quand tu veux"}
                                  </div>
                                </div>
                              </div>

                              <div
                                style={{
                                  display: "flex",
                                  gap: 8,
                                  alignItems: "center",
                                }}
                              >
                                <StatusPill status={t.status} />
                                <Button
                                  kind="primary"
                                  disabled={t.status === "done"}
                                  onClick={() => startTask(t.id)}
                                >
                                  {t.status === "done" ? "✓" : "Commencer"}
                                </Button>
                              </div>
                            </div>
                          ))}

                        {(weekPlan[selectedDay] || []).length === 0 && (
                          <div
                            style={{
                              padding: 14,
                              borderRadius: 14,
                              border: "1px dashed #CBD5E1",
                              color: "#64748B",
                              background: "#FFFFFFAA",
                              fontWeight: 700,
                            }}
                          >
                            Rien aujourd’hui. Repos 🙂
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {childScreen === "focus" && (
                    <>
                      <div
                        style={{
                          marginBottom: 10,
                          color: "#64748B",
                          fontWeight: 700,
                          fontSize: 13,
                        }}
                      >
                        Concentre-toi sur une seule chose. Le temps est juste un
                        cadre.
                      </div>

                      <div
                        style={{
                          padding: 14,
                          borderRadius: 16,
                          background: "white",
                          border: "1px solid #E5E7EB",
                          marginBottom: 12,
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 900,
                            fontSize: 16,
                            marginBottom: 6,
                          }}
                        >
                          {activeTask?.label || "Tâche"}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: 8,
                          }}
                        >
                          <div
                            style={{
                              color: "#64748B",
                              fontWeight: 700,
                              fontSize: 12,
                            }}
                          >
                            Progression visuelle
                          </div>
                          <div
                            style={{
                              color: "#64748B",
                              fontWeight: 800,
                              fontSize: 12,
                            }}
                          >
                            {Math.round(timerProgress)}%
                          </div>
                        </div>
                        <ProgressBar value={timerProgress} />
                        <div
                          style={{
                            marginTop: 10,
                            display: "flex",
                            gap: 10,
                            flexWrap: "wrap",
                          }}
                        >
                          <Button
                            kind="primary"
                            onClick={() => setTimerRunning((v) => !v)}
                          >
                            {timerRunning ? "Pause" : "Démarrer"}
                          </Button>
                          <Button
                            kind="ghost"
                            onClick={() => {
                              setTimerRunning(false);
                              setTimerProgress(0);
                            }}
                          >
                            Réinitialiser
                          </Button>
                          <Button
                            kind="secondary"
                            onClick={() => {
                              setTimerRunning(false);
                              completeActiveTask();
                            }}
                          >
                            J’ai terminé
                          </Button>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <Button kind="ghost" onClick={goBackToToday}>
                          ← Retour
                        </Button>
                        <div
                          style={{
                            color: "#64748B",
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          (Prototype) Le timer est volontairement “soft”.
                        </div>
                      </div>
                    </>
                  )}

                  {childScreen === "done" && (
                    <>
                      <div
                        style={{
                          padding: 16,
                          borderRadius: 16,
                          background: "#E8F7EE",
                          border: "1px solid #B7E4C7",
                          marginBottom: 12,
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 950,
                            fontSize: 16,
                            marginBottom: 6,
                          }}
                        >
                          Bravo 🎉
                        </div>
                        <div style={{ color: "#14532D", fontWeight: 700 }}>
                          Tu as terminé une tâche. On avance étape par étape.
                        </div>
                      </div>

                      <div style={{ marginBottom: 10 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: 6,
                            fontSize: 12,
                            color: "#64748B",
                            fontWeight: 700,
                          }}
                        >
                          <span>Progression du jour</span>
                          <span>
                            {computeDayStats(weekPlan[selectedDay] || []).pct}%
                          </span>
                        </div>
                        <ProgressBar
                          value={
                            computeDayStats(weekPlan[selectedDay] || []).pct
                          }
                        />
                      </div>

                      <div style={{ display: "flex", gap: 10 }}>
                        <Button kind="primary" onClick={goBackToToday}>
                          Continuer
                        </Button>
                        <Button
                          kind="ghost"
                          onClick={() => {
                            setTaskStatus(selectedDay, activeTaskId, "todo");
                            goBackToToday();
                          }}
                        >
                          Annuler (prototype)
                        </Button>
                      </div>
                    </>
                  )}
                </Card>

                <Card title="Petit rappel UX (enfant)">
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: 18,
                      color: "#334155",
                      fontWeight: 650,
                      lineHeight: 1.6,
                    }}
                  >
                    <li>Pas de vue semaine complète (anti-stress).</li>
                    <li>Progression omniprésente (gamification utile).</li>
                    <li>Timer visuel, pas oppressant.</li>
                  </ul>
                </Card>
              </>
            ) : (
              <ParentArea
                weekPlan={weekPlan}
                setWeekPlan={setWeekPlan}
                scopedDays={scopedDays}
                selectedDay={selectedDay}
                setSelectedDay={setSelectedDay}
                weekStatsAll={weekStatsAll}
                remainingThisWeek={remainingThisWeek}
                isSunday={isSunday}
              />
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Card
              title={mode === "child" ? "Vue parent (aperçu)" : "Aperçu global"}
              right={
                <StatusPill
                  status={weekStatsAll.pct === 100 ? "done" : "doing"}
                />
              }
            >
              <div style={{ marginBottom: 10 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 6,
                    fontSize: 12,
                    color: "#64748B",
                    fontWeight: 700,
                  }}
                >
                  <span>Progression semaine</span>
                  <span>{weekStatsAll.pct}%</span>
                </div>
                <ProgressBar value={weekStatsAll.pct} />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    padding: 12,
                    borderRadius: 14,
                    background: "white",
                    border: "1px solid #E5E7EB",
                  }}
                >
                  <div
                    style={{ color: "#64748B", fontSize: 12, fontWeight: 800 }}
                  >
                    Tâches faites
                  </div>
                  <div style={{ fontWeight: 950, fontSize: 20 }}>
                    {weekStatsAll.doneTasks}/{weekStatsAll.totalTasks}
                  </div>
                </div>

                <div
                  style={{
                    padding: 12,
                    borderRadius: 14,
                    background: "white",
                    border: "1px solid #E5E7EB",
                  }}
                >
                  <div
                    style={{ color: "#64748B", fontSize: 12, fontWeight: 800 }}
                  >
                    Temps estimé (parent)
                  </div>
                  <div style={{ fontWeight: 950, fontSize: 20 }}>
                    {formatMin(weekStatsAll.estTotal)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 14,
                  background: "#FFF7ED",
                  border: "1px solid #FED7AA",
                  color: "#9A3412",
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                Objectif :{" "}
                {mode === "child"
                  ? "l’enfant avance par étapes"
                  : "le parent voit clair sans stress"}{" "}
                — sans surcharge.
              </div>
            </Card>

            <Card title="Paramètres (prototype)">
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <div
                    style={{ color: "#64748B", fontWeight: 800, fontSize: 12 }}
                  >
                    Jour sélectionné
                  </div>
                  <div style={{ fontWeight: 900 }}>{selectedDay}</div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <div
                    style={{ color: "#64748B", fontWeight: 800, fontSize: 12 }}
                  >
                    Rappel mercredi
                  </div>
                  <div style={{ fontWeight: 900 }}>
                    {selectedDay === "Mer" ? "Actif" : "—"}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <div
                    style={{ color: "#64748B", fontWeight: 800, fontSize: 12 }}
                  >
                    Dimanche (parent only)
                  </div>
                  <div style={{ fontWeight: 900 }}>
                    {scopedDays.includes("Dim") ? "Possible" : "Hors scope"}
                  </div>
                </div>

                <div
                  style={{
                    color: "#64748B",
                    fontWeight: 650,
                    fontSize: 12,
                    lineHeight: 1.5,
                  }}
                >
                  Astuce test : montre ce prototype à 3 parents + 2 enfants et
                  observe s’ils comprennent sans explication.
                </div>
              </div>
            </Card>
          </div>
        </div>

        <div
          style={{
            marginTop: 16,
            color: "#64748B",
            fontSize: 12,
            fontWeight: 650,
          }}
        >
          Note : prototype volontairement minimal. On peut ensuite itérer
          (alertes douces, vue dimanche parent-only, flex vendredi/samedi, etc.).
        </div>
      </div>
    </div>
  );
}

function ParentArea({
  weekPlan,
  setWeekPlan,
  scopedDays,
  selectedDay,
  setSelectedDay,
  weekStatsAll,
  remainingThisWeek,
  isSunday,
}) {
  const [parentScreen, setParentScreen] = useState("week"); // week | details | recap

  useEffect(() => {
    setParentScreen("week");
  }, [selectedDay]);

  const weekView = useMemo(() => {
    return scopedDays.map((d) => {
      const tasks = weekPlan[d] || [];
      const stats = computeDayStats(tasks);
      const est = tasks.reduce((sum, t) => sum + (t.estMin || 0), 0);
      return { day: d, tasks, stats, est };
    });
  }, [weekPlan, scopedDays]);

  function toggleTaskDone(day, taskId) {
    setWeekPlan((prev) => {
      const next = deepClone(prev);
      next[day] = (next[day] || []).map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus = t.status === "done" ? "todo" : "done";
        return { ...t, status: nextStatus };
      });
      return next;
    });
  }

  const recapSignals = useMemo(() => {
    const pct = weekStatsAll.pct;
    const timeRatio =
      weekStatsAll.estTotal === 0
        ? 1
        : weekStatsAll.estDone / weekStatsAll.estTotal;

    const flow =
      pct >= 70
        ? "Semaine plutôt fluide"
        : pct >= 40
        ? "Semaine un peu chargée"
        : "Semaine difficile";

    const autonomy =
      pct >= 70
        ? "Autonomie OK"
        : pct >= 40
        ? "Autonomie moyenne"
        : "Aide souvent nécessaire";

    const time =
      timeRatio >= 0.7
        ? "Temps global respecté"
        : timeRatio >= 0.4
        ? "Temps un peu débordé"
        : "Temps souvent débordé";

    return { flow, autonomy, time };
  }, [weekStatsAll]);

  return (
    <>
      <Card
        title="Espace parent"
        right={
          <Segmented
            value={parentScreen}
            onChange={setParentScreen}
            options={[
              { value: "week", label: "Vue semaine" },
              { value: "details", label: "Détails & temps" },
              { value: "recap", label: "Récap" },
            ]}
          />
        }
      >
        {isSunday && (
          <div
            style={{
              padding: 12,
              borderRadius: 14,
              background: "#ECFEFF",
              border: "1px solid #A5F3FC",
              marginBottom: 10,
              fontSize: 13,
              color: "#0F172A",
            }}
          >
            <b>Dimanche (parent)</b> : vue d’ensemble sans impliquer l’enfant.
            Objectif : anticiper sans stress.
          </div>
        )}

        {parentScreen === "week" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ marginBottom: 10 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 6,
                  fontSize: 12,
                  color: "#64748B",
                  fontWeight: 700,
                }}
              >
                <span>Progression semaine</span>
                <span>{weekStatsAll.pct}%</span>
              </div>
              <ProgressBar value={weekStatsAll.pct} />
            </div>

            {weekView.map(({ day, tasks, stats, est }) => (
              <div
                key={day}
                style={{
                  padding: 12,
                  borderRadius: 14,
                  border: "1px solid #E5E7EB",
                  background: day === selectedDay ? "#FFFFFF" : "#FFFFFFAA",
                  cursor: "pointer",
                }}
                onClick={() => setSelectedDay(day)}
                title="Clique pour sélectionner le jour"
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div style={{ fontWeight: 900 }}>{day}</div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span
                      style={{
                        color: "#64748B",
                        fontWeight: 800,
                        fontSize: 12,
                      }}
                    >
                      {stats.pct}% • {formatMin(est)}
                    </span>
                    <StatusPill
                      status={
                        stats.pct === 100 && tasks.length ? "done" : "todo"
                      }
                    />
                  </div>
                </div>

                <div style={{ marginTop: 8 }}>
                  <ProgressBar value={stats.pct} />
                </div>
              </div>
            ))}
          </div>
        )}

        {parentScreen === "details" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ color: "#64748B", fontWeight: 700, fontSize: 13 }}>
              Détails du jour <b>{selectedDay}</b> (le parent voit le temps, pas
              l’enfant).
            </div>

            {(weekPlan[selectedDay] || []).map((t) => (
              <div
                key={t.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: 12,
                  borderRadius: 14,
                  border: "1px solid #E5E7EB",
                  background: "white",
                }}
              >
                <div>
                  <div style={{ fontWeight: 850 }}>{t.label}</div>
                  <div
                    style={{ color: "#64748B", fontWeight: 750, fontSize: 12 }}
                  >
                    Durée estimée : {formatMin(t.estMin)}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <StatusPill status={t.status} />
                  <Button
                    kind="ghost"
                    onClick={() => toggleTaskDone(selectedDay, t.id)}
                  >
                    {t.status === "done" ? "Décocher" : "Cocher"}
                  </Button>
                </div>
              </div>
            ))}

            {(weekPlan[selectedDay] || []).length === 0 && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  border: "1px dashed #CBD5E1",
                  color: "#64748B",
                  background: "#FFFFFFAA",
                  fontWeight: 700,
                }}
              >
                Rien prévu ce jour.
              </div>
            )}

            <div
              style={{
                padding: 12,
                borderRadius: 14,
                background: "#F8FAFC",
                border: "1px solid #E2E8F0",
                color: "#334155",
                fontWeight: 650,
                fontSize: 12,
                lineHeight: 1.5,
              }}
            >
              Micro-aide (sans “éducation”) : <b>informer</b> plutôt que presser.
              Exemple : “On respecte le temps, même si ce n’est pas parfait.”
            </div>
          </div>
        )}

        {parentScreen === "recap" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ color: "#64748B", fontWeight: 700, fontSize: 13 }}>
              Récap semaine (signaux simples — zéro charge mentale).
            </div>

            <div
              style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}
            >
              <div style={recapCardStyle()}>
                <div style={recapLabelStyle()}>Ressenti</div>
                <div style={recapValueStyle()}>{recapSignals.flow}</div>
              </div>
              <div style={recapCardStyle()}>
                <div style={recapLabelStyle()}>Autonomie</div>
                <div style={recapValueStyle()}>{recapSignals.autonomy}</div>
              </div>
              <div style={recapCardStyle()}>
                <div style={recapLabelStyle()}>Temps</div>
                <div style={recapValueStyle()}>{recapSignals.time}</div>
              </div>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 14,
                background: "#FFF7ED",
                border: "1px solid #FED7AA",
                color: "#9A3412",
                fontWeight: 700,
                fontSize: 12,
                lineHeight: 1.5,
              }}
            >
              Important : pas d’analyse libre, pas de “notes”. Juste une photo
              simple pour ajuster la semaine suivante.
            </div>

            <div
              style={{
                marginTop: 6,
                color: "#64748B",
                fontWeight: 650,
                fontSize: 12,
              }}
            >
              Restant (semaine) : {remainingThisWeek.length} tâche(s).
            </div>
          </div>
        )}
      </Card>

      <Card title="Ce qui est volontairement invisible (UX)">
        <ul
          style={{
            margin: 0,
            paddingLeft: 18,
            color: "#334155",
            fontWeight: 650,
            lineHeight: 1.6,
          }}
        >
          <li>Pour l’enfant : vue semaine complète, “retards”, stats, comparaison.</li>
          <li>
            Pour le parent : analytics détaillés, alertes agressives,
            recommandations longues.
          </li>
          <li>Pour tous : compétition, classement, sur-stimulation.</li>
        </ul>
      </Card>
    </>
  );
}

function recapCardStyle() {
  return {
    padding: 12,
    borderRadius: 14,
    border: "1px solid #E5E7EB",
    background: "white",
  };
}
function recapLabelStyle() {
  return { color: "#64748B", fontSize: 12, fontWeight: 800, marginBottom: 4 };
}
function recapValueStyle() {
  return { fontWeight: 950, fontSize: 14 };
}

export default App;
