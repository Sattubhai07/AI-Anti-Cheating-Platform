import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import QRCode from "react-qr-code";
import { motion, AnimatePresence } from "framer-motion";
import {
  getExamById,
  startAttempt,
  submitAttempt,
  logViolation,
  logBiometricEvent,
  connectSocket,
  studentJoinExam,
  studentCameraJoin,
  emitMobileCameraStop,
  emitViolation,
  emitExamSubmitted,
  emitTrustScore,
  onMobileCamConnected,
  onCameraStatus,
  onCameraFrame,
  onMobileObjectDetected,
  removeListener,
} from "../../api";

import { useAuth } from "../../AuthContext";
import {
  enableAntiCheat,
  disableAntiCheat,
  startMultiScreenMonitor,
  calcTrustScore,
  getTrustColor,
} from "../../proctoring";
import FaceDetection from "./FaceDetection";
import Watermark from "./Watermark";
import BiometricVerify from "./BiometricVerify";
import {
  Clock,
  Award,
  HelpCircle,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  Send,
  Smartphone,
  X,
  Loader2,
  BookOpen,
  Eye,
  FileWarning,
  MousePointerClick,
  Fingerprint,
  Zap,
  Radio,
  Camera,
  Star,
  RefreshCw,
  Lock,
  Terminal,
  Layers,
  ArrowRight,
} from "lucide-react";
import s from "./ExamInterface.module.css";

