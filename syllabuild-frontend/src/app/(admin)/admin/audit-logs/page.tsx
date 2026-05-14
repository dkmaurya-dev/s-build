"use client";

import { useState, useEffect } from "react";
import {
    Typography,
    Chip,
    IconButton,
    CircularProgress,
    Tooltip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Box,
    Grid,
    Paper,
} from "@mui/material";

import {
    HiOutlineRefresh,
    HiOutlineSearch,
    HiOutlineInformationCircle,
    HiOutlineX,
    HiOutlineCube,
    HiOutlineDownload,
} from "react-icons/hi";
import apiClient from "@/services/api/apiClient";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import { getPermission } from "@/app/layout/AppSidebar";
import { useRouter } from "next/navigation";


type AuditLog = {
    id: number;
    user_id: number;
    user_name: string;
    action: string;
    resource: string;
    resource_id: number;
    changes: any;
    ip_address: string;
    user_agent: string;
    created_at: string;
};

export default function AuditLogsPage() {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [search, setSearch] = useState("");
    const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
    const [downloading, setDownloading] = useState(false);

    const router = useRouter();
    const permission = getPermission("Activity Logs");
    const [roleId, setRoleId] = useState<number | null>(null);

    // Read role_id from localStorage safely (client-side only)
    useEffect(() => {
        const stored = localStorage.getItem("user");
        if (stored) {
            try {
                setRoleId(JSON.parse(stored).role_id ?? null);
            } catch {
                setRoleId(null);
            }
        }
    }, []);

    // Redirect non-educators who lack can_view permission
    useEffect(() => {
        if (roleId === null) return; // wait until role is resolved
        if (!permission?.can_view && roleId !== 3) {
            router.push("/admin");
        }
    }, [permission, router, roleId]);

    const fetchLogs = async () => {

        try {
            setLoading(true);
            const response = await apiClient.get("/audit-logs/", {
                params: {
                    page: page + 1,
                    size: rowsPerPage,
                    action: search || undefined,
                },
            });
            setLogs(response.data.logs);
            setTotal(response.data.total);
        } catch (error) {
            console.error("Failed to fetch audit logs", error);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async () => {
        try {
            setDownloading(true);
            const response = await apiClient.get("/audit-logs/export", {
                params: {
                    action: search || undefined,
                },
                responseType: "blob",
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `activity_logs_${new Date().getTime()}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error("Failed to download logs", error);
        } finally {
            setDownloading(false);
        }
    };

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchLogs();
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [page, rowsPerPage, search]);

    const handleChangePage = (event: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const getActionColor = (action: string) => {
        switch (action) {
            case "LOGIN":
                return "primary";
            case "CREATE_USER":
            case "CREATE_UNIVERSITY":
            case "ADD_CREDITS":
                return "success";
            case "UPDATE_UNIVERSITY":
                return "warning";
            case "DELETE_UNIVERSITY":
            case "DEDUCT_CREDITS":
                return "error";
            default:
                return "secondary";
        }
    };

    const formatDate = (dateString: string) => {
        return new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        }).format(new Date(dateString));
    };

    // Do not block render for educators — they are allowed to view this page

    return (
        <div className="p-0">
            <ComponentCard
                title="Activity Logs"
                desc="Track system activity and user actions across the platform."
                backButton={false}
            >
                <div className="p-0">
                    {/* Header Actions */}
                    <div className="flex flex-col sm:flex-row justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800 gap-4">
                        <div className="relative w-full sm:w-80">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                                <HiOutlineSearch className="text-gray-400 size-5" />
                            </span>
                            <input
                                placeholder="Search by action..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-transparent"
                            />
                        </div>
                        <div className="flex items-center gap-3">
                            {permission?.can_view && (
                                <Button
                                    variant="outline"
                                    onClick={handleDownload}
                                    disabled={downloading}
                                    startIcon={<HiOutlineDownload className={`size-5 ${downloading ? 'animate-pulse' : ''}`} />}
                                >
                                    {downloading ? "Downloading..." : "Download Report"}
                                </Button>
                            )}
                            <Button
                                variant="outline"
                                onClick={fetchLogs}
                                startIcon={<HiOutlineRefresh className={`size-5 ${loading ? 'animate-spin' : ''}`} />}
                            >
                                Refresh
                            </Button>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                                <tr>
                                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">Action</th>
                                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">Resource</th>
                                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">User</th>
                                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">IP Address</th>
                                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">Timestamp</th>
                                    <th className="px-6 py-4 text-right font-bold text-xs uppercase tracking-wider text-gray-500">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {loading ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center">
                                            <div className="flex flex-col items-center justify-center gap-3">
                                                <div className="size-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
                                                <p className="text-gray-500 font-medium italic">Loading logs...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-500 italic">
                                            No activity records found.
                                        </td>
                                    </tr>
                                ) : (
                                    logs.map((log) => (
                                        <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-all duration-200">
                                            <td className="px-6 py-4">
                                                <Chip
                                                    label={log.action}
                                                    size="small"
                                                    color={getActionColor(log.action) as any}
                                                    variant="outlined"
                                                />
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-gray-900 dark:text-gray-100">
                                                    {log.resource || "-"}
                                                </div>
                                                <div className="text-xs text-gray-400">
                                                    ID: {log.resource_id || "N/A"}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-semibold text-gray-800 dark:text-gray-100 italic">
                                                    {log.user_name || "Unknown"}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 font-mono text-xs">{log.ip_address || "Unknown"}</td>
                                            <td className="px-6 py-4 text-gray-600 dark:text-gray-400">{formatDate(log.created_at)}</td>
                                            <td className="px-6 py-4 text-right">
                                                <Tooltip title="View Details">
                                                    <IconButton size="small" onClick={() => setSelectedLog(log)}>
                                                        <HiOutlineInformationCircle className="size-5" />
                                                    </IconButton>
                                                </Tooltip>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="flex flex-col sm:flex-row justify-between items-center p-6 border-t border-gray-100 dark:border-gray-800 gap-4">
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span>Rows per page:</span>
                            <select
                                value={rowsPerPage}
                                onChange={(e) => {
                                    setRowsPerPage(parseInt(e.target.value, 10));
                                    setPage(0);
                                }}
                                className="border border-gray-200 dark:border-gray-800 rounded-lg px-2 py-1 bg-transparent focus:outline-none focus:ring-2 focus:ring-brand-500"
                            >
                                {[10, 25, 50].map((n) => (
                                    <option key={n} value={n}>{n}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                            <span className="text-gray-500">
                                Showing {page * rowsPerPage + 1}-{Math.min((page + 1) * rowsPerPage, total)} of {total} records
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={page === 0}
                                    onClick={() => setPage(page - 1)}
                                >
                                    Prev
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={(page + 1) * rowsPerPage >= total}
                                    onClick={() => setPage(page + 1)}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </ComponentCard>

            {/* DETAIL MODAL */}
            <Dialog
                open={Boolean(selectedLog)}
                onClose={() => setSelectedLog(null)}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    className: "dark:bg-gray-900 dark:text-white rounded-2xl"
                }}
            >
                <DialogTitle className="border-b border-gray-100 dark:border-gray-800 p-6">
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="h6" fontWeight="bold">Action Details</Typography>
                        <IconButton onClick={() => setSelectedLog(null)}>
                            <HiOutlineX className="size-5" />
                        </IconButton>
                    </Box>
                </DialogTitle>
                <DialogContent className="p-6">
                    {selectedLog && (
                        <Box>
                            <Grid container spacing={3} mb={4}>
                                <Grid item xs={12} md={3}>
                                    <Typography variant="caption" color="textSecondary" className="uppercase font-bold tracking-wider">ACTION</Typography>
                                    <Typography variant="body1" fontWeight="bold" className="mt-1">{selectedLog.action}</Typography>
                                </Grid>
                                <Grid item xs={12} md={3}>
                                    <Typography variant="caption" color="textSecondary" className="uppercase font-bold tracking-wider">RESOURCE</Typography>
                                    <Typography variant="body1" fontWeight="bold" className="mt-1">
                                        {selectedLog.resource || "N/A"}
                                    </Typography>
                                    <Typography variant="caption" color="textSecondary">ID: {selectedLog.resource_id || "N/A"}</Typography>
                                </Grid>
                                <Grid item xs={12} md={3}>
                                    <Typography variant="caption" color="textSecondary" className="uppercase font-bold tracking-wider">USER</Typography>
                                    <Typography variant="body1" fontWeight="bold" className="mt-1">{selectedLog.user_name}</Typography>
                                    <Typography variant="caption" color="textSecondary">ID: {selectedLog.user_id}</Typography>
                                </Grid>
                                <Grid item xs={12} md={3}>
                                    <Typography variant="caption" color="textSecondary" className="uppercase font-bold tracking-wider">TIMESTAMP</Typography>
                                    <Typography variant="body1" fontWeight="bold" className="mt-1">{formatDate(selectedLog.created_at)}</Typography>
                                </Grid>
                                <Grid item xs={12}>
                                    <Typography variant="caption" color="textSecondary" className="uppercase font-bold tracking-wider">USER AGENT</Typography>
                                    <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-xs font-mono break-all text-gray-600 dark:text-gray-300 border border-gray-100 dark:border-gray-700">
                                        {selectedLog.user_agent || "N/A"}
                                    </div>
                                </Grid>
                            </Grid>

                            <Typography variant="caption" color="textSecondary" className="uppercase font-bold tracking-wider">DATA CHANGES (JSON)</Typography>
                            <div className="mt-2 p-4 bg-gray-900 rounded-xl overflow-hidden border border-gray-800 shadow-inner">
                                <pre className="text-xs text-blue-400 font-mono overflow-auto max-h-[400px]">
                                    {JSON.stringify(selectedLog.changes, null, 2)}
                                </pre>
                            </div>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions className="p-6 border-t border-gray-100 dark:border-gray-800">
                    <Button variant="outline" onClick={() => setSelectedLog(null)}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
