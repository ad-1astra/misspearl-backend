"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
const { db } = require("@/lib/firebase");
import { doc, onSnapshot } from "firebase/firestore";

export default function AuthScreen() {
  const { loginWithEmail, signupWithEmail, loginWithGoogle } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [institution, setInstitution] = useState("");
  const [year, setYear] = useState("");
  const [contact, setContact] = useState("");
  const [department, setDepartment] = useState("");
  const [requestedRole, setRequestedRole] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Admin-configured options
  const [institutions, setInstitutions] = useState([]);
  const [levels, setLevels] = useState([]);

  useEffect(() => {
    if (!db) return;
    const unsub = onSnapshot(doc(db, "settings", "signup_options"), (snap) => {
      const data = snap.data() || {};
      setInstitutions(data.institutions || []);
      setLevels(data.levels || []);
    });
    return unsub;
  }, []);

  const handle = async () => {
    if (
      !email ||
      !pass ||
      (mode === "signup" && (!name || !institution || !contact || !department))
    )
      return;
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await loginWithEmail(email, pass);
      } else {
        await signupWithEmail(email, pass, name, {
          institution,
          year,
          contact,
          department,
          requestedRole,
        });
      }
    } catch (err) {
      const code = err.code;
      if (
        code === "auth/user-not-found" ||
        code === "auth/wrong-password" ||
        code === "auth/invalid-credential"
      ) {
        setError("Invalid email or password.");
      } else if (code === "auth/email-already-in-use") {
        setError("Email already in use.");
      } else if (code === "auth/weak-password") {
        setError("Password must be at least 6 characters.");
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      if (err.code !== "auth/popup-closed-by-user") {
        console.error("Google sign-in error:", err.code, err.message);
        if (err.code === "auth/invalid-api-key") {
          setError(
            "Firebase is not configured. Add your API key to .env.local and restart the server.",
          );
        } else if (err.code === "auth/unauthorized-domain") {
          setError(
            "This domain is not authorized in Firebase. Add it under Authentication → Settings → Authorized domains.",
          );
        } else if (err.code === "auth/operation-not-allowed") {
          setError(
            "Google sign-in is not enabled. Enable it in Firebase Console → Authentication → Sign-in method.",
          );
        } else {
          setError(`Google sign-in failed: ${err.code || err.message}`);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/60 focus:outline-none focus:ring-2 focus:ring-brand-orange/40 transition-all";

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left: Branding Panel (desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 bg-brand-blue items-center justify-center relative overflow-hidden">
        <div className="relative z-10 text-center px-12">
          <h1 className="font-headline text-5xl font-bold tracking-tighter text-white mb-4">
            Pearl<span className="text-brand-orange ml-2">Labs</span>
          </h1>
          <p className="text-white/60 font-body text-lg max-w-md mx-auto leading-relaxed">
            Collaborate, manage tasks, and communicate with your team — all in
            one place.
          </p>
          <div className="w-16 h-0.5 bg-brand-orange rounded-full mx-auto mt-8" />
        </div>
        {/* Decorative circles */}
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute -bottom-32 -left-16 w-80 h-80 rounded-full bg-white/5" />
      </div>

      {/* Right: Auth Form */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div
          className="w-full max-w-sm"
          style={{ animation: "slideUp 0.5s ease both" }}
        >
          {/* Logo */}
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2">
              <img
                src="/pearl-logo.png"
                alt="Pearl Labs"
                className="h-8 w-auto"
              />
              <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tighter">
                <span className="text-brand-blue dark:text-white">Pearl</span>
                <span className="text-brand-orange ml-1">Labs</span>
              </h1>
            </div>
          </div>

          {/* Card */}
          <div className="bg-surface rounded-2xl p-5 sm:p-8 shadow-lg shadow-brand-blue/5">
            <h2 className="font-headline text-lg sm:text-xl font-bold text-on-surface mb-1">
              {mode === "login" ? "Welcome back" : "Create account"}
            </h2>
            <p className="font-label text-xs sm:text-sm text-secondary mb-6 sm:mb-8">
              {mode === "login"
                ? "Sign in to continue"
                : "Join Pearl Labs today"}
            </p>

            <div className="space-y-3">
              {mode === "signup" && (
                <>
                  <input
                    className={inputClass}
                    placeholder="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  <div className="flex gap-2">
                    {institutions.length > 0 ? (
                      <select
                        className={inputClass}
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                      >
                        <option value="">Select institution</option>
                        {institutions.map((i) => (
                          <option key={i} value={i}>
                            {i}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        className={inputClass}
                        placeholder="Institution"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                      />
                    )}
                    {levels.length > 0 ? (
                      <select
                        className={`${inputClass} w-[120px] sm:max-w-[140px]`}
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                      >
                        <option value="">Level</option>
                        {levels.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        className={`${inputClass} w-[90px] sm:max-w-[100px]`}
                        placeholder="Year"
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                      />
                    )}
                  </div>
                  <input
                    className={inputClass}
                    placeholder="Contact number"
                    type="tel"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                  />
                  <select
                    className={inputClass}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  >
                    <option value="">Select team / department</option>
                    <option value="Robotics">Robotics</option>
                    <option value="AI">AI</option>
                  </select>
                  <select
                    className={inputClass}
                    value={requestedRole}
                    onChange={(e) => setRequestedRole(e.target.value)}
                  >
                    <option value="">Select role (optional)</option>
                    <option value="member">Member</option>
                    <option value="support">Support</option>
                    <option value="facilitator">Facilitator</option>
                  </select>
                </>
              )}
              <input
                className={inputClass}
                placeholder="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                className={inputClass}
                placeholder="Password"
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handle()}
              />
            </div>

            <button
              onClick={handle}
              disabled={loading}
              className="w-full mt-6 py-3.5 bg-brand-blue text-white rounded-xl font-headline font-bold text-sm hover:bg-brand-blue/90 active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : "Request Access"}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 mt-5">
              <div className="flex-1 h-px bg-outline-variant/30" />
              <span className="text-xs text-secondary font-label">or</span>
              <div className="flex-1 h-px bg-outline-variant/30" />
            </div>

            {/* Google Sign-In */}
            <button
              onClick={handleGoogle}
              disabled={loading}
              className="w-full mt-4 py-3.5 bg-surface-container-low border border-outline-variant/30 rounded-xl font-headline font-bold text-sm text-on-surface hover:bg-surface-container-low/80 active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-60"
            >
              <svg width="18" height="18" viewBox="0 0 48 48">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59a14.5 14.5 0 0 1 0-9.18l-7.98-6.19a24.0 24.0 0 0 0 0 21.56l7.98-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              Continue with Google
            </button>

            {/* Error Message */}
            {error && (
              <p className="text-center text-sm text-red-500 mt-4 font-label">
                {error}
              </p>
            )}

            <p className="text-center text-sm text-secondary mt-6 font-label">
              {mode === "login" ? "No account? " : "Have an account? "}
              <button
                onClick={() => setMode(mode === "login" ? "signup" : "login")}
                className="text-brand-orange font-semibold hover:underline"
              >
                {mode === "login" ? "Sign Up" : "Sign In"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