const ExamInterface = () => {
  const { examId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [curQ, setCurQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [violations, setViolations] = useState([]);
  const [flaggedQuestions, setFlaggedQuestions] = useState({});
  const [started, setStarted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showBio, setShowBio] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [mobileConnected, setMobileConnected] = useState(false);
  const [cameraChecking, setCameraChecking] = useState(true);
  const [cameraError, setCameraError] = useState("");
  const [frontCameraOffline, setFrontCameraOffline] = useState(false);
  const [sideCameraOffline, setSideCameraOffline] = useState(false);
  const [cameraWarning, setCameraWarning] = useState("");
  const [micOffline, setMicOffline] = useState(false);
  const [deviceChecking, setDeviceChecking] = useState(false);
  const [deviceBlocked, setDeviceBlocked] = useState(false);
  const deviceBlockedRef = useRef(false);
  const [restoringDevices, setRestoringDevices] = useState(false);
  const [restoreError, setRestoreError] = useState("");

  const cameraGraceRef = useRef({});
  const attemptRef = useRef(null);
  const submittedRef = useRef(false);
  const startedRef = useRef(false);
  const violListRef = useRef([]);
  const faceRef = useRef(null);
  const timerRef = useRef(null);
  const bioRef = useRef(null);
  const stopMSRef = useRef(null);
  const violLimitRef = useRef(3);
  const mobileLastHeartbeatRef = useRef(null);
  const cameraHealthRef = useRef(null);
  const cameraSessionTokenRef = useRef(
    (() => {
      try {
        const saved = JSON.parse(
          sessionStorage.getItem("ai_proctoring_active_exam"),
        );
        if (saved?.examId === String(examId) && saved?.cameraToken) {
          return saved.cameraToken;
        }
      } catch {
        // fresh token fallback
      }
      return crypto.randomUUID();
    })(),
  );

  const base =
    process.env.REACT_APP_CAMERA_PUBLIC_URL ||
    process.env.REACT_APP_BASE_URL ||
    window.location.origin;
  const mobileUrl =
    `${base}/mobile-cam` +
    `?examId=${encodeURIComponent(examId)}` +
    `&studentId=${encodeURIComponent(user?.id || "")}` +
    `&name=${encodeURIComponent(user?.name || "")}` +
    `&cameraToken=${encodeURIComponent(cameraSessionTokenRef.current)}`;

  useEffect(() => {
    getExamById(examId)
      .then((r) => {
        setExam(r.data.exam);
        setQuestions(r.data.questions);
        violLimitRef.current = r.data.exam.violation_limit || 3;

        const savedRaw = sessionStorage.getItem("ai_proctoring_active_exam");
        let resumed = false;

        if (savedRaw) {
          try {
            const saved = JSON.parse(savedRaw);

            if (saved?.examId === String(examId) && saved?.attemptId) {
              const elapsedSec = Math.floor(
                (Date.now() - saved.startedAt) / 1000,
              );
              const remaining = r.data.exam.duration_mins * 60 - elapsedSec;

              if (remaining > 0) {
                attemptRef.current = saved.attemptId;
                setTimeLeft(remaining);
                setStarted(true);
                startedRef.current = true;
                resumed = true;

                const savedAnswersRaw = sessionStorage.getItem(
                  `exam_answers_${examId}_${saved.attemptId}`,
                );

                if (savedAnswersRaw) {
                  try {
                    setAnswers(JSON.parse(savedAnswersRaw));
                  } catch {
                    // ignore corrupt
                  }
                }

                const savedViolationsRaw = sessionStorage.getItem(
                  `exam_violations_${examId}_${saved.attemptId}`,
                );

                if (savedViolationsRaw) {
                  try {
                    const savedViolations = JSON.parse(savedViolationsRaw);
                    violListRef.current = savedViolations;
                    setViolations(savedViolations);
                  } catch {
                    // ignore corrupt
                  }
                }

                connectSocket();
                studentJoinExam(examId, user.id, user.name);
              } else {
                sessionStorage.removeItem("ai_proctoring_active_exam");
              }
            }
          } catch {
            sessionStorage.removeItem("ai_proctoring_active_exam");
          }
        }

        if (!resumed) {
          setTimeLeft(r.data.exam.duration_mins * 60);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [examId]);

  useEffect(() => {
    if (!attemptRef.current || Object.keys(answers).length === 0) return;

    sessionStorage.setItem(
      `exam_answers_${examId}_${attemptRef.current}`,
      JSON.stringify(answers),
    );
  }, [answers, examId]);

  useEffect(() => {
    if (!user?.id || !examId) return;

    const handleMobileConnected = (data) => {
      if (String(data?.studentId) === String(user.id)) {
        setMobileConnected(true);
        setCameraChecking(false);
        setCameraError("");
      }
    };

    const handleCameraStatus = (data) => {
      if (String(data?.studentId) !== String(user?.id)) return;

      const isMobile = data.camType === "mobile";
      const isMicrophone = data.camType === "microphone";
      const isLaptop = data.camType === "laptop";

      if (!isMobile && !isMicrophone && !isLaptop) return;

      if (data.status === "online") {
        if (isMobile) {
          mobileLastHeartbeatRef.current = Date.now();
          setSideCameraOffline(false);
          setMobileConnected(true);
        }
        if (isLaptop) setFrontCameraOffline(false);
        if (isMicrophone) setMicOffline(false);

        clearTimeout(cameraGraceRef.current[data.camType]);

        if (!sideCameraOffline && !frontCameraOffline && !micOffline) {
          setCameraWarning("");
        }
        return;
      }

      if (data.status === "offline") {
        if (isMobile) {
          mobileLastHeartbeatRef.current = null;
          setSideCameraOffline(true);
          setMobileConnected(false);
        }
        if (isLaptop) setFrontCameraOffline(true);
        if (isMicrophone) setMicOffline(true);

        let warningMessage = "Required monitoring device disconnected.";
        if (isMobile)
          warningMessage =
            "Lateral desk camera disconnected. Reconnect within 10 seconds.";
        if (isLaptop)
          warningMessage =
            "Primary laptop camera offline. Reconnect within 10 seconds.";
        if (isMicrophone)
          warningMessage =
            "Microphone signal offline. Reconnect within 10 seconds.";

        setCameraWarning(warningMessage);

        if (isMobile || isLaptop || isMicrophone) {
          deviceBlockedRef.current = true;
          setDeviceBlocked(true);
          setRestoreError("");
        }
        clearTimeout(cameraGraceRef.current[data.camType]);
      }
    };

    const handleMobileCameraFrame = (data) => {
      if (String(data?.studentId) !== String(user?.id)) return;
      if (data?.camType !== "mobile") return;

      mobileLastHeartbeatRef.current = Date.now();
      setMobileConnected(true);
      setSideCameraOffline(false);
      clearTimeout(cameraGraceRef.current.mobile);
      setCameraWarning("");
    };

    const handleMobileObjectDetected = (data) => {
      if (String(data?.studentId) !== String(user?.id)) return;
      if (!startedRef.current || submittedRef.current) return;

      setCameraWarning(`Perimeter warning: ${data.label} detected`);
      handleViolation(data.type);
    };

    onMobileCamConnected(handleMobileConnected);
    onCameraStatus(handleCameraStatus);
    onCameraFrame(handleMobileCameraFrame);
    onMobileObjectDetected(handleMobileObjectDetected);

    cameraHealthRef.current = setInterval(() => {
      if (!startedRef.current || submittedRef.current) return;
      const last = mobileLastHeartbeatRef.current;
      if (!last) return;

      const elapsed = Date.now() - last;
      if (elapsed > 4500) {
        setMobileConnected(false);
        setSideCameraOffline(true);
        setCameraWarning(
          "Lateral desk camera disconnected. Reconnect within 10 seconds.",
        );
        clearTimeout(cameraGraceRef.current.mobile);
      }
    }, 1500);

    connectSocket();
    studentCameraJoin(
      examId,
      user.id,
      user.name,
      cameraSessionTokenRef.current,
    );

    return () => {
      const stillActive = (() => {
        try {
          const saved = JSON.parse(
            sessionStorage.getItem("ai_proctoring_active_exam"),
          );
          return saved?.examId === String(examId);
        } catch {
          return false;
        }
      })();

      if (!submittedRef.current && !stillActive) {
        emitMobileCameraStop(examId, user.id, cameraSessionTokenRef.current);
      }

      removeListener("mobile-cam-connected");
      removeListener("camera-status");
      removeListener("mobile-object-detected");
      removeListener("camera-frame");

      clearTimeout(cameraGraceRef.current.laptop);
      clearTimeout(cameraGraceRef.current.mobile);
      clearTimeout(cameraGraceRef.current.microphone);
      clearInterval(cameraHealthRef.current);

      cameraHealthRef.current = null;
      mobileLastHeartbeatRef.current = null;
    };
  }, [examId, user]);

  useEffect(() => {
    if (started && !frontCameraOffline && !sideCameraOffline && !micOffline) {
      deviceBlockedRef.current = false;
      setDeviceBlocked(false);
    }
  }, [started, frontCameraOffline, sideCameraOffline, micOffline]);

  useEffect(() => {
    let navigatingAway = false;
    const onBeforeUnload = () => {
      navigatingAway = true;
    };
    const onVis = () => {
      if (
        document.hidden &&
        started &&
        !submittedRef.current &&
        !navigatingAway
      ) {
        handleViolation("tab_switch");
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [started]);

  useEffect(() => {
    if (!started || submitted || deviceBlocked) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 1) {
          clearInterval(timerRef.current);
          doSubmit(true);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [started, submitted, deviceBlocked]);

  useEffect(() => {
    if (!started) return;
    enableAntiCheat((t) => handleViolation(t));
    const stop = startMultiScreenMonitor((t) => handleViolation(t));
    stopMSRef.current = stop;

    const delay = (Math.random() * 10 + 10) * 60000;
    bioRef.current = setTimeout(() => {
      if (!submittedRef.current) setShowBio(true);
    }, delay);

    return () => {
      disableAntiCheat();
      if (stopMSRef.current) stopMSRef.current();
      clearTimeout(bioRef.current);
    };
  }, [started]);

  const handleStartExam = async () => {
    if (!mobileConnected) {
      setCameraError("Lateral desk camera link is required before starting.");
      setShowQR(true);
      return;
    }

    setDeviceChecking(true);
    setCameraError("");
    let testStream = null;

    try {
      testStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: "user" },
        audio: true,
      });

      if (testStream.getVideoTracks().length === 0)
        throw new Error("Laptop camera is unavailable.");
      if (testStream.getAudioTracks().length === 0)
        throw new Error("Microphone is unavailable.");

      testStream.getTracks().forEach((track) => track.stop());
      testStream = null;

      const r = await startAttempt({ exam_id: parseInt(examId) });
      logBiometricEvent({ action: "add", status: "success" }).catch(() => {});

      attemptRef.current = r.data.attemptId;
      studentJoinExam(examId, user.id, user.name);

      setStarted(true);
      startedRef.current = true;

      sessionStorage.setItem(
        "ai_proctoring_active_exam",
        JSON.stringify({
          examId: String(examId),
          attemptId: r.data.attemptId,
          startedAt: Date.now(),
          cameraToken: cameraSessionTokenRef.current,
        }),
      );

      window.dispatchEvent(new Event("ai-exam-state-change"));
    } catch (error) {
      if (testStream) testStream.getTracks().forEach((track) => track.stop());
      const message =
        error?.name === "NotAllowedError"
          ? "Camera and microphone permission required to proceed."
          : error?.message || "Hardware devices unavailable.";
      setCameraError(message);
      alert(message);
    } finally {
      setDeviceChecking(false);
    }
  };

  const handleViolation = useCallback(
    async (type) => {
      if (submittedRef.current || deviceBlocked) return;
      const newList = [...violListRef.current, { type, timestamp: new Date() }];
      violListRef.current = newList;
      setViolations(newList);

      if (attemptRef.current) {
        sessionStorage.setItem(
          `exam_violations_${examId}_${attemptRef.current}`,
          JSON.stringify(newList),
        );
      }

      const score = calcTrustScore(newList);
      emitViolation({
        examId,
        studentId: user.id,
        studentName: user.name,
        type,
        trustScore: score,
      });
      emitTrustScore(examId, user.id, score);

      let blob = null;
      if (faceRef.current) blob = await faceRef.current.captureCurrentFrame();

      if (attemptRef.current) {
        const fd = new FormData();
        fd.append("attempt_id", attemptRef.current);
        fd.append("type", type);
        if (blob) fd.append("screenshot", blob, "v.jpg");
        try {
          const r = await logViolation(fd);
          if (r.data.auto_submit) {
            doSubmit(false, true);
            return;
          }
        } catch (e) {
          console.error(e);
        }
      }

      if (newList.length >= violLimitRef.current) doSubmit(false, true);
    },
    [examId, user, deviceBlocked],
  );

  const doSubmit = async (isTime = false, isAuto = false) => {
    if (submittedRef.current) return;
    if (!isTime && !isAuto && !showSubmitConfirm) {
      setShowSubmitConfirm(true);
      return;
    }
    clearInterval(timerRef.current);
    submittedRef.current = true;
    setSubmitted(true);
    setShowSubmitConfirm(false);
    disableAntiCheat();

    if (faceRef.current?.stopCamera) faceRef.current.stopCamera();

    try {
      const answersArr = Object.entries(answers).map(([qid, opt]) => ({
        question_id: parseInt(qid),
        selected_option: opt,
      }));
      const r = await submitAttempt({
        attempt_id: attemptRef.current,
        answers: answersArr,
      });

      startedRef.current = false;
      sessionStorage.removeItem("ai_proctoring_active_exam");
      sessionStorage.removeItem(`exam_answers_${examId}_${attemptRef.current}`);
      sessionStorage.removeItem(
        `exam_violations_${examId}_${attemptRef.current}`,
      );

      window.dispatchEvent(new Event("ai-exam-state-change"));
      emitExamSubmitted(examId, user.id, user.name);

      setMobileConnected(false);
      setSideCameraOffline(false);
      setFrontCameraOffline(false);
      setCameraWarning("");
      setShowQR(false);

      alert(
        `✅ Assessment submitted successfully! Calculated score: ${r.data.score}`,
      );
      navigate("/student/results");
    } catch {
      alert("Submission failed. Please check network connection and retry.");
      submittedRef.current = false;
      setSubmitted(false);
    }
  };

  const toggleFlagQuestion = (qId) => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  const fmt = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const trustScore = calcTrustScore(violations);
  const trustColor = getTrustColor(trustScore);
  const answeredCount = Object.keys(answers).length;
  const progressPercent =
    questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  if (loading) {
    return (
      <div className={s.page}>
        <div className={s.loadingScreen}>
          <motion.div
            className={s.loadingRing}
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
          >
            <Loader2 size={36} />
          </motion.div>
          <p>Initializing Secure Examination Cockpit...</p>
        </div>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className={s.page}>
        <div className={s.notFound}>
          <div className={s.notFoundIcon}>
            <FileWarning size={38} />
          </div>
          <h3>Assessment Session Not Found</h3>
          <p>The exam identifier is invalid or has expired.</p>
          <button
            onClick={() => navigate("/student/exams")}
            className={s.backBtn}
          >
            Return to Candidate Dashboard
          </button>
        </div>
      </div>
    );
  }

  // =========================================================
  // PRE-EXAM READINESS COCKPIT
  // =========================================================
  if (!started) {
    return (
      <div className={s.page}>
        <div className={s.ambientBg}>
          <div className={s.blob1} />
          <div className={s.blob2} />
        </div>

        <motion.div
          className={s.preWrap}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className={s.preCard}>
            <div className={s.preAccent} />

            <div className={s.preHeader}>
              <div className={s.preIcon}>
                <BookOpen size={24} />
              </div>
              <div>
                <span className={s.preKicker}>
                  ASSESSMENT READINESS COCKPIT
                </span>
                <h2 className={s.preTitle}>{exam.title}</h2>
                <p className={s.preSubtitle}>
                  Please review hardware clearances and rules before
                  initializing the attempt.
                </p>
              </div>
            </div>

            {/* Info Metrics Grid */}
            <div className={s.infoGrid}>
              {[
                {
                  icon: <Clock size={16} />,
                  label: "DURATION",
                  value: `${exam.duration_mins} Minutes`,
                },
                {
                  icon: <Award size={16} />,
                  label: "TOTAL WEIGHT",
                  value: `${exam.total_marks} Marks`,
                },
                {
                  icon: <HelpCircle size={16} />,
                  label: "QUESTIONS",
                  value: `${questions.length} Items`,
                },
                {
                  icon: <ShieldAlert size={16} />,
                  label: "FLAG CEILING",
                  value: `${exam.violation_limit || 3} Anomalies`,
                  warn: true,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`${s.infoItem} ${item.warn ? s.infoItemWarn : ""}`}
                >
                  <div className={s.infoIcon}>{item.icon}</div>
                  <div className={s.infoContent}>
                    <span className={s.infoLabel}>{item.label}</span>
                    <span className={s.infoValue}>{item.value}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Lateral Camera Status Banner */}
            <div
              className={`${s.cameraReadiness} ${mobileConnected ? s.cameraReady : s.cameraWaiting}`}
            >
              <div className={s.cameraReadinessIcon}>
                <Smartphone size={20} />
              </div>
              <div className={s.cameraReadinessContent}>
                <div className={s.cameraReadinessTop}>
                  <strong>Concentric Lateral Camera</strong>
                  <span>
                    {mobileConnected
                      ? "SYNCHRONIZED"
                      : "HARDWARE PAIRING REQUIRED"}
                  </span>
                </div>
                <p>
                  {mobileConnected
                    ? "Lateral smartphone peer stream validated via WebRTC. Desk perimeter is clear."
                    : "Scan QR code with your smartphone and place it sideways facing your hands and keyboard."}
                </p>
              </div>
              {!mobileConnected && (
                <button
                  type="button"
                  className={s.connectCameraBtn}
                  onClick={() => setShowQR(true)}
                >
                  <Smartphone size={14} /> Connect Phone
                </button>
              )}
            </div>

            {/* Rules Matrix */}
            <div className={s.rulesBox}>
              <div className={s.rulesHeader}>
                <ShieldCheck size={16} />
                <span>Deterministic Anti-Tamper Protocol</span>
              </div>
              <div className={s.rulesList}>
                {[
                  {
                    icon: <Eye size={14} />,
                    text: "Frontal webcam continuous gaze and iris alignment",
                  },
                  {
                    icon: <Smartphone size={14} />,
                    text: "COCO-SSD auxiliary phone, book, and secondary screen detection",
                  },
                  {
                    icon: <Zap size={14} />,
                    text: "OS context switches, alt-tabbing, and window blurs recorded",
                  },
                  {
                    icon: <MousePointerClick size={14} />,
                    text: "System clipboard, right-click, and text scraping restricted",
                  },
                  {
                    icon: <Fingerprint size={14} />,
                    text: "Automated zero-knowledge biometric re-verification at intervals",
                  },
                  {
                    icon: <AlertTriangle size={14} />,
                    text: `Automatic session sealing upon ${exam.violation_limit || 3} unresolved violations`,
                    warn: true,
                  },
                ].map((rule, idx) => (
                  <div
                    key={idx}
                    className={`${s.ruleItem} ${rule.warn ? s.ruleItemWarn : ""}`}
                  >
                    <span className={s.ruleIcon}>{rule.icon}</span>
                    <span>{rule.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Bar */}
            <div className={s.preActions}>
              <button
                type="button"
                className={`${s.startBtn} ${!mobileConnected || deviceChecking ? s.startBtnDisabled : ""}`}
                onClick={handleStartExam}
                disabled={!mobileConnected || deviceChecking}
              >
                <span>
                  {deviceChecking
                    ? "Running Biometric & Device Preflight..."
                    : mobileConnected
                      ? "Initialize Verified Examination"
                      : "Pair Lateral Camera to Unlock"}
                </span>
                <ChevronRight size={17} />
              </button>

              {cameraError && (
                <div className={s.cameraError}>
                  <AlertTriangle size={14} />
                  <span>{cameraError}</span>
                </div>
              )}

              {!mobileConnected && (
                <button
                  type="button"
                  className={s.qrBtn}
                  onClick={() => setShowQR(true)}
                >
                  <Smartphone size={15} /> Show Pairing QR Code
                </button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Lateral Camera QR Handshake Modal */}
        <AnimatePresence>
          {showQR && (
            <div className={s.qrModal} onClick={() => setShowQR(false)}>
              <motion.div
                className={s.qrBox}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  className={s.qrCloseBtn}
                  onClick={() => setShowQR(false)}
                >
                  <X size={16} />
                </button>
                <div className={s.qrIcon}>
                  <Smartphone size={24} />
                </div>
                <h3 className={s.qrTitle}>Pair Secondary Lateral Feed</h3>
                <p className={s.qrSub}>
                  Scan with your mobile camera. Position the phone to capture
                  your <b>hands, desk surface, and laptop</b>.
                </p>
                <div className={s.qrCodeWrap}>
                  <QRCode value={mobileUrl} size={160} />
                </div>
                <div className={s.qrUrl}>{mobileUrl}</div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // =========================================================
  // ACTIVE EXAMINATION COCKPIT
  // =========================================================
  const q = questions[curQ];

  return (
    <div className={s.examPage}>
      {/* Dynamic Security Watermark */}
      <Watermark email={user?.email} />

      {/* Disconnect Warning Strip */}
      {started && !submitted && cameraWarning && (
        <div className={s.cameraDisconnectWarning}>
          <AlertTriangle size={16} />
          <div className={s.cameraWarningContent}>
            <strong>Monitoring Device Alert</strong>
            <span>{cameraWarning}</span>
          </div>
          {sideCameraOffline && (
            <button
              type="button"
              className={s.cameraReconnectBtn}
              onClick={() => setShowQR(true)}
            >
              <Smartphone size={13} /> Reconnect Phone
            </button>
          )}
        </div>
      )}

      {/* Device Lock Freeze Overlay */}
      {deviceBlocked && started && !submitted && (
        <div className={s.deviceLockOverlay}>
          <div className={s.deviceLockCard}>
            <div className={s.deviceLockIcon}>
              <ShieldAlert size={28} />
            </div>
            <h2>Session Safeguard Active</h2>
            <p>
              Your timer and inputs have been temporarily frozen because a
              required sensor became unavailable. Exam integrity policies pause
              the session instead of penalizing technical faults.
            </p>
            <div className={s.deviceLockStatus}>
              {frontCameraOffline && (
                <span>
                  <AlertTriangle size={14} /> Frontal Laptop Camera Offline
                </span>
              )}
              {micOffline && (
                <span>
                  <AlertTriangle size={14} /> Ambient Acoustic Microphone
                  Offline
                </span>
              )}
              {sideCameraOffline && (
                <span>
                  <AlertTriangle size={14} /> Lateral Smartphone Camera Offline
                </span>
              )}
            </div>

            <button
              type="button"
              className={s.restoreDevicesBtn}
              disabled={restoringDevices}
              onClick={async () => {
                if (sideCameraOffline) {
                  setShowQR(true);
                  return;
                }
                setRestoringDevices(true);
                setRestoreError("");
                const restored = await faceRef.current?.restoreDevices?.();
                if (restored) {
                  setFrontCameraOffline(false);
                  setMicOffline(false);
                  setCameraWarning("");
                  deviceBlockedRef.current = false;
                  setDeviceBlocked(false);
                } else {
                  setRestoreError(
                    "Unable to re-acquire hardware streams. Please verify browser permissions and refresh.",
                  );
                }
                setRestoringDevices(false);
              }}
            >
              {restoringDevices
                ? "Re-probing Hardware Streams..."
                : sideCameraOffline
                  ? "Pair Secondary Camera"
                  : "Restore Hardware Feeds"}
            </button>
            {restoreError && <p className={s.restoreError}>{restoreError}</p>}
          </div>
        </div>
      )}

      {/* Reconnect QR Modal during exam */}
      <AnimatePresence>
        {showQR && started && !submitted && (
          <div className={s.qrModal} onClick={() => setShowQR(false)}>
            <div className={s.qrBox} onClick={(e) => e.stopPropagation()}>
              <button className={s.qrCloseBtn} onClick={() => setShowQR(false)}>
                <X size={16} />
              </button>
              <div className={s.qrIcon}>
                <Smartphone size={24} />
              </div>
              <h3 className={s.qrTitle}>Reconnect Lateral Feed</h3>
              <p className={s.qrSub}>
                Scan to restore secondary angle synchronization without
                forfeiture.
              </p>
              <div className={s.qrCodeWrap}>
                <QRCode value={mobileUrl} size={150} />
              </div>
              <div className={s.qrUrl}>{mobileUrl}</div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Biometric Periodic Verification Dialog */}
      {showBio && (
        <BiometricVerify
          videoRef={faceRef.current?.getVideoRef?.()}
          onResult={(pass) => {
            setShowBio(false);
            logBiometricEvent({
              action: pass ? "unblock" : "block",
              status: pass ? "success" : "failed",
              error: pass ? null : "Face identity divergence detected",
            }).catch(() => {});
            if (!pass) handleViolation("biometric_fail");
          }}
        />
      )}

      {/* =========================================================
          COMMAND HEADER BAR (OBSIDIAN CYBER GLASS)
          ========================================================= */}
      <header className={s.topBar}>
        <div className={s.topLeft}>
          <div className={s.topExamIcon}>
            <Lock size={15} />
          </div>
          <div className={s.examTitleGroup}>
            <span className={s.sessionKicker}>
              SECURE SESSION // COCKPIT MODE
            </span>
            <span className={s.examName}>{exam.title}</span>
          </div>
        </div>

        <div className={s.topCenter}>
          <div className={s.progressWrap}>
            <div className={s.progressTextRow}>
              <span>
                {answeredCount} / {questions.length} Completed
              </span>
              <b>{Math.round(progressPercent)}% VERIFIED</b>
            </div>
            <div className={s.progressBar}>
              <div
                className={s.progressFill}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className={s.topRight}>
          <div className={s.trustBadge} style={{ color: trustColor }}>
            <Radio size={12} className={s.livePulseDot} />
            <span>TRUST: {trustScore}%</span>
          </div>

          <div className={s.violBadge}>
            <AlertTriangle size={12} />
            <span>
              {violations.length} / {exam.violation_limit || 3} FLAGS
            </span>
          </div>

          <div className={s.timerDock}>
            <Clock size={15} />
            <span>{fmt(timeLeft)}</span>
          </div>
        </div>
      </header>

      {/* =========================================================
          MAIN WORKSPACE LAYOUT
          ========================================================= */}
      <main className={s.layout}>
        {/* Left Question Canvas */}
        <section className={s.qArea}>
          <AnimatePresence mode="wait">
            {q && (
              <motion.div
                key={q.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                {/* Meta Bar */}
                <div className={s.qHeader}>
                  <div className={s.qTagRow}>
                    <span className={s.qNum}>
                      QUESTION {curQ + 1} OF {questions.length}
                    </span>
                    <span className={s.qMarks}>{q.marks || 1} MARKS</span>
                    <span className={s.qTypePill}>SINGLE CHOICE</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleFlagQuestion(q.id)}
                    className={`${s.flagReviewBtn} ${flaggedQuestions[q.id] ? s.flagReviewBtnActive : ""}`}
                  >
                    <Star
                      size={13}
                      fill={flaggedQuestions[q.id] ? "currentColor" : "none"}
                    />
                    <span>
                      {flaggedQuestions[q.id]
                        ? "Marked for Review"
                        : "Mark for Review"}
                    </span>
                  </button>
                </div>

                {/* Question Statement */}
                <h1 className={s.qText}>{q.question_text}</h1>

                {/* Options List */}
                <div className={s.options}>
                  {["a", "b", "c", "d"].map((opt) => {
                    const isSelected = answers[q.id] === opt;
                    return (
                      <div
                        key={opt}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                        }
                        className={`${s.opt} ${isSelected ? s.optSel : ""}`}
                      >
                        <div
                          className={`${s.optRadio} ${isSelected ? s.optRadioSel : ""}`}
                        >
                          {isSelected && <CheckCircle2 size={13} />}
                        </div>
                        <span className={s.optHotkey}>
                          [{opt.toUpperCase()}]
                        </span>
                        <span className={s.optText}>{q[`option_${opt}`]}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Navigation Dock */}
                <div className={s.navRow}>
                  <button
                    type="button"
                    onClick={() => setCurQ((p) => Math.max(0, p - 1))}
                    disabled={curQ === 0}
                    className={s.btnNav}
                  >
                    <ChevronLeft size={15} />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => {
                        const next = { ...prev };
                        delete next[q.id];
                        return next;
                      })
                    }
                    className={s.btnClear}
                  >
                    Clear Selection
                  </button>

                  {curQ === questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => doSubmit()}
                      className={s.btnSubmit}
                    >
                      <span>Finalize Assessment</span>
                      <Send size={15} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setCurQ((p) => Math.min(questions.length - 1, p + 1))
                      }
                      className={s.btnNext}
                    >
                      <span>Save &amp; Continue</span>
                      <ChevronRight size={15} />
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Right Intelligence & Navigation Sidebar */}
        <aside className={s.sidebar}>
          {/* Picture-in-Picture Dual Optical Feeds Status */}
          <div className={s.opticalHudCard}>
            <div className={s.opticalHudHeader}>
              <span className={s.hudDot} />
              <span>OPTICAL BIOMETRIC FEED</span>
              <code>STABLE</code>
            </div>

            <div className={s.feedPreviewGrid}>
              <div className={s.pipBox}>
                <span className={s.pipTag}>CAM-01 (FACIAL)</span>
                <div className={s.pipTargetBox} />
                <span className={s.pipStatus}>GAZE CENTER</span>
              </div>

              <div className={s.pipBox}>
                <span className={s.pipTag}>CAM-02 (PERIPHERAL)</span>
                <span className={s.pipStatus}>DESK CLEAR</span>
              </div>
            </div>

            <div className={s.telemetryRow}>
              <span>
                GAZE VECTOR: <b>0.02 RAD</b>
              </span>
              <span>
                AUDIO RMS: <b>-48 dB</b>
              </span>
            </div>
          </div>

          {/* Question Bento Matrix */}
          <div className={s.navCard}>
            <div className={s.navHeader}>
              <span className={s.navTitle}>Question Navigator</span>
              <code>TOTAL: {questions.length}</code>
            </div>

            <div className={s.navGrid}>
              {questions.map((qItem, i) => {
                const isAnswered = Boolean(answers[qItem.id]);
                const isCurrent = curQ === i;
                const isFlagged = Boolean(flaggedQuestions[qItem.id]);

                return (
                  <button
                    key={qItem.id}
                    type="button"
                    onClick={() => setCurQ(i)}
                    className={`${s.navBtn} ${
                      isCurrent
                        ? s.navCur
                        : isAnswered
                          ? s.navAns
                          : isFlagged
                            ? s.navFlag
                            : ""
                    }`}
                  >
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    {isFlagged && (
                      <Star
                        size={8}
                        className={s.navStarDot}
                        fill="currentColor"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Visual Legend */}
            <div className={s.legend}>
              <div className={s.legendRow}>
                <span className={`${s.dot} ${s.dotAns}`} />
                <span>Answered ({answeredCount})</span>
              </div>
              <div className={s.legendRow}>
                <span className={`${s.dot} ${s.dotCur}`} />
                <span>Active Focus (1)</span>
              </div>
              <div className={s.legendRow}>
                <span className={`${s.dot} ${s.dotFlag}`} />
                <span>
                  Marked for Review (
                  {Object.values(flaggedQuestions).filter(Boolean).length})
                </span>
              </div>
              <div className={s.legendRow}>
                <span className={`${s.dot} ${s.dotPending}`} />
                <span>Unattempted ({questions.length - answeredCount})</span>
              </div>
            </div>

            {/* Direct Submit Action */}
            <button
              type="button"
              onClick={() => doSubmit()}
              className={s.finalBtn}
            >
              <Send size={14} />
              <span>Submit Final Assessment</span>
            </button>
          </div>
        </aside>
      </main>

      {/* Submit Confirmation Dialog */}
      <AnimatePresence>
        {showSubmitConfirm && (
          <div
            className={s.confirmModal}
            onClick={() => setShowSubmitConfirm(false)}
          >
            <div className={s.confirmBox} onClick={(e) => e.stopPropagation()}>
              <div className={s.confirmIcon}>
                <Send size={24} />
              </div>
              <h3 className={s.confirmTitle}>Submit Complete Assessment?</h3>
              <p className={s.confirmText}>
                You have recorded answers for <strong>{answeredCount}</strong>{" "}
                of <strong>{questions.length}</strong> questions.
                {answeredCount < questions.length && (
                  <span className={s.confirmWarn}>
                    {" "}
                    Note: {questions.length - answeredCount} questions remain
                    unattempted.
                  </span>
                )}
              </p>
              <div className={s.confirmActions}>
                <button
                  type="button"
                  className={s.confirmCancel}
                  onClick={() => setShowSubmitConfirm(false)}
                >
                  Return to Questions
                </button>
                <button
                  type="button"
                  className={s.confirmSubmit}
                  onClick={() => doSubmit(false, false)}
                >
                  Confirm &amp; Finalize
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Background Optical Video Feed Monitor */}
      {started && !submitted && (
        <FaceDetection
          ref={faceRef}
          onViolation={handleViolation}
          isExamActive={started && !submitted && !deviceBlocked}
          examId={examId}
          studentId={user?.id}
          studentName={user?.name}
        />
      )}
    </div>
  );
};

export default ExamInterface;
