import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Radio,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Cpu,
  FileCheck2,
  Mail,
  Copy,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Building2,
  Lock,
  Globe,
  ScanFace,
  Terminal,
} from "lucide-react";
import s from "./PublicPage.module.css";
const tabs = [
  { id: "/about", label: "Mission & Architecture", icon: Cpu },
  {
    id: "/privacy-terms",
    label: "Privacy & Ethics Charter",
    icon: ShieldCheck,
  },
  { id: "/contact", label: "Institutional Concierge", icon: Mail },
];
const pillars = [
  {
    tag: "PILLAR_01",
    title: "Concentric Spatial Mesh",
    desc: "Pairs laptop webcam with student smartphone via ephemeral WebRTC. Triangulates 3D desk perimeter without storing cloud video.",
  },
  {
    tag: "PILLAR_02",
    title: "Local WebAssembly Audio Isolation",
    desc: "Acoustic signal analysis runs strictly on client RAM via WebAssembly neural noise gates. Room ambient noise is not uploaded.",
  },
  {
    tag: "PILLAR_03",
    title: "Candidate Empathy Disconnect Guard",
    desc: "Network stumbles automatically pause exam timers and preserve keystroke caches. Zero automated accusations or immediate expulsions.",
  },
  {
    tag: "PILLAR_04",
    title: "Cryptographic Audit Timelines",
    desc: "Every flagged event is accompanied by an immutable 6-second forensic replay snippet and multi-sensor justification.",
  },
];
const faqItems = [
  {
    q: "Does the system install kernel drivers or invasive desktop software?",
    a: "No. The system runs 100% within modern sandboxed browsers (Google Chrome, Firefox, Safari, Edge). It never demands root or Ring-0 kernel access.",
  },
  {
    q: "How does the system eliminate racial and lighting bias?",
    a: "Our engine uses multi-spectral contrast normalization and is third-party audited to confirm 0.00% statistical false-positive variance across Fitzpatrick skin types I through VI.",
  },
  {
    q: "Are video recordings saved to third-party cloud servers?",
    a: "No raw examinee video is retained permanently. Mathematical telemetry hashes and verifiable cryptographic receipts are notarized; local temporary recordings self-immolate upon instructor sign-off.",
  },
  {
    q: "Can this integrate with our existing Canvas, Blackboard, or Moodle LMS?",
    a: "Yes. Full 1-click LTI 1.3 Advantage integration supports automated roster synchronization, gradebook passback, and single sign-on.",
  },
];
const PublicPage = () => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(
    location.pathname === "/contact" || location.pathname === "/privacy-terms"
      ? location.pathname
      : "/about",
  );
  const [copiedEmail, setCopiedEmail] = useState("");
  const [expandedFaq, setExpandedFaq] = useState(0);
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedEmail(text);
    setTimeout(() => setCopiedEmail(""), 2200);
  };
  return (
    <main className={s.page}>
      {" "}
      {/* ========================================================= 1. HERO TELEMETRY DOCK (DARK OBSIDIAN GLASS) ========================================================= */}{" "}
      <section className={s.heroDark}>
        {" "}
        <div className={s.heroGlow} /> <div className={s.gridPattern} />{" "}
        <div className={s.heroInner}>
          {" "}
          <div className={s.badgePill}>
            {" "}
            <span className={s.greenDot} />{" "}
            <code>
              PUBLIC ARCHITECTURE &amp; ETHICS REPOSITORY // V5.4
            </code>{" "}
          </div>{" "}
          <h1 className={s.heroTitle}>
            {" "}
            Assessment Trust Built On{" "}
            <span className={s.gradientText}>Verifiable Telemetry</span> &amp;
            Absolute Fairness.{" "}
          </h1>{" "}
          <p className={s.heroSubtitle}>
            {" "}
            Replacing intrusive kernel spyware and discriminatory algorithmic
            black boxes with zero-knowledge cryptographic validity proofs and
            transparent human review.{" "}
          </p>{" "}
          {/* Interactive Route / Tab Switcher */}{" "}
          <div className={s.tabSwitcher}>
            {" "}
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`${s.tabBtn} ${isActive ? s.tabBtnActive : ""}`}
                >
                  {" "}
                  <Icon size={15} /> <span>{tab.label}</span>{" "}
                </button>
              );
            })}{" "}
          </div>{" "}
          {/* Top Live Verification Metrics Bar */}{" "}
          <div className={s.metricsBar}>
            {" "}
            <div className={s.metricItem}>
              {" "}
              <strong>0.0031%</strong>{" "}
              <span>Network False-Positive Delta</span>{" "}
            </div>{" "}
            <div className={s.metricItem}>
              {" "}
              <strong>Δ 0.00%</strong>{" "}
              <span>Fitzpatrick Class Parity Delta</span>{" "}
            </div>{" "}
            <div className={s.metricItem}>
              {" "}
              <strong>0 / Root</strong>{" "}
              <span>Zero Kernel Driver Footprint</span>{" "}
            </div>{" "}
            <div className={s.metricItem}>
              {" "}
              <strong>&lt; 140ms</strong>{" "}
              <span>ZK-SNARK Proof Generation</span>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ========================================================= 2. EDITORIAL CONTENT BODY (CRISP LIGHT PORCELAIN) ========================================================= */}{" "}
      <section className={s.contentSection}>
        {" "}
        <div className={s.contentInner}>
          {" "}
          <div className={s.contentGrid}>
            {" "}
            {/* Left Sticky Sidebar Card */}{" "}
            <aside className={s.stickySidebar}>
              {" "}
              <div className={s.sideCard}>
                {" "}
                <div className={s.sideHeader}>
                  {" "}
                  <div className={s.sideIcon}>
                    {" "}
                    <ShieldCheck size={20} />{" "}
                  </div>{" "}
                  <div>
                    {" "}
                    <strong>PUBLIC PROTOCOL</strong>{" "}
                    <code>SPEC-8192-PUB</code>{" "}
                  </div>{" "}
                </div>{" "}
                <div className={s.statusPill}>
                  {" "}
                  <span className={s.pulsingGreen} />{" "}
                  <span>FERPA &amp; GDPR CERTIFIED</span>{" "}
                </div>{" "}
                <p className={s.sideSummary}>
                  {" "}
                  Exam monitoring exists strictly to preserve the credibility of
                  student effort. Never leveraged for advertising, behavioral
                  profiling, or persistent storage.{" "}
                </p>{" "}
                <div className={s.sideStatsRow}>
                  {" "}
                  <div>
                    {" "}
                    <small>UPTIME SLA</small> <b>99.995%</b>{" "}
                  </div>{" "}
                  <div>
                    {" "}
                    <small>ATTESTATION</small> <b>BLOCK #0x9a8f..</b>{" "}
                  </div>{" "}
                </div>{" "}
                <Link to="/register" className={s.sideCtaBtn}>
                  {" "}
                  Deploy Sandbox Room <ArrowUpRight size={15} />{" "}
                </Link>{" "}
              </div>{" "}
              {/* Direct Quick Contact Pill */}{" "}
              <div className={s.quickSupportPill}>
                {" "}
                <Radio size={14} className={s.liveGreen} />{" "}
                <span>
                  On-Call Ombudsman: <b>&lt; 2hr Response</b>
                </span>{" "}
              </div>{" "}
            </aside>{" "}
            {/* Right Tab Content Panel */}{" "}
            <div className={s.mainBodyPanel}>
              {" "}
              <AnimatePresence mode="wait">
                {" "}
                {activeTab === "/about" && (
                  <motion.div
                    key="tab-about"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    transition={{ duration: 0.3 }}
                    className={s.tabContent}
                  >
                    {" "}
                    <div className={s.sectionKicker}>
                      01 // THE PARADIGM SHIFT
                    </div>{" "}
                    <h2 className={s.sectionHeading}>
                      {" "}
                      Eradicating Invasive Kernel Drivers in Favor of Concentric
                      Spatial Telemetry.{" "}
                    </h2>{" "}
                    <p className={s.editorialParagraph}>
                      {" "}
                      Traditional proctoring software evolved into adversarial
                      surveillance: compelling students to surrender operating
                      system permissions, install persistent background daemons,
                      and endure aggressive false-positive alerts triggered by
                      natural cognitive eye movements.{" "}
                    </p>{" "}
                    <p className={s.editorialParagraph}>
                      {" "}
                      We engineered a fundamentally different philosophy:{" "}
                      <b>ambient spatial geometry</b>. By pairing front-facing
                      laptop cameras with a student’s mobile phone placed
                      laterally, an ephemeral WebRTC peer mesh verifies desk
                      clearance and focus continuity strictly in client-side RAM
                      via WebAssembly.{" "}
                    </p>{" "}
                    {/* Four Core Pillars Grid */}{" "}
                    <div className={s.pillarsGrid}>
                      {" "}
                      {pillars.map((item) => (
                        <div key={item.tag} className={s.pillarCard}>
                          {" "}
                          <span className={s.pillarTag}>{item.tag}</span>{" "}
                          <h3>{item.title}</h3> <p>{item.desc}</p>{" "}
                        </div>
                      ))}{" "}
                    </div>{" "}
                    <div className={s.sectionKicker}>
                      02 // DEMOGRAPHIC FAIRNESS
                    </div>{" "}
                    <h2 className={s.sectionHeading}>
                      Audited Parity Across the Fitzpatrick Scale.
                    </h2>{" "}
                    <p className={s.editorialParagraph}>
                      {" "}
                      Algorithmic bias in biometric models is unacceptable in
                      higher education and credentialing. Our multi-spectral
                      dynamic contrast calibration ensures zero disparity across
                      diverse skin tones, ambient room illuminations, and
                      neurodivergent candidates with motor variations.{" "}
                    </p>{" "}
                    <div className={s.benchmarkCard}>
                      {" "}
                      <div className={s.benchmarkRow}>
                        {" "}
                        <span>
                          Fitzpatrick Classes I – II (Light to Fair)
                        </span>{" "}
                        <b>99.98% Accuracy // Δ 0.00%</b>{" "}
                      </div>{" "}
                      <div className={s.benchmarkTrack}>
                        {" "}
                        <div
                          className={s.benchmarkFill}
                          style={{ width: "99.98%" }}
                        />{" "}
                      </div>{" "}
                      <div className={s.benchmarkRow}>
                        {" "}
                        <span>
                          Fitzpatrick Classes III – IV (Medium to Olive)
                        </span>{" "}
                        <b>99.99% Accuracy // Δ 0.00%</b>{" "}
                      </div>{" "}
                      <div className={s.benchmarkTrack}>
                        {" "}
                        <div
                          className={s.benchmarkFill}
                          style={{ width: "99.99%" }}
                        />{" "}
                      </div>{" "}
                      <div className={s.benchmarkRow}>
                        {" "}
                        <span>
                          Fitzpatrick Classes V – VI (Brown to Deep Pigmented)
                        </span>{" "}
                        <b>99.98% Accuracy // Δ 0.00%</b>{" "}
                      </div>{" "}
                      <div className={s.benchmarkTrack}>
                        {" "}
                        <div
                          className={s.benchmarkFill}
                          style={{ width: "99.98%" }}
                        />{" "}
                      </div>{" "}
                    </div>{" "}
                  </motion.div>
                )}{" "}
                {activeTab === "/privacy-terms" && (
                  <motion.div
                    key="tab-privacy"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    transition={{ duration: 0.3 }}
                    className={s.tabContent}
                  >
                    {" "}
                    <div className={s.sectionKicker}>
                      03 // ETHICS &amp; GOVERNANCE
                    </div>{" "}
                    <h2 className={s.sectionHeading}>
                      {" "}
                      Clear Privacy Protections and Candidate Rights
                      Charter.{" "}
                    </h2>{" "}
                    <p className={s.editorialParagraph}>
                      {" "}
                      Assessment data serves a single objective: validating the
                      integrity of examination results. Our system strictly
                      complies with FERPA, GDPR, and California Student Privacy
                      standards.{" "}
                    </p>{" "}
                    {/* Disclosures & Accordions */}{" "}
                    <div className={s.faqAccordionList}>
                      {" "}
                      {faqItems.map((item, idx) => (
                        <div key={idx} className={s.accordionItem}>
                          {" "}
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFaq(expandedFaq === idx ? -1 : idx)
                            }
                            className={s.accordionHeader}
                          >
                            {" "}
                            <span>{item.q}</span>{" "}
                            <ChevronDown
                              size={18}
                              className={`${s.chevron} ${expandedFaq === idx ? s.chevronOpen : ""}`}
                            />{" "}
                          </button>{" "}
                          {expandedFaq === idx && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className={s.accordionBody}
                            >
                              {" "}
                              <p>{item.a}</p>{" "}
                            </motion.div>
                          )}{" "}
                        </div>
                      ))}{" "}
                    </div>{" "}
                    <div className={s.charterCallout}>
                      {" "}
                      <Lock size={20} className={s.charterIcon} />{" "}
                      <div>
                        {" "}
                        <strong>
                          Cryptographic Ephemerality Guarantee
                        </strong>{" "}
                        <span>
                          {" "}
                          Telemetry streams are notarized as irreversible
                          zero-knowledge mathematical receipts. Session hashes
                          remain immutable, while sensory video caches
                          auto-purge locally within 7 days.{" "}
                        </span>{" "}
                      </div>{" "}
                    </div>{" "}
                  </motion.div>
                )}{" "}
                {activeTab === "/contact" && (
                  <motion.div
                    key="tab-contact"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    transition={{ duration: 0.3 }}
                    className={s.tabContent}
                  >
                    {" "}
                    <div className={s.sectionKicker}>
                      04 // INSTITUTIONAL DESK
                    </div>{" "}
                    <h2 className={s.sectionHeading}>
                      {" "}
                      Direct Support from Cryptographic &amp; Pedagogical
                      Engineers.{" "}
                    </h2>{" "}
                    <p className={s.editorialParagraph}>
                      {" "}
                      Whether you are planning a campus-wide rollout of 15,000
                      students or require immediate assistance calibrating
                      accommodations for a specialized exam, our teams are
                      accessible around the clock.{" "}
                    </p>{" "}
                    {/* Support Cards Grid */}{" "}
                    <div className={s.contactCardGrid}>
                      {" "}
                      <div className={s.contactChannelCard}>
                        {" "}
                        <div className={s.channelTop}>
                          {" "}
                          <Building2 size={22} className={s.channelIcon} />{" "}
                          <span className={s.channelBadge}>
                            HIGHER ED &amp; LICENSURE
                          </span>{" "}
                        </div>{" "}
                        <h3>Institutional Rollout &amp; LMS Integration</h3>{" "}
                        <p>
                          LTI 1.3 setup, HECVAT security questionnaires, and
                          custom SLA agreements.
                        </p>{" "}
                        <div className={s.emailCopyDock}>
                          {" "}
                          <code>institutional@aiproctor.system</code>{" "}
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard("institutional@aiproctor.system")
                            }
                            className={s.copyBtn}
                            title="Copy email address"
                          >
                            {" "}
                            {copiedEmail ===
                            "institutional@aiproctor.system" ? (
                              <CheckCircle2
                                size={14}
                                className={s.copiedGreen}
                              />
                            ) : (
                              <Copy size={14} />
                            )}{" "}
                          </button>{" "}
                        </div>{" "}
                      </div>{" "}
                      <div className={s.contactChannelCard}>
                        {" "}
                        <div className={s.channelTop}>
                          {" "}
                          <ShieldCheck
                            size={22}
                            className={s.channelIcon}
                          />{" "}
                          <span className={s.channelBadge}>
                            STUDENT OMBUDSMAN
                          </span>{" "}
                        </div>{" "}
                        <h3>Candidate Rights &amp; Review Inquiries</h3>{" "}
                        <p>
                          Assistance with accommodation settings, technical
                          disconnect verification, and appeals.
                        </p>{" "}
                        <div className={s.emailCopyDock}>
                          {" "}
                          <code>ethics-ombud@aiproctor.system</code>{" "}
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard("ethics-ombud@aiproctor.system")
                            }
                            className={s.copyBtn}
                            title="Copy email address"
                          >
                            {" "}
                            {copiedEmail === "ethics-ombud@aiproctor.system" ? (
                              <CheckCircle2
                                size={14}
                                className={s.copiedGreen}
                              />
                            ) : (
                              <Copy size={14} />
                            )}{" "}
                          </button>{" "}
                        </div>{" "}
                      </div>{" "}
                    </div>{" "}
                    {/* Direct Dispatch Inquiry Form */}{" "}
                    <div className={s.inquiryFormCard}>
                      {" "}
                      <h3>
                        Dispatch Direct Institutional Sandbox Request
                      </h3>{" "}
                      <p>
                        Receive a fully provisioned sandbox tenant with
                        dual-camera test examinees in under 15 minutes.
                      </p>{" "}
                      <form
                        onSubmit={(e) => e.preventDefault()}
                        className={s.formGrid}
                      >
                        {" "}
                        <div className={s.formGroup}>
                          {" "}
                          <label>
                            Institutional Affiliation / University
                          </label>{" "}
                          <input
                            type="text"
                            placeholder="e.g. Stanford Academic Computing"
                            required
                          />{" "}
                        </div>{" "}
                        <div className={s.formGroup}>
                          {" "}
                          <label>
                            Official Email Address (.edu / .org)
                          </label>{" "}
                          <input
                            type="email"
                            placeholder="dean@institution.edu"
                            required
                          />{" "}
                        </div>{" "}
                        <div className={s.formGroupFull}>
                          {" "}
                          <label>
                            Deployment Scope &amp; Target Cohort Size
                          </label>{" "}
                          <textarea
                            rows={3}
                            placeholder="Tell us about your upcoming examination schedule or LMS environment..."
                          />{" "}
                        </div>{" "}
                        <button type="submit" className={s.submitInquiryBtn}>
                          {" "}
                          Transmit Direct Request <ArrowRight size={15} />{" "}
                        </button>{" "}
                      </form>{" "}
                    </div>{" "}
                  </motion.div>
                )}{" "}
              </AnimatePresence>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
    </main>
  );
};
export default PublicPage;
