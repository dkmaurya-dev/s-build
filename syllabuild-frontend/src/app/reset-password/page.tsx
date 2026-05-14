"use client";

import React, { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { resetPassword } from "@/services/api/auth";
import { AxiosError } from "axios";
import { HiEye, HiEyeOff } from "react-icons/hi";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [tokenMissing, setTokenMissing] = useState(false);

  useEffect(() => {
    if (!token) setTokenMissing(true);
  }, [token]);

  // Password strength helpers
  const strengthChecks = [
    { label: "At least 8 characters", ok: newPassword.length >= 8 },
    { label: "Contains uppercase letter", ok: /[A-Z]/.test(newPassword) },
    { label: "Contains a number", ok: /[0-9]/.test(newPassword) },
  ];
  const strengthScore = strengthChecks.filter((c) => c.ok).length;
  const strengthColor =
    strengthScore === 0
      ? "bg-gray-200"
      : strengthScore === 1
      ? "bg-red-400"
      : strengthScore === 2
      ? "bg-yellow-400"
      : "bg-green-500";
  const strengthLabel =
    strengthScore === 0
      ? ""
      : strengthScore === 1
      ? "Weak"
      : strengthScore === 2
      ? "Fair"
      : "Strong";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      setSuccess(true);
      setTimeout(() => router.push("/admin/login"), 4000);
    } catch (err: unknown) {
      const axiosErr = err as AxiosError<{ detail: string; message: string }>;
      setError(
        axiosErr.response?.data?.detail ||
          axiosErr.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 bg-[#f8fbff]">
      {/* Background decorations */}
      <div className="absolute top-0 right-0 -z-0 pointer-events-none">
        <svg width="600" height="600" viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-20">
          <circle cx="450" cy="150" r="150" fill="url(#grad-rp1)" />
          <defs>
            <linearGradient id="grad-rp1" x1="450" y1="0" x2="450" y2="300" gradientUnits="userSpaceOnUse">
              <stop stopColor="#3C50E0" />
              <stop offset="1" stopColor="#3C50E0" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="absolute bottom-0 left-0 -z-0 pointer-events-none">
        <svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-10">
          <circle cx="100" cy="300" r="100" fill="#3C50E0" />
        </svg>
      </div>

      <div className="w-full max-w-[480px] z-10 flex flex-col items-center">
        {/* Logo */}
        <div className="mb-8 animate-fade-in-down">
          <Image
            src="/images/syllabuild_logo.png"
            alt="Syllabuild Logo"
            width={280}
            height={80}
            className="h-auto w-auto drop-shadow-sm"
          />
        </div>

        {/* Card */}
        <div className="w-full bg-white rounded-[24px] shadow-2xl p-10 sm:p-12 border border-gray-100">

          {/* ── Invalid / missing token ── */}
          {tokenMissing ? (
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-2">
                <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Invalid Reset Link</h1>
              <div className="h-1 w-12 bg-orange-500 rounded-full mx-auto" />
              <p className="text-gray-500 text-sm leading-relaxed mt-1">
                This password reset link is missing or invalid. Please request a new one.
              </p>
              <Link
                href="/forgot-password"
                className="mt-4 w-full flex items-center justify-center h-12 rounded-xl bg-[#EA580C] hover:bg-[#D9480F] text-white text-sm font-bold transition-colors shadow-lg shadow-orange-500/20"
              >
                Request New Reset Link
              </Link>
              <Link
                href="/admin/login"
                className="text-sm text-gray-500 hover:text-brand-500 transition-colors"
              >
                Back to Login
              </Link>
            </div>

          /* ── Success state ── */
          ) : success ? (
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-2 animate-bounce-once">
                <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Password Reset!</h1>
              <div className="h-1 w-12 bg-orange-500 rounded-full mx-auto" />
              <p className="text-gray-500 text-sm leading-relaxed mt-1">
                Your password has been updated successfully. You&apos;ll be redirected to the login page in a few seconds.
              </p>
              <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2 overflow-hidden">
                <div className="h-full bg-green-500 rounded-full animate-progress" />
              </div>
              <Link
                href="/admin/login"
                className="mt-2 w-full flex items-center justify-center h-12 rounded-xl bg-[#EA580C] hover:bg-[#D9480F] text-white text-sm font-bold transition-colors shadow-lg shadow-orange-500/20"
              >
                Go to Login Now
              </Link>
            </div>

          /* ── Form state ── */
          ) : (
            <>
              <div className="text-center mb-8">
                <div className="w-14 h-14 bg-brand-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-7 h-7 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h1 className="text-2xl font-bold text-[#1a1a1a] mb-2 tracking-tight">Create New Password</h1>
                <div className="h-1 w-12 bg-orange-500 mx-auto rounded-full" />
                <p className="text-gray-500 text-sm mt-3 leading-relaxed">
                  Choose a strong password you haven&apos;t used before.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* New password */}
                <div>
                  <div className="relative group w-full">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500 transition-colors z-20">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </div>
                    <input
                      id="new-password"
                      type={showNew ? "text" : "password"}
                      placeholder="New password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      className="w-full h-14 pl-12 pr-12 bg-[#F9FAFB] border border-gray-200 rounded-xl text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 focus:bg-white transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-500 transition-colors z-20"
                    >
                      {showNew ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Strength meter */}
                  {newPassword.length > 0 && (
                    <div className="mt-2.5 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${strengthColor}`}
                            style={{ width: `${(strengthScore / 3) * 100}%` }}
                          />
                        </div>
                        {strengthLabel && (
                          <span className={`text-xs font-semibold ${
                            strengthScore === 1 ? "text-red-500" :
                            strengthScore === 2 ? "text-yellow-500" : "text-green-600"
                          }`}>
                            {strengthLabel}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-1">
                        {strengthChecks.map((check) => (
                          <div key={check.label} className="flex items-center gap-1.5">
                            <svg
                              className={`w-3.5 h-3.5 flex-shrink-0 transition-colors ${check.ok ? "text-green-500" : "text-gray-300"}`}
                              fill="currentColor" viewBox="0 0 20 20"
                            >
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            <span className={`text-xs ${check.ok ? "text-gray-600" : "text-gray-400"}`}>
                              {check.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm password */}
                <div className="relative group w-full">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500 transition-colors z-20">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className={`w-full h-14 pl-12 pr-12 bg-[#F9FAFB] border rounded-xl text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                      confirmPassword && newPassword !== confirmPassword
                        ? "border-red-300 focus:ring-red-200 focus:border-red-400"
                        : confirmPassword && newPassword === confirmPassword
                        ? "border-green-300 focus:ring-green-200 focus:border-green-400"
                        : "border-gray-200 focus:ring-brand-500/20 focus:border-brand-500"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-500 transition-colors z-20"
                  >
                    {showConfirm ? <HiEyeOff className="w-5 h-5" /> : <HiEye className="w-5 h-5" />}
                  </button>
                  {confirmPassword && newPassword !== confirmPassword && (
                    <p className="mt-1.5 text-xs text-red-500 pl-1">Passwords do not match</p>
                  )}
                  {confirmPassword && newPassword === confirmPassword && (
                    <p className="mt-1.5 text-xs text-green-600 pl-1 flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Passwords match
                    </p>
                  )}
                </div>

                {error && (
                  <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm border border-red-100">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || (confirmPassword.length > 0 && newPassword !== confirmPassword)}
                  className="w-full bg-[#EA580C] hover:bg-[#D9480F] disabled:bg-orange-300 disabled:cursor-not-allowed text-white h-14 rounded-xl text-base font-bold shadow-lg shadow-orange-500/20 transform transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Resetting Password...
                    </>
                  ) : (
                    "Reset Password"
                  )}
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link
                  href="/forgot-password"
                  className="text-sm text-gray-500 hover:text-brand-500 transition-colors"
                >
                  Request a new reset link
                </Link>
              </div>
            </>
          )}
        </div>

        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>© {new Date().getFullYear()} Syllabuild AI. All rights reserved.</p>
        </div>
      </div>

      <style jsx global>{`
        @keyframes fade-in-down {
          0% { opacity: 0; transform: translateY(-20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes progress {
          from { width: 0%; }
          to { width: 100%; }
        }
        .animate-fade-in-down { animation: fade-in-down 0.8s ease-out; }
        .animate-progress { animation: progress 4s linear forwards; }
      `}</style>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#f8fbff]">
        <div className="flex flex-col items-center gap-4">
          <svg className="animate-spin h-10 w-10 text-brand-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-gray-400 text-sm">Loading...</p>
        </div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
