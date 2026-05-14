"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
    PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip as RechartsTooltip,
    BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";
import { HiOutlineDownload, HiOutlineCalendar, HiOutlineFilter } from "react-icons/hi";
import ReportCard from "@/app/components/reports/ReportCard";
import Button from "@/app/components/ui/button/Button";
import { reportService } from "@/services/api/reports";
import { universityDropdown } from "@/services/api/university";
import { Chip } from "@mui/material";
import Select from "@/app/components/form/Select";
import { DemoContainer } from '@mui/x-date-pickers/internals/demo';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { Dayjs } from 'dayjs';

const COLORS = ["#3B82F6", "#CBD5E1"]; // Primary blue and Slate-300
const BAR_COLORS = ["#3B82F6", "#EF4444"]; // Blue and Red

const UserActivityReport = () => {
    const [reportData, setReportData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [selectedUniversityId, setSelectedUniversityId] = useState<string>("");
    const [universities, setUniversities] = useState<any[]>([]);
    const [filterType, setFilterType] = useState<string | null>(null);
    const [userRole, setUserRole] = useState<number | null>(null);

    const fetchUniversities = useCallback(async () => {
        try {
            const data = await universityDropdown();
            setUniversities(data);
            // Default to first university if needed, or leave empty for "All"
        } catch (error) {
            console.error("Error fetching universities:", error);
        }
    }, []);

    useEffect(() => {
        const storedUser = typeof window !== "undefined" ? localStorage.getItem('user') : null;
        if (storedUser && storedUser !== 'undefined') {
            try {
                const user = JSON.parse(storedUser);
                setUserRole(user.role_id);
            } catch (e) {
                console.error("Failed to parse user", e);
            }
        }
        fetchUniversities();
    }, [fetchUniversities]);

    const fetchReport = useCallback(async () => {
        try {
            setLoading(true);
            const uniId = selectedUniversityId ? parseInt(selectedUniversityId) : undefined;
            const data = await reportService.getUserActivity(uniId as any, startDate, endDate);
            setReportData(data);
        } catch (error) {
            console.error("Error fetching report:", error);
        } finally {
            setLoading(false);
        }
    }, [startDate, endDate, selectedUniversityId]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const handleDownload = async () => {
        try {
            const uniId = selectedUniversityId ? parseInt(selectedUniversityId) : undefined;
            await reportService.exportReport("user-activity", uniId, startDate, endDate);
        } catch (error) {
            console.error("Download failed:", error);
        }
    };

    if (loading && !reportData) {
        return <div className="p-8 text-center">Loading Report...</div>;
    }

    const licenseData = [
        { name: "Assigned", value: reportData?.summary.assigned_licenses || 0 },
        { name: "Unassigned", value: reportData?.summary.unassigned_licenses || 0 },
    ];

    const activityData = [
        { name: "Active Users", value: reportData?.summary.active_users || 0 },
        { name: "Inactive Users", value: reportData?.summary.inactive_users || 0 },
    ];

    const filteredUsers = filterType
        ? reportData?.users.filter((u: any) => {
            if (filterType === "Assigned") return u.assigned_credits > 0;
            if (filterType === "Unassigned") return u.assigned_credits === 0;
            if (filterType === "Active Users") return u.is_active;
            if (filterType === "Inactive Users") return !u.is_active;
            return true;
        })
        : reportData?.users;

    return (
        <div className="space-y-6 pb-12">
            <div className="bg-white dark:bg-gray-900 p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-2">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">User Activity Report</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-0">Track license distribution and faculty engagement</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-50 dark:border-gray-800">
                    {(userRole === 1 || userRole === 4) && (
                        <div className="w-64">
                            <Select
                                options={[
                                    { value: "", label: "All Institutions" },
                                    ...universities.map(u => ({ value: u.id.toString(), label: u.client_category === "Trial" ? `${u.institution_name} (Trial)` : u.institution_name }))
                                ]}
                                placeholder="Select Institution"
                                onChange={(value) => setSelectedUniversityId(value)}
                                value={selectedUniversityId}
                            />
                        </div>
                    )}
                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <DemoContainer components={['DatePicker', 'DatePicker']} sx={{ pt: 0, '& .MuiStack-root': { pt: 0, overflow: 'hidden' } }}>
                            <DatePicker
                                label="Start Date"
                                value={startDate ? dayjs(startDate) : null}
                                onChange={(newValue: any) => {
                                    if (newValue) setStartDate(newValue.format('YYYY-MM-DD'));
                                    else setStartDate("");
                                }}
                                slotProps={{
                                    textField: { size: 'small', sx: { width: 140 } }
                                }}
                            />
                            <DatePicker
                                label="End Date"
                                value={endDate ? dayjs(endDate) : null}
                                onChange={(newValue: any) => {
                                    if (newValue) setEndDate(newValue.format('YYYY-MM-DD'));
                                    else setEndDate("");
                                }}
                                slotProps={{
                                    textField: { size: 'small', sx: { width: 140 } }
                                }}
                            />
                        </DemoContainer>
                    </LocalizationProvider>
                    <div className="ml-auto">
                        <Button variant="outline" onClick={handleDownload} startIcon={<HiOutlineDownload className="size-5" />}>
                            Download Report
                        </Button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ReportCard title="Course Credits Distribution" subtitle="Assigned vs Unassigned licenses">
                    <div className="h-[300px] flex flex-col items-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={licenseData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="value"
                                    onClick={(data) => setFilterType(data.name)}
                                    className="cursor-pointer"
                                >
                                    {licenseData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <RechartsTooltip />
                                <Legend verticalAlign="bottom" height={36} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="text-center mt-4">
                            <p className="text-sm font-medium text-gray-500">
                                <span className="text-brand-600 font-bold">{reportData?.summary.assigned_licenses} users</span> have assigned credits.
                            </p>
                        </div>
                    </div>
                </ReportCard>

                <ReportCard title="User Engagement" subtitle="Active vs Inactive Faculty">
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={activityData} onClick={(data: any) => data && data.activeLabel && setFilterType(data.activeLabel)}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                                <RechartsTooltip />
                                <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={60}>
                                    {activityData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={BAR_COLORS[index]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                        <div className="text-center mt-2">
                            <p className="text-sm font-medium text-gray-500">
                                <span className="text-brand-600 font-bold">{reportData?.summary.active_users} Active Users</span> in the selected period.
                            </p>
                        </div>
                    </div>
                </ReportCard>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-gray-50 dark:border-gray-800 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Enrolled Users Details</h3>
                        {filterType && (
                            <Chip
                                label={`Filter: ${filterType}`}
                                onDelete={() => setFilterType(null)}
                                size="small"
                                color="primary"
                                className="bg-brand-50 text-brand-700 border-brand-100"
                            />
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Credits Status:</span>
                        <span className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-lg font-bold">Published: {reportData?.summary.published_credits}</span>
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-lg font-bold">Available: {reportData?.summary.available_credits}</span>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-600 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800">
                            <tr>
                                <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">Name</th>
                                <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">Email</th>
                                <th className="px-6 py-4 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Department</th>
                                <th className="px-6 py-4 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Credits</th>
                                <th className="px-6 py-4 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {filteredUsers?.map((u: any) => (
                                <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-all duration-200 group">
                                    <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">{u.name}</td>
                                    <td className="px-6 py-4 text-gray-500">{u.email}</td>
                                    <td className="px-6 py-4 text-center">{u.department || "-"}</td>
                                    <td className="px-6 py-4 text-center">
                                        <span className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-xs font-bold text-gray-600 dark:text-gray-300">
                                            {u.assigned_credits}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase
                                            ${u.is_active ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" :
                                                "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400"}`}
                                        >
                                            <span className={`size-1.5 rounded-full mr-1.5
                                                ${u.is_active ? "bg-emerald-500" : "bg-gray-500"}`}
                                            />
                                            {u.is_active ? "Active" : "Inactive"}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {(!filteredUsers || filteredUsers.length === 0) && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-400 italic">No users found for this selection</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default UserActivityReport;
