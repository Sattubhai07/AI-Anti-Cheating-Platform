import React, {
  useRef,
  useEffect,
  useState,
  forwardRef,
  useImperativeHandle,
} from "react";
import {
  loadFaceModel,
  loadObjectModel,
  detectFaces,
  detectObjects,
  captureScreenshot,
  captureFrameBase64,
  detectVirtualCamera,
  startSpeechDetection,
  stopSpeechDetection,
} from "../../proctoring";
import { connectSocket, emitCameraFrame, emitCameraStatus } from "../../api";
import {
  ShieldCheck,
  AlertTriangle,
  Radio,
  ScanFace,
  Mic,
  Maximize2,
  Minimize2,
  CheckCircle2,
  Smartphone,
  Eye,
  Camera,
} from "lucide-react";
import s from "./FaceDetection.module.css";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SENSITIVITY CONFIG
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const DETECT_INTERVAL_MS = 2500;
const OBJ_INTERVAL_MS = 3000;
const OBJ_COOLDOWN_MS = 12000;
const SPEECH_COOLDOWN_MS = 8000;
const MULTI_FACE_COOLDOWN_MS = 10000;
const WINDOW_SIZE = 5;
const MISS_THRESHOLD = 0.75;
const GRACE_PERIOD_MS = 15000;
const FRAME_INTERVAL_MS = 5000;
const HEAD_TURN_THRESHOLD = 0.48;
const HEAD_TURN_FRAMES = 3;
const MIC_CHECK_MS = 8000;

