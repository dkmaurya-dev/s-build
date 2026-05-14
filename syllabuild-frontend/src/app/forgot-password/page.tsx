"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { forgotPassword } from "@/services/api/auth";
import { AxiosError } from "axios";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      await forgotPassword(email.trim().toLowerCase());
      setSuccess(true);
    } catch (err: unknown) {
      const axiosErr = err as AxiosError<{ detail: string; message: string }>;
      setError(
        axiosErr.response?.data?.detail ||
          axiosErr.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 bg-[#f8fbff]">
      {/* Background decorations */}
      <div className="absolute top-0 right-0 -z-0 pointer-events-none">
        <svg
          width="600"
          height="600"
          viewBox="0 0 600 600"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="opacity-20"
        >
          <circle cx="450" cy="150" r="150" fill="url(#grad-fp1)" />
          <defs>
            <linearGradient
              id="grad-fp1"
              x1="450"
              y1="0"
              x2="450"
              y2="300"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#3C50E0" />
              <stop offset="1" stopColor="#3C50E0" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="absolute bottom-0 left-0 -z-0 pointer-events-none">
        <svg
          width="400"
          height="400"
          viewBox="0 0 400 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="opacity-10"
        >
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
          {success ? (
            /* ── Success State ── */
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-2">
                <svg
                  className="w-8 h-8 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.5"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                Check Your Inbox
              </h1>
              <div className="h-1 w-12 bg-orange-500 rounded-full mx-auto" />
              <p className="text-gray-500 text-sm leading-relaxed mt-2">
                If an account with{" "}
                <span className="font-semibold text-gray-700">{email}</span>{" "}
                exists, we&apos;ve sent a password reset link. Check your spam
                folder if you don&apos;t see it within a few minutes.
              </p>
              <p className="text-xs text-gray-400 mt-1">
                The link expires in <strong>1 hour</strong>.
              </p>
              <div className="mt-6 space-y-3 w-full">
                <button
                  onClick={() => {
                    setSuccess(false);
                    setEmail("");
                  }}
                  className="w-full h-12 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Try a different email
                </button>
                <Link
                  href="/admin/login"
                  className="flex items-center justify-center w-full h-12 rounded-xl bg-[#EA580C] hover:bg-[#D9480F] text-white text-sm font-bold transition-colors shadow-lg shadow-orange-500/20"
                >
                  Back to Login
                </Link>
              </div>
            </div>
          ) : (
            /* ── Form State ── */
            <>
              <div className="text-center mb-8">
                <div className="w-14 h-14 bg-brand-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-7 h-7 text-brand-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                    />
                  </svg>
                </div>
                <h1 className="text-2xl font-bold text-[#1a1a1a] mb-2 tracking-tight">
                  Forgot Password?
                </h1>
                <div className="h-1 w-12 bg-orange-500 mx-auto rounded-full" />
                <p className="text-gray-500 text-sm mt-3 leading-relaxed">
                  Enter your registered email address and we&apos;ll send you a
                  secure link to reset your password.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="relative group w-full">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500 transition-colors z-20">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                  <input
                    id="forgot-email"
                    type="email"
                    placeholder="name@institution.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full h-14 pl-12 pr-4 bg-[#F9FAFB] border border-gray-200 rounded-xl text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 focus:bg-white transition-all"
                  />
                </div>

                {error && (
                  <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm border border-red-100 animate-shake">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#EA580C] hover:bg-[#D9480F] disabled:bg-orange-300 text-white h-14 rounded-xl text-base font-bold shadow-lg shadow-orange-500/20 transform transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg
                        className="animate-spin h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Sending Reset Link...
                    </>
                  ) : (
                    "Send Reset Link"
                  )}
                </button>
              </form>

              <div className="mt-8 space-y-3 w-full border-t border-gray-100 pt-6">
                {/* Label to guide the user */}
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center mb-2">
                  Redirect to Portals
                </p>

                {/* Admin Login Button */}
                <Link
                  href="/admin/login"
                  className="flex items-center justify-center w-full h-12 rounded-xl bg-gray-50 border border-gray-200 text-gray-700 text-sm font-bold hover:bg-gray-100 transition-all group"
                >
                  <svg
                    className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform text-gray-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M10 19l-7-7m0 0l7-7m-7 7h18"
                    />
                  </svg>
                  Back to Admin Login
                </Link>

                {/* Educator Login Button */}
                <Link
                  href="/educator/login"
                  className="flex items-center justify-center w-full h-12 rounded-xl bg-[#fdf2f2] border border-orange-100 text-[#EA580C] text-sm font-bold hover:bg-orange-100 transition-all"
                >
                  <svg
                    className="w-4 h-4 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 14l9-5-9-5-9 5 9 5z" />
                    <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                  </svg>
                  Educator Login
                </Link>
              </div>
            </>
          )}
        </div>

        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>
            © {new Date().getFullYear()} Syllabuild AI. All rights reserved.
          </p>
        </div>
      </div>

      <style jsx global>{`
        @keyframes fade-in-down {
          0% {
            opacity: 0;
            transform: translateY(-20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes shake {
          0%,
          100% {
            transform: translateX(0);
          }
          25% {
            transform: translateX(-5px);
          }
          75% {
            transform: translateX(5px);
          }
        }
        .animate-fade-in-down {
          animation: fade-in-down 0.8s ease-out;
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }
      `}</style>
    </div>
  );
}
