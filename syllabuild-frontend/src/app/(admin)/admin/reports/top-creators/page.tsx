"use client";

import React, { useEffect, useState, useCallback } from "react";
import { HiOutlineDownload, HiOutlineCalendar, HiOutlineFilter } from "react-icons/hi";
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
import { Avatar } from "@mui/material";

const TopCreatorsReport = () => {
    const [reportData, setReportData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [selectedUniversityId, setSelectedUniversityId] = useState<string>("");
    const [universities, setUniversities] = useState<any[]>([]);
    const [userRole, setUserRole] = useState<number | null>(null);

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
            const data = await reportService.getTopCreators(uniId, 10, startDate, endDate);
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
            await reportService.exportReport("top-creators", uniId, startDate, endDate);
        } catch (error) {
            console.error("Download failed:", error);
        }
    };

    if (loading && !reportData) {
        return <div className="p-8 text-center text-gray-500 animate-pulse">Loading Leaderboard...</div>;
    }

    return (
        <div className="space-y-6 pb-12">
            <div className="bg-white dark:bg-gray-900 p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-2">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Most Active Course Creators</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-0">Leaderboard of faculty members driving AI adoption</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-50 dark:border-gray-800">
                    {(userRole === 1 || userRole === 4) && (
                        <div className="w-64">
                            <Select
                                options={[
                                    { value: "", label: "All Institutions" },
                                    ...universities.map(u => ({
                                        value: u.id.toString(),
                                        label: u.client_category === "Trial" ? `${u.institution_name} (Trial)` : u.institution_name
                                    }))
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

            <ReportCard
                title="Top 10 Creators"
                subtitle="Ranked by total courses generated"
            >
                <div className="overflow-x-auto mt-4">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-600 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800">
                            <tr>
                                <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">Rank</th>
                                <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500">Creator</th>
                                <th className="px-6 py-4 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Department</th>
                                <th className="px-6 py-4 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Courses Created</th>
                                <th className="px-6 py-4 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Engagement</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {reportData?.creators.map((c: any, index: number) => (
                                <tr key={c.email} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-all duration-200 group">
                                    <td className="px-6 py-4">
                                        <div className={`size-8 rounded-full flex items-center justify-center font-bold ${index === 0 ? "bg-yellow-100 text-yellow-700" : index === 1 ? "bg-gray-100 text-gray-700" : index === 2 ? "bg-orange-100 text-orange-700" : "text-gray-400"}`}>
                                            {index + 1}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: '0.875rem' }}>{c.name[0]}</Avatar>
                                            <div>
                                                <p className="font-semibold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">{c.name}</p>
                                                <p className="text-xs text-gray-500">{c.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center text-gray-600 dark:text-gray-300">{c.department || "-"}</td>
                                    <td className="px-6 py-4 text-center font-bold text-brand-600 dark:text-brand-400">
                                        {c.course_count}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase
                                            ${c.course_count > 5 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" :
                                                "bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"}`}
                                        >
                                            <span className={`size-1.5 rounded-full mr-1.5
                                                ${c.course_count > 5 ? "bg-emerald-500" : "bg-blue-500"}`}
                                            />
                                            {c.course_count > 5 ? "High" : "Moderate"}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {(!reportData?.creators || reportData.creators.length === 0) && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">No activity found for the selected criteria.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </ReportCard>
        </div>
    );
};

export default TopCreatorsReport;

