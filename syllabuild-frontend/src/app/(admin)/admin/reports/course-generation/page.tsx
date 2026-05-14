"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
    ResponsiveContainer, Legend, AreaChart, Area
} from "recharts";
import { HiOutlineDownload, HiOutlineTrendingUp, HiOutlineCalendar, HiOutlineFilter } from "react-icons/hi";
import ReportCard from "@/app/components/reports/ReportCard";
import Button from "@/app/components/ui/button/Button";
import { reportService } from "@/services/api/reports";
import { universityDropdown } from "@/services/api/university";
import Select from "@/app/components/form/Select";
import { DemoContainer } from '@mui/x-date-pickers/internals/demo';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';

const CourseGenerationReport = () => {
    const [reportData, setReportData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [selectedUniversityId, setSelectedUniversityId] = useState<string>("");
    const [universities, setUniversities] = useState<any[]>([]);
    const [userRole, setUserRole] = useState<number | null>(null);
    const [activeTab, setActiveTab] = useState<'trends' | 'colleges'>('trends');

    const fetchUniversities = useCallback(async () => {
        try {
            const data = await universityDropdown();
            setUniversities(data);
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
            const data = await reportService.getCourseGeneration(uniId, startDate, endDate);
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
            await reportService.exportReport("course-generation", uniId, startDate, endDate);
        } catch (error) {
            console.error("Download failed:", error);
        }
    };

    if (loading && !reportData) {
        return <div className="p-8 text-center text-gray-500 animate-pulse">Loading Report...</div>;
    }

    return (
        <div className="space-y-6 pb-12">
            <div className="bg-white dark:bg-gray-900 p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-2">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Course Generation Trends</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-0">Monitor the growth of AI-assisted course creation</p>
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
                    <Button variant="outline" onClick={handleDownload} startIcon={<HiOutlineDownload className="size-5" />}>
                        Download Excel
                    </Button>
                </div>
            </div>

            <div className="flex border-b border-gray-200 dark:border-gray-800">
                <button
                    onClick={() => setActiveTab('trends')}
                    className={`px-6 py-3 text-sm font-semibold transition-colors ${activeTab === 'trends'
                        ? 'text-brand-500 border-b-2 border-brand-500'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    Monthly Trends
                </button>
                <button
                    onClick={() => setActiveTab('colleges')}
                    className={`px-6 py-3 text-sm font-semibold transition-colors ${activeTab === 'colleges'
                        ? 'text-brand-500 border-b-2 border-brand-500'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    Top Colleges with Most Generated Courses
                </button>
            </div>

            {activeTab === 'trends' ? (
                <>
                    <ReportCard
                        title="Monthly Course Creation"
                        subtitle="Trend analysis showing Generated vs Published courses"
                        headerAction={
                            <div className="flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full text-xs font-bold transition-all hover:bg-green-100">
                                <HiOutlineTrendingUp className="size-4" />
                                <span>Growth Dashboard</span>
                            </div>
                        }
                    >
                        <div className="h-[400px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={reportData?.trends}>
                                    <defs>
                                        <linearGradient id="colorGenerated" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorPublished" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10B981" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                                    <XAxis
                                        dataKey="month"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#64748B', fontSize: 12 }}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#64748B', fontSize: 12 }}
                                    />
                                    <RechartsTooltip
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                                    />
                                    <Legend verticalAlign="top" height={36} />
                                    <Area
                                        name="Generated Courses"
                                        type="monotone"
                                        dataKey="count"
                                        stroke="#3B82F6"
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#colorGenerated)"
                                        animationDuration={1500}
                                    />
                                    <Area
                                        name="Published Courses"
                                        type="monotone"
                                        dataKey="reviewed"
                                        stroke="#10B981"
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#colorPublished)"
                                        animationDuration={1500}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </ReportCard>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-all hover:shadow-md">
                            <p className="text-sm text-gray-400 font-bold uppercase tracking-wider">Total Courses Created</p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white mt-2">
                                {reportData?.trends.reduce((acc: number, t: any) => acc + t.count, 0)}
                            </p>
                        </div>
                        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-all hover:shadow-md">
                            <p className="text-sm text-gray-400 font-bold uppercase tracking-wider">Average Monthly</p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white mt-2">
                                {reportData?.trends.length > 0 ? (reportData.trends.reduce((acc: number, t: any) => acc + t.count, 0) / reportData.trends.length).toFixed(1) : 0}
                            </p>
                        </div>
                        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-all hover:shadow-md">
                            <p className="text-sm text-gray-400 font-bold uppercase tracking-wider">Peak Month</p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white mt-2">
                                {reportData?.trends.length > 0 ? reportData.trends.reduce((prev: any, current: any) => (prev.count > current.count) ? prev : current).month : "-"}
                            </p>
                        </div>
                    </div>
                </>
            ) : (
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-gray-100 dark:border-gray-800">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Departmental Course Generation Report</h3>
                        <p className="text-sm text-gray-500 mt-1">Breakdown of performance by College or Department</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-800">
                                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">College / Department</th>
                                    <th className="px-6 py-4 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Assigned Licenses</th>
                                    <th className="px-6 py-4 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Courses Generated</th>
                                    <th className="px-6 py-4 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Published Courses</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {reportData?.departments.map((dept: any, index: number) => (
                                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-all duration-200 group">
                                        <td className="px-6 py-4 text-sm font-semibold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">{dept.name}</td>
                                        <td className="px-6 py-4 text-sm text-gray-500 text-center">{dept.assigned_licenses}</td>
                                        <td className="px-6 py-4 text-sm text-center">
                                            <span className="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                                                {dept.generated_courses}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-center">
                                            <span className="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                                                {dept.published_courses}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {reportData?.departments.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-12 text-center text-gray-500">No data found for the selected criteria.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CourseGenerationReport;

