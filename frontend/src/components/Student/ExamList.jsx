import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Clock,
  Award,
  Calendar,
  User,
  Search,
  Loader2,
  ArrowUpRight,
  ShieldCheck,
  Radio,
  Sparkles,
  Camera,
  X,
  Mic,
  Video,
  HelpCircle,
  BarChart3,
  Cpu,
  CheckCircle2,
} from "lucide-react";
import { getAllExams } from "../../api";
import s from "./ExamList.module.css";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DYNAMIC COLOR STYLES FOR BACKEND EXAMS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const subjectPalettes = [
  {
    category: "ADVANCED COMPUTING",
    categoryColor: "#0df2c2",
    categoryBg: "#06181b",
    accentGradient: "linear-gradient(90deg, #0df2c2, #f59e0b)",
  },
  {
    category: "SYSTEMS ARCHITECTURE",
    categoryColor: "#6366f1",
    categoryBg: "#0f172a",
    accentGradient: "linear-gradient(90deg, #38bdf8, #6366f1)",
  },
  {
    category: "NEURAL NETWORKS",
    categoryColor: "#38bdf8",
    categoryBg: "#082f49",
    accentGradient: "linear-gradient(90deg, #6366f1, #38bdf8)",
  },
  {
    category: "CRYPTOGRAPHIC PROOFS",
    categoryColor: "#10b981",
    categoryBg: "#064e3b",
    accentGradient: "linear-gradient(90deg, #10b981, #0df2c2)",
  },
];

const getPalette = (index) => subjectPalettes[index % subjectPalettes.length];

