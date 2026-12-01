import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { getStudentResults } from "../../api";
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  ShieldAlert,
  FileText,
  Loader2,
  Radar,
  ChevronRight,
  Flag,
  TrendingUp,
  Award,
  Activity,
} from "lucide-react";
import s from "./StudentResults.module.css";

const pct = (sc, tot) => (tot > 0 ? Math.round((sc / tot) * 100) : 0);

const getScoreTheme = (p) => {
  if (p >= 80)
    return {
      primary: "#2dd4a8",
      bg: "rgba(45,212,168,0.08)",
      border: "rgba(45,212,168,0.25)",
      glow: "rgba(45,212,168,0.35)",
      label: "Excellent",
    };
  if (p >= 60)
    return {
      primary: "#d4a843",
      bg: "rgba(212,168,67,0.08)",
      border: "rgba(212,168,67,0.25)",
      glow: "rgba(212,168,67,0.35)",
      label: "Good",
    };
  if (p >= 40)
    return {
      primary: "#f0a040",
      bg: "rgba(240,160,64,0.08)",
      border: "rgba(240,160,64,0.25)",
      glow: "rgba(240,160,64,0.35)",
      label: "Average",
    };
  return {
    primary: "#e85d75",
    bg: "rgba(232,93,117,0.08)",
    border: "rgba(232,93,117,0.25)",
    glow: "rgba(232,93,117,0.35)",
    label: "Needs Work",
  };
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
};

const CircularGauge = ({ value, size = 152, stroke = 5.5 }) => {
  const theme = getScoreTheme(value);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className={s.gaugeFrame} style={{ "--accent": theme.primary }}>
      <div className={s.gaugeFrameInner}>
        <div className={s.gaugeWrap}>
          <svg width={size} height={size} className={s.gaugeSvg}>
            <defs>
              <linearGradient
                id="gaugeGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop
                  offset="0%"
                  stopColor={theme.primary}
                  stopOpacity="0.25"
                />
                <stop
                  offset="100%"
                  stopColor={theme.primary}
                  stopOpacity="0.05"
                />
              </linearGradient>
            </defs>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="url(#gaugeGrad)"
              strokeWidth={stroke}
            />
            <motion.circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={theme.primary}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={{
                duration: 1.8,
                ease: [0.16, 1, 0.3, 1],
                delay: 0.4,
              }}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              style={{ filter: `drop-shadow(0 0 8px ${theme.glow})` }}
            />
          </svg>
          <div className={s.gaugeContent}>
            <motion.span
              className={s.gaugeValue}
              style={{ color: theme.primary }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: 0.7,
                delay: 1.0,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {value}%
            </motion.span>
            <motion.span
              className={s.gaugeLabel}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.3 }}
            >
              {theme.label}
            </motion.span>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatPill = ({ icon, label, value, color, delay }) => (
  <motion.div
    className={s.statPill}
    variants={itemVariants}
    custom={delay}
    whileHover={{ y: -2, transition: { duration: 0.2 } }}
  >
    <div
      className={s.statPillIcon}
      style={{ color, background: `${color}14`, borderColor: `${color}28` }}
    >
      {icon}
    </div>
    <div className={s.statPillBody}>
      <span className={s.statPillValue} style={{ color }}>
        {value}
      </span>
      <span className={s.statPillLabel}>{label}</span>
    </div>
  </motion.div>
);

