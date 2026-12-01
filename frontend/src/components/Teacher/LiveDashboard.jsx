import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  getTeacherExams,
  deleteExam,
  connectSocket,
  teacherJoinExam,
  onStudentJoined,
  onStudentSubmitted,
  onViolationAlert,
  onTrustScoreUpdated,
  onCameraFrame,
  removeListener,
} from "../../api";
import { getTrustColor, getTrustLabel } from "../../proctoring";
import LiveGrid from "./LiveGrid";
import s from "./LiveDashboard.module.css";
import Student from "../Auth/student.png";
import {
  BookOpen,
  Users,
  TriangleAlert,
  ShieldCheck,
  Camera,
  ScanFace,
  Trash2,
  BrainCircuit,
  Monitor,
  Mic,
  Search,
  ChevronDown,
  Radar,
  GraduationCap,
  CircleCheck,
  Clock3,
  FileText,
  Activity,
  ChevronRight,
  Video,
  Eye,
  BadgeCheck,
  AlertTriangle,
} from "lucide-react";

const VLABELS = {
  no_face: "😶 No Face",
  multiple_face: "👥 Multi-Face",
  tab_switch: "🔄 Tab Switch",
  object_phone: "📱 Phone",
  object_book: "📖 Book",
  object_laptop: "💻 Laptop",
  speech_detected: "🗣️ Speech",
  virtual_camera: "🎭 Virtual Cam",
  multi_screen: "🖥️ Multi-Screen",
  biometric_fail: "👤 Bio Fail",
  screenshot_attempt: "📸 Screenshot",
  object_device: "🎮 Device",
};

const statusColor = (st) =>
  st === "active"
    ? "var(--success)"
    : st === "warning"
      ? "var(--warning)"
      : st === "submitted"
        ? "var(--info)"
        : "#aaa";

