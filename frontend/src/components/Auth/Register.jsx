 import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import gsap from "gsap";
import { registerUser } from "../../api";
import s from "./Auth.module.css";
import {
  UserRound,
  Mail,
  LockKeyhole,
  GraduationCap,
  Presentation,
  ShieldCheck,
  Lock,
  Zap,
  ArrowRight,
  Sparkles,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Fingerprint,
  ScanFace,
  Layers,
  Globe,
} from "lucide-react";

const Register = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const cardRef = useRef(null);
  const heroRef = useRef(null);
  const badgeRef = useRef(null);
  const headingRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(
        badgeRef.current,
        { opacity: 0, y: -20, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6 }
      )
        .fromTo(
          headingRef.current,
          { opacity: 0, y: 25 },
          { opacity: 1, y: 0, duration: 0.7 },
          "-=0.3"
        )
        .fromTo(
          `.${s.heroDescription}`,
          { opacity: 0, y: 15 },
          { opacity: 1, y: 0, duration: 0.6 },
          "-=0.4"
        )
        .fromTo(
          `.${s.featureCard}`,
          { opacity: 0, x: -25, stagger: 0.08 },
          { opacity: 1, x: 0, duration: 0.5, stagger: 0.08 },
          "-=0.3"
        )
        .fromTo(
          `.${s.statCard}`,
          { opacity: 0, y: 20, scale: 0.95 },
          { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.06 },
          "-=0.4"
        )
        .fromTo(
          cardRef.current,
          { opacity: 0, scale: 0.92, y: 30 },
          { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: "back.out(1.2)" },
          "-=0.6"
        );

      gsap.to(`.${s.orb1}`, {
        x: 40,
        y: -30,
        scale: 1.08,
        duration: 8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(`.${s.orb2}`, {
        x: -50,
        y: 35,
        scale: 1.12,
        duration: 9,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(`.${s.decoRing}`, {
        rotate: 360,
        duration: 24,
        repeat: -1,
        ease: "none",
      });
    });

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const handleMouseMove = (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) / 22;
      const y = (e.clientY - rect.top - rect.height / 2) / 22;
      gsap.to(card, {
        rotateY: x,
        rotateX: -y,
        transformPerspective: 1000,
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

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const roleOptions = [
    { value: "student", icon: GraduationCap, label: "Candidate", sub: "Take assessments" },
    { value: "teacher", icon: Presentation, label: "Examiner", sub: "Monitor & review" },
  ];

  const features = [
    { icon: ShieldCheck, label: "Protected Enclave", color: s.featEmerald },
    { icon: Zap, label: "Instant Access", color: s.featAmber },
    { icon: ScanFace, label: "Biometric AI Mesh", color: s.featRose },
    { icon: Layers, label: "Smart Analytics", color: s.featViolet },
  ];

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await registerUser({
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
      });
      setSuccess("Account provisioned! Redirecting to sign in...");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
      if (cardRef.current) {
        gsap.fromTo(cardRef.current, { x: -10 }, { x: 0, duration: 0.4, ease: "elastic.out(1, 0.2)" });
      }
    } finally {
      setLoading(false);
    }
  };

  const inputFields = [
    { name: "name", label: "Full Name", type: "text", placeholder: "Alex Vance", icon: UserRound },
    { name: "email", label: "Email Address", type: "email", placeholder: "alex@university.edu", icon: Mail },
    {
      name: "password",
      label: "Password",
      type: showPassword ? "text" : "password",
      placeholder: "••••••••",
      icon: LockKeyhole,
      hasToggle: true,
    },
  ];

  return (
    <div className={s.page}>
      <div className={s.ambientBackground}>
        <div className={`${s.orb} ${s.orb1}`} />
        <div className={`${s.orb} ${s.orb2}`} />
        <div className={`${s.orb} ${s.orb3}`} />
       
      </div>

      <div className={s.container}>
        <div className={s.authGrid}>
          <section className={s.heroSection} ref={heroRef}>
            <div className={s.heroContent}>
              <div className={s.badge} ref={badgeRef}>
                <Sparkles size={14} className={s.sparkleIcon} />
                <span>Next-Gen Examination Platform</span>
              </div>

              <h1 className={s.heroHeading} ref={headingRef}>
                Secure Your <br />
                <span className={s.gradientText}>Academic Future</span>
              </h1>

              <p className={s.heroDescription}>
                Join institutions utilizing real-time sensor telemetry, optical biometric validation, and calm candidate protection.
              </p>

              <div className={s.featureGrid}>
                {features.map((feat, idx) => (
                  <div key={idx} className={s.featureCard}>
                    <div className={`${s.featureIcon} ${feat.color}`}>
                      <feat.icon size={18} />
                    </div>
                    <span className={s.featureLabel}>{feat.label}</span>
                  </div>
                ))}
              </div>

              <div className={s.statsContainer}>
                {[
                  { value: "2", label: "Camera Views", icon: GraduationCap },
                  { value: "Live", label: "Examiner Sync", icon: Globe },
                  { value: "Zero", label: "Invasive Installs", icon: Zap },
                  { value: "100%", label: "Fair Handling", icon: ShieldCheck },
                ].map((stat, idx) => (
                  <div key={idx} className={s.statCard}>
                    <stat.icon size={16} className={s.statIcon} />
                    <div className={s.statValue}>{stat.value}</div>
                    <div className={s.statLabel}>{stat.label}</div>
                  </div>
                ))}
              </div>

              <div className={s.decoElement}>
                <div className={s.decoRing} />
                <div className={s.decoRing} />
                <div className={s.decoRing} />
                <div className={s.decoCore}>
                  <Fingerprint size={32} className={s.decoIcon} />
                </div>
              </div>
            </div>
          </section>

          <section className={s.formSection}>
            <div ref={cardRef} className={s.formCard}>
              <div className={s.cardContent}>
                <div className={s.authHeader}>
                  <div className={s.headerIcon}>
                    <ShieldCheck size={26} />
                  </div>
                  <h2 className={s.title}>Create Account</h2>
                  <p className={s.subtitle}>Start your secure examination journey</p>
                </div>

                {error && (
                  <div className={`${s.alert} ${s.alertError}`}>
                    <AlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div className={`${s.alert} ${s.alertSuccess}`}>
                    <CheckCircle2 size={16} />
                    <span>{success}</span>
                  </div>
                )}

                <form onSubmit={submit} className={s.form}>
                  {inputFields.map((field) => (
                    <div
                      key={field.name}
                      className={`${s.group} ${focusedField === field.name ? s.groupFocused : ""}`}
                    >
                      <label className={s.label}>{field.label}</label>
                      <div className={s.inputWrapper}>
                        <span className={`${s.inputIcon} ${focusedField === field.name ? s.inputIconActive : ""}`}>
                          <field.icon size={16} />
                        </span>
                        <input
                          className={s.input}
                          name={field.name}
                          type={field.type}
                          value={form[field.name]}
                          onChange={handle}
                          onFocus={() => setFocusedField(field.name)}
                          onBlur={() => setFocusedField(null)}
                          placeholder={field.placeholder}
                          autoComplete={field.name === "password" ? "new-password" : field.name}
                          minLength={field.name === "password" ? 8 : undefined}
                          required
                        />
                        {field.hasToggle && (
                          <button type="button" className={s.toggleBtn} onClick={() => setShowPassword(!showPassword)}>
                            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        )}
                        <div className={`${s.inputBorder} ${focusedField === field.name ? s.inputBorderActive : ""}`} />
                      </div>
                    </div>
                  ))}

                  <div className={s.group}>
                    <label className={s.label}>I am an</label>
                    <div className={s.roleGrid}>
                      {roleOptions.map((role) => {
                        const RoleIcon = role.icon;
                        const isActive = form.role === role.value;
                        return (
                          <button
                            type="button"
                            aria-pressed={isActive}
                            key={role.value}
                            onClick={() => setForm({ ...form, role: role.value })}
                            className={`${s.roleBtn} ${isActive ? s.roleBtnActive : ""}`}
                          >
                            <div className={s.roleIconWrapper}>
                              <RoleIcon
                                size={20}
                                className={isActive ? s.roleIconActive : s.roleIconInactive}
                              />
                            </div>
                            <div className={s.roleText}>
                              <strong>{role.label}</strong>
                              <span>{role.sub}</span>
                            </div>
                            {isActive && (
                              <div className={s.roleCheck}>
                                <CheckCircle2 size={12} />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button className={s.btnSubmit} disabled={loading} type="submit">
                    <span className={s.btnText}>
                      {loading ? (
                        <>
                          <span className={s.spinner} />
                          Provisioning Account...
                        </>
                      ) : (
                        <>
                          Create Account
                          <ArrowRight size={16} className={s.btnArrow} />
                        </>
                      )}
                    </span>
                  </button>
                </form>

                <div className={s.securityBadges}>
                  {[
                    { icon: Lock, label: "Encrypted Auth" },
                    { icon: ShieldCheck, label: "Fair Review Protocol" },
                    { icon: Zap, label: "Instant Onboarding" },
                  ].map((badge, idx) => (
                    <div key={idx} className={s.badgeItem}>
                      <badge.icon size={12} />
                      <span>{badge.label}</span>
                    </div>
                  ))}
                </div>

                <div className={s.footer}>
                  <span>Already registered?</span>
                  <Link to="/login" className={s.footerLink}>
                    Sign In <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Register;