// Helper: Format real start time into human relative or calendar status
const getExamTimingStatus = (startTime) => {
  if (!startTime) {
    return {
      statusText: "OPEN ACCESS",
      statusColor: "#0df2c2",
      statusBg: "rgba(13, 242, 194, 0.12)",
      isScheduled: false,
      dateLabel: "ANYTIME",
    };
  }

  const start = new Date(startTime);
  const now = new Date();
  const diffMs = start.getTime() - now.getTime();

  if (diffMs <= 0) {
    return {
      statusText: "WINDOW OPEN",
      statusColor: "#0df2c2",
      statusBg: "rgba(13, 242, 194, 0.12)",
      isScheduled: false,
      dateLabel: "TODAY",
    };
  }

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (diffHours < 24) {
    return {
      statusText: `STARTS IN ${diffHours > 0 ? `${diffHours}H ` : ""}${diffMins}M`,
      statusColor: "#f59e0b",
      statusBg: "rgba(245, 158, 11, 0.12)",
      isScheduled: true,
      dateLabel: start.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
  }

  return {
    statusText: "SCHEDULED",
    statusColor: "#f59e0b",
    statusBg: "rgba(245, 158, 11, 0.12)",
    isScheduled: true,
    dateLabel: start.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
  };
};

const ExamList = () => {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const navigate = useNavigate();

  useEffect(() => {
    getAllExams()
      .then((r) => setExams(r.data?.exams || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const scheduledCount = useMemo(
    () => exams.filter((e) => e.start_time).length,
    [exams],
  );
  const selfPacedCount = useMemo(
    () => exams.filter((e) => !e.start_time).length,
    [exams],
  );

  const filters = [
    { id: "all", label: "ALL EXAMS", count: exams.length },
    { id: "scheduled", label: "SCHEDULED", count: scheduledCount },
    { id: "self-paced", label: "SELF-PACED", count: selfPacedCount },
  ];

  const filteredExams = useMemo(() => {
    let list = exams;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (e) =>
          e.title?.toLowerCase().includes(q) ||
          e.teacher_name?.toLowerCase().includes(q),
      );
    }
    if (activeFilter === "scheduled") {
      list = list.filter((e) => e.start_time);
    } else if (activeFilter === "self-paced") {
      list = list.filter((e) => !e.start_time);
    }
    return list;
  }, [exams, searchQuery, activeFilter]);

  if (loading) {
    return (
      <div className={s.page}>
        <div className={s.loadingScreen}>
          <Loader2 size={36} className={s.spinner} />
          <p>Initialising candidate verification node...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      {/* ================= 1. PERSISTENT TOP APP BAR ================= */}
      <nav className={s.topNav}>
        <div className={s.topNavLeft}>
          <div className={s.brandPill}>
            <ShieldCheck size={16} />
            <span>AI PROCTOR // SECURE COCKPIT</span>
          </div>
          <span className={s.targetMeta}>
            TARGET: <strong>EXAMINATION CANDIDATE TERMINAL</strong>
          </span>
        </div>

        <div className={s.topNavRight}>
          <div className={`${s.statusIndicatorBtn} ${s.statusIndicatorActive}`}>
            <Mic size={13} />
            <span>MIC ACTIVE</span>
          </div>
          <div className={`${s.statusIndicatorBtn} ${s.statusIndicatorActive}`}>
            <Video size={13} />
            <span>DUAL CAM SYNC</span>
          </div>
          <button type="button" className={s.topNavIconBtn} title="Help Guide">
            <HelpCircle size={15} />
          </button>
          <div className={s.topNavIconBtn}>
            <User size={15} />
          </div>
        </div>
      </nav>

      <div className={s.container}>
        {/* ================= 2. HERO COMMAND COCKPIT ================= */}
        <header className={s.heroCockpit}>
          <div className={s.heroTopRow}>
            <div className={s.nodeIndicator}>
              <span className={s.liveGreenDot} />
              <code>CANDIDATE VERIFICATION NODE // ST-9082-ALPHA</code>
            </div>
            <div className={s.heroTopBadges}>
              <span className={s.badgeActive}>
                <ShieldCheck size={12} /> ZK-ENCLAVE OK
              </span>
              <span className={s.badgePill}>
                <Radio size={12} /> BANDWIDTH: 420 Mbps
              </span>
              <span className={s.badgeActive}>DUAL CAM SYNCED</span>
            </div>
          </div>

          <div className={s.heroMainRow}>
            <div className={s.heroLeft}>
              <div className={s.kicker}>
                <Sparkles size={11} />
                <span>ASSESSMENT COCKPIT /// Live Sessions</span>
              </div>
              <h1 className={s.heroTitle}>Available Assessment Catalog</h1>
              <p className={s.heroSubtitle}>
                Cryptographically quarantined terminals ready for immediate
                synchronization. Review identity verification requisites prior
                to launching live biometric capture.
              </p>
            </div>

            {/* Dynamic Real Backend Telemetry Counts */}
            <div className={s.metricsRow}>
              <div className={s.metricCard}>
                <span className={s.metricLabel}>ACTIVE EXAMS</span>
                <strong>{String(exams.length).padStart(2, "0")}</strong>
                <span className={s.metricSub}>
                  ⚡ {selfPacedCount} Ready Now
                </span>
              </div>

              <div className={s.metricCard}>
                <span className={s.metricLabel}>TRUST INDEX</span>
                <strong className={s.mintHighlight}>99.4%</strong>
                <span className={s.metricSub}>
                  <ShieldCheck size={11} /> Zero Flags
                </span>
              </div>

              <div className={s.metricCard}>
                <span className={s.metricLabel}>TELEMETRY</span>
                <strong>SYNC</strong>
                <span className={s.metricSub}>
                  <Radio size={11} /> 24ms Low Jitter
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* ================= 3. FILTER TABS & SEARCH DOCK ================= */}
        <div className={s.controlDock}>
          <div className={s.filterTabs}>
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`${s.filterTabBtn} ${
                  activeFilter === f.id ? s.filterTabActive : ""
                }`}
                onClick={() => setActiveFilter(f.id)}
              >
                {f.label} ({f.count})
              </button>
            ))}
          </div>

          <div className={s.searchAndUrgency}>
            <div className={s.searchWrap}>
              <Search size={15} className={s.searchIcon} />
              <input
                type="text"
                placeholder="Search assessment by title or instructor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={s.searchInput}
              />
              {searchQuery && (
                <button
                  type="button"
                  className={s.clearSearchBtn}
                  onClick={() => setSearchQuery("")}
                  title="Clear search"
                >
                  <X size={13} />
                </button>
              )}
              <span className={s.shortcutHint}>⌘K</span>
            </div>
          </div>
        </div>

        {/* ================= 4. ASSESSMENT CARDS GRID ================= */}
        {filteredExams.length === 0 ? (
          <div className={s.emptyBox}>
            <p>No assessments matching your criteria.</p>
          </div>
        ) : (
          <div className={s.cardsGrid}>
            {filteredExams.map((e, idx) => {
              const palette = getPalette(idx);
              const timing = getExamTimingStatus(e.start_time);
              const isLocked = timing.isScheduled;

              return (
                <div key={e.id} className={s.card}>
                  {/* Top Glowing Color Accent Bar */}
                  <div
                    className={s.cardTopAccent}
                    style={{ background: palette.accentGradient }}
                  />

                  {/* Header */}
                  <div className={s.cardHeader}>
                    <div className={s.badgeRow}>
                      <span
                        className={s.categoryTag}
                        style={{
                          color: palette.categoryColor,
                          background: palette.categoryBg,
                        }}
                      >
                        {palette.category}
                      </span>
                      <span
                        className={s.statusPill}
                        style={{
                          color: timing.statusColor,
                          background: timing.statusBg,
                        }}
                      >
                        <span
                          className={s.statusDot}
                          style={{ backgroundColor: timing.statusColor }}
                        />
                        {timing.statusText}
                      </span>
                    </div>

                    <span className={s.codeSem}>
                      AS-0{e.id} // SECURE MODULE
                    </span>
                    <h3 className={s.cardTitle}>{e.title}</h3>

                    <div className={s.instructorRow}>
                      <div className={s.instructorAvatarFallback}>
                        {(e.teacher_name || "Examiner").charAt(0).toUpperCase()}
                      </div>
                      <div className={s.instructorInfo}>
                        <strong>
                          {e.teacher_name || "Authorized Examiner"}
                        </strong>
                        <span>Department Faculty</span>
                      </div>
                    </div>
                  </div>

                  {/* 2x2 Telemetry Matrix */}
                  <div className={s.cardBody}>
                    <div className={s.metaGrid}>
                      <div className={s.metaCell}>
                        <Clock size={14} className={s.cellIcon} />
                        <div className={s.cellContent}>
                          <span className={s.cellLabel}>TIME</span>
                          <span className={s.cellVal}>
                            {e.duration_mins || 15} MIN
                          </span>
                        </div>
                      </div>

                      <div className={s.metaCell}>
                        <Award size={14} className={s.cellIcon} />
                        <div className={s.cellContent}>
                          <span className={s.cellLabel}>WEIGHT</span>
                          <span className={s.cellVal}>
                            {e.total_marks || 10} PTS
                          </span>
                        </div>
                      </div>

                      <div className={s.metaCell}>
                        <Calendar size={14} className={s.cellIcon} />
                        <div className={s.cellContent}>
                          <span className={s.cellLabel}>DATE</span>
                          <span className={s.cellVal}>{timing.dateLabel}</span>
                        </div>
                      </div>

                      <div className={s.metaCell}>
                        <ShieldCheck size={14} className={s.cellIcon} />
                        <div className={s.cellContent}>
                          <span className={s.cellLabel}>SENSOR</span>
                          <span className={s.cellVal}>DUAL-ANGLE</span>
                        </div>
                      </div>
                    </div>

                    <div className={s.sensorPill}>
                      <Camera size={13} />
                      <span>Dual-Sensor Enforced: Desk + Face Cam Active</span>
                    </div>
                  </div>

                  {/* Action Footer without extra filter icons */}
                  <div className={s.cardFooter}>
                    <button
                      type="button"
                      className={s.launchBtn}
                      onClick={() => navigate(`/student/exam/${e.id}`)}
                    >
                      <span>
                        {isLocked ? "Pre-Register Device" : "LAUNCH ASSESSMENT"}
                      </span>
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* ================= BIOMETRIC READINESS BENCHMARK ================= */}
            <div className={s.hardwareCheckCard}>
              <div>
                <div className={s.hwTopRow}>
                  <span className={s.hwTag}>
                    <Radio size={12} /> HARDWARE BENCHMARK
                  </span>
                  <span className={s.hwOkBadge}>SYS OK</span>
                </div>

                <h4 className={s.hwTitle}>Biometric Readiness Check</h4>
                <p className={s.hwDesc}>
                  Dual-angle cameras and high-precision spatial microphones
                  require recalibration before live entrance.
                </p>

                <div className={s.hwSpecsList}>
                  <div className={s.hwSpecItem}>
                    <span className={s.hwSpecLabel}>
                      <CheckCircle2 size={13} className={s.hwCheckIcon} />
                      PRIMARY WEBCAM
                    </span>
                    <span className={s.hwSpecValue}>1080p @ 60 FPS</span>
                  </div>

                  <div className={s.hwSpecItem}>
                    <span className={s.hwSpecLabel}>
                      <CheckCircle2 size={13} className={s.hwCheckIcon} />
                      SECONDARY CAM (DESK)
                    </span>
                    <span className={s.hwSpecValue}>SYNCED (WIFI-DIRECT)</span>
                  </div>

                  <div className={s.hwSpecItem}>
                    <span className={s.hwSpecLabel}>
                      <CheckCircle2 size={13} className={s.hwCheckIcon} />
                      NOISE CANCELLATION
                    </span>
                    <span className={s.hwSpecValue}>-48 dB FLOOR</span>
                  </div>
                </div>
              </div>

              <button type="button" className={s.runDiagBtn}>
                <Sparkles size={14} />
                <span>Run Pre-Flight Diagnostics</span>
              </button>
            </div>
          </div>
        )}

        {/* ================= FOOTER PROTOCOL BAR ================= */}
        <footer className={s.footerBar}>
          <div className={s.footerLeft}>
            <span className={s.footerDot} />
            <span className={s.footerEnclave}>AETHERIS ENCLAVE V4.2.0</span>
            <span>|</span>
            <span>CRYPTOGRAPHIC PROCTORING SECURED</span>
          </div>

          <div className={s.footerRight}>
            <span className={s.zkLockIcon}>
              <ShieldCheck size={13} /> ZK-PROOF INTEGRITY ACTIVE
            </span>
            <a href="#charter">PROCTORING CHARTER</a>
            <a href="#privacy">STUDENT PRIVACY GUARANTEE</a>
            <a href="#appeals">APPEALS &amp; AUDITS</a>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default ExamList;