const LiveDashboard = () => {
  const [exams, setExams] = useState([]);
  const [selected, setSelected] = useState(null);
  const [students, setStudents] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [cameraFrames, setCameraFrames] = useState({});
  const [liveStudent, setLiveStudent] = useState(null);
  const [tab, setTab] = useState("monitor");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getTeacherExams()
      .then((r) => setExams(r.data.exams))
      .catch(console.error);
    connectSocket();

    onStudentJoined((data) =>
      setStudents((p) => ({
        ...p,
        [data.studentId]: {
          ...p[data.studentId],
          name: data.studentName,
          status: "active",
          violations: 0,
          lastVio: null,
          trustScore: 100,
        },
      })),
    );

    onViolationAlert((data) => {
      setStudents((p) => ({
        ...p,
        [data.studentId]: {
          ...p[data.studentId],
          violations: (p[data.studentId]?.violations || 0) + 1,
          lastVio: data.type,
          status: "warning",
          trustScore: data.trustScore ?? p[data.studentId]?.trustScore ?? 100,
        },
      }));
      setAlerts((p) => [
        {
          id: Date.now(),
          name: data.studentName,
          type: data.type,
          ts: new Date().toLocaleTimeString(),
          trust: data.trustScore,
        },
        ...p.slice(0, 14),
      ]);
    });

    onTrustScoreUpdated((data) =>
      setStudents((p) => ({
        ...p,
        [data.studentId]: { ...p[data.studentId], trustScore: data.trustScore },
      })),
    );

    onStudentSubmitted((data) =>
      setStudents((p) => ({
        ...p,
        [data.studentId]: { ...p[data.studentId], status: "submitted" },
      })),
    );

    // Real student camera frames are relayed by Socket.IO every few seconds.
    onCameraFrame((data) => {
      if (!data?.studentId || !data?.frame) return;

      const timestamp = data.timestamp || Date.now();

      setCameraFrames((prev) => ({
        ...prev,
        [data.studentId]: {
          ...prev[data.studentId],
          frame: data.frame,
          camType: data.camType || "laptop",
          timestamp,
        },
      }));

      setStudents((prev) => ({
        ...prev,
        [data.studentId]: {
          ...prev[data.studentId],
          name: data.studentName || prev[data.studentId]?.name || "Student",
          cameraOnline: true,
          lastFrameAt: timestamp,
        },
      }));
    });

    return () => {
      [
        "student-joined",
        "violation-alert",
        "trust-score-updated",
        "student-submitted",
        "camera-frame",
      ].forEach((e) => removeListener(e));
    };
  }, []);

  // Mark camera feeds offline when no frame arrives for 12 seconds.
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setStudents((prev) => {
        let changed = false;
        const next = { ...prev };

        Object.entries(next).forEach(([id, student]) => {
          if (!student.lastFrameAt) return;
          const online = now - student.lastFrameAt <= 12000;
          if (student.cameraOnline !== online) {
            next[id] = { ...student, cameraOnline: online };
            changed = true;
          }
        });

        return changed ? next : prev;
      });
    }, 2000);

    return () => clearInterval(timer);
  }, []);

  // Close the live student viewer with Escape and prevent background scrolling.
  useEffect(() => {
    if (!liveStudent) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setLiveStudent(null);
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [liveStudent]);

  const selectExam = (exam) => {
    setSelected(exam);
    setStudents({});
    setCameraFrames({});
    setLiveStudent(null);
    setAlerts([]);
    teacherJoinExam(exam.id);
  };

  const handleDeleteExam = async () => {
    if (!deleteTarget) return;

    setDeleteLoading(true);

    try {
      await deleteExam(deleteTarget.id);

      // Remove deleted exam from UI
      setExams((prev) => prev.filter((exam) => exam.id !== deleteTarget.id));

      // If deleted exam was currently selected
      if (selected?.id === deleteTarget.id) {
        setSelected(null);
        setStudents({});
        setAlerts([]);
        setTab("monitor");
      }

      setDeleteTarget(null);
    } catch (error) {
      console.error("Delete exam error:", error);

      // Keep popup open so user knows deletion failed
      setDeleteTarget((prev) =>
        prev
          ? {
              ...prev,
              deleteError:
                error?.response?.data?.message ||
                "Unable to delete this examination. Please try again.",
            }
          : null,
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const list = Object.entries(students);
  const active = list.filter(
    ([, s]) => s.status === "active" || s.status === "warning",
  ).length;
  const done = list.filter(([, s]) => s.status === "submitted").length;
  const vioTotal = list.reduce((acc, [, s]) => acc + (s.violations || 0), 0);
  const liveViewerStudent = liveStudent ? students[liveStudent.id] : null;

  return (
    <div className={s.page}>
      <div className={s.dashboardHero}>
        <div className={s.heroLeft}>
          <span className={s.heroBadge}>
            <BrainCircuit size={18} />
            AI Examination Command Center
          </span>

          <h1 className={s.heroTitle}>
            Good Morning,
            <br />
            <span>Professor </span>
          </h1>

          <p className={s.heroDescription}>
            Welcome back to your intelligent examination control center. Monitor
            students, detect AI violations in real-time, manage examinations and
            review trust analytics from one dashboard.
          </p>

          <div className={s.heroActions}>
            <button
              onClick={() => navigate("/teacher/create-exam")}
              className={s.primaryHeroBtn}
            >
              Create Examination
            </button>

             <button
               className={s.secondaryHeroBtn}
               onClick={() => {
                 const reportExam = selected || exams[0];
                 if (reportExam?.id) navigate(`/teacher/exam-report/${reportExam.id}`);
               }}
               disabled={!selected && exams.length === 0}
             >
               View Reports
             </button>
          </div>

          <div className={s.heroStats}>
            <div className={s.heroMiniCard}>
              <div className={s.cardGlow}></div>
              <strong>{exams.length}</strong>
              <span>Exams</span>
            </div>

            <div className={s.heroMiniCard}>
              <div className={s.cardGlow}></div>
              <strong>{active}</strong>
              <span>Online</span>
            </div>

            <div className={s.heroMiniCard}>
              <div className={s.cardGlow}></div>
              <strong>{vioTotal}</strong>
              <span>Alerts</span>
            </div>

            <div className={s.heroMiniCard}>
              <div className={s.cardGlow}></div>
              <strong>READY</strong>
              <span>AI Engine</span>
            </div>
          </div>
        </div>

        <div className={s.heroRight}>
          <div className={s.aiSphere}>
            <div className={s.orbit}></div>

            <div className={s.aiCore}>
              <div className={s.coreRing}></div>

              <div className={s.coreText}>
                <ShieldCheck size={42} strokeWidth={2.5} />
              </div>
            </div>

            <div className={s.node + " " + s.node1}></div>
            <div className={s.node + " " + s.node2}></div>
            <div className={s.node + " " + s.node3}></div>
            <div className={s.node + " " + s.node4}></div>
          </div>

          <button
            onClick={() => navigate("/teacher/create-exam")}
            className={s.createExamHero}
          >
            + Create New Examination
          </button>
        </div>
      </div>

      {tab === "grid" && selected ? (
        <LiveGrid examId={selected.id} students={students} />
      ) : (
        <div className={s.layout}>
          {/* =======================
        DASHBOARD OVERVIEW
======================= */}

          <div className={s.overviewSection}>
            <div className={s.overviewHeader}>
              <div>
                <span className={s.sectionBadge}>LIVE ANALYTICS</span>

                <h2 className={s.sectionTitle}>Examination Overview</h2>

                <p className={s.sectionDesc}>
                  Real-time statistics from all connected examinations.
                </p>
              </div>
            </div>

            <div className={s.analyticsGrid}>
              <div className={s.analyticsCard + " " + s.analyticsPurple}>
                <div className={s.analyticsIcon}>
                  <BookOpen size={30} />
                </div>

                <div>
                  <h3>{exams.length}</h3>

                  <p>Total Exams</p>

                  <span>Available</span>
                </div>
              </div>

              <div className={s.analyticsCard + " " + s.analyticsGreen}>
                <div className={s.analyticsIcon}>
                  <Users size={30} />
                </div>

                <div>
                  <h3>{active}</h3>

                  <p>Students Online</p>

                  <span>Live</span>
                </div>
              </div>

              <div className={s.analyticsCard + " " + s.analyticsRed}>
                <div className={s.analyticsIcon}>
                  <AlertTriangle size={30} />
                </div>

                <div>
                  <h3>{vioTotal}</h3>

                  <p>AI Alerts</p>

                  <span>Detected</span>
                </div>
              </div>

              <div className={s.analyticsCard + " " + s.analyticsCyan}>
                <div className={s.analyticsIcon}>
                  <ShieldCheck size={30} />
                </div>

                <div>
                  <h3>READY</h3>
                  <p>AI Engine</p>
                  <span>System Ready</span>
                </div>
              </div>

              <div className={s.analyticsCard + " " + s.analyticsOrange}>
                <div className={s.analyticsIcon}>
                  <CircleCheck size={30} />
                </div>

                <div>
                  <h3>{done}</h3>

                  <p>Completed</p>

                  <span>Submitted</span>
                </div>
              </div>
            </div>
          </div>

          {/* =======================
        SECOND ROW
======================= */}

          <div className={s.secondRow}>
            {/* ======================= LIVE EXAMS ======================= */}

            <div className={s.examPanel}>
              <div className={s.panelHeader}>
                <div>
                  <span className={s.panelBadge}>EXAM MANAGEMENT</span>

                  <h3>Live Examinations</h3>
                </div>

                <button
                  onClick={() => navigate("/teacher/create-exam")}
                  className={s.smallCreateBtn}
                >
                  + New
                </button>
              </div>

              {exams.length === 0 ? (
                <div className={s.emptyPanel}>
                  <div className={s.emptyIllustration}>
                    <BookOpen size={72} />
                  </div>

                  <h4>No Examinations</h4>

                  <p>Create your first examination to start AI monitoring.</p>
                </div>
              ) : (
                <div className={s.examList}>
                  {exams.map((e) => (
                    <div
                      key={e.id}
                      className={`${s.examItem} ${
                        selected?.id === e.id ? s.examItemActive : ""
                      }`}
                      onClick={() => selectExam(e)}
                    >
                      <div className={s.examItemTop}>
                        <div className={s.examTitleWrap}>
                          <h4>{e.title}</h4>

                          <span className={s.liveChip}>LIVE</span>
                        </div>

                        <button
                          type="button"
                          className={s.deleteExamBtn}
                          title="Delete examination"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setDeleteTarget(e);
                          }}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>

                      <div className={s.examInfoRow}>
                        <span>
                          <Clock3 size={15} />
                          {e.duration_mins} min
                        </span>

                        <span>
                          <FileText size={15} />
                          {e.total_marks} Marks
                        </span>
                      </div>

                      <div className={s.examFooter}>
                        <span>
                          <GraduationCap size={22} />
                          {e.attempt_count || 0} Attempts
                        </span>

                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            navigate(`/teacher/exam-report/${e.id}`);
                          }}
                          className={s.reportLink}
                        >
                          <FileText size={16} />
                          Report
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* =======================
        AI HEALTH
======================= */}

            <div className={s.healthPanel}>
              <div className={s.panelHeader}>
                <div>
                  <span className={s.panelBadge}>AI STATUS</span>

                  <h3>Monitoring Engine</h3>
                </div>
              </div>

              <div className={s.healthGrid}>
                <div
                  className={s.healthCard}
                  style={{ background: "#EEF2FF", color: "#4F46E5" }}
                >
                  <span className={s.healthIcon}>
                    <Camera size={26} />
                  </span>

                  <div>
                    <strong>Camera</strong>

                    <p>Connected</p>
                  </div>

                  <span className={s.okDot}></span>
                </div>

                <div
                  className={s.healthCard}
                  style={{ background: "#ECFDF5", color: "#10B981" }}
                >
                  <span className={s.healthIcon}>
                    <ScanFace size={26} />
                  </span>

                  <div>
                    <strong>Face Detection</strong>

                    <p>Active</p>
                  </div>

                  <span className={s.okDot}></span>
                </div>

                <div
                  className={s.healthCard}
                  style={{ background: "#FFF7ED", color: "#F59E0B" }}
                >
                  <span className={s.healthIcon}>
                    <Monitor size={26} />
                  </span>

                  <div>
                    <strong>Browser Lock</strong>

                    <p>Enabled</p>
                  </div>

                  <span className={s.okDot}></span>
                </div>

                <div
                  className={s.healthCard}
                  style={{ background: "#F5F3FF", color: "#7C3AED" }}
                >
                  <span className={s.healthIcon}>
                    <BrainCircuit size={26} />
                  </span>

                  <div>
                <strong>AI Engine</strong>
<p>Ready</p>
                  </div>

                  <span className={s.okDot}></span>
                </div>
              </div>
            </div>
          </div>
          {/* ======================================================
              LIVE STUDENT MONITORING
====================================================== */}

          <div className={s.monitorSection}>
            {/* ================= MONITORING HEADER ================= */}

            <div className={s.sectionHeader}>
              <div>
                <span className={s.sectionBadge}>LIVE SURVEILLANCE</span>

                <h2 className={s.sectionTitle}>Student Monitoring</h2>

                <p className={s.sectionDesc}>
                  AI continuously analyzes every connected student during the
                  examination.
                </p>
              </div>

              <div className={s.monitorLegend}>
                <div>
                  <span className={s.legendDotGreen}></span>
                  Active
                </div>

                <div>
                  <span className={s.legendDotOrange}></span>
                  Warning
                </div>

                <div>
                  <AlertTriangle size={16} color="var(--danger)" />
                  Critical
                </div>
              </div>
            </div>

            {/* ================= MONITOR WORKSPACE ================= */}

            <div className={s.monitorWorkspace}>
              {/* ==================================================
              LEFT — STUDENT MONITORING
    ================================================== */}

              <div className={s.monitorMain}>
                <div className={s.monitorMainHeader}>
                  <div>
                    <span className={s.monitorEyebrow}>ACTIVE STUDENTS</span>

                    <h3>
                      {selected
                        ? `${selected.title} Students`
                        : "Select an Examination"}
                    </h3>
                  </div>

                  {selected && (
                    <span className={s.studentCountBadge}>{active} Active</span>
                  )}
                </div>
                {/* ================= STUDENT TOOLBAR ================= */}

                {selected && list.length > 0 && (
                  <div className={s.studentToolbar}>
                    {/* Search */}
                    <div className={s.studentSearch}>
                      <Search size={16} />

                      <input
                        type="text"
                        placeholder="Search student by name..."
                      />
                    </div>

                    {/* Filters */}
                    <div className={s.studentToolbarActions}>
                      <button type="button" className={s.studentFilterButton}>
                        <Activity size={15} />
                        <span>All Status</span>
                        <ChevronDown size={14} />
                      </button>

                      <button type="button" className={s.studentFilterButton}>
                        <TriangleAlert size={15} />
                        <span>All Alerts</span>
                        <ChevronDown size={14} />
                      </button>
                    </div>
                  </div>
                )}
                {!selected ? (
                  <div className={s.selectExamBox}>
                    <div className={s.selectIllustration}>
                      <Radar size={58} />
                    </div>

                    <h3>Select an Examination</h3>

                    <p>
                      Choose an examination from the live panel to begin AI
                      monitoring.
                    </p>
                  </div>
                ) : list.length === 0 ? (
                  <div className={s.selectExamBox}>
                    <div className={s.selectIllustration}>
                      <GraduationCap size={58} />
                    </div>

                    <h3>No Students Connected</h3>

                    <p>Waiting for students to join this examination.</p>
                  </div>
                ) : (
                  <div className={s.studentGrid}>
                    {list.map(([id, st]) => {
                      const ts = st.trustScore ?? 100;

                      return (
                        <div
                          key={id}
                          className={`${s.studentMonitorCard} ${
                            st.status === "warning" ? s.studentCardWarning : ""
                          }`}
                        >
                          <div className={s.webcamPreview}>
                            <img
                              src={cameraFrames[id]?.frame || Student}
                              alt={`${st.name || "Student"} live camera`}
                            />

                            <div
                              className={`${s.liveBadge} ${
                                st.cameraOnline ? "" : s.liveBadgeOffline
                              }`}
                            >
                              {st.cameraOnline ? "LIVE" : "CAM WAITING"}
                            </div>

                            {st.lastFrameAt && (
                              <span className={s.frameAge}>
                                {st.cameraOnline
                                  ? "Live feed"
                                  : "Last frame received"}
                              </span>
                            )}
                          </div>

                          <div className={s.studentBody}>
                            <div className={s.studentHeader}>
                              <div>
                                <h3>{st.name}</h3>

                                <span
                                  style={{
                                    color: statusColor(st.status),
                                  }}
                                >
                                  {(st.status || "active").toUpperCase()}
                                </span>
                              </div>

                              <div
                                className={s.trustCircle}
                                style={{
                                  "--value": ts,
                                  "--trust": getTrustColor(ts),
                                }}
                              >
                                {ts}%
                              </div>
                            </div>

                            <div className={s.studentMetrics}>
                              <div>
                                <strong>{st.violations || 0}</strong>

                                <span>Violations</span>
                              </div>

                              <div>
                                <strong>{getTrustLabel(ts)}</strong>

                                <span>Trust</span>
                              </div>
                            </div>

                            <div className={s.aiSensors}>
                              <div className={s.sensorItem}>
                                <span>
                                  <Camera size={20} />
                                </span>
                                Camera
                              </div>

                              <div className={s.sensorItem}>
                                <span>
                                  <Eye size={20} />
                                </span>
                                Face
                              </div>

                              <div className={s.sensorItem}>
                                <span>
                                  <Mic size={20} />
                                </span>
                                Audio
                              </div>

                              <div className={s.sensorItem}>
                                <span>
                                  <Monitor size={20} />
                                </span>
                                Screen
                              </div>
                            </div>

                            {st.lastVio && (
                              <div className={s.lastAlert}>
                                <strong>Last Alert</strong>

                                <p>{VLABELS[st.lastVio] || st.lastVio}</p>
                              </div>
                            )}

                            <div className={s.studentActions}>
                              <button
                                type="button"
                                className={s.viewStudentBtn}
                                onClick={() =>
                                  setLiveStudent({
                                    id,
                                    name: st.name || "Student",
                                  })
                                }
                              >
                                <Eye size={17} />

                                <span>View Live</span>

                                <ChevronRight size={17} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ==================================================
              RIGHT — LIVE EXAM CONTROL
    ================================================== */}

              <aside className={s.monitorAside}>
                {/* LIVE EXAM LIST */}

                <div className={s.liveExamPanel}>
                  <div className={s.liveExamHeader}>
                    <div>
                      <span className={s.monitorEyebrow}>EXAM CONTROL</span>

                      <h3>Live Examinations</h3>
                    </div>

                    <span className={s.liveExamCount}>{exams.length}</span>
                  </div>

                  {exams.length === 0 ? (
                    <div className={s.noLiveExams}>
                      <BookOpen size={28} />

                      <p>No examinations available.</p>
                    </div>
                  ) : (
                    <div className={s.liveExamList}>
                      {exams.map((exam) => {
                        const isSelected = selected?.id === exam.id;

                        return (
                          <button
                            key={exam.id}
                            type="button"
                            className={`${s.liveExamItem} ${
                              isSelected ? s.liveExamItemActive : ""
                            }`}
                            onClick={() => selectExam(exam)}
                          >
                            <div className={s.liveExamItemTop}>
                              <div className={s.liveExamStatusDot}>
                                <span></span>
                              </div>

                              <div className={s.liveExamItemInfo}>
                                <strong>{exam.title}</strong>

                                <span>
                                  {exam.duration_mins} min
                                  <i>•</i>
                                  {exam.total_marks} marks
                                </span>
                              </div>

                              {isSelected && (
                                <CircleCheck
                                  size={18}
                                  className={s.examSelectedIcon}
                                />
                              )}
                            </div>

                            <div className={s.liveExamItemBottom}>
                              <span>
                                <Users size={14} />
                                {isSelected
                                  ? `${active} Active`
                                  : "Select to monitor"}
                              </span>

                              <ChevronRight size={15} />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* SELECTED EXAM CONTROL */}

                {selected && (
                  <div className={s.selectedExamPanel}>
                    <div className={s.selectedExamTop}>
                      <div>
                        <span className={s.selectedExamLabel}>
                          SELECTED EXAM
                        </span>

                        <h3>{selected.title}</h3>
                      </div>

                      <span className={s.monitoringStatus}>
                        <span></span>
                        MONITORING
                      </span>
                    </div>

                    <div className={s.selectedExamStats}>
                      <div>
                        <strong>{active}</strong>

                        <span>Active</span>
                      </div>

                      <div>
                        <strong>{vioTotal}</strong>

                        <span>Alerts</span>
                      </div>

                      <div>
                        <strong>{done}</strong>

                        <span>Completed</span>
                      </div>
                    </div>

                    <div className={s.monitorModeButtons}>
                      <button
                        type="button"
                        onClick={() => setTab("monitor")}
                        className={tab === "monitor" ? s.monitorModeActive : ""}
                      >
                        <Eye size={17} />
                        Monitor
                      </button>

                      <button
                        type="button"
                        onClick={() => setTab("grid")}
                        className={tab === "grid" ? s.monitorModeActive : ""}
                      >
                        <Video size={17} />
                        Live Grid
                      </button>
                    </div>
                  </div>
                )}
                {/* ==================================================
          SYSTEM STATUS — UI ONLY
================================================== */}

                <div className={s.systemStatusPanel}>
                  <div className={s.systemStatusHeader}>
                    <div>
                      <span className={s.systemStatusEyebrow}>
                        SYSTEM STATUS
                      </span>

                      <h4>Monitoring Services</h4>
                    </div>

                    <span className={s.systemReadyBadge}>
                      <span></span>
                      READY
                    </span>
                  </div>

                  <div className={s.systemStatusGrid}>
                    {/* AI ENGINE */}

                    <div className={s.systemStatusItem}>
                      <span
                        className={`${s.systemStatusIcon} ${s.systemStatusPurple}`}
                      >
                        <BrainCircuit size={15} />
                      </span>

                      <div>
                        <strong>AI Engine</strong>
                        <small>Ready</small>
                      </div>

                      <span className={s.systemStatusDot}></span>
                    </div>

                    {/* CAMERA */}

                    <div className={s.systemStatusItem}>
                      <span
                        className={`${s.systemStatusIcon} ${s.systemStatusBlue}`}
                      >
                        <Camera size={15} />
                      </span>

                      <div>
                        <strong>Camera</strong>
                        <small>Ready</small>
                      </div>

                      <span className={s.systemStatusDot}></span>
                    </div>

                    {/* AUDIO */}

                    <div className={s.systemStatusItem}>
                      <span
                        className={`${s.systemStatusIcon} ${s.systemStatusOrange}`}
                      >
                        <Mic size={15} />
                      </span>

                      <div>
                        <strong>Audio</strong>
                        <small>Ready</small>
                      </div>

                      <span className={s.systemStatusDot}></span>
                    </div>

                    {/* SCREEN */}

                    <div className={s.systemStatusItem}>
                      <span
                        className={`${s.systemStatusIcon} ${s.systemStatusCyan}`}
                      >
                        <Monitor size={15} />
                      </span>

                      <div>
                        <strong>Screen</strong>
                        <small>Ready</small>
                      </div>

                      <span className={s.systemStatusDot}></span>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </div>

          {/* =========================================================
          AI DETECTION TIMELINE
========================================================= */}

          <div className={s.timelineSection}>
            <div className={s.timelineHeader}>
              <div>
                <span className={s.sectionBadge}>AI EVENTS</span>

                <div className={s.timelineTitleRow}>
                  <div>
                    <h2 className={s.sectionTitle}>
                      Recent Detection Timeline
                    </h2>

                    <p className={s.sectionDesc}>
                      Latest AI-detected events across the selected examination.
                    </p>
                  </div>

                  <div className={s.timelineHeaderActions}>
                    <span className={s.timelineEventCount}>
                      {alerts.length} Events
                    </span>

                    <button type="button" className={s.timelineFilterButton}>
                      <Activity size={14} />
                      <span>All Events</span>
                      <ChevronDown size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {alerts.length === 0 ? (
              <div className={s.emptyTimeline}>
                <div className={s.timelineEmptyIcon}>
                  <BadgeCheck size={42} />
                </div>

                <div>
                  <h3>AI Monitoring is Healthy</h3>

                  <p>No suspicious activities have been detected.</p>
                </div>

                <span className={s.timelineHealthyBadge}>● All Clear</span>
              </div>
            ) : (
              <div className={s.timelineFeed}>
                {alerts.map((a) => {
                  const violationLabel =
                    VLABELS[a.type] || a.type || "Unknown Event";

                  const isCritical =
                    a.type === "multiple_face" ||
                    a.type === "virtual_camera" ||
                    a.type === "multi_screen" ||
                    a.type === "biometric_fail";

                  const severity = isCritical ? "critical" : "warning";

                  return (
                    <article
                      key={a.id}
                      className={`${s.timelineEventCard} ${
                        severity === "critical"
                          ? s.timelineEventCritical
                          : s.timelineEventWarning
                      }`}
                    >
                      {/* Event Indicator */}

                      <div className={s.timelineEventIndicator}>
                        <span></span>
                      </div>

                      {/* Event Content */}

                      <div className={s.timelineEventMain}>
                        <div className={s.timelineEventTop}>
                          <div className={s.timelineEventIdentity}>
                            <span className={s.timelineEventIcon}>
                              <TriangleAlert size={15} />
                            </span>

                            <div>
                              <strong>{violationLabel}</strong>

                              <span>{a.name || "Student"}</span>
                            </div>
                          </div>

                          <span
                            className={`${s.timelineSeverity} ${
                              severity === "critical"
                                ? s.timelineSeverityCritical
                                : s.timelineSeverityWarning
                            }`}
                          >
                            {severity}
                          </span>
                        </div>

                        <div className={s.timelineEventBottom}>
                          <span className={s.timelineEventTime}>
                            <Clock3 size={13} />
                            {a.ts}
                          </span>

                          <span className={s.timelineTrust}>
                            Trust
                            <strong>{a.trust ?? "--"}%</strong>
                          </span>

                          <button
                            type="button"
                            className={s.timelineViewButton}
                          >
                            View Event
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {liveStudent && (
        <div
          className={s.liveViewerOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLiveStudent(null);
          }}
        >
          <div
            className={s.liveViewer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="live-viewer-title"
          >
            <div className={s.liveViewerHeader}>
              <div>
                <span className={s.liveViewerEyebrow}>LIVE STUDENT VIEW</span>
                <h3 id="live-viewer-title">{liveStudent.name}</h3>
              </div>

              <button
                type="button"
                className={s.liveViewerClose}
                onClick={() => setLiveStudent(null)}
                aria-label="Close live student view"
              >
                ×
              </button>
            </div>

            <div className={s.liveViewerBody}>
              {cameraFrames[liveStudent.id]?.frame ? (
                <img
                  src={cameraFrames[liveStudent.id].frame}
                  alt={`${liveStudent.name} live camera feed`}
                  className={s.liveViewerFeed}
                />
              ) : (
                <div className={s.liveViewerEmpty}>
                  <Camera size={42} />
                  <strong>Waiting for camera feed</strong>
                  <span>
                    The student has connected, but no camera frame has arrived
                    yet.
                  </span>
                </div>
              )}

              <div className={s.liveViewerOverlayStatus}>
                <span
                  className={
                    liveViewerStudent?.cameraOnline
                      ? s.viewerStatusDot
                      : s.viewerStatusDotOffline
                  }
                ></span>
                {liveViewerStudent?.cameraOnline
                  ? "Camera feed live"
                  : "Camera feed waiting"}
              </div>
            </div>

            <div className={s.liveViewerStats}>
              <div>
                <span>Status</span>
                <strong
                  style={{ color: statusColor(liveViewerStudent?.status) }}
                >
                  {(liveViewerStudent?.status || "active").toUpperCase()}
                </strong>
              </div>
              <div>
                <span>Trust</span>
                <strong>{liveViewerStudent?.trustScore ?? 100}%</strong>
              </div>
              <div>
                <span>Violations</span>
                <strong>{liveViewerStudent?.violations || 0}</strong>
              </div>
              <div>
                <span>Camera</span>
                <strong>
                  {liveViewerStudent?.cameraOnline ? "Connected" : "Waiting"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className={s.deleteOverlay}>
          <div
            className={s.deleteModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-exam-title"
          >
            <button
              type="button"
              className={s.deleteCloseBtn}
              onClick={() => {
                if (!deleteLoading) {
                  setDeleteTarget(null);
                }
              }}
              disabled={deleteLoading}
              aria-label="Close"
            >
              ×
            </button>

            <div className={s.deleteIconBox}>
              <Trash2 size={30} />
            </div>

            <div className={s.deleteModalContent}>
              <span className={s.deleteModalBadge}>EXAM MANAGEMENT</span>

              <h3 id="delete-exam-title">Delete Examination?</h3>

              <p>
                Are you sure you want to delete
                <strong> "{deleteTarget.title}" </strong>?
              </p>

              <div className={s.deleteWarning}>
                <ShieldCheck size={18} />

                <span>
                  The examination will be removed from your active exam list.
                  Student results and history will remain preserved.
                </span>
              </div>

              {deleteTarget.deleteError && (
                <div className={s.deleteError}>{deleteTarget.deleteError}</div>
              )}
            </div>

            <div className={s.deleteModalActions}>
              <button
                type="button"
                className={s.deleteCancelBtn}
                onClick={() => setDeleteTarget(null)}
                disabled={deleteLoading}
              >
                Cancel
              </button>

              <button
                type="button"
                className={s.deleteConfirmBtn}
                onClick={handleDeleteExam}
                disabled={deleteLoading}
              >
                {deleteLoading ? (
                  <>
                    <span className={s.deleteSpinner}></span>
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={17} />
                    Delete Examination
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          STUDENT DETAIL DRAWER — UI ONLY
========================================================= */}

      {liveStudent && (
        <div
          className={s.studentDrawerOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setLiveStudent(null);
            }
          }}
        >
          <aside
            className={s.studentDrawer}
            role="dialog"
            aria-modal="true"
            aria-label="Student monitoring details"
          >
            {/* HEADER */}

            <div className={s.studentDrawerHeader}>
              <div>
                <span className={s.studentDrawerBadge}>STUDENT MONITOR</span>

                <h2>{liveStudent.name || "Student"}</h2>

                <span className={s.studentDrawerStatus}>
                  <span></span>
                  Active Monitoring
                </span>
              </div>

              <button
                type="button"
                className={s.studentDrawerClose}
                onClick={() => setLiveStudent(null)}
                aria-label="Close student monitor"
              >
                ×
              </button>
            </div>

            {/* CAMERA PREVIEW */}

            <div className={s.studentDrawerCamera}>
              <img
                src={cameraFrames[liveStudent.id]?.frame || Student}
                alt={`${liveStudent.name || "Student"} preview`}
              />

              <span className={s.studentDrawerLive}>
                <span></span>
                LIVE PREVIEW
              </span>

              <span className={s.studentDrawerCameraLabel}>Camera Feed</span>
            </div>

            {/* QUICK STATS */}

            <div className={s.studentDrawerStats}>
              <div className={s.studentDrawerStat}>
                <span>TRUST SCORE</span>

                <strong>{liveViewerStudent?.trustScore ?? 100}%</strong>
              </div>

              <div className={s.studentDrawerStat}>
                <span>VIOLATIONS</span>

                <strong>{liveViewerStudent?.violations ?? 0}</strong>
              </div>

              <div className={s.studentDrawerStat}>
                <span>STATUS</span>

                <strong className={s.drawerStatusValue}>
                  {(liveViewerStudent?.status || "active").toUpperCase()}
                </strong>
              </div>
            </div>

            {/* TABS */}

            <div className={s.studentDrawerTabs}>
              <button type="button" className={s.studentDrawerTabActive}>
                <Eye size={15} />
                Monitoring
              </button>

              <button type="button" className={s.studentDrawerTab}>
                <AlertTriangle size={15} />
                Violations
              </button>

              <button type="button" className={s.studentDrawerTab}>
                <Activity size={15} />
                Trust History
              </button>
            </div>

            {/* MONITORING CONTENT */}

            <div className={s.studentDrawerContent}>
              <div className={s.drawerSectionTitle}>
                <span>SENSOR STATUS</span>

                <small>Monitoring channels</small>
              </div>

              <div className={s.drawerSensors}>
                <div className={s.drawerSensor}>
                  <span className={s.drawerSensorIcon}>
                    <Camera size={16} />
                  </span>

                  <div>
                    <strong>Camera</strong>
                    <small>Ready</small>
                  </div>

                  <span className={s.drawerSensorDot}></span>
                </div>

                <div className={s.drawerSensor}>
                  <span className={s.drawerSensorIcon}>
                    <ScanFace size={16} />
                  </span>

                  <div>
                    <strong>Face Detection</strong>
                    <small>Ready</small>
                  </div>

                  <span className={s.drawerSensorDot}></span>
                </div>

                <div className={s.drawerSensor}>
                  <span className={s.drawerSensorIcon}>
                    <Mic size={16} />
                  </span>

                  <div>
                    <strong>Audio Monitor</strong>
                    <small>Ready</small>
                  </div>

                  <span className={s.drawerSensorDot}></span>
                </div>

                <div className={s.drawerSensor}>
                  <span className={s.drawerSensorIcon}>
                    <Monitor size={16} />
                  </span>

                  <div>
                    <strong>Screen Monitor</strong>
                    <small>Ready</small>
                  </div>

                  <span className={s.drawerSensorDot}></span>
                </div>
              </div>

              {/* LAST EVENT */}

              <div className={s.drawerEvent}>
                <div className={s.drawerEventIcon}>
                  <AlertTriangle size={17} />
                </div>

                <div>
                  <span>LAST DETECTION</span>

                  <strong>
                    {liveViewerStudent?.lastVio
                      ? VLABELS[liveViewerStudent.lastVio] ||
                        liveViewerStudent.lastVio
                      : "No suspicious activity"}
                  </strong>
                </div>
              </div>
            </div>

            {/* FOOTER */}

            <div className={s.studentDrawerFooter}>
              <button
                type="button"
                className={s.drawerSecondaryButton}
                onClick={() => setLiveStudent(null)}
              >
                Close
              </button>

              <button type="button" className={s.drawerPrimaryButton}>
                <Eye size={16} />
                Open Live View
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default LiveDashboard;
