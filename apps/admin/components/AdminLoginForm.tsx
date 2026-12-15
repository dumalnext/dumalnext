"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useAdminAuth } from "@/lib/auth/authContext";

interface AdminInvitation {
  id: string;
  email: string;
  role: string;
  fullName?: string;
  department?: string;
  status: string;
  expiresAt: string;
}

function AdminLoginFormInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const { login, resendVerification, refreshSession } = useAdminAuth();

  // Standard Login State
  const [adminId, setAdminId] = useState<string>("");
  const [adminPassword, setAdminPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string>("");
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string>("");
  const [isResending, setIsResending] = useState<boolean>(false);
  const [resendStatus, setResendStatus] = useState<string>("");
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [loginProgress, setLoginProgress] = useState<number>(0);
  const [loginStatusText, setLoginStatusText] = useState<string>("");

  // Invitation Onboarding State
  const [isCheckingToken, setIsCheckingToken] = useState<boolean>(Boolean(token));
  const [invitation, setInvitation] = useState<AdminInvitation | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Create Password State (for invited admins only)
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  const [department, setDepartment] = useState<string>("Office of the Registrar");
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
          if (json.invitation.role === "admin") {
            setInvitation(json.invitation);
            if (json.invitation.fullName) setFullName(json.invitation.fullName);
            if (json.invitation.department) setDepartment(json.invitation.department);
          } else {
            setInviteError(`This invitation link is issued for role "${json.invitation.role.toUpperCase()}". Please access your respective portal.`);
          }
        } else {
          setInviteError(json.error || "This administrator invitation link is invalid or has expired.");
        }
      } catch (err: any) {
        setInviteError("Network error validating administrator invitation link.");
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
      setLoginError("Password must be at least 6 characters in length.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setLoginError("Passwords do not match. Please re-enter.");
      return;
    }

    setIsActivating(true);
    setLoginError("");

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
        setActivationSuccess("Administrator account created and activated! Entering Administration Console...");
        if (json.cookieName && json.sessionUser) {
          const serialized = encodeURIComponent(JSON.stringify(json.sessionUser));
          document.cookie = `${json.cookieName}=${serialized}; path=/; max-age=604800; SameSite=Lax`;
        }

        setTimeout(async () => {
          await refreshSession();
          window.location.href = json.redirectUrl || "/adjudication";
        }, 1200);
      } else {
        setLoginError(json.error || "Failed to activate your administrator account.");
      }
    } catch (err: any) {
      setLoginError(err.message || "Network error activating account.");
    } finally {
      setIsActivating(false);
    }
  };

  const handleResend = async () => {
    if (!unconfirmedEmail) return;
    setIsResending(true);
    setResendStatus("");
    const res = await resendVerification(unconfirmedEmail);
    if (res.success) {
      setResendStatus("Verification link resent! Please check your administrator Gmail inbox (and Spam folder).");
    } else {
      setResendStatus(res.error || "Failed to resend verification link.");
    }
    setIsResending(false);
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!adminId.trim() || !adminPassword) {
      setLoginError("Please enter your email address and password.");
      return;
    }

    setIsLoggingIn(true);
    setLoginProgress(20);
    setLoginStatusText("Signing you in...");

    try {
      await new Promise((res) => setTimeout(res, 400));
      setLoginProgress(55);
      setLoginStatusText("Checking your admin account...");

      const res = await login(adminId, adminPassword);
      if (!res.success) {
        setLoginError(res.error || "Incorrect email or password.");
        if (res.unconfirmedEmail) {
          setUnconfirmedEmail(res.unconfirmedEmail);
        }
        setIsLoggingIn(false);
        setLoginProgress(0);
        return;
      }

      setLoginProgress(90);
      setLoginStatusText("Signed in! Opening Admin Portal...");
      await new Promise((res) => setTimeout(res, 350));

      setLoginProgress(100);
      setLoginStatusText("Welcome, Administrator!");
      await new Promise((res) => setTimeout(res, 200));
    } finally {
      setIsLoggingIn(false);
      setLoginProgress(0);
      setLoginStatusText("");
    }
  };

  if (isCheckingToken) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-xl border border-slate-200 border-t-4 border-t-[#002060] text-center font-sans space-y-4 shadow-sm animate-pulse">
        <div className="w-12 h-12 rounded-full bg-slate-200 mx-auto" />
        <div className="space-y-2">
          <div className="h-4 w-52 bg-slate-200 rounded mx-auto" />
          <div className="h-3 w-64 bg-slate-100 rounded mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8 font-sans">
      {/* Invalid Token Alert if token was passed but invalid */}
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
        {/* LEFT COLUMN (7 Cols): Institutional Hero & Registrar Capabilities */}
        <div className="lg:col-span-7 space-y-6 order-2 lg:order-1">
          {/* Hero Welcome Card */}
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
                    Office of the School Registrar &amp; Admissions
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-snug">
                    {invitation
                      ? "Administrator Account Onboarding"
                      : "Student Enrollment &amp; School Records"}
                  </h2>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-blue-100/90 mt-4 leading-relaxed">
                {invitation
                  ? "Set up your password to start using the Admin Portal."
                  : "Review student applications, check uploaded documents, manage class sections, and organize schedules."}
              </p>
            </div>

            {/* 4 Core Registrar Modules Grid */}
            <div className="p-6 sm:p-8 bg-white space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  What You Can Manage Here
                </h3>
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#002060] border border-blue-200 text-[11px] font-semibold">
                  Admin Access Only
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#002060]/40 transition-colors flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#002060]/10 border border-[#002060]/20 text-[#002060] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <span className="text-[#002060] font-bold text-xs">Student Applications</span>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#002060]/40 transition-colors flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#002060]/10 border border-[#002060]/20 text-[#002060] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <span className="text-[#002060] font-bold text-xs">Class Sections &amp; Limits</span>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#002060]/40 transition-colors flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#002060]/10 border border-[#002060]/20 text-[#002060] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <span className="text-[#002060] font-bold text-xs">Class Schedules</span>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#002060]/40 transition-colors flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#002060]/10 border border-[#002060]/20 text-[#002060] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <span className="text-[#002060] font-bold text-xs">Enrollment &amp; Grade Settings</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 Cols): Authentication / Onboarding Card */}
        <div className="lg:col-span-5 order-1 lg:order-2 space-y-4">
          {invitation ? (
            /* CASE 1: INVITATION VERIFIED -> SHOW CREATE PASSWORD FORM */
            <div className="bg-white rounded-xl border border-slate-200 border-t-4 border-t-[#002060] shadow-md overflow-hidden">
              <div className="p-6 sm:p-7 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-800 shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Create Registrar Password
                  </h3>
                </div>
                <span className="px-2.5 py-1 text-[10px] font-bold uppercase bg-blue-100 text-[#002060] border border-blue-200 rounded-full">
                  Admin Role
                </span>
              </div>

              <div className="p-6 sm:p-7 space-y-5">
                {loginError && (
                  <div className="p-3.5 bg-red-50 border border-red-300 border-l-4 border-l-red-600 rounded-lg text-xs text-red-900 font-medium">
                    {loginError}
                  </div>
                )}

                {activationSuccess && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-300 border-l-4 border-l-emerald-600 rounded-lg text-xs text-emerald-950 font-semibold">
                    {activationSuccess}
                  </div>
                )}

                <form onSubmit={handleActivateAccount} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      Invited Administrator Email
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
                      placeholder="e.g. Dr. Roberto Mendoza"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 font-semibold text-slate-900 focus:border-[#002060] focus:ring-2 focus:ring-[#002060]/15 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      Administrative Office / Unit
                    </label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 font-semibold text-slate-900 focus:border-[#002060] focus:ring-2 focus:ring-[#002060]/15 outline-none transition-all"
                    >
                      <option value="Administrator">Administrator</option>
                    </select>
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
                      className="w-full p-3 bg-slate-50/70 focus:bg-white border-2 border-slate-300 text-xs font-semibold text-slate-900 focus:border-[#002060] outline-none rounded-[4px] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Confirm Password <span className="text-red-700">*</span>
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full p-3 bg-slate-50/70 focus:bg-white border-2 border-slate-300 text-xs font-semibold text-slate-900 focus:border-[#002060] outline-none rounded-[4px] transition-colors"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isActivating || Boolean(activationSuccess)}
                      className="w-full py-3 px-4 rounded-lg bg-[#002060] hover:bg-[#001744] text-white text-xs font-bold tracking-wide transition-colors shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4 text-amber-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <span>{isActivating ? "Activating Account..." : "Activate Admin Account & Sign In"}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            /* CASE 2: NORMAL LOGIN FORM */
            <div className="bg-white rounded-xl border border-slate-200 border-t-4 border-t-[#002060] shadow-md overflow-hidden">
              <div className="p-6 sm:p-7 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#002060]/10 border border-[#002060]/20 flex items-center justify-center text-[#002060] shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 leading-tight">
                    Administrator Portal Login
                  </h3>
                </div>
              </div>

              <div className="p-6 sm:p-7 space-y-5">
                {/* Progress Bar */}
                {isLoggingIn && (
                  <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-lg space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-[#002060]">
                      <span>Signing you in...</span>
                      <span>{loginProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-[#002060] h-full transition-all duration-300 ease-out"
                        style={{ width: `${loginProgress}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-700 font-medium">
                      {loginStatusText || "Authenticating..."}
                    </p>
                  </div>
                )}

                {unconfirmedEmail && (
                  <div className="p-4 bg-amber-50 border border-amber-300 border-l-4 border-l-amber-500 rounded-lg space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-600 animate-pulse shrink-0" />
                      <span className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                        Email Verification Required
                      </span>
                    </div>
                    <p className="text-xs text-amber-950 leading-relaxed">
                      A verification link was sent to <strong className="underline">{unconfirmedEmail}</strong>.
                      Please check your Gmail Inbox or Spam folder and click the confirmation link to activate your account.
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isResending}
                        onClick={handleResend}
                        className="px-3.5 py-2 rounded-md bg-[#002060] hover:bg-blue-950 text-white text-xs font-bold tracking-wide transition-colors disabled:opacity-60 cursor-pointer shadow-2xs"
                      >
                        {isResending ? "Resending Link..." : "Resend Verification Email"}
                      </button>
                      {resendStatus && (
                        <span className="text-[11px] font-semibold text-slate-800 block">
                          {resendStatus}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {loginError && (
                  <div className="p-3.5 bg-red-50 border border-red-300 border-l-4 border-l-red-600 rounded-lg text-xs font-semibold text-red-900 leading-normal">
                    {loginError}
                  </div>
                )}

                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Administrator Email Address <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="email"
                      value={adminId}
                      onChange={(e) => setAdminId(e.target.value)}
                      placeholder="e.g. registrar@dnhs.edu.ph or Gmail"
                      className="w-full p-3 bg-slate-50/70 focus:bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:border-[#002060] outline-none disabled:bg-slate-100 rounded-xl transition-colors"
                      disabled={isLoggingIn}
                      required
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
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Enter your account password"
                      className="w-full p-3 bg-slate-50/70 focus:bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:border-[#002060] outline-none disabled:bg-slate-100 rounded-xl transition-colors"
                      disabled={isLoggingIn}
                      required
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isLoggingIn}
                      className="w-full py-3 px-4 rounded-lg bg-[#002060] hover:bg-[#001744] text-white text-xs font-bold tracking-wide transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4 text-amber-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                      </svg>
                      <span>{isLoggingIn ? "Signing In..." : "Sign In"}</span>
                    </button>
                  </div>

                  <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5 text-[11px] text-slate-600 leading-relaxed">
                    <svg className="w-4 h-4 text-[#002060] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <div>
                      <span className="font-bold text-slate-800 block">Encrypted HTTPS/TLS Session</span>
                      <span>Verify the browser lock icon before signing in, avoid leaving enrollment records open on shared computers, and always sign out after your session.</span>
                    </div>
                  </div>
                </form>


              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginForm() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-xl border border-slate-200 border-t-4 border-t-[#002060] text-center font-sans space-y-2 shadow-sm">
          <span className="text-xs font-bold text-[#002060] uppercase tracking-wider block">
            Loading Admin Portal
          </span>
          <p className="text-xs text-slate-600">Opening the Admin sign-in page...</p>
        </div>
      }
    >
      <AdminLoginFormInner />
    </Suspense>
  );
}
