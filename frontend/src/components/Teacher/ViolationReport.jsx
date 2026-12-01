import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { getExamResults, getViolations, getEvidence } from "../../api";
import s from "./ViolationReport.module.css";
import {
  Users,
  TriangleAlert,
  ScanSearch,
  Activity,
  Monitor,
  Laptop,
  BookOpen,
  Smartphone,
  EyeOff,
  Mic,
} from "lucide-react";

import { ShieldCheck, Cpu, Fingerprint, Eye } from "@phosphor-icons/react";

const ICONS = {
  no_face: "😶",
  multiple_face: "👥",
  tab_switch: "🔄",
  object_phone: "📱",
  object_book: "📖",
  object_laptop: "💻",
  speech_detected: "🗣️",
  virtual_camera: "🎭",
  multi_screen: "🖥️",
  biometric_fail: "👤",
  screenshot_attempt: "📸",
};
const statusStyle = (st) =>
  st === "flagged"
    ? { background: "var(--danger-bg)", color: "var(--danger)" }
    : { background: "var(--success-bg)", color: "var(--success-text)" };

const VIOLATION_META = {
  speech_detected: {
    icon: Mic,
    color: "#8B5CF6",
    bg: "#F3E8FF",
    label: "Speech",

    risk: "Medium",
    riskColor: "#B45309",
    riskBg: "#FEF3C7",
  },

  object_phone: {
    icon: Smartphone,
    color: "#DC2626",
    bg: "#FEE2E2",
    label: "Phone",

    risk: "Critical",
    riskColor: "#991B1B",
    riskBg: "#FEE2E2",
  },

  multiple_face: {
    icon: Users,
    color: "#EA580C",
    bg: "#FFEDD5",
    label: "Multiple Faces",

    risk: "High",
    riskColor: "#C2410C",
    riskBg: "#FED7AA",
  },

  no_face: {
    icon: EyeOff,
    color: "#D97706",
    bg: "#FEF3C7",
    label: "No Face",

    risk: "Medium",
    riskColor: "#B45309",
    riskBg: "#FEF3C7",
  },

  tab_switch: {
    icon: Monitor,
    color: "#0891B2",
    bg: "#E0F2FE",
    label: "Tab Switch",

    risk: "High",
    riskColor: "#0F766E",
    riskBg: "#CCFBF1",
  },

  object_book: {
    icon: BookOpen,
    color: "#059669",
    bg: "#DCFCE7",
    label: "Book",

    risk: "Low",
    riskColor: "#166534",
    riskBg: "#DCFCE7",
  },

  object_laptop: {
    icon: Laptop,
    color: "#2563EB",
    bg: "#DBEAFE",
    label: "Laptop",

    risk: "Medium",
    riskColor: "#1D4ED8",
    riskBg: "#DBEAFE",
  },
};
const ViolationReport = () => {
  const { examId } = useParams();
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvidence, setSelectedEvidence] = useState(null);
  const [currentEvidenceIndex, setCurrentEvidenceIndex] = useState(0);
  const [evidenceUrls, setEvidenceUrls] = useState({});

  useEffect(() => {
    getExamResults(examId)
      .then((r) => setResults(r.data.results))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [examId]);

  const viewVio = async (row) => {
    setSelected(row);
    setViolations([]);
    try {
      const r = await getViolations(row.id);
      setViolations(r.data.violations);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    let mounted = true;
    const createdUrls = [];
    const loadEvidence = async () => {
      const entries = await Promise.all(
        violations.filter((v) => v.screenshot_url).map(async (violation) => {
          try {
            const response = await getEvidence(violation.screenshot_url);
            const url = URL.createObjectURL(response.data);
            createdUrls.push(url);
            return [violation.id, url];
          } catch {
            return null;
          }
        }),
      );
      if (mounted) setEvidenceUrls(Object.fromEntries(entries.filter(Boolean)));
    };
    loadEvidence();
    return () => {
      mounted = false;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [violations]);

  const evidenceImages = violations.filter((v) => v.screenshot_url);

  const nextEvidence = () => {
    if (evidenceImages.length === 0) return;
    const next = (currentEvidenceIndex + 1) % evidenceImages.length;

    setCurrentEvidenceIndex(next);

    setSelectedEvidence(evidenceImages[next]);
  };

  const previousEvidence = () => {
    if (evidenceImages.length === 0) return;
    const prev =
      (currentEvidenceIndex - 1 + evidenceImages.length) %
      evidenceImages.length;

    setCurrentEvidenceIndex(prev);

    setSelectedEvidence(evidenceImages[prev]);
  };

  if (loading) return <div className="loading-screen">Loading report</div>;

  return (
    <div className={s.page}>
      <section className={s.hero}>
        <div className={s.heroLeft}>
          <span className={s.heroTag}>AI SURVEILLANCE CENTER</span>

          <h1>Investigation Dashboard</h1>

          <p>
            Review AI detected violations, examine evidence, inspect suspicious
            students and make final examination decisions from one intelligent
            workspace.
          </p>

          <div className={s.heroStats}>
            <div className={s.metricCard}>
              <Users size={24} />

              <strong>{results.length}</strong>

              <span>Students</span>
            </div>

            <div className={s.metricCard}>
              <TriangleAlert size={24} />

              <strong>
                {results.filter((r) => r.violation_count > 0).length}
              </strong>

              <span>Under Review</span>
            </div>

            <div className={s.metricCard}>
              <Activity size={24} />

              <strong>
                {results.reduce((a, b) => a + b.violation_count, 0)}
              </strong>

              <span>AI Events</span>
            </div>

            <div className={s.metricCard}>
              <ScanSearch size={24} />

                <strong>Live</strong>

                <span>Evidence review</span>
            </div>
          </div>
        </div>

        <div className={s.heroRight}>
          <div className={s.heroPanel}>
            <div className={s.panelTop}>
              <ShieldCheck size={34} weight="fill" />

              <div>
                <h3>AI Engine Online</h3>

                <p>Real-time Examination Monitoring</p>
              </div>
            </div>

            <div className={s.monitorList}>
             <div>

    <div className={s.monitorInfo}>

        <Eye size={18}/>

        <span>Face Detection</span>

    </div>

    <span className={s.activeChip}>

        Active

    </span>

</div>

             <div>

    <div className={s.monitorInfo}>

        <Mic size={18}/>

        <span>Voice Detection</span>

    </div>

    <span className={s.activeChip}>

        Active

    </span>

</div>

             <div>

    <div className={s.monitorInfo}>

        <Monitor size={18}/>

        <span>Screen Activity</span>

    </div>

    <span className={s.activeChip}>

        Active

    </span>

</div>

              <div>

    <div className={s.monitorInfo}>

        <Fingerprint size={18}/>

        <span>Identity Verified</span>

    </div>

    <span className={s.verifyChip}>

        Verified

    </span>

</div>
            </div>
            <div className={s.systemHealth}>
              <div className={s.systemHealthTop}>
                <span>System Health</span>

                <strong>98%</strong>
              </div>

              <div className={s.healthBar}>
                <div className={s.healthFill}></div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className={s.layout}>
        <div className={s.section}>
          <div className={s.sTitle}>Student Results</div>
          <div className={s.studentGrid}>
            {results.map((r) => {
              const flagged = r.violation_count > 0;

              return (
                <div key={r.student_id} className={s.studentCard}>
                  <div className={s.studentTop}>
                    <div className={s.avatar}>
                      {r.student_name?.charAt(0)?.toUpperCase()}
                    </div>

                    <div className={s.studentInfo}>
                      <div className={s.studentHeader}>
                        <h3>{r.student_name}</h3>

                        <span
                          className={flagged ? s.statusDanger : s.statusSafe}
                        >
                          {flagged ? "Under Review" : "Verified"}
                        </span>
                      </div>

                      <p>Student ID : {r.student_id}</p>
                    </div>
                  </div>

                  <div className={s.studentMetrics}>
                    <div>
                      <strong>{r.score}</strong>

                      <span>Score</span>
                    </div>

                    <div>
                      <strong>{r.violation_count}</strong>

                      <span>Violations</span>
                    </div>
                  </div>

                  <button
                    className={s.investigateBtn}
                    onClick={() => viewVio(r)}
                  >
                    Open Investigation
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        <div className={s.investigationPanel}>
          <div className={s.panelHeader}>
            <span className={s.panelTag}>AI INVESTIGATION</span>

            <h2>{selected ? selected.student_name : "Select a Student"}</h2>

            <p>
              {selected
                ? "Review AI detected events and evidence."
                : "Choose a student card to begin investigation."}
            </p>
          </div>

          {!selected ? (
            <div className={s.emptyState}>
              <ShieldCheck size={72} weight="duotone" />

              <h3>No Student Selected</h3>

              <p>
                Click on any student card to view detailed AI investigation.
              </p>
            </div>
          ) : (
            <>
              <div className={s.quickStats}>
                <div>
                  <strong>{selected.score}</strong>

                  <span>Score</span>
                </div>

                <div>
                  <strong>{selected.violation_count}</strong>

                  <span>Violations</span>
                </div>
              </div>

              <div className={s.eventsSection}>
                <div className={s.eventsHeader}>
                  <h3>AI Detection Timeline</h3>

                  <span>{violations.length} Events</span>
                </div>

                <div className={s.eventsRow}>
                  {violations.map((v) => {
                    const meta = VIOLATION_META[v.type] || {
                      icon: ShieldCheck,

                      color: "#6366F1",

                      bg: "#EEF2FF",

                      label: v.type,
                    };

                    const Icon = meta.icon;

                    return (
                      <div key={v.id} className={s.eventCard}>
                        <div
                          className={s.eventIcon}
                          style={{
                            background: meta.bg,

                            color: meta.color,
                          }}
                        >
                          <Icon size={20} />
                        </div>
                        <h4>{meta.label}</h4>

                        <div
                          className={s.eventRisk}
                          style={{
                            background: meta.riskBg,

                            color: meta.riskColor,
                          }}
                        >
                          {meta.risk}
                        </div>

                        <p>{new Date(v.timestamp).toLocaleTimeString()}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className={s.gallerySection}>
                <div className={s.galleryHeader}>
                  <h3>Evidence Gallery</h3>

                  <span>
                    {violations.filter((v) => v.screenshot_url).length} Images
                  </span>
                </div>

                <div className={s.galleryRow}>
                  {violations
                    .filter((v) => v.screenshot_url)
                    .map((v) => (
                      <div key={v.id} className={s.galleryCard}>
                        <img
                           src={evidenceUrls[v.id]}
                          alt="Evidence"
                          className={s.galleryImage}
                          onClick={() => {
                            setSelectedEvidence(v);

                            setCurrentEvidenceIndex(
                               evidenceImages.findIndex((x) => x.id === v.id),
                            );
                          }}
                        />

                        <div className={s.galleryOverlay}>
                          <span>{v.type.replace(/_/g, " ")}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {selectedEvidence && (
        <div className={s.imageModal} onClick={() => setSelectedEvidence(null)}>
          <div className={s.imageViewer} onClick={(e) => e.stopPropagation()}>
            <button
              className={s.closeViewer}
              onClick={() => setSelectedEvidence(null)}
            >
              ✕
            </button>

            <img
               src={evidenceUrls[selectedEvidence.id]}
              alt="Evidence"
            />

            <div className={s.viewerInfo}>
              <h2>
                {VIOLATION_META[selectedEvidence.type]?.label ||
                  selectedEvidence.type}
              </h2>

              <div
                className={s.viewerBadge}
                style={{
                  background: VIOLATION_META[selectedEvidence.type]?.riskBg,

                  color: VIOLATION_META[selectedEvidence.type]?.riskColor,
                }}
              >
                {VIOLATION_META[selectedEvidence.type]?.risk}
              </div>

              <p>{new Date(selectedEvidence.timestamp).toLocaleString()}</p>

              <div className={s.viewerStudent}>
                Student : {selected?.student_name}
              </div>
            </div>
            <div className={s.viewerFooter}>
              <button onClick={previousEvidence}>← Previous</button>

              <button onClick={nextEvidence}>Next →</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ViolationReport;
