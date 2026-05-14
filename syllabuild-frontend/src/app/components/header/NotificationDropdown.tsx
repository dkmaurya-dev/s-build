"use client";

import React, { useState, useEffect, useRef } from "react";
import {
    HiOutlineBell,
} from "react-icons/hi";
import { fetchNotifications, markAsRead } from "@/services/api/notification";
import Link from "next/link";

const NotificationDropdown = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<any[]>([]);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const getNotifications = async () => {
        try {
            const data = await fetchNotifications();
            setNotifications(data);
        } catch (error) {
            console.error("Failed to fetch notifications", error);
        }
    };

    useEffect(() => {
        getNotifications();

        // Polling every 2 minutes
        const interval = setInterval(getNotifications, 2 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    const handleMarkAsRead = async (id: number) => {
        try {
            await markAsRead(id);
            setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
            );
        } catch (error) {
            console.error("Failed to mark as read", error);
        }
    };

    const getTypeStyles = (type: string) => {
        switch (type) {
            case "subscription":
                return "bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400";
            case "credit":
                return "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400";
            case "system":
                return "bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400";
            default:
                return "bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400";
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`relative flex items-center justify-center w-10 h-10 text-gray-500 border-gray-200 rounded-lg dark:border-gray-800 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all lg:h-11 lg:w-11 lg:border ${
                    unreadCount > 0 ? "text-brand-600 dark:text-brand-400" : ""
                }`}
            >
                <HiOutlineBell className={`size-6 ${unreadCount > 0 ? "animate-tada" : ""}`} />
                {unreadCount > 0 && (
                    <>
                        <span className="absolute top-2.5 right-2.5 flex w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full dark:border-gray-900"></span>
                        <span className="absolute top-2.5 right-2.5 flex w-2.5 h-2.5 bg-red-500 rounded-full animate-ping opacity-75"></span>
                    </>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-3 w-80 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden z-20 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-white/[0.02]">
                        <h3 className="font-bold text-gray-800 dark:text-white">Notifications</h3>
                        {unreadCount > 0 && (
                            <span className="text-[10px] uppercase tracking-wider bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-400 px-2 py-1 rounded-lg font-bold">
                                {unreadCount} New
                            </span>
                        )}
                    </div>

                    <div className="max-h-[400px] overflow-y-auto scrollbar-hide">
                        {notifications.length === 0 ? (
                            <div className="p-10 text-center">
                                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-3">
                                    <HiOutlineBell className="size-6 text-gray-400" />
                                </div>
                                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">All caught up!</p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">No new alerts to show.</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-100 dark:divide-gray-800">
                                {notifications.map((notification) => (
                                    <div
                                        key={notification.id}
                                        onClick={() => !notification.is_read && handleMarkAsRead(notification.id)}
                                        className={`p-4 hover:bg-gray-50 dark:hover:bg-white/[0.03] transition-colors cursor-pointer group ${!notification.is_read ? "bg-brand-50/30 dark:bg-brand-500/5" : ""
                                            }`}
                                    >
                                        <div className="flex gap-3">
                                            <div className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center shadow-sm ${getTypeStyles(notification.type)}`}>
                                                <HiOutlineBell className="size-5" />
                                            </div>
                                            <div className="flex-1">
                                                <p className={`text-sm leading-snug ${!notification.is_read ? "text-gray-900 dark:text-white font-semibold" : "text-gray-600 dark:text-gray-400"}`}>
                                                    {notification.message}
                                                </p>
                                                <div className="flex items-center gap-2 mt-1.5">
                                                    <span className="text-[10px] font-medium text-gray-400 uppercase tracking-tight">
                                                        {new Date(notification.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                    <span className="w-1 h-1 bg-gray-300 dark:bg-gray-700 rounded-full"></span>
                                                    <span className="text-[10px] font-medium text-gray-400 uppercase tracking-tight">
                                                        {new Date(notification.created_at).toLocaleDateString()}
                                                    </span>
                                                </div>
                                            </div>
                                            {!notification.is_read && (
                                                <div className="shrink-0 w-2 h-2 mt-1.5 bg-brand-500 rounded-full ring-4 ring-brand-500/10"></div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="p-3 bg-gray-50/50 dark:bg-white/[0.02] border-t border-gray-200 dark:border-gray-800 text-center">
                        <button className="text-xs font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400 transition-colors uppercase tracking-widest">
                            View all activity
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationDropdown;
