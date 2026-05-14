"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
    ResponsiveContainer, Cell, Legend
} from "recharts";
import { HiOutlineDownload, HiOutlineDesktopComputer, HiOutlineCalendar, HiOutlineFilter } from "react-icons/hi";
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

const DEVICE_COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444"]; // Blue, Green, Amber, Red

const DeviceUtilizationReport = () => {
    const [reportData, setReportData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [selectedUniversityId, setSelectedUniversityId] = useState<string>("");
    const [universities, setUniversities] = useState<any[]>([]);
    const [userRole, setUserRole] = useState<number | null>(null);
    const [selectedDeviceType, setSelectedDeviceType] = useState<string | null>(null);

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
            const data = await reportService.getDeviceUtilization(uniId, startDate, endDate);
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
            await reportService.exportReport("device-utilization", uniId, startDate, endDate);
        } catch (error) {
            console.error("Download failed:", error);
        }
    };

    if (loading && !reportData) {
        return <div className="p-8 text-center text-gray-500 animate-pulse">Loading Device Report...</div>;
    }

    const filteredDetails = selectedDeviceType
        ? reportData?.details.filter((d: any) => d.device.startsWith(selectedDeviceType))
        : reportData?.details;

    return (
        <div className="space-y-6 pb-12">
            <div className="bg-white dark:bg-gray-900 p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-2">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Device Utilization Trends</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-0">Analyze how users access the platform across different devices</p>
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

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-3">
                    <ReportCard
                        title="Device Type Breakdown"
                        subtitle="Detailed distribution by category. Click on a bar to filter Operating Systems below."
                    >
                        <div className="h-[400px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={reportData?.data}
                                    onClick={(data: any) => {
                                        if (data && data.activeLabel) {
                                            setSelectedDeviceType(selectedDeviceType === data.activeLabel ? null : data.activeLabel);
                                        }
                                    }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                                    <XAxis
                                        dataKey="device"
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
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', cursor: 'pointer' }}
                                    />
                                    <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={80}>
                                        {reportData?.data.map((entry: any, index: number) => (
                                            <Cell
                                                key={`cell-${index}`}
                                                fill={selectedDeviceType === entry.device ? "#1E293B" : DEVICE_COLORS[index % DEVICE_COLORS.length]}
                                                className="cursor-pointer transition-all"
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </ReportCard>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col items-center text-center transition-all hover:shadow-md">
                        <div className="size-16 bg-brand-50 rounded-2xl flex items-center justify-center mb-4">
                            <HiOutlineDesktopComputer className="size-8 text-brand-600" />
                        </div>
                        <h4 className="text-gray-400 font-bold uppercase tracking-wider text-xs">Primary Access Point</h4>
                        <p className="text-2xl font-black text-gray-900 dark:text-white mt-2">
                            {reportData?.data && reportData.data.length > 0
                                ? [...reportData.data].sort((a, b) => b.count - a.count)[0].device
                                : "-"}
                        </p>
                        <p className="text-sm text-gray-500 mt-2 italic">Preferred way to create courses.</p>
                    </div>

                    <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                        <h4 className="text-gray-900 dark:text-white font-bold mb-4 flex items-center gap-2">
                            <HiOutlineFilter className="size-4 text-brand-500" />
                            Usage Stats
                        </h4>
                        <div className="space-y-4">
                            {reportData?.data.map((item: any, index: number) => (
                                <button
                                    key={item.device}
                                    onClick={() => setSelectedDeviceType(selectedDeviceType === item.device ? null : item.device)}
                                    className={`w-full flex justify-between items-center p-2 rounded-lg transition-colors ${selectedDeviceType === item.device ? 'bg-gray-50 dark:bg-gray-800' : 'hover:bg-gray-50/50'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="size-3 rounded-full" style={{ backgroundColor: DEVICE_COLORS[index % DEVICE_COLORS.length] }} />
                                        <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">{item.device}</span>
                                    </div>
                                    <span className="text-sm font-bold text-gray-900 dark:text-white">{item.count} sessions</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Detailed Device & OS Breakdown</h3>
                        <p className="text-sm text-gray-500 mt-1">
                            {selectedDeviceType ? `Filtering for ${selectedDeviceType}` : "Showing all detected configurations"}
                        </p>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-gray-800/50">
                                <th className="px-6 py-4 text-sm font-bold text-gray-700 dark:text-gray-300">Device Platform & OS</th>
                                <th className="px-6 py-4 text-sm font-bold text-gray-700 dark:text-gray-300 text-center">Number of Users/Sessions</th>
                                <th className="px-6 py-4 text-sm font-bold text-gray-700 dark:text-gray-300 text-right">Relative Impact</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {filteredDetails?.map((detail: any, index: number) => (
                                <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-800/20 transition-colors">
                                    <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{detail.device}</td>
                                    <td className="px-6 py-4 text-sm text-center">
                                        <span className="bg-brand-50 text-brand-600 px-3 py-1 rounded-full text-xs font-bold">
                                            {detail.count}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-right pr-12">
                                        <div className="flex items-center justify-end gap-2">
                                            <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-brand-500"
                                                    style={{ width: `${(detail.count / (reportData?.data.reduce((a: any, b: any) => a + b.count, 0) || 1)) * 100}%` }}
                                                />
                                            </div>
                                            <span className="text-xs text-gray-400">
                                                {((detail.count / (reportData?.data.reduce((a: any, b: any) => a + b.count, 0) || 1)) * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {(!filteredDetails || filteredDetails.length === 0) && (
                                <tr>
                                    <td colSpan={3} className="px-6 py-12 text-center text-gray-500">No telemetry data found for the selected period.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default DeviceUtilizationReport;