const StudentResults = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStudentResults()
      .then((r) => setResults(r.data.results))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const stats = {
    total: results.length,
    avgScore:
      results.length > 0
        ? Math.round(
            results.reduce((a, r) => a + pct(r.score, r.total_marks), 0) /
              results.length,
          )
        : 0,
    passed: results.filter((r) => r.status === "submitted").length,
    flagged: results.filter((r) => r.status === "flagged").length,
  };

  if (loading) {
    return (
      <div className={s.page}>
        <div className={s.ambientBg}>
          <div className={`${s.blob} ${s.blob1}`} />
          <div className={`${s.blob} ${s.blob2}`} />
          <div className={`${s.blob} ${s.blob3}`} />
        </div>
        <div className={s.loadingScreen}>
          <motion.div
            className={s.loadingRing}
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
          >
            <Loader2 size={28} strokeWidth={1.5} />
          </motion.div>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            Verifying your academic record
          </motion.p>
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <div className={s.ambientBg}>
        <div className={`${s.blob} ${s.blob1}`} />
        <div className={`${s.blob} ${s.blob2}`} />
        <div className={`${s.blob} ${s.blob3}`} />
        <div className={s.noiseOverlay} />
      </div>

      <motion.div
        className={s.container}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <motion.header className={s.header} variants={itemVariants}>
          <div className={s.headerLeft}>
            <div className={s.headerIcon}>
              <ShieldCheck size={20} strokeWidth={1.5} />
            </div>
            <div>
              <h1 className={s.headerTitle}>My Results</h1>
              <p className={s.headerSubtitle}>
                AI-verified performance across every exam
              </p>
            </div>
          </div>
          <div className={s.statusPill}>
            <span className={s.statusDot} />
            Integrity checks passed
          </div>
        </motion.header>

        {results.length === 0 ? (
          <motion.div className={s.empty} variants={itemVariants}>
            <div className={s.emptyIcon}>
              <Radar size={28} strokeWidth={1.5} />
            </div>
            <h3>Nothing on record yet</h3>
            <p>Take an exam and your verified result will show up here.</p>
          </motion.div>
        ) : (
          <>
            {/* Hero Dashboard */}
            <motion.div className={s.hero} variants={itemVariants}>
              <div className={s.heroGlow} />
              <div className={s.heroMain}>
                <CircularGauge value={stats.avgScore} />
                <div className={s.heroInfo}>
                  <span className={s.heroOverline}>Overall Performance</span>
                  <h2 className={s.heroScoreTitle}>Average Score</h2>
                  <p className={s.heroDesc}>
                    Based on {stats.total} exam{stats.total !== 1 ? "s" : ""}{" "}
                    you have taken so far.
                  </p>
                  <div className={s.heroStatRow}>
                    <StatPill
                      icon={<FileText size={15} />}
                      label="Exams"
                      value={stats.total}
                      color="#d4a843"
                      delay={0.2}
                    />
                    <StatPill
                      icon={<CheckCircle2 size={15} />}
                      label="Passed"
                      value={stats.passed}
                      color="#2dd4a8"
                      delay={0.3}
                    />
                    <StatPill
                      icon={<Flag size={15} />}
                      label="Flagged"
                      value={stats.flagged}
                      color="#e85d75"
                      delay={0.4}
                    />
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Results List */}
            <motion.div className={s.listHeader} variants={itemVariants}>
              <div className={s.listHeaderLeft}>
                <Activity size={14} strokeWidth={2} />
                <span className={s.listHeaderTitle}>Exam History</span>
              </div>
              <span className={s.listHeaderCount}>
                {results.length} result{results.length !== 1 ? "s" : ""}
              </span>
            </motion.div>

            <motion.div
              className={s.list}
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: { staggerChildren: 0.07, delayChildren: 0.2 },
                },
              }}
              initial="hidden"
              animate="visible"
            >
              {results.map((r, index) => {
                const p = pct(r.score, r.total_marks);
                const theme = getScoreTheme(p);
                const isFlagged = r.status === "flagged";

                return (
                  <motion.div
                    key={r.id}
                    className={s.row}
                    variants={{
                      hidden: { opacity: 0, y: 16, scale: 0.98 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        transition: {
                          duration: 0.5,
                          ease: [0.16, 1, 0.3, 1],
                        },
                      },
                    }}
                    whileHover={{
                      y: -3,
                      transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] },
                    }}
                    style={{
                      borderLeftColor: theme.primary,
                      boxShadow: `0 0 0 1px ${theme.border}, inset 3px 0 0 0 ${theme.primary}`,
                    }}
                  >
                    {/* Left: Icon + Title + Status */}
                    <div className={s.rowLeft}>
                      <div
                        className={s.rowIcon}
                        style={{
                          background: theme.bg,
                          color: theme.primary,
                          borderColor: theme.border,
                          boxShadow: `0 0 20px -4px ${theme.glow}`,
                        }}
                      >
                        <FileText size={16} strokeWidth={1.5} />
                      </div>
                      <div className={s.rowInfo}>
                        <div className={s.rowTitleLine}>
                          <h4 className={s.rowTitle}>{r.title}</h4>
                          <span className={s.rowCode}>
                            SCAN-{String(r.id).padStart(4, "0")}
                          </span>
                        </div>
                        <div className={s.rowMeta}>
                          <span
                            className={`${s.rowStatus} ${isFlagged ? s.rowStatusFlagged : s.rowStatusPassed}`}
                          >
                            {isFlagged ? (
                              <ShieldAlert size={10} strokeWidth={2} />
                            ) : (
                              <CheckCircle2 size={10} strokeWidth={2} />
                            )}
                            {r.status}
                          </span>
                          <span className={s.rowDot} />
                          <span className={s.rowDate}>
                            <Calendar size={10} strokeWidth={2} />
                            {r.submit_time
                              ? new Date(r.submit_time).toLocaleDateString(
                                  undefined,
                                  {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  },
                                )
                              : "—"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Center: Score + Bar */}
                    <div className={s.rowCenter}>
                      <div className={s.rowScoreWrap}>
                        <span
                          className={s.rowScore}
                          style={{ color: theme.primary }}
                        >
                          {r.score}
                        </span>
                        <span className={s.rowScoreTotal}>
                          /{r.total_marks}
                        </span>
                      </div>
                      <div className={s.rowBarWrap}>
                        <div className={s.rowBar}>
                          <motion.div
                            className={s.rowBarFill}
                            style={{
                              background: `linear-gradient(90deg, ${theme.primary}, ${theme.primary}88)`,
                              boxShadow: `0 0 12px ${theme.glow}`,
                            }}
                            initial={{ width: 0 }}
                            animate={{ width: `${p}%` }}
                            transition={{
                              duration: 1.2,
                              ease: [0.16, 1, 0.3, 1],
                              delay: 0.5 + index * 0.07,
                            }}
                          />
                        </div>
                        <span className={s.rowPct}>{p}%</span>
                      </div>
                    </div>

                    {/* Right: Details */}
                    <div className={s.rowRight}>
                      <div className={s.rowDetail}>
                        <Clock size={11} strokeWidth={2} />
                        <span>{r.duration_mins}m</span>
                      </div>
                      <div
                        className={`${s.rowDetail} ${r.violation_count > 0 ? s.rowDetailWarn : ""}`}
                      >
                        <AlertTriangle size={11} strokeWidth={2} />
                        <span>{r.violation_count}</span>
                      </div>
                      <div className={s.rowArrowWrap}>
                        <ChevronRight size={16} className={s.rowArrow} />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default StudentResults;
