"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { authMeData, login } from "@/services/api/auth";
import { AxiosError } from "axios";
import InputField from "@/app/components/form/input/InputField";
import Button from "@/app/components/ui/button/Button";
import Link from "next/link";
import { HiEye, HiEyeOff } from "react-icons/hi";

export default function AdminLogin() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const result = await login(email, password);
            if (result?.access_token) {
                localStorage.setItem("token", result.access_token);
                document.cookie = `token=${result.access_token}; path=/; max-age=86400; SameSite=Lax`;
                const userData = await authMeData();
                
                if (userData?.user?.role_id === 3) {
                  setError("You do not have permission to login from here.");
                  localStorage.removeItem('token');
                  localStorage.removeItem('user');
                  localStorage.removeItem('permissions');
                  document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax";
                  return;
                }
                
                router.push("/admin");
            }
        } catch (err: unknown) {
            const axiosErr = err as AxiosError<{ detail: string; message: string }>;
            setError(axiosErr.response?.data?.detail || axiosErr.response?.data?.message || "Login failed. Please check your credentials.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative min-h-screen flex items-center justify-center p-4 bg-[#f8fbff]">
            {/* Dynamic Background Elements */}
            <div className="absolute top-0 right-0 -z-0">
                <svg width="600" height="600" viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-20 animate-pulse transition-all duration-[3000ms]">
                    <circle cx="450" cy="150" r="150" fill="url(#grad1)" />
                    <defs>
                        <linearGradient id="grad1" x1="450" y1="0" x2="450" y2="300" gradientUnits="userSpaceOnUse">
                            <stop stopColor="#3C50E0" />
                            <stop offset="1" stopColor="#3C50E0" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                </svg>
            </div>
            <div className="absolute bottom-0 left-0 -z-0">
                <svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-10 animate-pulse">
                    <circle cx="100" cy="300" r="100" fill="#3C50E0" />
                </svg>
            </div>

            <div className="w-full max-w-[500px] z-10 flex flex-col items-center">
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

                {/* Login Card */}
                <div className="w-full bg-white rounded-[24px] shadow-2xl p-10 sm:p-14 border border-gray-100 transition-all duration-300 hover:shadow-3xl">
                    <div className="text-center mb-10">
                        <h1 className="text-2xl font-bold text-[#1a1a1a] mb-2 tracking-tight">Welcome back</h1>
                        <p className="text-gray-500 text-sm mb-4">Please enter your details to sign in.</p>
                        <div className="h-1 w-12 bg-orange-500 mx-auto rounded-full"></div>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        {/* Email Field */}
                        <div>
                            <div className="relative group w-full">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500 transition-colors z-20">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                                </div>
                                <InputField
                                    type="email"
                                    placeholder="name@gmail.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-12 bg-[#F9FAFB] border-gray-200 focus:bg-white transition-all h-14 text-base"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password Field */}
                        <div>
                            <div className="relative group w-full">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500 transition-colors z-20">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                                </div>
                                <InputField
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter Password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-12 pr-12 bg-[#F9FAFB] border-gray-200 focus:bg-white transition-all h-14 text-base"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-500 focus:outline-none transition-colors z-20"
                                >
                                    {showPassword ? (
                                        <HiEyeOff className="w-5 h-5" />
                                    ) : (
                                        <HiEye className="w-5 h-5" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="text-right">
                            <Link
                                href="/forgot-password"
                                className="text-sm font-medium text-brand-500 hover:text-brand-600 dark:text-brand-400 transition-colors"
                            >
                                Forgot password?
                            </Link>
                        </div>

                        {error && (
                            <div className="bg-error-50 text-error-600 px-4 py-3 rounded-xl text-sm border border-error-100 animate-shake text-center">
                                {error}
                            </div>
                        )}

                        <Button
                            type="submit"
                            className="w-full bg-[#EA580C] hover:bg-[#D9480F] text-white h-14 rounded-xl text-lg font-bold shadow-lg shadow-orange-500/20 transform transition-all active:scale-[0.98]"
                            disabled={loading}
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Signing in...
                                </span>
                            ) : (
                                "Sign in"
                            )}
                        </Button>
                    </form>
                </div>

                <div className="mt-8 text-center text-gray-500 text-sm">
                    <p>© {new Date().getFullYear()} Syllabuild AI. All rights reserved.</p>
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
                    0%, 100% { transform: translateX(0); }
                    25% { transform: translateX(-5px); }
                    75% { transform: translateX(5px); }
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
