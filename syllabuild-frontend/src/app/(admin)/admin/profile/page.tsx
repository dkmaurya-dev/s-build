"use client";

import React, { useEffect, useState } from "react";
import { CircularProgress } from "@mui/material";
import {
    HiOutlineUser,
    HiOutlineMail,
    HiOutlineBriefcase,
    HiOutlineOfficeBuilding,
    HiOutlineAcademicCap,
    HiOutlineShieldCheck,
    HiOutlineLockClosed,
    HiOutlineEye,
    HiOutlineEyeOff,
    HiOutlineCheckCircle,
} from "react-icons/hi";
import { updateProfile } from "@/services/api/user";
import { authMeData } from "@/services/api/auth";
import { toast } from "react-toastify";
import ComponentCard from "@/app/components/common/ComponentCard";
import Swal from "sweetalert2";

/* ═══════════════════════════════════════════════════════════ */
export default function ProfilePage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [user, setUser] = useState<any>(null);

    const [formData, setFormData] = useState({
        designation: "",
        department: "",
        password: "",
    });

    useEffect(() => { fetchUserData(); }, []);

    const fetchUserData = async () => {
        try {
            const data = await authMeData();
            setUser(data.user);
            setFormData({
                designation: data.user.designation || "",
                department: data.user.department || "",
                password: "",
            });
        } catch (error) {
            console.error("Failed to fetch user data", error);
            toast.error("Failed to load profile data");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleUpdateClick = async () => {
        // Build change summary for Swal
        const changes: string[] = [];
        if (formData.designation !== (user?.designation ?? ""))
            changes.push(`<b>Designation:</b> ${formData.designation || "(cleared)"}`);
        if (formData.department !== (user?.department ?? ""))
            changes.push(`<b>Department:</b> ${formData.department || "(cleared)"}`);
        if (formData.password)
            changes.push(`<b>Password:</b> will be updated`);

        const summaryHtml = changes.length > 0
            ? `<div style="background:#f8f9fa;border-radius:8px;padding:10px 14px;margin-top:8px;text-align:left;font-size:13px;line-height:1.8;">${changes.join("<br/>")}</div>`
            : `<div style="background:#f8f9fa;border-radius:8px;padding:10px 14px;margin-top:8px;font-size:13px;color:#9ca3af;font-style:italic;">No changes detected.</div>`;

        const result = await Swal.fire({
            title: "Save Profile Changes?",
            html: `<p style="color:#6b7280;font-size:14px;">Are you sure you want to update your profile information?</p>${summaryHtml}`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Yes, Save Changes",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#6366f1",
            cancelButtonColor: "#e5e7eb",
            customClass: {
                cancelButton: "!text-gray-700",
            },
            reverseButtons: true,
            focusConfirm: false,
        });

        if (!result.isConfirmed) return;

        if (changes.length === 0) {
            toast.info("No changes to save.");
            return;
        }

        setSaving(true);
        try {
            const payload: any = {};
            if (formData.designation !== (user?.designation ?? "")) payload.designation = formData.designation;
            if (formData.department !== (user?.department ?? "")) payload.department = formData.department;
            if (formData.password) payload.password = formData.password;

            const res = await updateProfile(payload);
            setUser(res.user);
            setFormData((prev) => ({ ...prev, password: "" }));
            toast.success("Profile updated successfully!");
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    const avatarLetter = user?.name ? user.name[0].toUpperCase() : "U";

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[400px]">
                <CircularProgress />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <ComponentCard title="My Profile" desc="View and update your personal information.">
                <div className="p-4">
                    <div className="max-w-lg mx-auto space-y-5">

                        {/* Avatar */}
                        <div className="flex flex-col items-center gap-3 pb-6 border-b border-gray-100 dark:border-gray-800">
                            <div
                                className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold text-white shadow-lg"
                                style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}
                            >
                                {avatarLetter}
                            </div>
                            <div className="text-center">
                                <p className="text-lg font-bold text-gray-900 dark:text-white">{user?.name || "—"}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email || "—"}</p>
                                <span className="mt-1 inline-block px-2.5 py-0.5 text-xs font-semibold text-brand-600 bg-brand-50 dark:bg-brand-500/10 dark:text-brand-400 rounded-full border border-brand-200 dark:border-brand-500/20">
                                    {user?.role_name || user?.role?.name || "N/A"}
                                </span>
                            </div>
                        </div>

                        {/* Read-only Fields */}
                        <div className="space-y-3">
                            <ReadOnlyField icon={<HiOutlineUser className="size-4 text-brand-500" />} label="Full Name" value={user?.name} />
                            <ReadOnlyField icon={<HiOutlineMail className="size-4 text-brand-500" />} label="Email Address" value={user?.email} />
                            <ReadOnlyField icon={<HiOutlineOfficeBuilding className="size-4 text-brand-500" />} label="Institution" value={(user?.institution_name || user?.university?.institution_name) + (user?.university?.client_category === "Trial" ? " (Trial)" : "")} />
                            <ReadOnlyField icon={<HiOutlineShieldCheck className="size-4 text-brand-500" />} label="System Role" value={user?.role_name || user?.role?.name} />
                        </div>

                        {/* Editable Fields */}
                        <div className="pt-2 space-y-3">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 pb-1 border-b border-gray-100 dark:border-gray-800">Editable Information</p>
                            <EditableField
                                icon={<HiOutlineBriefcase className="size-4 text-brand-500" />}
                                label="Designation"
                                name="designation"
                                value={formData.designation}
                                onChange={handleChange}
                            />
                            <EditableField
                                icon={<HiOutlineAcademicCap className="size-4 text-brand-500" />}
                                label="Department"
                                name="department"
                                value={formData.department}
                                onChange={handleChange}
                            />

                            {/* Password */}
                            <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-brand-400 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/10 transition-all">
                                <HiOutlineLockClosed className="size-4 text-brand-500 shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-0.5">New Password</p>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="Leave blank to keep current password"
                                        className="w-full text-sm text-gray-800 dark:text-gray-200 bg-transparent outline-none placeholder:text-gray-300"
                                    />
                                </div>
                                <button onClick={() => setShowPassword(!showPassword)} className="shrink-0 text-gray-400 hover:text-brand-500 transition-colors">
                                    {showPassword ? <HiOutlineEyeOff className="size-4" /> : <HiOutlineEye className="size-4" />}
                                </button>
                            </div>
                        </div>

                        <p className="text-xs text-gray-400 italic">
                            Name, Email, Institution and Role can only be changed by the publisher admin.
                        </p>

                        {/* Update Button */}
                        <div className="pt-2">
                            <button
                                id="update-profile-btn"
                                onClick={handleUpdateClick}
                                disabled={saving}
                                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {saving ? (
                                    <>
                                        <CircularProgress size={16} sx={{ color: "white" }} />
                                        Saving…
                                    </>
                                ) : (
                                    <>
                                        <HiOutlineCheckCircle className="size-5" />
                                        Update Profile
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </ComponentCard>
        </div>
    );
}

/* ─── Sub-components ─── */

function ReadOnlyField({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string }) {
    return (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40">
            <span className="shrink-0">{icon}</span>
            <div className="flex-1 min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-0.5">{label}</p>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{value || "N/A"}</p>
            </div>
        </div>
    );
}

function EditableField({
    icon, label, name, value, onChange,
}: {
    icon: React.ReactNode;
    label: string;
    name: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
    return (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-brand-400 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/10 transition-all">
            <span className="shrink-0">{icon}</span>
            <div className="flex-1 min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-0.5">{label}</p>
                <input
                    type="text"
                    name={name}
                    value={value}
                    onChange={onChange}
                    placeholder={`Enter ${label.toLowerCase()}`}
                    className="w-full text-sm text-gray-800 dark:text-gray-200 bg-transparent outline-none placeholder:text-gray-300"
                />
            </div>
        </div>
    );
}
