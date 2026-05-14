"use client";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { logout } from "@/services/api/auth";
import { Modal } from "./ui/modal";

const IDLE_TIMEOUT = 10 * 60 * 1000; // 10 minutes
const COUNTDOWN_TIME = 30; // 30 seconds

export const IdleTimer: React.FC = () => {
    const [isWarningModalOpen, setIsWarningModalOpen] = useState(false);
    const [countdown, setCountdown] = useState(COUNTDOWN_TIME);
    const router = useRouter();
    const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
    const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

    const performLogout = useCallback(async () => {
        let roleId: number | null = null;
        try {
            const userStr = localStorage.getItem("user");
            if (userStr) {
                const user = JSON.parse(userStr);
                roleId = user.role_id;
            }
        } catch (e) {
            console.error("Failed to parse user for logout redirection", e);
        }

        try {
            await logout();
        } catch (error) {
            console.error("Error logging out:", error);
        } finally {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            localStorage.removeItem("permissions");
            document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
            document.cookie = "role_id=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";

            if (roleId === 3) {
                router.push("/educator/login");
            } else {
                router.push("/admin/login");
            }
        }
    }, [router]);

    const startIdleTimer = useCallback(() => {
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
        idleTimerRef.current = setTimeout(() => {
            setIsWarningModalOpen(true);
            setCountdown(COUNTDOWN_TIME);
        }, IDLE_TIMEOUT);
    }, []);

    const resetTimer = useCallback(() => {
        if (!isWarningModalOpen) {
            startIdleTimer();
        }
    }, [isWarningModalOpen, startIdleTimer]);

    const stayLoggedIn = () => {
        setIsWarningModalOpen(false);
        setCountdown(COUNTDOWN_TIME);
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        startIdleTimer();
    };

    useEffect(() => {
        startIdleTimer();

        const events = ["mousedown", "mousemove", "keypress", "scroll", "touchstart"];
        events.forEach((event) => {
            window.addEventListener(event, resetTimer);
        });

        return () => {
            if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
            events.forEach((event) => {
                window.removeEventListener(event, resetTimer);
            });
        };
    }, [resetTimer, startIdleTimer]);

    useEffect(() => {
        if (isWarningModalOpen) {
            countdownTimerRef.current = setInterval(() => {
                setCountdown((prev) => {
                    if (prev <= 1) {
                        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
                        performLogout();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }

        return () => {
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        };
    }, [isWarningModalOpen, performLogout]);

    return (
        <Modal
            isOpen={isWarningModalOpen}
            onClose={stayLoggedIn}
            className="max-w-[400px] p-6 text-center"
            showCloseButton={false}
        >
            <div className="flex flex-col items-center">
                <div className="flex items-center justify-center w-12 h-12 mb-4 bg-amber-100 rounded-full dark:bg-amber-500/10">
                    <svg
                        className="text-amber-500"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path
                            d="M12 8V12M12 16H12.01M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </div>
                <h3 className="mb-2 text-lg font-semibold text-gray-800 dark:text-white/90">
                    Session Timeout
                </h3>
                <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
                    Your session is about to expire due to inactivity. You will be logged out in{" "}
                    <span className="font-bold text-gray-800 dark:text-white">{countdown}</span> seconds.
                </p>
                <div className="flex justify-center w-full gap-3">
                    <button
                        onClick={performLogout}
                        className="flex justify-center flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors"
                    >
                        Logout Now
                    </button>
                    <button
                        onClick={stayLoggedIn}
                        className="flex justify-center flex-1 px-4 py-2.5 text-sm font-medium text-white bg-brand-500 rounded-lg hover:bg-brand-600 transition-colors"
                    >
                        Stay Logged In
                    </button>
                </div>
            </div>
        </Modal>
    );
};
