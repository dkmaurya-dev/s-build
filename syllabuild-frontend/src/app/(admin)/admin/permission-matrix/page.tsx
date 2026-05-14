"use client";

import React, { useEffect, useState } from "react";
import { CircularProgress } from "@mui/material";
import { Tooltip } from "@mui/material";
import {
    HiOutlineOfficeBuilding,
    HiOutlineAcademicCap,
    HiOutlineShieldCheck,
    HiOutlineUserGroup,
    HiOutlineClipboardList,
    HiOutlineDocumentReport,
    HiOutlineRefresh,
} from "react-icons/hi";
import { authMeData } from "@/services/api/auth";
import { toast } from "react-toastify";
import ComponentCard from "@/app/components/common/ComponentCard";

/* ─── Permission section config ─── */
type PermSection = {
    key: string;
    label: string;
    icon: React.ReactNode;
    description: string;
};

const permissionConfig: PermSection[] = [
    {
        key: "institutionManagement",
        label: "Institutions Management",
        icon: <HiOutlineOfficeBuilding className="size-5" />,
        description: "Manage institution records",
    },
    {
        key: "courseManagement",
        label: "Courses Management",
        icon: <HiOutlineAcademicCap className="size-5" />,
        description: "Manage system courses",
    },
    {
        key: "userManagement",
        label: "User Management",
        icon: <HiOutlineUserGroup className="size-5" />,
        description: "Manage platform users",
    },
    {
        key: "staffManagement",
        label: "Staff Management",
        icon: <HiOutlineShieldCheck className="size-5" />,
        description: "Manage staff accounts",
    },
    {
        key: "activityLogs",
        label: "Activity Logs",
        icon: <HiOutlineClipboardList className="size-5" />,
        description: "View system audit logs",
    },
    {
        key: "reportsAnalytics",
        label: "Reports & Analytics",
        icon: <HiOutlineDocumentReport className="size-5" />,
        description: "Explore system analytics",
    },
    {
        key: "reboot",
        label: "Reboot",
        icon: <HiOutlineRefresh className="size-5" />,
        description: "System maintenance controls",
    },
];

const ACTIONS = ["Create", "Edit", "View", "Delete"] as const;

/* ─── Helper: map API permissions → section boolean arrays ─── */
function buildPermMatrix(
    rolePerms: any[],
    userPerms: any,
): Record<string, boolean[]> {
    const result: Record<string, boolean[]> = {
        institutionManagement: [false, false, false, false],
        courseManagement: [false, false, false, false],
        userManagement: [false, false, false, false],
        staffManagement: [false, false, false, false],
        activityLogs: [false, false, false, false],
        reportsAnalytics: [false, false, false, false],
        reboot: [false, false, false, false],
    };

    if (rolePerms && rolePerms.length > 0) {
        rolePerms.forEach((p: any) => {
            const key = p.section?.key;
            const row = [!!p.can_create, !!p.can_edit, !!p.can_view, !!p.can_delete];
            if (key === "institution_management") result.institutionManagement = row;
            else if (key === "course_management") result.courseManagement = row;
            else if (key === "user_management") result.userManagement = row;
            else if (key === "staff_management") result.staffManagement = row;
            else if (key === "activity_logs") result.activityLogs = row;
            else if (key === "reports_analytics" || key === "reports") result.reportsAnalytics = row;
            else if (key === "reboot") result.reboot = row;
        });
    }

    if (userPerms) {
        if (userPerms.institution_mgmt_view !== undefined) {
            result.institutionManagement = [!!userPerms.institution_mgmt_create, !!userPerms.institution_mgmt_edit, !!userPerms.institution_mgmt_view, !!userPerms.institution_mgmt_delete];
        }
        if (userPerms.course_mgmt_view !== undefined) {
            result.courseManagement = [!!userPerms.course_mgmt_create, !!userPerms.course_mgmt_edit, !!userPerms.course_mgmt_view, !!userPerms.course_mgmt_delete];
        }
        if (userPerms.user_mgmt_view !== undefined) {
            result.userManagement = [!!userPerms.user_mgmt_create, !!userPerms.user_mgmt_edit, !!userPerms.user_mgmt_view, !!userPerms.user_mgmt_delete];
        }
        if (userPerms.staff_mgmt_view !== undefined) {
            result.staffManagement = [!!userPerms.staff_mgmt_create, !!userPerms.staff_mgmt_edit, !!userPerms.staff_mgmt_view, !!userPerms.staff_mgmt_delete];
        }
        if (userPerms.activity_logs_view !== undefined) {
            result.activityLogs = [!!userPerms.activity_logs_create, !!userPerms.activity_logs_edit, !!userPerms.activity_logs_view, !!userPerms.activity_logs_delete];
        }
        if (userPerms.reports_analytics_view !== undefined) {
            result.reportsAnalytics = [!!userPerms.reports_analytics_create, !!userPerms.reports_analytics_edit, !!userPerms.reports_analytics_view, !!userPerms.reports_analytics_delete];
        }
        if (userPerms.reboot_view !== undefined) {
            result.reboot = [!!userPerms.reboot_create, !!userPerms.reboot_edit, !!userPerms.reboot_view, !!userPerms.reboot_delete];
        }
    }
    return result;
}

