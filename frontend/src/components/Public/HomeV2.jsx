import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileClock,
  LockKeyhole,
  MonitorX,
  Radio,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Users,
  Sparkles,
  Activity,
  Cpu,
  RefreshCw,
  Zap,
} from "lucide-react";
import s from "./HomeV2.module.css";

const signals = [
  {
    icon: ScanFace,
    title: "Continuous Identity Telemetry",
    text: "Deterministic facial feature tracking and periodic re-attestation ensure candidate presence without storing raw biometric video to cloud databases.",
    stat: "99.8% Nominal",
  },
  {
    icon: Smartphone,
    title: "Side-Angle Workstation Perimeter",
    text: "Pairs student's mobile camera via WebRTC QR handshake to monitor hands, dual screens, and desk clearance in real time.",
    stat: "Dual-Mesh Synced",
  },
  {
    icon: Radio,
    title: "Real-Time Event Dispatch",
    text: "Sub-second acoustic and focus anomalies are timestamped and streamed immediately into the instructor cockpit with cryptographic receipts.",
    stat: "18ms Latency",
  },
  {
    icon: FileClock,
    title: "Explainable Forensic Audit Trail",
    text: "Every flagged state contains a 6-second tamper-evident telemetry replay snippet with clear sensor justifications for fair board review.",
    stat: "100% Notarized",
  },
];

const protections = [
  [Camera, "Dual-Camera Concentric Mesh", "Synchronized front webcam and lateral mobile phone camera synthesis."],
  [ScanFace, "Multi-Face & Gaze Deviation", "Instant classification of eye vector variance and auxiliary persons."],
  [MonitorX, "OS Context & Focus Guard", "Direct tracking of tab switching, window blurring, and alt-tab sequences."],
  [ClipboardCheck, "Content Exfiltration Defense", "Clipboard locks, right-click suppression, and screenshot shortcut blocking."],
  [LockKeyhole, "Virtual Camera & Deepfake Trap", "Hardware driver attestation blocks OBS virtual feeds and synthetic inputs."],
  [BadgeCheck, "Empathy Disconnect Safeguard", "Transient Wi-Fi drops automatically pause exam timers without false flags."],
];

