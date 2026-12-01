import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  connectSocket,
  disconnectSocket,
  mobileCamJoin,
  emitCameraFrame,
  emitCameraStatus,
  emitMobileObjectDetected,
  onExamSubmitted,
  onMobileCameraStop,
  onMobileCamRejected,
  onExamMonitoringStarted,
  removeListener,
} from "../../api";

import {
  captureFrameBase64,
  loadObjectModel,
  detectSuspiciousObjects,
} from "../../proctoring";

import {
  Smartphone,
  ShieldCheck,
  Radio,
  Scan,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Activity,
  Maximize2,
  Eye,
} from "lucide-react";
import s from "./MobileCam.module.css";

const MobileCam = () => {
  const [params] = useSearchParams();
  const examId = params.get("examId") || "";
  const studentId = params.get("studentId") || "";
  const studentName = params.get("name") || "Student";
  const cameraToken = params.get("cameraToken") || "";

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const frameRef = useRef(null);
  const mobileHealthRef = useRef(null);
  const mounted = useRef(true);
  const objectLoopActiveRef = useRef(false);
  const objectCooldownRef = useRef(false);
  const examActiveRef = useRef(false);
  const videoFrameCallbackRef = useRef(null);
  const lastActualFrameAtRef = useRef(0);

  const [status, setStatus] = useState("Connecting to enclave...");
  const [statusType, setStatusType] = useState("idle"); // 'idle' | 'active' | 'warning' | 'error'
  const [sending, setSending] = useState(false);
  const [frames, setFrames] = useState(0);
  const [aiLoaded, setAiLoaded] = useState(false);

  useEffect(() => {
    mounted.current = true;

    const handleExamSubmitted = (data) => {
      if (
        String(data?.examId) !== String(examId) ||
        String(data?.studentId) !== String(studentId)
      ) {
        return;
      }
      examActiveRef.current = false;
      emitCameraStatus(examId, studentId, studentName, "mobile", "offline");
      stopMobileCamera();
    };

    const handleExamMonitoringStarted = (data) => {
      if (
        String(data?.examId) !== String(examId) ||
        String(data?.studentId) !== String(studentId)
      ) {
        return;
      }
      examActiveRef.current = true;
      setSending(true);
      setStatus("Exam active — transmitting telemetry");
      setStatusType("active");
      startSending();
      startMobileObjectMonitoring();
    };

    const handleMobileRejected = (data) => {
      if (!mounted.current) return;
      setSending(false);
      setStatus(data?.message || "Camera session rejected.");
      setStatusType("error");
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };

    const handleRemoteCameraStop = (data) => {
      if (
        String(data?.studentId) !== String(studentId) ||
        data?.cameraToken !== cameraToken
      ) {
        return;
      }
      examActiveRef.current = false;
      stopMobileCamera();
      if (mounted.current) {
        setStatus("Exam session completed — camera stopped");
        setStatusType("idle");
      }
    };

    // Register socket listeners FIRST
    onMobileCameraStop(handleRemoteCameraStop);
    onMobileCamRejected(handleMobileRejected);
    onExamSubmitted(handleExamSubmitted);
    onExamMonitoringStarted(handleExamMonitoringStarted);

    // Initialize optical hardware AFTER listeners
    init();

    return () => {
      mounted.current = false;
      removeListener("exam-submitted");
      removeListener("exam-monitoring-started");
      removeListener("mobile-cam-rejected");
      removeListener("mobile-camera-stop");
      stopMobileCamera();
    };
  }, []);

  const stopMobileCamera = () => {
    objectLoopActiveRef.current = false;
    objectCooldownRef.current = false;

    if (frameRef.current) clearInterval(frameRef.current);
    frameRef.current = null;

    if (mobileHealthRef.current) clearInterval(mobileHealthRef.current);
    mobileHealthRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    setSending(false);
    if (mounted.current) {
      setStatus("Exam ended — camera offline");
      setStatusType("idle");
    }
    disconnectSocket();
  };

  const init = async () => {
    if (!cameraToken) {
      setStatus(
        "Invalid session token. Scan the new QR code from your exam screen.",
      );
      setStatusType("error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      const videoTrack = stream.getVideoTracks()[0];

      if (videoTrack) {
        videoTrack.addEventListener("ended", () => {
          emitCameraStatus(examId, studentId, studentName, "mobile", "offline");
          if (mounted.current) {
            setSending(false);
            setStatus("Camera stream ended");
            setStatusType("error");
          }
        });

        videoTrack.addEventListener("mute", () => {
          emitCameraStatus(examId, studentId, studentName, "mobile", "offline");
          if (mounted.current) {
            setSending(false);
            setStatus("Camera feed paused");
            setStatusType("warning");
          }
        });

        videoTrack.addEventListener("unmute", () => {
          emitCameraStatus(examId, studentId, studentName, "mobile", "online");
          if (mounted.current) {
            if (examActiveRef.current) {
              setSending(true);
              setStatus("Exam active — transmitting telemetry");
              setStatusType("active");
            } else {
              setSending(false);
              setStatus("Synchronized — waiting for exam start");
              setStatusType("idle");
            }
          }
        });
      }

      const vid = videoRef.current;
      if (!vid) return;
      vid.srcObject = stream;

      await new Promise((res, rej) => {
        vid.onloadedmetadata = res;
        vid.onerror = rej;
      });

      await vid.play().catch((e) => {
        if (e.name !== "AbortError") throw e;
      });

      if (!mounted.current) return;

      if ("requestVideoFrameCallback" in vid) {
        const monitorActualFrames = () => {
          if (!mounted.current) return;
          videoFrameCallbackRef.current = vid.requestVideoFrameCallback(() => {
            lastActualFrameAtRef.current = Date.now();
            monitorActualFrames();
          });
        };
        lastActualFrameAtRef.current = Date.now();
        monitorActualFrames();
      }

      connectSocket();
      mobileCamJoin(examId, studentId, studentName, cameraToken);

      loadObjectModel()
        .then(() => {
          if (mounted.current) {
            setAiLoaded(true);
          }
        })
        .catch((err) => {
          console.warn("Mobile COCO-SSD preload failed:", err);
        });

      emitCameraStatus(examId, studentId, studentName, "mobile", "online");

      mobileHealthRef.current = setInterval(() => {
        if (!mounted.current) return;

        const track = streamRef.current?.getVideoTracks?.()[0];
        const video = videoRef.current;

        if (!track || !video) {
          emitCameraStatus(examId, studentId, studentName, "mobile", "offline");
          return;
        }

        const trackHealthy =
          track.readyState === "live" && !track.muted && track.enabled;

        let actualVideoHealthy = true;
        if ("requestVideoFrameCallback" in video) {
          actualVideoHealthy = Date.now() - lastActualFrameAtRef.current < 3500;
        } else {
          actualVideoHealthy = video.readyState >= 2;
        }

        const healthy = trackHealthy && actualVideoHealthy;
        emitCameraStatus(
          examId,
          studentId,
          studentName,
          "mobile",
          healthy ? "online" : "offline",
        );

        if (!healthy) {
          setSending(false);
          setStatus("Camera feed disconnected");
          setStatusType("error");
        }
      }, 1000);

      setStatus("Connected — waiting for exam to start");
      setStatusType("idle");
      setSending(false);
    } catch (err) {
      setStatus("Camera permission denied. Please allow camera and reload.");
      setStatusType("error");
    }
  };

  const startSending = () => {
    if (frameRef.current) clearInterval(frameRef.current);

    frameRef.current = setInterval(() => {
      if (!videoRef.current || !mounted.current) return;
      const video = videoRef.current;
      const track = streamRef.current?.getVideoTracks?.()[0];

      if (
        !track ||
        track.readyState !== "live" ||
        track.muted ||
        !track.enabled
      ) {
        return;
      }
      if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
        return;
      }

      const frame = captureFrameBase64(video, 240, 180, 0.3);
      if (!frame) return;

      emitCameraFrame(examId, studentId, studentName, frame, "mobile");
      setFrames((p) => p + 1);
    }, 3000);
  };

  const startMobileObjectMonitoring = async () => {
    if (objectLoopActiveRef.current) return;
    objectLoopActiveRef.current = true;

    try {
      await loadObjectModel();
    } catch (err) {
      console.warn("Mobile COCO-SSD failed:", err);
      objectLoopActiveRef.current = false;
      return;
    }

    while (mounted.current && objectLoopActiveRef.current) {
      if (
        videoRef.current &&
        videoRef.current.readyState >= 2 &&
        !objectCooldownRef.current
      ) {
        try {
          const detected = await detectSuspiciousObjects(videoRef.current);
          if (detected && mounted.current) {
            objectCooldownRef.current = true;
            emitMobileObjectDetected({
              examId,
              studentId,
              studentName,
              type: detected.type,
              label: detected.label,
              confidence: detected.confidence,
            });

            setStatus(`Notice: ${detected.label} in view`);
            setStatusType("warning");

            setTimeout(() => {
              objectCooldownRef.current = false;
              if (mounted.current && examActiveRef.current) {
                setStatus("Exam active — transmitting telemetry");
                setStatusType("active");
              }
            }, 6000);
          }
        } catch (err) {
          console.warn("Mobile object detection error:", err);
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  };

  return (
    <main className={s.page}>
      <div className={s.ambientBackdrop} />

      <section className={s.shell} aria-label="Mobile camera monitor">
        {/* Top Header Bar */}
        <header className={s.topBar}>
          <div className={s.brandGroup}>
            <div className={s.brandMark}>
              <Smartphone size={18} />
            </div>
            <div className={s.brandText}>
              <strong>AI PROCTOR</strong>
              <span>PERIPHERAL ANGLE 02</span>
            </div>
          </div>

          <div className={s.headerBadges}>
            <span className={s.nodePill}>
              <Radio size={12} />
              <span>SYNCED</span>
            </span>
          </div>
        </header>

        {/* Intro Section */}
        <div className={s.intro}>
          <div className={s.eyebrow}>
            <span className={s.pulseDot} />
            <span>OPTICAL SENSOR ACTIVE</span>
          </div>
          <h1>Desk &amp; Hand Clearance Angle</h1>
          <p>
            Position your phone sideways to capture your hands, keyboard, and
            workstation perimeter.
          </p>
        </div>

        {/* Video Viewport Frame with Cyber Reticles */}
        <div className={s.videoFrame}>
          <video ref={videoRef} muted playsInline className={s.video} />

          {/* Biometric Scan Crosshair */}
          <div className={s.scannerGridOverlay} />

          {/* Top Camera Label Watermark */}
          <div className={s.videoWatermarkTop}>
            <span className={s.watermarkBadge}>
              <Camera size={11} /> REAR CAM // DESK VIEW
            </span>
            <span className={s.fpsBadge}>1080p @ 30 FPS</span>
          </div>

          {/* Frame Telemetry Counter Overlay */}
          {sending && (
            <div className={s.framesPill}>
              <Activity size={12} />
              <span>SYNC: {frames} FRAMES</span>
            </div>
          )}

          {/* Corner Reticle Brackets */}
          <span className={`${s.reticle} ${s.reticleTL}`} />
          <span className={`${s.reticle} ${s.reticleTR}`} />
          <span className={`${s.reticle} ${s.reticleBL}`} />
          <span className={`${s.reticle} ${s.reticleBR}`} />
        </div>

        {/* Status Indicator Bar */}
        <div className={`${s.status} ${s[statusType] || ""}`}>
          <div className={s.statusIcon}>
            {statusType === "active" ? (
              <CheckCircle2 size={16} />
            ) : statusType === "warning" ? (
              <AlertTriangle size={16} />
            ) : statusType === "error" ? (
              <AlertTriangle size={16} />
            ) : (
              <Radio size={16} />
            )}
          </div>
          <span className={s.statusText}>{status}</span>
          {aiLoaded && <span className={s.aiBadge}>AI ARMED</span>}
        </div>

        {/* Diagnostics & Placement Checklist */}
        <div className={s.checklistCard}>
          <div className={s.checkItem}>
            <CheckCircle2 size={14} className={s.checkIcon} />
            <span>Keep this browser tab open during the assessment</span>
          </div>
          <div className={s.checkItem}>
            <CheckCircle2 size={14} className={s.checkIcon} />
            <span>Place phone at a 45° angle showing keyboard and hands</span>
          </div>
          <div className={s.checkItem}>
            <CheckCircle2 size={14} className={s.checkIcon} />
            <span>Plug in your device to ensure continuous power</span>
          </div>
        </div>

        {/* Warning Note */}
        <div className={s.warning}>
          <AlertTriangle size={14} className={s.warningIcon} />
          <span>
            Closing or switching away from this tab will alert the supervising
            examiner.
          </span>
        </div>
      </section>
    </main>
  );
};

export default MobileCam;
