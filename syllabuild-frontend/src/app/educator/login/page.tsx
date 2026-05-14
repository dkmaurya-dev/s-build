"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { login, authMeData } from "@/services/api/auth";
import { universityDropdown } from "@/services/api/university";
import { AxiosError } from "axios";
import InputField from "@/app/components/form/input/InputField";
import Button from "@/app/components/ui/button/Button";
import Link from "next/link";
import { HiEye, HiEyeOff } from "react-icons/hi";

interface University {
    id: number;
    institution_name: string;
    institution_code?: string;
    client_category?: string;
}

const SearchableSelect = ({
    options,
    placeholder,
    value,
    onChange,
    className = "",
}: {
    options: { value: string; label: string }[];
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
    className?: string;
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const dropdownRef = useRef<HTMLDivElement>(null);

    const filteredOptions = options.filter((opt) =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectedOption = options.find((opt) => opt.value === value);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative w-full" ref={dropdownRef}>
            <div
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center justify-between h-14 px-4 bg-[#F9FAFB] border border-gray-200 rounded-xl cursor-pointer transition-all duration-300 ${isOpen ? "ring-2 ring-brand-500/20 border-brand-500 bg-white" : "hover:bg-gray-50"
                    } ${className}`}
            >
                <span className={`text-base truncate ${selectedOption ? "text-gray-900" : "text-gray-400"}`}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <svg
                    className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
            </div>

            {isOpen && (
                <div className="absolute z-50 w-full mt-2 bg-white border border-gray-100 rounded-xl shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-3 border-b border-gray-50">
                        <div className="relative">
                            <input
                                type="text"
                                className="w-full h-10 pl-9 pr-4 text-sm bg-gray-50 border border-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all font-medium text-gray-900"
                                placeholder="Search institution..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                            <svg
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                            </svg>
                        </div>
                    </div>
                    <div className="max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((opt) => (
                                <div
                                    key={opt.value}
                                    onClick={() => {
                                        onChange(opt.value);
                                        setIsOpen(false);
                                        setSearchTerm("");
                                    }}
                                    className={`px-4 py-3 text-sm cursor-pointer transition-colors duration-200 ${value === opt.value
                                        ? "bg-brand-50 text-brand-700 font-semibold"
                                        : "text-gray-700 hover:bg-gray-50"
                                        }`}
                                >
                                    {opt.label}
                                </div>
                            ))
                        ) : (
                            <div className="px-4 py-8 text-center text-sm text-gray-400">
                                <div className="mb-2">No institutions found</div>
                                <div className="text-xs">Try searching for a different name</div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default function EducatorLogin() {
    const router = useRouter();
    const [universities, setUniversities] = useState<University[]>([]);
    const [selectedUniversity, setSelectedUniversity] = useState<string>("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchUniversities = async () => {
            try {
                const data = await universityDropdown();
                setUniversities(data);
            } catch (err) {
                console.error("Failed to fetch universities", err);
            }
        };
        fetchUniversities();
    }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedUniversity) {
            setError("Please select an Institution");
            return;
        }
        setLoading(true);
        setError("");

        try {
            const result = await login(email, password, parseInt(selectedUniversity));
            if (result?.access_token) {
                localStorage.setItem("token", result.access_token);
                document.cookie = `token=${result.access_token}; path=/; max-age=86400; SameSite=Lax`;
                await authMeData();
                router.push("/admin"); // Or redirect to educator specific dashboard if it exists
            }
        } catch (err: unknown) {
            const axiosErr = err as AxiosError<{ detail: string }>;
            setError(axiosErr.response?.data?.detail || "Login failed. Please check your credentials.");
        } finally {
            setLoading(false);
        }
    };

    const universityOptions = universities.map((uni) => {
        const nameWithTrial = uni.client_category === "Trial" ? `${uni.institution_name} (Trial)` : uni.institution_name;
        return {
            value: uni.id.toString(),
            label: uni.institution_code ? `${uni.institution_code}- ${nameWithTrial}` : nameWithTrial,
        };
    });

    return (
        <div className="relative min-h-screen flex items-center justify-center p-4 bg-[#f8fbff]">
            {/* Dynamic Background Elements */}
            <div className="absolute top-0 right-0 -z-0">
                <svg width="600" height="600" viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-20">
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
                <svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-10">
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
                        <h1 className="text-2xl font-bold text-[#1a1a1a] mb-2 tracking-tight">Log In to Your Account</h1>
                        <div className="h-1 w-12 bg-orange-500 mx-auto rounded-full"></div>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        {/* Institution Selection */}
                        <div className="space-y-4">
                            <div className="relative group w-full">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500 transition-colors z-20">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
                                </div>
                                <SearchableSelect
                                    options={universityOptions}
                                    placeholder="Select Institution"
                                    value={selectedUniversity}
                                    onChange={setSelectedUniversity}
                                    className="pl-12 bg-[#F9FAFB] border-gray-200 focus:bg-white transition-all h-14 text-base"
                                />
                            </div>
                        </div>

                        {/* Email Field */}
                        <div>
                            <div className="relative group w-full">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500 transition-colors z-20">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                                </div>
                                <InputField
                                    type="email"
                                    placeholder="name@institution.edu"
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
                                Forgot Password?
                            </Link>
                        </div>

                        {error && (
                            <div className="bg-error-50 text-error-600 px-4 py-3 rounded-xl text-sm border border-error-100 animate-shake">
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
                                    Logging in...
                                </span>
                            ) : (
                                "Log In"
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