const HomeV2 = () => {
  const [telemetryTime, setTelemetryTime] = useState("00:42:18");
  const [gazeConf, setGazeConf] = useState(99.4);
  const [activeTab, setActiveTab] = useState("all");
  const [boardActiveAngle, setBoardActiveAngle] = useState(1);

  const heroRef = useRef(null);
  const signalBoardRef = useRef(null);

  // Live dynamic telemetry pulse simulation
  useEffect(() => {
    let seconds = 42 * 60 + 18;
    const timer = setInterval(() => {
      seconds++;
      const hrs = String(Math.floor(seconds / 3600)).padStart(2, "0");
      const mins = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
      const secs = String(seconds % 60).padStart(2, "0");
      setTelemetryTime(`${hrs}:${mins}:${secs}`);

      // Natural micro-fluctuation in confidence
      setGazeConf(+(99.1 + Math.random() * 0.7).toFixed(1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 3D Tilt interactive feel for Signal Board
  useEffect(() => {
    const card = signalBoardRef.current;
    if (!card) return;

    const handleMouseMove = (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) / 30;
      const y = (e.clientY - rect.top - rect.height / 2) / 30;
      gsap.to(card, {
        rotateY: x,
        rotateX: -y,
        transformPerspective: 1200,
        duration: 0.4,
        ease: "power2.out",
      });
    };

    const handleMouseLeave = () => {
      gsap.to(card, {
        rotateX: 0,
        rotateY: 0,
        duration: 0.7,
        ease: "elastic.out(1, 0.4)",
      });
    };

    card.addEventListener("mousemove", handleMouseMove);
    card.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      card.removeEventListener("mousemove", handleMouseMove);
      card.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <main className={s.home} ref={heroRef}>
      {/* =========================================================
          1. HERO SECTION (OBSIDIAN DARK GLASS WITH 3D SIGNAL BOARD)
          ========================================================= */}
      <section className={s.hero}>
        <div className={s.heroNoise} />
        <div className={s.heroOrbContainer}>
          <div className={`${s.orb} ${s.orb1}`} />
          <div className={`${s.orb} ${s.orb2}`} />
          <div className={`${s.orb} ${s.orb3}`} />
        </div>

        <div className={s.heroInner}>
          {/* Left Hero Copy */}
          <div className={s.heroCopy}>
            <motion.div
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className={s.eyebrow}
            >
              <span className={s.pulseDot} />
              <span>DETERMINISTIC ASSESSMENT FIDELITY 5.4</span>
              <Sparkles size={13} className={s.sparkleIcon} />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              Make Every Assessment Result <em>Undeniably Real.</em>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              Autonomous multi-sensor telemetry, zero-knowledge cryptographic validity receipts,
              and ethical human-in-the-loop triage for high-stakes online examinations.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className={s.actions}
            >
              <Link to="/register" className={s.primaryButton}>
                <span>Deploy First Exam</span>
                <ArrowUpRight size={17} />
              </Link>
              <a href="#how-it-works" className={s.textButton}>
                <span>Explore The Architecture</span>
                <ArrowRight size={16} />
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className={s.proofLine}
            >
              <CheckCircle2 size={15} />
              <span>Zero Desktop Installs</span>
              <i />
              <span>18ms Telemetry Latency</span>
              <i />
              <span>Demographic Parity Audited</span>
            </motion.div>
          </div>

          {/* Right Live Signal Board (3D Interactive Tilt) */}
          <motion.div
            ref={signalBoardRef}
            initial={{ opacity: 0, scale: 0.94, y: 26 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35 }}
            className={s.signalBoard}
            aria-label="Live exam signal preview"
          >
            <div className={s.boardTop}>
              <div className={s.brandDot}>
                <ShieldCheck size={14} />
              </div>
              <span className={s.boardEngineTitle}>AI PROCTOR // TELEMETRY STREAM V5.4</span>
              <b className={s.activeSessionBadge}>
                <span className={s.liveGreenPing} /> ACTIVE SESSION
              </b>
            </div>

            <div className={s.boardBody}>
              <div className={s.boardHeading}>
                <div>
                  <small>NEURAL ARCHITECTURE // EXAM #88301</small>
                  <strong>Candidate Session 0048</strong>
                </div>
                <code className={s.telemetryClock}>{telemetryTime}</code>
              </div>

              {/* Dual Concentric Feed Stage with Scanlines */}
              <div className={s.feedStage}>
                {/* Angle 01 Face Simulator */}
                <div
                  className={`${s.feed} ${s.faceFeed} ${boardActiveAngle === 1 ? s.feedActiveGlow : ""}`}
                  onClick={() => setBoardActiveAngle(1)}
                  title="Click to inspect Angle 01"
                >
                  <div className={s.feedScanLine} />
                  <span className={s.feedLabel}>ANGLE 01: FRONTAL IRIS</span>
                  <div className={s.faceOutline}>
                    <span />
                    <i />
                  </div>
                  <b className={s.feedStatusTag}>
                    <Check size={12} /> GAZE CONF: {gazeConf}%
                  </b>
                </div>

                {/* Angle 02 Desk Perspective Simulator */}
                <div
                  className={`${s.feed} ${s.deskFeed} ${boardActiveAngle === 2 ? s.feedActiveGlow : ""}`}
                  onClick={() => setBoardActiveAngle(2)}
                  title="Click to inspect Angle 02"
                >
                  <div className={s.feedScanLine} />
                  <span className={s.feedLabel}>ANGLE 02: PERIPHERAL DESK</span>
                  <div className={s.deskPerspective}>
                    <i />
                    <i />
                    <i />
                  </div>
                  <b className={s.feedStatusTag}>
                    <Check size={12} /> CLEARANCE 100% OK
                  </b>
                </div>
              </div>

              {/* Board Footer Metrics */}
              <div className={s.boardFoot}>
                <div className={s.score}>
                  <div className={s.scoreDial}>
                    <strong>98</strong>
                    <span>OPTIMAL</span>
                  </div>
                  <p>
                    <small>SESSION FIDELITY</small>
                    <b>Signals Verified Consistent</b>
                    <span>ZK Signature Notarized</span>
                  </p>
                </div>

                <div className={s.timeline}>
                  <span>
                    <i /> Identity Verified <small>now</small>
                  </span>
                  <span>
                    <i /> Concentric Mesh Online <small>02m</small>
                  </span>
                  <span className={s.timelineMuted}>
                    <i /> Zero Unresolved Flags <small>live</small>
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Hero Bottom Ticker Rail */}
        <div className={s.heroRail}>
          <span>Engineered For Verification Without Invasive Surveillance</span>
          <span>01 / Spatial Mesh</span>
          <span>02 / Zero-Knowledge Receipts</span>
          <span>03 / Demographic Fairness</span>
        </div>
      </section>

      {/* =========================================================
          2. CORE STATEMENT & PROOF STRIP (CRISP PORCELAIN LIGHT)
          ========================================================= */}
      <section className={s.statement} id="system">
        <div className={s.sectionTag}>SURGICAL ARCHITECTURE</div>
        <div className={s.statementGrid}>
          <h2>
            Clarity For The Room.
            <br />
            <em>Unshakable Confidence In Every Verdict.</em>
          </h2>
          <p>
            Online proctoring should not require kernel spyware, student terror, or unreviewable black-box bans. 
            Our platform synthesizes real-time peripheral geometry with immutable mathematical proofs.
          </p>
        </div>

        <div className={s.stats}>
          <div className={s.statBox}>
            <strong>02</strong>
            <span>Concentric Camera Angles</span>
          </div>
          <div className={s.statBox}>
            <strong>&lt; 1.2s</strong>
            <span>Telemetry Latency Sync</span>
          </div>
          <div className={s.statBox}>
            <strong>100%</strong>
            <span>Explainable Event Snippets</span>
          </div>
          <div className={s.statBox}>
            <strong>0</strong>
            <span>Desktop Binary Installs</span>
          </div>
        </div>
      </section>

      {/* =========================================================
          3. FOUR CORE TELEMETRY SIGNALS (BENTO CARDS)
          ========================================================= */}
      <section className={s.signalSection} id="how-it-works">
        <div className={s.sectionIntro}>
          <div className={s.sectionTag}>HOW IT OPERATES</div>
          <h2>One Unified Engine. Four Telemetry Signals.</h2>
          <p>
            Surfaces actionable behavioral evidence exactly when it matters, keeping faculty informed without alert fatigue.
          </p>
        </div>

        <div className={s.signalGrid}>
          {signals.map(({ icon: Icon, title, text, stat }, index) => (
            <article className={s.signalCard} key={title}>
              <div className={s.cardTopMeta}>
                <span className={s.signalNumber}>0{index + 1}</span>
                <span className={s.cardStatBadge}>{stat}</span>
              </div>
              <div className={s.signalIcon}>
                <Icon size={20} />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              <div className={s.cardActionRow}>
                <span className={s.explorePill}>Telemetry Spec</span>
                <ArrowUpRight className={s.cardArrow} size={17} />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* =========================================================
          4. PROTECTION MATRIX (DARK OBSIDIAN GRID)
          ========================================================= */}
      <section className={s.protectionSection} id="protections">
        <div className={s.sectionInner}>
          <div className={s.sectionIntro}>
            <div className={s.sectionTagDark}>PERIMETER COVERAGE MAP</div>
            <h2>Blind Spots Become Visible.</h2>
            <p>
              Continuous mathematical verification protects assessment integrity while honoring student privacy boundaries.
            </p>
          </div>

          <div className={s.protectionGrid}>
            {protections.map(([Icon, title, text]) => (
              <article className={s.protectionCard} key={title}>
                <div className={s.protectionIcon}>
                  <Icon size={18} />
                </div>
                <div className={s.protectionText}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>

          <div className={s.liveNote}>
            <Radio size={18} />
            <span>
              <b>Zero Post-Exam Scrutiny Drudgery.</b> Instructors view real-time triage status with instant 6-second video proofs while the exam remains in progress.
            </span>
          </div>
        </div>
      </section>

      {/* =========================================================
          5. FAIRNESS & ETHICAL PARITY (LIGHT HYBRID)
          ========================================================= */}
      <section className={s.fairness} id="fairness">
        <div className={s.fairnessCopyCol}>
          <div className={s.sectionTag}>BUILT FOR ETHICAL PARITY</div>
          <h2>
            Protect The Assessment.
            <br />
            <em>Respect The Scholar.</em>
          </h2>
          <p>
            First-generation proctoring disproportionately penalized students of color and neurodiverse examinees. 
            Our multi-spectral calibration guarantees equal scrutiny across every lighting condition, skin tone, and neurotype.
          </p>
          <div className={s.fairnessList}>
            <div className={s.fairnessListItem}>
              <div className={s.fairnessIconBox}><CameraOff size={16} /></div>
              <div>
                <strong>Hardware disconnects pause, never punish</strong>
                <small>Transient network drops freeze exam timers automatically without false violation flags.</small>
              </div>
            </div>
            <div className={s.fairnessListItem}>
              <div className={s.fairnessIconBox}><Eye size={16} /></div>
              <div>
                <strong>Trust scores provide context, not expulsions</strong>
                <small>Probabilistic anomalies guide faculty review rather than executing automated disqualifications.</small>
              </div>
            </div>
            <div className={s.fairnessListItem}>
              <div className={s.fairnessIconBox}><FileClock size={16} /></div>
              <div>
                <strong>Cryptographic timestamps with multi-sensor receipts</strong>
                <small>Every alert pairs biometric coordinates with exact system audio spectra for fair ombudsman reviews.</small>
              </div>
            </div>
          </div>
        </div>

        {/* Health Card */}
        <div className={s.healthCard}>
          <div className={s.healthHeader}>
            <span>
              <i className={s.greenStatusDot} /> SESSION HEALTH ATTESTATION
            </span>
            <ShieldCheck size={18} className={s.shieldIcon} />
          </div>
          <strong className={s.healthScoreBig}>
            98<span>/100</span>
          </strong>
          <p className={s.healthDesc}>Deterministic verification cleared with zero bias flags.</p>
          <div className={s.healthLines}>
            <i style={{ width: "98%" }} />
            <i style={{ width: "82%" }} />
            <i style={{ width: "94%" }} />
          </div>
          <div className={s.healthRows}>
            <span>
              Demographic Parity <b>1.00 Ratio</b>
            </span>
            <span>
              Acoustic Isolation <b>99.2% Nominal</b>
            </span>
            <span>
              Focus Continuity <b>Continuous</b>
            </span>
          </div>
        </div>
      </section>

      {/* =========================================================
          6. DUAL AUDIENCE COCKPIT (FACULTY VS SCHOLARS)
          ========================================================= */}
      <section className={s.audience} id="for-teachers">
        <article className={s.teacherPanel}>
          <div className={s.panelIconHeader}>
            <Users size={24} />
          </div>
          <div className={s.panelContent}>
            <div className={s.sectionTagTeacher}>FOR FACULTY &amp; INSTITUTES</div>
            <h2>Supervise 300 Candidates From One Serene Console.</h2>
            <p>
              Automated anomaly triage with 1-click Canvas, Blackboard, and Moodle LTI 1.3 roster synchronization.
            </p>
            <Link to="/teacher/dashboard" className={s.panelLink}>
              <span>Launch Instructor Cockpit</span> <ArrowRight size={15} />
            </Link>
          </div>
        </article>

        <article className={s.studentPanel} id="for-students">
          <div className={s.panelIconHeaderStudent}>
            <ScanFace size={24} />
          </div>
          <div className={s.panelContent}>
            <div className={s.sectionTagStudent}>FOR CANDIDATES &amp; STUDENTS</div>
            <h2>No Spyware. No Panics. Just Fair Evaluation.</h2>
            <p>
              Take exams inside your everyday Google Chrome or Firefox browser with transparent camera mirrors and human ombudsman appeal rights.
            </p>
            <Link to="/student/exams" className={s.panelLinkStudent}>
              <span>View Candidate Charter</span> <ArrowRight size={15} />
            </Link>
          </div>
        </article>
      </section>

      {/* =========================================================
          7. FINAL CALL TO ACTION
          ========================================================= */}
      <section className={s.finalCta}>
        <div>
          <div className={s.sectionTagDark}>READY TO DEPLOY</div>
          <h2>Modernize Assessment Integrity Across Your Institution.</h2>
          <p>Join higher-ed leaders transitioning from invasive surveillance to deterministic telemetry.</p>
        </div>
        <Link to="/register" className={s.primaryButton}>
          <span>Get Started Risk-Free</span>
          <ArrowUpRight size={17} />
        </Link>
      </section>

      {/* =========================================================
          8. FOOTER
          ========================================================= */}
      <footer className={s.footer}>
        <Link to="/" className={s.footerBrand}>
          <span className={s.footerMark}>
            <ShieldCheck size={15} />
          </span>
          <b>AI.PROCTOR</b>
        </Link>
        <div className={s.footerNavLinks}>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact &amp; Support</Link>
          <Link to="/privacy-terms">Privacy &amp; Terms</Link>
        </div>
        <small>© 2025 AI Exam Proctoring Systems. Verifiable assessment telemetry.</small>
      </footer>
    </main>
  );
};

export default HomeV2;