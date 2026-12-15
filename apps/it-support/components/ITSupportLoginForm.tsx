"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useITSupportAuth } from "@/lib/auth/itSupportAuthContext";
import CustomSelect from "@/components/CustomSelect";

interface ITSupportInvitation {
  id: string;
  email: string;
  role: string;
  fullName?: string;
  department?: string;
  status: string;
  expiresAt: string;
}

function ITSupportLoginFormInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const { login, refreshSession } = useITSupportAuth();

  // Standard Login State
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Invitation Onboarding State
  const [isCheckingToken, setIsCheckingToken] = useState<boolean>(Boolean(token));
  const [invitation, setInvitation] = useState<ITSupportInvitation | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Create Password State (for invited IT personnel only)
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  const [department, setDepartment] = useState<string>("System Administrator");
  const [isActivating, setIsActivating] = useState<boolean>(false);
  const [activationSuccess, setActivationSuccess] = useState<string | null>(null);

  // Validate Token if present in query params
  useEffect(() => {
    if (!token) {
      setIsCheckingToken(false);
      return;
    }

    const validateToken = async () => {
      setIsCheckingToken(true);
      try {
        let res = await fetch(`/api/it-support/invitations?token=${encodeURIComponent(token)}`);
        if (res.status === 404) {
          res = await fetch(`/api/invitations?token=${encodeURIComponent(token)}`);
        }
        const json = await res.json();
        if (res.ok && json.valid && json.invitation) {
          if (json.invitation.role === "it_support") {
            setInvitation(json.invitation);
            if (json.invitation.fullName) setFullName(json.invitation.fullName);
            if (json.invitation.department) setDepartment(json.invitation.department);
          } else {
            setInviteError(`This invitation link is issued for role "${json.invitation.role.toUpperCase()}". Please open the link corresponding to your designated role.`);
          }
        } else {
          setInviteError(json.error || "This IT Support invitation link is invalid or has expired.");
        }
      } catch (err: any) {
        setInviteError("Network error validating IT Support invitation link.");
      } finally {
        setIsCheckingToken(false);
      }
    };

    validateToken();
  }, [token]);

  // Handle Create Password & Activate Account
  const handleActivateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !invitation) return;

    if (!newPassword || newPassword.length < 6) {
      setErrorMessage("Password must be at least 6 characters in length.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please re-enter.");
      return;
    }

    setIsActivating(true);
    setErrorMessage("");

    try {
      const payload = {
        token,
        password: newPassword,
        firstName: fullName.split(" ")[0] || "",
        lastName: fullName.split(" ").slice(1).join(" ") || "",
        department,
      };

      let res = await fetch("/api/it-support/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 404) {
        res = await fetch("/api/invitations/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const json = await res.json();
      if (res.ok && json.success) {
        setActivationSuccess("Your IT Support account is ready! Opening the portal...");
        if (json.cookieName && json.sessionUser) {
          const serialized = encodeURIComponent(JSON.stringify(json.sessionUser));
          document.cookie = `${json.cookieName}=${serialized}; path=/; max-age=604800; SameSite=Lax`;
        }

        setTimeout(async () => {
          await refreshSession();
          window.location.href = json.redirectUrl || "/";
        }, 1200);
      } else {
        setErrorMessage(json.error || "Failed to activate your IT Support account.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Network error activating account.");
    } finally {
      setIsActivating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    const result = await login(identifier, password);
    if (!result.success) {
      setErrorMessage(result.error || "Authentication failed. Access is restricted to authorized IT Support personnel.");
      setIsSubmitting(false);
    }
  };



  if (isCheckingToken) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-xl border border-slate-200 border-t-4 border-t-[#002060] text-center font-sans space-y-4 shadow-sm animate-pulse" aria-busy="true" aria-label="Verifying IT Support Clearance">
        <div className="w-12 h-12 bg-slate-200 rounded-full mx-auto" />
        <div className="space-y-2">
          <div className="h-3.5 w-44 bg-slate-200 rounded mx-auto" />
          <div className="h-4 w-60 bg-slate-200 rounded mx-auto" />
          <div className="h-3 w-36 bg-slate-200 rounded mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8 font-sans">
      {inviteError && (
        <div className="p-4 bg-red-50 border border-red-300 border-l-4 border-l-red-600 rounded-lg text-xs text-red-950 space-y-1 shadow-xs">
          <div className="font-bold uppercase tracking-wider text-red-900">
            Invitation Verification Notice
          </div>
          <p>{inviteError}</p>
        </div>
      )}

      {/* 2-Column Split Enrollment System Login Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (7 Cols): Institutional Hero & IT Governance Capabilities */}
        <div className="lg:col-span-7 space-y-6 order-2 lg:order-1">
          <section className="rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
            <div className="bg-gradient-to-r from-[#002060] via-[#002b80] to-[#0a1936] text-white p-6 sm:p-8 border-b-4 border-amber-400">
              <div className="flex items-center gap-4">
                <img
                  src="/dumalneg-logo.png"
                  alt="Dumalneg National High School Seal"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover shadow-md border-2 border-amber-400 shrink-0"
                />
                <div className="space-y-1">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-[10px] font-bold uppercase tracking-widest">
                    IT Support &amp; System Governance
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-snug">
                    {invitation
                      ? "IT Support Account Setup"
                      : "School Systems &amp; User Accounts"}
                  </h2>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-blue-100/90 mt-4 leading-relaxed">
                {invitation
                  ? "Choose a password to activate your IT Support account."
                  : "Set school year dates, manage classrooms, help users with accounts, and invite school staff."}
              </p>
            </div>

            <div className="p-6 sm:p-8 bg-white space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  What You Can Manage Here
                </h3>
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#002060] border border-blue-200 text-[11px] font-semibold">
                  System Admin
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#002060]/40 transition-colors flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#002060]/10 border border-[#002060]/20 text-[#002060] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <span className="text-[#002060] font-bold text-xs">School Year &amp; Term Dates</span>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#002060]/40 transition-colors flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#002060]/10 border border-[#002060]/20 text-[#002060] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <span className="text-[#002060] font-bold text-xs">Classrooms &amp; Seat Limits</span>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#002060]/40 transition-colors flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#002060]/10 border border-[#002060]/20 text-[#002060] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <span className="text-[#002060] font-bold text-xs">Users &amp; Accounts</span>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#002060]/40 transition-colors flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#002060]/10 border border-[#002060]/20 text-[#002060] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                    </svg>
                  </div>
                  <span className="text-[#002060] font-bold text-xs">Staff Account Invites</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 Cols): Authentication / Onboarding Card */}
        <div className="lg:col-span-5 order-1 lg:order-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 border-t-4 border-t-[#002060] shadow-md overflow-hidden">
            <div className="p-6 sm:p-7 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#002060]/10 border border-[#002060]/20 flex items-center justify-center text-[#002060] shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 leading-tight">
                  {invitation ? "IT Support Onboarding Setup" : "IT Support Portal Login"}
                </h3>
              </div>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              {errorMessage && (
                <div className="p-3.5 bg-red-50 border border-red-300 border-l-4 border-l-red-600 rounded-lg text-xs font-semibold text-red-900">
                  {errorMessage}
                </div>
              )}

              {activationSuccess && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-300 border-l-4 border-l-emerald-600 rounded-lg text-xs font-semibold text-emerald-950">
                  {activationSuccess}
                </div>
              )}

              {/* CASE 1: INVITATION VERIFIED -> SHOW CREATE PASSWORD FORM */}
              {invitation ? (
                <form onSubmit={handleActivateAccount} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      Authorized IT Email
                    </label>
                    <input
                      type="email"
                      value={invitation.email}
                      disabled
                      className="w-full px-3.5 py-2.5 rounded-lg bg-slate-100 border border-slate-300 text-slate-700 font-medium cursor-not-allowed select-all"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      Full Name / Personnel Title
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Alex Rivera"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 font-semibold text-slate-900 focus:border-[#002060] focus:ring-2 focus:ring-[#002060]/15 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      Position
                    </label>
                    <CustomSelect
                      fullWidth
                      value={department}
                      onChange={(val) => setDepartment(val)}
                      options={[
                        { value: "IT-support", label: "IT-support", badge: "IT Support" },
                      ]}
                      placeholder="Select Position"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-slate-800">
                        Create Password <span className="text-red-700">*</span>
                      </label>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setShowPassword(true);
                        }}
                        onMouseUp={() => setShowPassword(false)}
                        onMouseLeave={() => setShowPassword(false)}
                        onTouchStart={() => setShowPassword(true)}
                        onTouchEnd={() => setShowPassword(false)}
                        onTouchCancel={() => setShowPassword(false)}
                        onKeyDown={(e) => {
                          if (e.key === " " || e.key === "Enter") setShowPassword(true);
                        }}
                        onKeyUp={(e) => {
                          if (e.key === " " || e.key === "Enter") setShowPassword(false);
                        }}
                        onClick={(e) => e.preventDefault()}
                        className="text-[11px] font-bold text-[#002060] hover:underline cursor-pointer select-none"
                        title="Press and hold to view password"
                      >
                        {showPassword ? "Hide Password" : "Show Password"}
                      </button>
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter minimum 6 characters"
                      className="w-full p-3 bg-slate-50/70 focus:bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:border-[#002060] outline-none rounded-xl transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Confirm Security Password <span className="text-red-700">*</span>
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full p-3 bg-slate-50/70 focus:bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:border-[#002060] outline-none rounded-xl transition-colors"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isActivating || Boolean(activationSuccess)}
                      className="w-full py-3 px-4 rounded-lg bg-[#002060] hover:bg-[#001845] text-white font-bold text-xs tracking-wide transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      {isActivating ? "Activating Clearance..." : "Activate IT Support Account & Sign In"}
                    </button>
                  </div>
                </form>
              ) : (
                /* CASE 2: NORMAL LOGIN FORM */
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Email Address <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="email"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                      placeholder="e.g. itsupport@dnhs.edu.ph or Gmail"
                      className="w-full p-3 bg-slate-50/70 focus:bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:border-[#002060] outline-none disabled:bg-slate-100 rounded-xl transition-colors"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-slate-800">
                        Password <span className="text-red-700">*</span>
                      </label>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setShowPassword(true);
                        }}
                        onMouseUp={() => setShowPassword(false)}
                        onMouseLeave={() => setShowPassword(false)}
                        onTouchStart={() => setShowPassword(true)}
                        onTouchEnd={() => setShowPassword(false)}
                        onTouchCancel={() => setShowPassword(false)}
                        onKeyDown={(e) => {
                          if (e.key === " " || e.key === "Enter") setShowPassword(true);
                        }}
                        onKeyUp={(e) => {
                          if (e.key === " " || e.key === "Enter") setShowPassword(false);
                        }}
                        onClick={(e) => e.preventDefault()}
                        className="text-[11px] font-bold text-[#002060] hover:underline cursor-pointer select-none"
                        title="Press and hold to view password"
                      >
                        {showPassword ? "Hide Password" : "Show Password"}
                      </button>
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Enter your account password"
                      className="w-full p-3 bg-slate-50/70 focus:bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:border-[#002060] outline-none disabled:bg-slate-100 rounded-xl transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 px-4 rounded-lg bg-[#002060] hover:bg-[#001845] text-white font-bold text-xs tracking-wide transition-colors shadow-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4 text-amber-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                    </svg>
                    <span>{isSubmitting ? "Signing In..." : "Sign In"}</span>
                  </button>

                  <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5 text-[11px] text-slate-600 leading-relaxed">
                    <svg className="w-4 h-4 text-[#002060] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <div>
                      <span className="font-bold text-slate-800 block">Encrypted HTTPS/TLS Session</span>
                      <span>Verify the browser lock icon before signing in, never leave administrative sessions unattended on shared terminals, and always sign out after use.</span>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ITSupportLoginForm() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-xl border border-slate-200 border-t-4 border-t-[#002060] text-center font-sans space-y-2 shadow-sm">
          <span className="text-xs font-bold tracking-wider text-[#002060] uppercase block">
            IT Support &amp; System Governance
          </span>
          <p className="text-xs text-slate-500">Opening the IT Support sign-in page...</p>
        </div>
      }
    >
      <ITSupportLoginFormInner />
    </Suspense>
  );
}
