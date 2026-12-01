import React, { useState, useEffect, useRef } from "react";

import {
  Video,
  Camera,
  Smartphone,
  ShieldCheck,
  AlertTriangle,
  Maximize2,
  Users,
  Activity,
  Wifi,
  Circle,
  ChevronDown,
  LayoutGrid,
  Search,
} from "lucide-react";

import { onCameraFrame, onMobileCamConnected, removeListener } from "../../api";

import { getTrustColor } from "../../proctoring";

import s from "./LiveGrid.module.css";

const LiveGrid = ({ examId, students }) => {
  // frames: { [studentId]: { laptop: base64, mobile: base64, name, ts } }
  const [frames, setFrames] = useState({});
  const mounted = useRef(true);
  const [expandedStudent, setExpandedStudent] = useState(null);
  useEffect(() => {
    mounted.current = true;

    onCameraFrame((data) => {
      if (!mounted.current) return;
      setFrames((prev) => ({
        ...prev,
        [data.studentId]: {
          ...prev[data.studentId],
          name: data.studentName,
          [data.camType === "mobile" ? "mobile" : "laptop"]: data.frame,
          ts: data.timestamp,
        },
      }));
    });

    onMobileCamConnected((data) => {
      if (!mounted.current) return;
      setFrames((prev) => ({
        ...prev,
        [data.studentId]: {
          ...prev[data.studentId],
          name: data.studentName,
          hasMobile: true,
        },
      }));
    });

    return () => {
      mounted.current = false;
      removeListener("camera-frame");
      removeListener("mobile-cam-connected");
    };
  }, [examId]);

  useEffect(() => {
    if (!expandedStudent) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setExpandedStudent(null);
      }
    };

    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", handleKeyDown);

    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);

      document.body.style.overflow = previousOverflow;
    };
  }, [expandedStudent]);

  const frameList = Object.entries(frames);

  return (
    <>
      <div className={s.wrap}>
        <div className={s.header}>
          <div className={s.headerLeft}>
            <div className={s.headerIcon}>
              <Video size={26} />
            </div>

            <div>
              <span className={s.headerEyebrow}>LIVE SURVEILLANCE</span>

              <h2>Live Monitoring Grid</h2>

              <p>
                Monitor connected students and live camera feeds in one
                workspace.
              </p>
            </div>
          </div>

          <div className={s.headerControls}>
            <div className={s.recording}>
              <Circle size={10} fill="#EF4444" stroke="#EF4444" />
              LIVE MONITORING
            </div>

            <button type="button" className={s.gridControlButton}>
              <Activity size={15} />
              All Students
              <ChevronDown size={14} />
            </button>

            <button type="button" className={s.gridControlButton}>
              <LayoutGrid size={15} />
              Grid View
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
        <div className={s.summaryGrid}>
          <div className={`${s.summaryCard} ${s.summaryBlue}`}>
            <div className={s.summaryIcon}>
              <Users size={20} />
            </div>

            <div className={s.summaryContent}>
              <span>ACTIVE STUDENTS</span>
              <strong>{frameList.length}</strong>
              <small>Currently monitored</small>
            </div>

            <div className={s.summaryAccent}></div>
          </div>

          <div className={`${s.summaryCard} ${s.summaryOrange}`}>
            <div className={s.summaryIcon}>
              <Activity size={20} />
            </div>

            <div className={s.summaryContent}>
              <span>TOTAL VIOLATIONS</span>
              <strong>
                {Object.values(students).reduce(
                  (a, b) => a + (b.violations || 0),
                  0,
                )}
              </strong>
              <small>Across monitored students</small>
            </div>

            <div className={s.summaryAccent}></div>
          </div>

          <div className={`${s.summaryCard} ${s.summaryPurple}`}>
            <div className={s.summaryIcon}>
              <ShieldCheck size={20} />
            </div>

            <div className={s.summaryContent}>
              <span>AVERAGE TRUST</span>
              <strong>
                {Math.round(
                  Object.values(students).reduce(
                    (a, b) => a + (b.trustScore ?? 100),
                    0,
                  ) / Math.max(Object.keys(students).length, 1),
                )}
                %
              </strong>
              <small>Current trust level</small>
            </div>

            <div className={s.summaryAccent}></div>
          </div>

          <div className={`${s.summaryCard} ${s.summaryGreen}`}>
            <div className={s.summaryIcon}>
              <Wifi size={20} />
            </div>

            <div className={s.summaryContent}>
              <span>NETWORK STATUS</span>
              <strong>Stable</strong>
              <small>Connection healthy</small>
            </div>

            <div className={s.summaryAccent}></div>
          </div>
        </div>

        {frameList.length === 0 ? (
          <div className={s.emptyState}>
            <div className={s.emptyStateGlow}></div>

            <div className={s.emptyStateIcon}>
              <Camera size={34} />
            </div>

            <div className={s.emptyStateContent}>
              <span className={s.emptyStateEyebrow}>LIVE FEED STATUS</span>

              <h3>Waiting for Student Feeds</h3>

              <p>
                Camera feeds will appear here automatically when students begin
                the examination.
              </p>
            </div>

            <div className={s.connectionIndicator}>
              <span></span>
              Waiting for connection
            </div>
          </div>
        ) : (
          <div className={s.grid}>
            {frameList.map(([studentId, data]) => {
              const stu = students[studentId];
              const ts = stu?.trustScore ?? 100;
              return (
                <div
                  key={studentId}
                  className={`${s.cell} ${
                    stu?.violations > 0 ? s.cellWarning : ""
                  }`}
                >
                  {/* ================= STUDENT HEADER ================= */}

                  <div className={s.studentHeader}>
                    <div className={s.studentIdentity}>
                      <div className={s.studentAvatar}>
                        {(data.name || "S").charAt(0).toUpperCase()}
                      </div>

                      <div className={s.studentInfo}>
                        <div className={s.studentTopLine}>
                          <h3>{data.name || "Student"}</h3>

                          <span className={s.liveIndicator}>
                            <Circle size={8} fill="#22C55E" stroke="#22C55E" />
                            LIVE
                          </span>
                        </div>

                        <span className={s.studentMeta}>
                          Student ID · {studentId}
                        </span>
                      </div>
                    </div>

                    {/* TRUST */}

                    <div
                      className={s.trustBadge}
                      style={{
                        "--trust-color": getTrustColor(ts),
                      }}
                    >
                      <ShieldCheck size={15} />
                      <strong>{ts}%</strong>
                      <small>Trust</small>
                    </div>
                  </div>

                  {/* ================= CAMERA AREA ================= */}

                  <div className={s.cameraArea}>
                    {/* FRONT CAMERA */}

                    <div className={s.cameraCard}>
                      <div className={s.cameraHeader}>
                        <div>
                          <Camera size={14} />
                          <span>Front Camera</span>
                        </div>

                        <span className={s.cameraLiveDot}>LIVE</span>
                      </div>

                      <div className={s.feedWrap}>
                        <span className={s.feedLabel}>FACE</span>

                        {data.laptop ? (
                          <img
                            src={data.laptop}
                            alt="Front camera"
                            className={s.feed}
                          />
                        ) : (
                          <div
                            className={`${s.feedBlank} ${s.feedBlankWaiting}`}
                          >
                            <div className={s.feedStateIcon}>
                              <Camera size={24} />
                            </div>

                            <strong>Waiting for camera</strong>

                            <span>Feed will appear automatically</span>

                            <div className={s.feedStateLoader}></div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* SIDE CAMERA */}

                    <div className={s.cameraCard}>
                      <div className={s.cameraHeader}>
                        <div>
                          <Smartphone size={14} />
                          <span>Side Camera</span>
                        </div>

                        <span
                          className={
                            data.mobile ? s.cameraLiveDot : s.cameraOfflineDot
                          }
                        >
                          {data.mobile ? "LIVE" : "OFFLINE"}
                        </span>
                      </div>

                      <div className={s.feedWrap}>
                        <span className={s.feedLabel}>SIDE VIEW</span>

                        {data.mobile ? (
                          <img
                            src={data.mobile}
                            alt="Side camera"
                            className={s.feed}
                          />
                        ) : (
                          <div
                            className={`${s.feedBlank} ${
                              data.hasMobile
                                ? s.feedBlankConnecting
                                : s.feedBlankOffline
                            }`}
                          >
                            <div className={s.feedStateIcon}>
                              <Smartphone size={23} />
                            </div>

                            <strong>
                              {data.hasMobile
                                ? "Connecting side camera"
                                : "Side camera offline"}
                            </strong>

                            <span>
                              {data.hasMobile
                                ? "Establishing camera connection..."
                                : "Secondary camera is not connected"}
                            </span>

                            {data.hasMobile && (
                              <div className={s.feedStateLoader}></div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ================= STUDENT METRICS ================= */}

                  <div className={s.studentMetrics}>
                    <div className={s.metricItem}>
                      <span>STATUS</span>

                      <strong className={s.metricOnline}>● Monitoring</strong>
                    </div>

                    <div className={s.metricItem}>
                      <span>VIOLATIONS</span>

                      <strong
                        className={
                          stu?.violations > 0 ? s.metricWarning : s.metricSafe
                        }
                      >
                        {stu?.violations || 0}
                      </strong>
                    </div>
                  </div>

                  {/* ================= FOOTER ================= */}

                  <div className={s.studentFooter}>
                    <div className={stu?.violations > 0 ? s.warning : s.secure}>
                      {stu?.violations > 0 ? (
                        <>
                          <AlertTriangle size={13} />
                          {stu.violations} Alert
                          {stu.violations > 1 ? "s" : ""}
                        </>
                      ) : (
                        <>
                          <ShieldCheck size={13} />
                          Secure
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      className={s.expandBtn}
                      onClick={() =>
                        setExpandedStudent({
                          id: studentId,
                          name: data.name || "Student",
                        })
                      }
                    >
                      <Maximize2 size={15} />
                      View Student
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {expandedStudent &&
        (() => {
          const studentId = expandedStudent.id;
          const data = frames[studentId];
          const stu = students[studentId];

          const ts = stu?.trustScore ?? 100;
          const violations = stu?.violations || 0;

          return (
            <div
              className={s.studentViewerOverlay}
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  setExpandedStudent(null);
                }
              }}
            >
              <div
                className={s.studentViewer}
                role="dialog"
                aria-modal="true"
                aria-label="Expanded student viewer"
              >
                {/* ================= HEADER ================= */}

                <div className={s.studentViewerHeader}>
                  <div className={s.studentViewerIdentity}>
                    <div className={s.studentViewerAvatar}>
                      {(data?.name || "S").charAt(0).toUpperCase()}
                    </div>

                    <div>
                      <span className={s.studentViewerEyebrow}>
                        LIVE STUDENT VIEW
                      </span>

                      <h2>{data?.name || "Student"}</h2>

                      <p>Student ID · {studentId}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={s.studentViewerClose}
                    onClick={() => setExpandedStudent(null)}
                    aria-label="Close student viewer"
                  >
                    ×
                  </button>
                </div>

                {/* ================= LIVE FEEDS ================= */}

                <div className={s.studentViewerFeeds}>
                  {/* FRONT CAMERA */}

                  <div className={s.studentViewerFeedCard}>
                    <div className={s.studentViewerFeedHeader}>
                      <div>
                        <Camera size={15} />
                        <span>Front Camera</span>
                      </div>

                      <span className={s.studentViewerLiveBadge}>
                        <span></span>
                        LIVE
                      </span>
                    </div>

                    <div className={s.studentViewerFeed}>
                      {data?.laptop ? (
                        <img src={data.laptop} alt="Front camera live feed" />
                      ) : (
                        <div className={s.studentViewerFeedEmpty}>
                          <Camera size={42} />

                          <strong>Waiting for feed</strong>

                          <span>Front camera is not available.</span>
                        </div>
                      )}

                      <span className={s.studentViewerFeedLabel}>
                        FRONT / FACE
                      </span>
                    </div>
                  </div>

                  {/* SIDE CAMERA */}

                  <div className={s.studentViewerFeedCard}>
                    <div className={s.studentViewerFeedHeader}>
                      <div>
                        <Smartphone size={15} />
                        <span>Side Camera</span>
                      </div>

                      <span
                        className={
                          data?.mobile
                            ? s.studentViewerLiveBadge
                            : s.studentViewerOfflineBadge
                        }
                      >
                        <span></span>
                        {data?.mobile ? "LIVE" : "OFFLINE"}
                      </span>
                    </div>

                    <div className={s.studentViewerFeed}>
                      {data?.mobile ? (
                        <img src={data.mobile} alt="Side camera live feed" />
                      ) : (
                        <div className={s.studentViewerFeedEmpty}>
                          <Smartphone size={42} />

                          <strong>
                            {data?.hasMobile
                              ? "Connecting..."
                              : "Side camera unavailable"}
                          </strong>

                          <span>Secondary camera feed</span>
                        </div>
                      )}

                      <span className={s.studentViewerFeedLabel}>
                        SIDE / PROFILE
                      </span>
                    </div>
                  </div>
                </div>

                {/* ================= QUICK STATS ================= */}

                <div className={s.studentViewerStats}>
                  <div className={s.studentViewerStat}>
                    <span>STATUS</span>

                    <strong className={s.viewerStatus}>Monitoring</strong>
                  </div>

                  <div className={s.studentViewerStat}>
                    <span>TRUST SCORE</span>

                    <strong
                      style={{
                        color: getTrustColor(ts),
                      }}
                    >
                      {ts}%
                    </strong>
                  </div>

                  <div className={s.studentViewerStat}>
                    <span>VIOLATIONS</span>

                    <strong
                      className={
                        violations > 0 ? s.viewerViolation : s.viewerSafe
                      }
                    >
                      {violations}
                    </strong>
                  </div>

                  <div className={s.studentViewerStat}>
                    <span>CAMERAS</span>

                    <strong>
                      {data?.mobile ? "2 Connected" : "1 Connected"}
                    </strong>
                  </div>
                </div>

                {/* ================= MONITORING SERVICES ================= */}

                <div className={s.studentViewerServices}>
                  <div className={s.studentViewerServicesHeader}>
                    <div>
                      <span>MONITORING SERVICES</span>

                      <h3>Student Environment</h3>
                    </div>

                    <span className={s.viewerReadyBadge}>
                      <span></span>
                      READY
                    </span>
                  </div>

                  <div className={s.studentViewerServiceGrid}>
                    <div className={s.studentViewerService}>
                      <div className={s.viewerServiceIcon}>
                        <Camera size={17} />
                      </div>

                      <div>
                        <strong>Front Camera</strong>
                        <span>
                          {data?.laptop ? "Feed available" : "Waiting"}
                        </span>
                      </div>

                      <span className={s.viewerServiceDot}></span>
                    </div>

                    <div className={s.studentViewerService}>
                      <div className={s.viewerServiceIcon}>
                        <Smartphone size={17} />
                      </div>

                      <div>
                        <strong>Side Camera</strong>
                        <span>
                          {data?.mobile ? "Feed available" : "Not connected"}
                        </span>
                      </div>

                      <span
                        className={
                          data?.mobile
                            ? s.viewerServiceDot
                            : s.viewerServiceDotOff
                        }
                      ></span>
                    </div>

                    <div className={s.studentViewerService}>
                      <div className={s.viewerServiceIcon}>
                        <ShieldCheck size={17} />
                      </div>

                      <div>
                        <strong>Trust Monitoring</strong>
                        <span>{ts}% confidence</span>
                      </div>

                      <span className={s.viewerServiceDot}></span>
                    </div>

                    <div className={s.studentViewerService}>
                      <div className={s.viewerServiceIcon}>
                        <AlertTriangle size={17} />
                      </div>

                      <div>
                        <strong>AI Alerts</strong>
                        <span>
                          {violations > 0
                            ? `${violations} detected`
                            : "No alerts"}
                        </span>
                      </div>

                      <span
                        className={
                          violations > 0
                            ? s.viewerServiceDotWarning
                            : s.viewerServiceDot
                        }
                      ></span>
                    </div>
                  </div>
                </div>

                {/* ================= FOOTER ================= */}

                <div className={s.studentViewerFooter}>
                  <div className={s.studentViewerFooterInfo}>
                    <span>LIVE MONITORING</span>

                    <strong>Student is currently being monitored</strong>
                  </div>

                  <button
                    type="button"
                    className={s.studentViewerCloseButton}
                    onClick={() => setExpandedStudent(null)}
                  >
                    Close Viewer
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </>
  );
};

export default LiveGrid;