/* ─── Read-only checkbox ─── */
function PermCheckbox({ checked }: { checked: boolean }) {
    return (
        <Tooltip title={checked ? "Allowed" : "Not granted"}>
            <div
                className={`w-9 h-9 flex items-center justify-center rounded-lg border transition-all duration-200 cursor-default
                ${checked
                        ? "bg-brand-50 border-brand-500 shadow-sm"
                        : "bg-white border-gray-200 dark:bg-gray-900 dark:border-gray-700"}`}
            >
                <div
                    className={`w-4 h-4 rounded-sm transition-all duration-200 ${checked ? "bg-brand-600 scale-100" : "scale-0"}`}
                />
            </div>
        </Tooltip>
    );
}

/* ═══════════════════════════════════════════════════════════ */
export default function PermissionMatrixPage() {
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const [permMatrix, setPermMatrix] = useState<Record<string, boolean[]>>({});

    useEffect(() => { fetchUserData(); }, []);

    const fetchUserData = async () => {
        try {
            const data = await authMeData();
            setUser(data.user);
            setPermMatrix(buildPermMatrix(data.permissions || [], data.user?.user_permissions));
        } catch (error) {
            console.error("Failed to fetch user data", error);
            toast.error("Failed to load permission data");
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[400px]">
                <CircularProgress />
            </div>
        );
    }

    const grantedCount = Object.values(permMatrix).flat().filter(Boolean).length;
    const totalCount = Object.values(permMatrix).flat().length;

    return (
        <div className="space-y-6">
            <ComponentCard
                title="User Access Overvie"
                desc="View your assigned access permissions across all system modules."
            >
                <div className="p-4 space-y-6">

                    {/* User info banner */}
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-brand-50 to-cyan-50 dark:from-brand-500/10 dark:to-cyan-500/10 border border-brand-100 dark:border-brand-500/20">
                        <div
                            className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold text-white shadow-md shrink-0"
                            style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}
                        >
                            {user?.name ? user.name[0].toUpperCase() : "U"}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-bold text-gray-900 dark:text-white truncate">{user?.name || "—"}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{user?.email || "—"}</p>
                            <span className="mt-1 inline-block px-2.5 py-0.5 text-xs font-semibold text-brand-600 bg-brand-50 dark:bg-brand-500/10 dark:text-brand-400 rounded-full border border-brand-200 dark:border-brand-500/20">
                                {user?.role_name || user?.role?.name || "N/A"}
                            </span>
                        </div>
                        <div className="text-right shrink-0">
                            <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{grantedCount}/{totalCount}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Permissions granted</p>
                        </div>
                    </div>

                    {/* Permission Table */}
                    <div className="border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden">
                        {/* Header row */}
                        <div className="grid grid-cols-[1fr_repeat(4,80px)] bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-800 text-xs font-bold text-gray-500 uppercase tracking-widest">
                            <div className="px-5 py-3 font-bold">Category</div>
                            {ACTIONS.map((action) => (
                                <div key={action} className="py-3 text-center">{action}</div>
                            ))}
                        </div>

                        {/* Section rows */}
                        {permissionConfig.map((section) => {
                            const vals = permMatrix[section.key] || [false, false, false, false];
                            const allGranted = vals.every(Boolean);
                            const anyGranted = vals.some(Boolean);
                            return (
                                <div
                                    key={section.key}
                                    className="grid grid-cols-[1fr_repeat(4,80px)] border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition"
                                >
                                    {/* Section info */}
                                    <div className="flex items-center gap-3 px-5 py-3">
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors
                                            ${anyGranted
                                                ? "bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400"
                                                : "bg-gray-100 dark:bg-gray-800 text-gray-400"
                                            }`}>
                                            {section.icon}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">{section.label}</p>
                                            <p className="text-xs text-gray-400 font-normal">{section.description}</p>
                                        </div>
                                        {allGranted && (
                                            <span className="ml-auto text-xs font-bold uppercase tracking-wider text-brand-500 bg-brand-50 dark:bg-brand-500/10 px-2 py-0.5 rounded-full">
                                                ALL
                                            </span>
                                        )}
                                    </div>

                                    {/* Checkboxes */}
                                    {vals.map((v, i) => (
                                        <div key={i} className="flex justify-center items-center py-3">
                                            <PermCheckbox checked={v} />
                                        </div>
                                    ))}
                                </div>
                            );
                        })}
                    </div>

                    <p className="text-xs text-red-500 font-medium">
                        Note: Permissions can only be edited by the publisher admin.
                    </p>
                </div>
            </ComponentCard>
        </div>
    );
}
