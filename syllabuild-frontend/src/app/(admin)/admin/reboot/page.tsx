"use client";

import React, { useState, useEffect } from "react";
import { universityDropdown } from "@/services/api/university";
import { submitRebootRequest, getRebootRequests, executeRebootRequest } from "@/services/api/reboot";
import ComponentCard from "@/app/components/common/ComponentCard";
import Button from "@/app/components/ui/button/Button";
import { HiOutlineRefresh, HiOutlineInformationCircle, HiOutlineCheckCircle } from "react-icons/hi";
import Swal from "sweetalert2";
import { CircularProgress } from "@mui/material";
import { getPermission } from "@/app/layout/AppSidebar";
import { useRouter } from "next/navigation";

export default function RebootPage() {
    const router = useRouter();
    const permission = getPermission("Reboot");

    useEffect(() => {
        if (permission && !permission.can_view) {
            router.push("/admin");
        }
    }, [permission, router]);
    const [institutions, setInstitutions] = useState<{ id: number; institution_name: string }[]>([]);
    const [selectedInstitution, setSelectedInstitution] = useState<number | string>("");
    const [selectedReport, setSelectedReport] = useState<string>("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [isGenerated, setIsGenerated] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [rebootRequests, setRebootRequests] = useState<any[]>([]);
    const [userRole, setUserRole] = useState<number | null>(null);

    useEffect(() => {
        const storedUser = typeof window !== "undefined" ? localStorage.getItem('user') : null;
        if (storedUser && storedUser !== 'undefined') {
            try {
                const user = JSON.parse(storedUser);
                setUserRole(user.role_id);
                if (![1, 4].includes(user.role_id) && user.university_id) {
                    setSelectedInstitution(user.university_id);
                }
            } catch (e) {
                console.error("Failed to parse user", e);
            }
        }
    }, []);

    const fetchRequests = async () => {
        try {
            const data = await getRebootRequests();
            setRebootRequests(data);
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        setIsLoading(true);
        universityDropdown()
            .then((res) => {
                setInstitutions(res);
            })
            .catch((err) => {
                console.error("Failed to fetch institutions", err);
            })
            .finally(() => {
                setIsLoading(false);
            });

        fetchRequests();
    }, []);

    const handleGenerateReport = async () => {
        if (!selectedReport) {
            Swal.fire("Error", "Please select a report type first.", "error");
            return;
        }

        const reportMap: Record<string, string> = {
            "user_activity": "user-activity",
            "license_usage": "user-activity",
            "course_generation": "course-generation",
        };

        const apiReportTypes = selectedReport === "all" 
            ? ["user-activity", "course-generation"]
            : [reportMap[selectedReport] || selectedReport];

        setIsGenerating(true);
        try {
            const token = typeof window !== "undefined" ? localStorage.getItem("token") : "";
            const uniQuery = selectedInstitution ? `&university_id=${selectedInstitution}` : "";

            for (const apiReportType of apiReportTypes) {
                const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_API_URL}/reports/export?report_type=${apiReportType}${uniQuery}`, {
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                });

                if (!res.ok) {
                    throw new Error(`Failed to generate report: ${apiReportType}`);
                }

                const blob = await res.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `${apiReportType}_report.xlsx`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                
                // Add a small delay between downloads to prevent browser blocking
                await new Promise(resolve => setTimeout(resolve, 500));
            }

            setIsGenerated(true);
            Swal.fire({
                title: "REPORTS SUCCESSFULLY GENERATED! 😊",
                text: selectedReport === "all" ? "All reports have been downloaded." : "Your report has been downloaded successfully.",
                icon: "success",
                confirmButtonColor: "#465fff",
                confirmButtonText: "OK",
            });
        } catch (error) {
            console.error("Download error:", error);
            Swal.fire("Error", "Failed to download the reports. Please try again.", "error");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleReboot = async () => {
        if (!selectedInstitution) {
            Swal.fire("Error", "Please select an institution first.", "error");
            return;
        }

        const result = await Swal.fire({
            title: "Submit Reboot Request?",
            text: "This will notify the Super Admin and Publisher Admin to refresh your institution's data. This action is typically performed after you have generated and downloaded all necessary reports.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#465fff",
            cancelButtonColor: "#d33",
            confirmButtonText: "Yes, submit request",
        });

        if (result.isConfirmed) {
            setIsSubmitting(true);
            try {
                const res = await submitRebootRequest({
                    university_id: Number(selectedInstitution),
                    request_message: `System reboot requested for institution ${selectedInstitution} after generating ${selectedReport}.`,
                    report_name: selectedReport
                });

                if (res.status === 200) {
                    await Swal.fire({
                        title: "Request Submitted!",
                        html: `<div class="text-left font-medium text-gray-700 space-y-4">
                                <p class="text-brand-600 font-bold text-lg mb-2">14-Day Buffer Activated</p>
                                <p>${res.message}</p>
                                <div class="p-3 bg-amber-50 border-l-4 border-amber-400 text-amber-700 text-sm">
                                    <strong>Note:</strong> The data will be refreshed 14 days after the request is approved.
                                </div>
                               </div>`,
                        icon: "success",
                        confirmButtonColor: "#465fff",
                        confirmButtonText: "Thank you",
                    });
                    setSelectedInstitution("");
                    setSelectedReport("");
                    setIsGenerated(false);
                    fetchRequests();
                } else {
                    Swal.fire("Failed", res.message || "Something went wrong.", "error");
                }
            } catch (err) {
                console.error("Reboot request failed", err);
                Swal.fire("Error", "Failed to submit reboot request. Please try again later.", "error");
            } finally {
                setIsSubmitting(false);
            }
        }
    };

    if (permission && !permission.can_view) return null;


    const handleExecute = async (id: number) => {
        const result = await Swal.fire({
            title: "Execute Reboot?",
            text: "This will refresh the institution data. Proceed?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#465fff",
            confirmButtonText: "Yes, Reboot",
        });

        if (result.isConfirmed) {
            try {
                await executeRebootRequest(id);
                Swal.fire("Success", "Reboot executed successfully.", "success");
                fetchRequests();
            } catch (error: any) {
                Swal.fire("Error", error?.response?.data?.detail || "Something went wrong.", "error");
            }
        }
    };

    return (
        <div className="max-w-4xl mx-auto py-8 px-4">
            {userRole === 2 && (
            <ComponentCard
                title="System Reboot"
                desc="Generate reports and request a data refresh for a specific institution."
            >
                <div className="p-8">
                    <div className="flex flex-col gap-8">
                        {/* Step 1: Institution Selection */}
                        {(userRole === 1 || userRole === 4) && (
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">
                                    Institution:
                                </label>
                                <div className="relative group">
                                    <select
                                        value={selectedInstitution}
                                        onChange={(e) => {
                                            setSelectedInstitution(e.target.value);
                                            setIsGenerated(false);
                                            setSelectedReport("");
                                        }}
                                        disabled={isLoading || isSubmitting || isGenerating}
                                        className="w-full h-12 pl-4 pr-10 bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 rounded-2xl text-sm focus:outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group-hover:border-gray-200 dark:group-hover:border-gray-600 font-bold"
                                    >
                                        <option value="">Select an institution...</option>
                                        {institutions.map((inst) => (
                                            <option key={inst.id} value={inst.id}>
                                                {inst.institution_name}
                                            </option>
                                        ))}
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                        {isLoading ? (
                                            <CircularProgress size={16} thickness={5} color="inherit" />
                                        ) : (
                                            <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Report Selection (Show only if institution selected) */}
                        {selectedInstitution && (
                            <div className="flex flex-col gap-2 animate-in fade-in slide-in-from-top-4 duration-300">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">
                                    Generate Reports:
                                </label>
                                <div className="relative group">
                                    <select
                                        value={selectedReport}
                                        onChange={(e) => {
                                            setSelectedReport(e.target.value);
                                            setIsGenerated(false);
                                        }}
                                        disabled={isGenerating || isSubmitting}
                                        className="w-full h-12 pl-4 pr-10 bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 rounded-2xl text-sm focus:outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group-hover:border-gray-200 dark:group-hover:border-gray-600 font-bold text-brand-600"
                                    >
                                        <option value="">Select a report type...</option>
                                        <option value="all">All Reports</option>
                                        <option value="user_activity">User Activity Report</option>
                                        <option value="license_usage">License Usage Report</option>
                                        <option value="course_generation">Course Generation Report</option>
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                        <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Generate Button */}
                        {selectedReport && !isGenerated && permission?.can_create && (
                            <div className="flex justify-center animate-in zoom-in duration-300">
                                <Button
                                    variant="primary"
                                    onClick={handleGenerateReport}
                                    loading={isGenerating}
                                    className="h-10 px-8 rounded-xl bg-blue-600 hover:bg-blue-700"
                                >
                                    Download
                                </Button>
                            </div>
                        )}

                        {/* Step 4: Reboot Section (Show only if reports generated) */}
                        {isGenerated && (
                            <div className="space-y-6 pt-6 border-t border-gray-100 dark:border-gray-800 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-4">
                                        <span className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">REFRESH SCHOOL DATA:</span>
                                        {permission?.can_create && (
                                            <Button
                                                variant="primary"
                                                onClick={() => { handleReboot(); }}
                                                disabled={isSubmitting}
                                                loading={isSubmitting}
                                                className="h-10 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 uppercase font-bold text-base"
                                            >
                                                REBOOT
                                            </Button>
                                        )}
                                    </div>

                                    <div className="p-6 bg-cyan-50/50 dark:bg-cyan-500/10 border-2 border-cyan-100 dark:border-cyan-800 rounded-3xl space-y-4 shadow-inner">
                                        <p className="text-sm text-gray-700 dark:text-gray-300 italic text-center leading-relaxed">
                                            The admin may reset the school data once the report is generated. This action will be executed by the Super Admin or Publisher Admin.
                                        </p>
                                        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed font-medium">
                                            <span className="font-bold text-gray-900 dark:text-gray-100">NOTE:</span> The school profile should be reusable to avoid duplicate creation of the institution. Reusing the same institution ensures data continuity, preserves report history, and eliminates redundant setup processes. Reboot button will pop out once the report is generated.
                                        </p>
                                        <p className="text-xs text-red-500 dark:text-red-400 font-bold leading-relaxed">
                                            If you reboot the institution the information and data and course generated is not deleted but stored in the data cloud storage of syllabuild AI.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </ComponentCard>
            )}

            {[1, 2, 4].includes(userRole as number) && (
                <div className="mt-8">
                    <ComponentCard title="Pending Reboot Approvals" desc="Approve reboot requests from your dashboard.">
                        <div className="p-4 sm:p-6 overflow-x-auto">
                            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
                                <thead className="bg-gray-50 dark:bg-gray-800 text-xs uppercase text-gray-700 dark:text-gray-300">
                                    <tr>
                                        <th className="px-6 py-4 font-bold">Institution Name</th>
                                        <th className="px-6 py-4 font-bold">Report Name</th>
                                        <th className="px-6 py-4 font-bold">Scheduled Date</th>
                                        <th className="px-6 py-4 font-bold">Requested By</th>
                                        <th className="px-6 py-4 font-bold">Rebooted By</th>
                                        <th className="px-6 py-4 font-bold text-center">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {rebootRequests.map((req) => (
                                        <tr key={req.id} className="bg-white dark:bg-gray-900 border-b dark:border-gray-800">
                                            <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">{req.institution_name || `Inst #${req.university_id}`}</td>
                                            <td className="px-6 py-4">{req.report_name || "N/A"}</td>
                                            <td className="px-6 py-4">{req.scheduled_at ? new Date(req.scheduled_at).toLocaleDateString() : "N/A"}</td>
                                            <td className="px-6 py-4">
                                                <span className="font-semibold text-gray-700 dark:text-gray-300">{req.requested_by_name}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                {req.status === "completed" ? (
                                                    <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                                                        <HiOutlineCheckCircle className="w-4 h-4" />
                                                        {req.rebooted_by_name}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-400 italic">Not rebooted yet</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                            {req.status === "pending" && ([1, 4].includes(userRole as number)) && (
                                                <button 
                                                    onClick={() => handleExecute(req.id)}
                                                    disabled={new Date() < new Date(req.scheduled_at)}
                                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 flex items-center gap-2 mx-auto ${
                                                        new Date() < new Date(req.scheduled_at) 
                                                        ? "bg-gray-300 text-gray-500 cursor-not-allowed" 
                                                        : "bg-brand-500 hover:bg-brand-600 text-white"
                                                    }`}
                                                >
                                                    <HiOutlineRefresh className="w-3.5 h-3.5" />
                                                    Reboot
                                                </button>
                                            )}
                                            {req.status === "completed" && (
                                                <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                                                    Success
                                                </span>
                                            )}
                                        </td>
                                        </tr>
                                    ))}
                                    {rebootRequests.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                                                No pending reboot requests found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </ComponentCard>
                </div>
            )}
        </div>
    );
}

