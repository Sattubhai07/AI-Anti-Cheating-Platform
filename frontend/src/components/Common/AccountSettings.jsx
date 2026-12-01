import React from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  ShieldCheck,
  UserRound,
  Camera,
  Key,
  Globe,
  Monitor,
  Mic,
  Lock,
  Radio,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../../AuthContext";
import s from "./AccountSettings.module.css";
const AccountSettings = () => {
  const { user } = useAuth();
  const isTeacher = user?.role === "teacher" || user?.role === "admin";
  const roleLabel = isTeacher ? "Teacher Workspace" : "Student Workspace";
  const getInitials = (name) =>
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "VR";
  return (
    <main className={s.page}>
      {" "}
      <div className={s.wrap}>
        {" "}
        {/* Kicker Tag */}{" "}
        <div className={s.kicker}>
          {" "}
          <span className={s.kickerDot} /> ACCOUNT &amp; VERIFICATION • HYBRID
          ARCHITECTURE{" "}
        </div>{" "}
        <h1 className={s.heading}>Profile settings</h1>{" "}
        <p className={s.intro}>
          {" "}
          Manage your verified academic profile, security credentials, and
          proctoring telemetry clearances.{" "}
        </p>{" "}
        {/* Top Profile Hero Card */}{" "}
        <section className={s.profileHeroCard}>
          {" "}
          <div className={s.profileTopRow}>
            {" "}
            <div className={s.userIdentity}>
              {" "}
              <div className={s.avatarWrap}>
                {" "}
                <div className={s.avatar}>{getInitials(user?.name)}</div>{" "}
                <div className={s.avatarBadge}>
                  {" "}
                  <Camera size={12} />{" "}
                </div>{" "}
              </div>{" "}
              <div className={s.details}>
                {" "}
                <h2>
                  {" "}
                  {user?.name || "Student Candidate"}{" "}
                  <span className={roleLabel ? s.roleBadge : ""}>
                    {" "}
                    <span className={s.kickerDot} /> {roleLabel}{" "}
                  </span>{" "}
                </h2>{" "}
                <div className={s.metaRow}>
                  {" "}
                  <div className={s.metaItem}>
                    {" "}
                    <Mail size={13} />{" "}
                    <span>
                      {user?.email || "candidate@university.edu"}
                    </span>{" "}
                  </div>{" "}
                  <div className={s.metaItem}>
                    {" "}
                    <ShieldCheck size={13} />{" "}
                    <span>ID: STU-2026-9042</span>{" "}
                  </div>{" "}
                </div>{" "}
              </div>{" "}
            </div>{" "}
            <div className={s.trustWidget}>
              {" "}
              <div className={s.trustIcon}>
                {" "}
                <ShieldCheck size={22} />{" "}
              </div>{" "}
              <div className={s.trustInfo}>
                {" "}
                <strong>99.9%</strong> <span>Integrity Score</span>{" "}
              </div>{" "}
            </div>{" "}
          </div>{" "}
          {/* Telemetry Metrics Grid */}{" "}
          <div className={s.credentialsGrid}>
            {" "}
            <div className={s.credentialCard}>
              {" "}
              <div className={s.credHeader}>
                {" "}
                <UserRound size={14} /> <span>ROLE CLEARANCE</span>{" "}
              </div>{" "}
              <strong>
                {isTeacher ? "Faculty Proctor" : "Exam Candidate"}
              </strong>{" "}
              <p>Active Verified Session</p>{" "}
            </div>{" "}
            <div className={s.credentialCard}>
              {" "}
              <div className={s.credHeader}>
                {" "}
                <Radio size={14} /> <span>BIOMETRIC FEED</span>{" "}
              </div>{" "}
              <strong>Face &amp; Room Cam</strong>{" "}
              <p>Calibrated &amp; Ready</p>{" "}
            </div>{" "}
            <div className={s.credentialCard}>
              {" "}
              <div className={s.credHeader}>
                {" "}
                <Key size={14} /> <span>AUTHENTICATION</span>{" "}
              </div>{" "}
              <strong>FIDO2 / SSO Token</strong> <p>Hardware Protected</p>{" "}
            </div>{" "}
            <div className={s.credentialCard}>
              {" "}
              <div className={s.credHeader}>
                {" "}
                <Globe size={14} /> <span>SESSION TIMEZONE</span>{" "}
              </div>{" "}
              <strong>UTC +05:30</strong> <p>Verified Local Clock</p>{" "}
            </div>{" "}
          </div>{" "}
        </section>{" "}
        {/* Two-Column Split: Information + Telemetry */}{" "}
        <div className={s.settingsColumns}>
          {" "}
          <section className={s.lightSectionCard}>
            {" "}
            <div className={s.sectionHeader}>
              {" "}
              <h3>Identity details</h3>{" "}
              <span className={s.sectionBadge}>Institution Sync</span>{" "}
            </div>{" "}
            <div className={s.formGrid}>
              {" "}
              <div className={s.fieldGroup}>
                {" "}
                <label>Full Legal Name</label>{" "}
                <div className={s.fieldInput}>
                  {" "}
                  <UserRound size={14} />{" "}
                  <span>{user?.name || "Candidate Name"}</span>{" "}
                </div>{" "}
              </div>{" "}
              <div className={s.fieldGroup}>
                {" "}
                <label>Email Address</label>{" "}
                <div className={s.fieldInput}>
                  {" "}
                  <Mail size={14} />{" "}
                  <span>{user?.email || "candidate@university.edu"}</span>{" "}
                </div>{" "}
              </div>{" "}
              <div className={s.fieldGroup}>
                {" "}
                <label>Institutional Identifier</label>{" "}
                <div className={s.fieldInput}>
                  {" "}
                  <ShieldCheck size={14} /> <span>VR-2026-X892</span>{" "}
                </div>{" "}
              </div>{" "}
              <div className={s.fieldGroup}>
                {" "}
                <label>Security Clearance Tier</label>{" "}
                <div className={s.fieldInput}>
                  {" "}
                  <ShieldCheck size={14} />{" "}
                  <span>Tier 3 (AI Proctor + Camera)</span>{" "}
                </div>{" "}
              </div>{" "}
            </div>{" "}
            <div className={s.deviceInfoCard}>
              {" "}
              <div className={s.deviceLeft}>
                {" "}
                <Monitor size={18} />{" "}
                <div>
                  {" "}
                  <strong>Primary Workstation</strong>{" "}
                  <span>
                    Secured Browser Environment • Hardware ID Verified
                  </span>{" "}
                </div>{" "}
              </div>{" "}
              <span className={s.deviceTag}>Bound</span>{" "}
            </div>{" "}
          </section>{" "}
          {/* Dark Glass Telemetry Box */}{" "}
          <section className={s.darkTelemetryCard}>
            {" "}
            <div className={s.darkHeader}>
              {" "}
              <h3>Proctoring telemetry</h3>{" "}
              <div className={s.darkStatusBadge}>
                {" "}
                <CheckCircle2 size={13} /> <span>Monitoring Active</span>{" "}
              </div>{" "}
            </div>{" "}
            <p className={s.darkMutedText}>
              {" "}
              Autonomous AI integrity checks monitor environmental noise, screen
              focus, and face verification during sessions.{" "}
            </p>{" "}
            <div className={s.telemetryList}>
              {" "}
              <div className={s.telemetryItem}>
                {" "}
                <div className={s.telemetryLeft}>
                  {" "}
                  <Camera size={15} />{" "}
                  <div>
                    {" "}
                    <strong>Face-Tracking Camera</strong>{" "}
                    <span>1080p 60 FPS • Real-time mesh</span>{" "}
                  </div>{" "}
                </div>{" "}
                <CheckCircle2 size={14} className={s.telemetryCheck} />{" "}
              </div>{" "}
              <div className={s.telemetryItem}>
                {" "}
                <div className={s.telemetryLeft}>
                  {" "}
                  <Mic size={15} />{" "}
                  <div>
                    {" "}
                    <strong>Acoustic Gate</strong>{" "}
                    <span>Noise isolation filter active</span>{" "}
                  </div>{" "}
                </div>{" "}
                <CheckCircle2 size={14} className={s.telemetryCheck} />{" "}
              </div>{" "}
              <div className={s.telemetryItem}>
                {" "}
                <div className={s.telemetryLeft}>
                  {" "}
                  <Lock size={15} />{" "}
                  <div>
                    {" "}
                    <strong>Screen Blur &amp; Tab Lock</strong>{" "}
                    <span>Focus detection armed</span>{" "}
                  </div>{" "}
                </div>{" "}
                <CheckCircle2 size={14} className={s.telemetryCheck} />{" "}
              </div>{" "}
            </div>{" "}
          </section>{" "}
        </div>{" "}
        {/* Support Footer Banner */}{" "}
        <section className={s.supportBanner}>
          {" "}
          <div>
            {" "}
            <strong>Need exam accommodations or account changes?</strong>{" "}
            <p>
              Special test clearance or credential adjustments require
              administrative confirmation.
            </p>{" "}
          </div>{" "}
          <Link to="/contact" className={s.supportBtn}>
            {" "}
            <span>Contact Support</span> <ArrowRight size={13} />{" "}
          </Link>{" "}
        </section>{" "}
      </div>{" "}
    </main>
  );
};
export default AccountSettings;