const FaceDetection = forwardRef(
  ({ onViolation, isExamActive, examId, studentId, studentName }, ref) => {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const detectRef = useRef(null);
    const objRef = useRef(null);
    const frameRef = useRef(null);
    const isMounted = useRef(true);

    const faceWindow = useRef([]);
    const examStartTime = useRef(null);
    const objCooldown = useRef(false);
    const speechCooldownRef = useRef(false);
    const headTurnCount = useRef(0);
    const micRef = useRef(null);
    const deviceHealthRef = useRef(null);
    const aiBusyRef = useRef(false);
    const objBusyRef = useRef(false);
    const multiFaceCooldownRef = useRef(false);

    const [status, setStatus] = useState("Initializing Biometric Engine...");
    const [faceCount, setFaceCount] = useState(0);
    const [ready, setReady] = useState(false);
    const [objReady, setObjReady] = useState(false);
    const [speechLevel, setSpeechLevel] = useState(0);
    const [speaking, setSpeaking] = useState(false);
    const [liveObjects, setLiveObjects] = useState([]);
    const [isMinimized, setIsMinimized] = useState(false);
    const objHitsRef = useRef({});

    useImperativeHandle(ref, () => ({
      captureCurrentFrame: async () =>
        videoRef.current ? await captureScreenshot(videoRef.current) : null,
      getVideoRef: () => videoRef,
      stopCamera: () => stopCamera(),
      restoreDevices: async () => await restoreDevices(),
    }));

    useEffect(() => {
      isMounted.current = true;
      let cancelled = false;
      startCamera(() => cancelled);
      return () => {
        isMounted.current = false;
        cancelled = true;
        stopCamera();
      };
    }, []);

    useEffect(() => {
      if (ready && isExamActive) {
        examStartTime.current = Date.now();
        startFaceDetection();
        startFrameStream();
        if (streamRef.current) {
          startSpeechDetection(
            streamRef.current,
            (type) => {
              if (
                isMounted.current &&
                examStartTime.current &&
                Date.now() - examStartTime.current >= GRACE_PERIOD_MS &&
                !speechCooldownRef.current
              ) {
                speechCooldownRef.current = true;
                onViolation(type);
                setTimeout(() => {
                  speechCooldownRef.current = false;
                }, SPEECH_COOLDOWN_MS);
              }
            },
            {
              cooldownMs: SPEECH_COOLDOWN_MS,
              onLevel: (level) => {
                if (!isMounted.current) return;
                setSpeechLevel(level);
                setSpeaking(level > 0.14);
              },
            },
          );
        }
      }
      return () => {
        clearInterval(detectRef.current);
        clearInterval(frameRef.current);
        detectRef.current = null;
        frameRef.current = null;
        stopSpeechDetection();
      };
    }, [ready, isExamActive]);

    useEffect(() => {
      if (objReady && isExamActive) {
        startObjDetection();
      }
      return () => {
        clearInterval(objRef.current);
        objRef.current = null;
        objCooldown.current = false;
      };
    }, [objReady, isExamActive]);

    const restoreDevices = async () => {
      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
        clearInterval(detectRef.current);
        clearInterval(objRef.current);
        clearInterval(frameRef.current);
        clearInterval(deviceHealthRef.current);
        detectRef.current = null;
        objRef.current = null;
        frameRef.current = null;
        deviceHealthRef.current = null;

        const stream = await Promise.race([
          navigator.mediaDevices.getUserMedia({
            video: { width: 320, height: 240, facingMode: "user" },
            audio: true,
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("RESTORE_TIMEOUT")), 8000),
          ),
        ]);

        const videoTrack = stream.getVideoTracks()[0];
        const audioTrack = stream.getAudioTracks()[0];

        if (!videoTrack || !audioTrack) {
          stream.getTracks().forEach((track) => track.stop());
          throw new Error("Camera and microphone are required.");
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) {
          stream.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
          return false;
        }
        video.srcObject = stream;
        await video.play();

        if (!isMounted.current) {
          stream.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
          return false;
        }

        micRef.current = audioTrack;

        videoTrack.onended = () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "laptop",
            "offline",
          );
          setStatus("Camera disconnected");
        };
        videoTrack.onmute = () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "laptop",
            "offline",
          );
          setStatus("Camera paused");
        };
        videoTrack.onunmute = () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "laptop",
            "online",
          );
          setStatus("Telemetry Active");
        };

        audioTrack.onended = () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "microphone",
            "offline",
          );
        };
        audioTrack.onmute = () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "microphone",
            "offline",
          );
        };
        audioTrack.onunmute = () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "microphone",
            "online",
          );
        };

        await loadFaceModel();
        if (!isMounted.current) return false;
        try {
          await loadObjectModel();
        } catch (err) {
          console.warn("COCO-SSD reload failed:", err?.message || err);
        }

        setReady(true);
        setObjReady(true);
        setStatus("Telemetry Active");
        emitCameraStatus(
          examId,
          studentId,
          studentName || "Student",
          "laptop",
          "online",
        );
        emitCameraStatus(
          examId,
          studentId,
          studentName || "Student",
          "microphone",
          "online",
        );

        deviceHealthRef.current = setInterval(() => {
          if (!isMounted.current || !isExamActive) return;
          const currentVideoTrack = streamRef.current?.getVideoTracks?.()[0];
          const currentAudioTrack = streamRef.current?.getAudioTracks?.()[0];
          if (
            !currentVideoTrack ||
            currentVideoTrack.readyState !== "live" ||
            currentVideoTrack.muted ||
            !currentVideoTrack.enabled
          ) {
            emitCameraStatus(
              examId,
              studentId,
              studentName || "Student",
              "laptop",
              "offline",
            );
          }
          if (
            !currentAudioTrack ||
            currentAudioTrack.readyState !== "live" ||
            currentAudioTrack.muted ||
            !currentAudioTrack.enabled
          ) {
            emitCameraStatus(
              examId,
              studentId,
              studentName || "Student",
              "microphone",
              "offline",
            );
          }
        }, 1500);

        if (isExamActive) {
          startFaceDetection();
          startObjDetection();
          startFrameStream();
        }
        return true;
      } catch (err) {
        console.error("Device restore failed:", err);
        setReady(false);
        setStatus(
          err?.name === "NotAllowedError"
            ? "Camera + mic permission required"
            : "Unable to restore video devices",
        );
        return false;
      }
    };

    const startCamera = async (isCancelled) => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
          audio: true,
        });

        if (!isMounted.current || (isCancelled && isCancelled())) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        const videoTrack = stream.getVideoTracks()[0];
        const audioTrack = stream.getAudioTracks()[0];

        if (!videoTrack) throw new Error("Laptop camera unavailable.");
        if (!audioTrack) throw new Error("Microphone unavailable.");

        streamRef.current = stream;

        videoTrack.addEventListener("ended", () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "laptop",
            "offline",
          );
          setStatus("Camera disconnected");
        });
        videoTrack.addEventListener("mute", () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "laptop",
            "offline",
          );
          setStatus("Camera paused");
        });
        videoTrack.addEventListener("unmute", () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "laptop",
            "online",
          );
          setStatus("Telemetry Active");
        });

        const handleMicLost = () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "microphone",
            "offline",
          );
        };
        audioTrack.addEventListener("ended", handleMicLost);
        audioTrack.addEventListener("mute", handleMicLost);
        audioTrack.addEventListener("unmute", () => {
          if (!isMounted.current) return;
          emitCameraStatus(
            examId,
            studentId,
            studentName || "Student",
            "microphone",
            "online",
          );
        });

        const video = videoRef.current;
        if (!video) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        await new Promise((resolve, reject) => {
          video.onloadedmetadata = resolve;
          video.onerror = reject;
        });
        if (!isMounted.current) return;
        await video.play().catch((err) => {
          if (err.name !== "AbortError") throw err;
        });
        if (!isMounted.current) return;

        micRef.current = audioTrack;
        await loadFaceModel();
        if (!isMounted.current) return;
        setReady(true);
        setStatus("Telemetry Active");
        emitCameraStatus(
          examId,
          studentId,
          studentName || "Student",
          "laptop",
          "online",
        );
        emitCameraStatus(
          examId,
          studentId,
          studentName || "Student",
          "microphone",
          "online",
        );

        deviceHealthRef.current = setInterval(() => {
          if (!isMounted.current || !isExamActive) return;
          const videoTrack = streamRef.current?.getVideoTracks?.()[0];
          const audioTrack = streamRef.current?.getAudioTracks?.()[0];
          if (
            !videoTrack ||
            videoTrack.readyState !== "live" ||
            videoTrack.muted ||
            !videoTrack.enabled
          ) {
            emitCameraStatus(
              examId,
              studentId,
              studentName || "Student",
              "laptop",
              "offline",
            );
          }
          if (
            !audioTrack ||
            audioTrack.readyState !== "live" ||
            audioTrack.muted ||
            !audioTrack.enabled
          ) {
            emitCameraStatus(
              examId,
              studentId,
              studentName || "Student",
              "microphone",
              "offline",
            );
          }
        }, 1500);

        loadObjectModel()
          .then(() => {
            if (isMounted.current) setObjReady(true);
          })
          .catch((e) => console.warn("COCO-SSD failed to load:", e.message));
      } catch (err) {
        console.error("Camera/microphone init error:", err);
        if (isMounted.current) {
          setStatus(
            err?.name === "NotAllowedError"
              ? "Camera & mic permission required"
              : "Sensor hardware unavailable",
          );
        }
      }
    };

    const stopCamera = () => {
      stopSpeechDetection();
      clearInterval(detectRef.current);
      clearInterval(objRef.current);
      clearInterval(frameRef.current);
      clearInterval(deviceHealthRef.current);
      deviceHealthRef.current = null;
      detectRef.current = null;
      objRef.current = null;
      frameRef.current = null;
      if (streamRef.current) {
        emitCameraStatus(
          examId,
          studentId,
          studentName || "Student",
          "laptop",
          "offline",
        );
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      aiBusyRef.current = false;
    };

    const startFaceDetection = () => {
      clearInterval(detectRef.current);
      faceWindow.current = [];
      detectRef.current = setInterval(async () => {
        if (
          !videoRef.current ||
          !isMounted.current ||
          !isExamActive ||
          aiBusyRef.current
        ) {
          return;
        }
        aiBusyRef.current = true;
        try {
          const faces = await detectFaces(videoRef.current);
          if (!isMounted.current || !isExamActive) return;
          setFaceCount(faces.length);

          if (faces.length > 1) {
            setStatus(`${faces.length} Faces in Frame`);
            faceWindow.current = [];
            headTurnCount.current = 0;
            if (!multiFaceCooldownRef.current) {
              multiFaceCooldownRef.current = true;
              onViolation("multiple_face");
              setTimeout(() => {
                multiFaceCooldownRef.current = false;
              }, MULTI_FACE_COOLDOWN_MS);
            }
            return;
          }

          if (faces.length === 1 && faces[0].landmarks) {
            const lm = faces[0].landmarks;
            const rightEye = lm[0];
            const leftEye = lm[1];
            const nose = lm[2];
            const eyeDistance = Math.abs(leftEye[0] - rightEye[0]);
            if (eyeDistance > 5) {
              const eyeMidX = (leftEye[0] + rightEye[0]) / 2;
              const noseOffset = Math.abs(nose[0] - eyeMidX);
              const turnRatio = noseOffset / eyeDistance;
              if (turnRatio > HEAD_TURN_THRESHOLD) {
                headTurnCount.current++;
                setStatus(
                  `Align Gaze (${headTurnCount.current}/${HEAD_TURN_FRAMES})`,
                );
                if (headTurnCount.current >= HEAD_TURN_FRAMES) {
                  headTurnCount.current = 0;
                  onViolation("looking_away");
                }
              } else {
                headTurnCount.current = Math.max(0, headTurnCount.current - 1);
              }
            }
          }

          const faceFound = faces.length === 1;
          faceWindow.current.push(faceFound);
          if (faceWindow.current.length > WINDOW_SIZE) {
            faceWindow.current.shift();
          }

          if (faceFound && headTurnCount.current === 0) {
            setStatus("Telemetry Active");
          } else if (!faceFound) {
            const missCount = faceWindow.current.filter((x) => !x).length;
            setStatus(`Face Obscured (${missCount}/${WINDOW_SIZE})`);
          }

          const graceOver =
            examStartTime.current &&
            Date.now() - examStartTime.current > GRACE_PERIOD_MS;

          if (graceOver && faceWindow.current.length >= WINDOW_SIZE) {
            const misses = faceWindow.current.filter((x) => !x).length;
            if (misses >= Math.ceil(WINDOW_SIZE * MISS_THRESHOLD)) {
              faceWindow.current = [];
              setStatus("No Face Detected");
              onViolation("no_face");
            }
          }
        } catch (error) {
          console.error("Face detection error:", error);
        } finally {
          aiBusyRef.current = false;
        }
      }, DETECT_INTERVAL_MS);
    };

    const startObjDetection = () => {
      clearInterval(objRef.current);
      objRef.current = setInterval(async () => {
        if (
          !videoRef.current ||
          !isMounted.current ||
          !isExamActive ||
          !objReady ||
          objBusyRef.current ||
          objCooldown.current
        ) {
          return;
        }
        objBusyRef.current = true;
        try {
          const found = await detectObjects(videoRef.current);
          if (!isMounted.current || !isExamActive) return;
          setLiveObjects(found);

          const seen = new Set(found.map((f) => f.type));
          Object.keys(objHitsRef.current).forEach((k) => {
            if (!seen.has(k)) objHitsRef.current[k] = 0;
          });

          const confirmed = found.find((o) => {
            objHitsRef.current[o.type] = (objHitsRef.current[o.type] || 0) + 1;
            return objHitsRef.current[o.type] >= 2;
          });
          if (!confirmed) return;

          objHitsRef.current[confirmed.type] = 0;
          objCooldown.current = true;
          setStatus(`${confirmed.label} Flagged`);
          onViolation(confirmed.type);
          setTimeout(() => {
            objCooldown.current = false;
          }, OBJ_COOLDOWN_MS);
        } finally {
          objBusyRef.current = false;
        }
      }, OBJ_INTERVAL_MS);
    };

    const startFrameStream = () => {
      clearInterval(frameRef.current);
      frameRef.current = setInterval(() => {
        if (!videoRef.current || !isExamActive || !isMounted.current) return;
        const frame = captureFrameBase64(videoRef.current, 240, 180, 0.25);
        if (frame && examId && studentId) {
          emitCameraFrame(
            examId,
            studentId,
            studentName || "Student",
            frame,
            "laptop",
          );
        }
      }, FRAME_INTERVAL_MS);
    };

    if (!isExamActive) {
      return null;
    }

    const isAlertState =
      status.includes("No Face") ||
      status.includes("Flagged") ||
      status.includes("Faces in Frame") ||
      status.includes("disconnected");

    return (
      <aside
        className={`${s.wrap} ${isMinimized ? s.wrapMinimized : ""}`}
        aria-label="Proctor Biometric Feed"
      >
        <div className={`${s.camBox} ${isAlertState ? s.camBoxAlert : ""}`}>
          {/* Header Bar */}
          <div className={s.camHeader}>
            <div className={s.camHeaderLeft}>
              <span className={`${s.pulseDot} ${isAlertState ? s.pulseDotAlert : ""}`} />
              <span className={s.camTitle}>AI SENTINEL HUD</span>
            </div>
            <button
              type="button"
              className={s.collapseToggle}
              onClick={() => setIsMinimized((prev) => !prev)}
              title={isMinimized ? "Expand Camera" : "Compact Mode"}
              aria-label={isMinimized ? "Expand Camera" : "Compact Mode"}
            >
              {isMinimized ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
            </button>
          </div>

          {/* Video Container Stage */}
          {!isMinimized && (
            <div className={s.videoStage}>
              <video
                ref={videoRef}
                playsInline
                muted
                className={s.video}
              />

              {/* Biometric Scan Overlay Brackets */}
              <div className={s.scannerReticle}>
                <div className={s.scannerBracketTL} />
                <div className={s.scannerBracketTR} />
                <div className={s.scannerBracketBL} />
                <div className={s.scannerBracketBR} />
                <div className={s.faceTargetBox} />
              </div>

              {/* Live Detected Object Badges */}
              {liveObjects.length > 0 && (
                <div className={s.objBadgeContainer}>
                  {liveObjects.map((obj, idx) => (
                    <span key={idx} className={s.objBadge}>
                      <Smartphone size={10} />
                      {obj.label || "Device"} Detected
                    </span>
                  ))}
                </div>
              )}

              {/* Top Watermark Tag */}
              <div className={s.watermarkPill}>
                <Radio size={10} />
                <span>1080P // ENCRYPTED FEED</span>
              </div>
            </div>
          )}

          {/* Real-time Status Strip */}
          <div className={`${s.statusBar} ${isAlertState ? s.statusBarAlert : ""}`}>
            <span className={s.statusIcon}>
              {isAlertState ? (
                <AlertTriangle size={12} />
              ) : (
                <CheckCircle2 size={12} />
              )}
            </span>
            <span className={s.statusText}>{status}</span>
          </div>

          {/* Acoustic & Telemetry Footer */}
          <div className={s.info}>
            <div className={`${s.infoItem} ${speaking ? s.infoSpeaking : ""}`}>
              <Mic size={11} />
              <div className={s.audioBarTrack}>
                <div
                  className={s.audioBarFill}
                  style={{ width: `${Math.min(100, Math.round(speechLevel * 250))}%` }}
                />
              </div>
              <span>{speaking ? "AUDIO" : "QUIET"}</span>
            </div>

            <div className={s.infoDivider} />

            <div className={s.infoItem}>
              <ScanFace size={11} />
              <span>{faceCount === 1 ? "1 FACE" : `${faceCount} FACES`}</span>
            </div>
          </div>
        </div>
      </aside>
    );
  },
);

FaceDetection.displayName = "FaceDetection";
export default FaceDetection;