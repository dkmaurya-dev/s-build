"use client";

import React, { useEffect, useState } from "react";
import {
  Domain,
  CheckCircle,
  Cancel,
} from "@mui/icons-material";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useRouter } from "next/navigation";
import { dashboardData } from "@/services/api/auth";

/* -------------------- TYPES -------------------- */

interface Expiration {
  id: number;
  school: string;
  start_date: string;
  end_date: string;
  remaining_days: number;
  credits: number;
  client_category?: string;
}

interface DashboardStats {
  count: {
    user: number;
    university: number;
    active_university: number;
    deactivated_university: number;
    course: number;
  };
  trends: {
    month: string;
    usage: number;
    reviewed: number;
  }[];
  expirations: {
    data: Expiration[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

/* -------------------- COMPONENT -------------------- */

export function EcommerceMetrics() {
  const router = useRouter();
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefetching, setIsRefetching] = useState(false);

  // Filter/Sort/Pager States
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({
    key: "remaining_days",
    direction: "asc"
  });

  const fetchDashboardData = async (shouldLoadSilence = false) => {
    if (!shouldLoadSilence) setLoading(true);
    else setIsRefetching(true);

    try {
      const params = {
        search: search || undefined,
        page,
        limit,
        sort_by: sortConfig.key,
        sort_order: sortConfig.direction
      };
      const res = await dashboardData(params);
      setData(res);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
      setIsRefetching(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [page, limit, sortConfig]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1); // Reset to page 1 on new search
      fetchDashboardData();
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const expirations = data?.expirations?.data || [];
  const pagination = data?.expirations || { total: 0, page: 1, limit: 10, total_pages: 1 };

  const stats = [
    {
      label: "Institutions",
      value: data?.count?.university || 0,
      icon: <Domain className="size-8" />,
      link: "/admin/institution-list",
      color: "from-blue-500 to-indigo-600",
    },
    {
      label: "Active",
      value: data?.count?.active_university || 0,
      icon: <CheckCircle className="size-8" />,
      link: "/admin/institution-list?archived=false",
      color: "from-emerald-500 to-teal-600",
    },
    {
      label: "Deactivated",
      value: data?.count?.deactivated_university || 0,
      icon: <Cancel className="size-8" />,
      link: "/admin/institution-list?archived=true",
      color: "from-rose-500 to-pink-600",
    },
  ];

  const chartData = data?.trends || [];

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 bg-gray-50/50 min-h-screen animate-fadeIn">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard Overview</h1>
        <p className="text-gray-500 dark:text-gray-400">Welcome back! Here's what's happening today.</p>
      </div>

      {/* ================= STATS ================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((item, index) => (
          <div
            key={index}
            className="group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 p-1 shadow-sm transition-all hover:shadow-premium card-hover cursor-pointer"
            onClick={() => router.push(item.link)}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${item.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
            <div className="relative flex flex-col items-start gap-4 p-6">
              <div className={`flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br ${item.color} text-white shadow-lg shadow-brand/20 transition-transform group-hover:scale-110 duration-500`}>
                {item.icon}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {item.label}
                </p>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
                    {item.value}
                  </h2>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ================= CHART (GRAPH TOP) ================= */}
      <div className="glass shadow-sm dark:glass-dark rounded-2xl p-6 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Platform Trends</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Activity and resource reviews over the last year</p>
          </div>
        </div>

        <div className="h-[400px] w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
              <defs>
                <linearGradient id="usageGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#9CA3AF", fontSize: 12 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#9CA3AF", fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(255, 255, 255, 0.8)",
                  borderRadius: "12px",
                  border: "none",
                  boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                  backdropFilter: "blur(4px)"
                }}
              />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Line
                type="monotone"
                dataKey="usage"
                name="Platform Usage"
                stroke="#4F46E5"
                strokeWidth={4}
                dot={false}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
              <Line
                type="monotone"
                dataKey="reviewed"
                name="Resources Reviewed"
                stroke="#10B981"
                strokeWidth={4}
                dot={false}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ================= EXPIRATION ALERTS (LIST BOTTOM) ================= */}
      <div className="bg-gray-200/50 dark:bg-gray-800/50 rounded-3xl p-8 shadow-inner border border-gray-300 dark:border-gray-700">
        <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
          <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white uppercase tracking-wide">
            URGENT: Upcoming Expiration Alert
          </h2>

          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="Search by school name..."
              className="w-full px-5 py-3 rounded-2xl bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {isRefetching && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto bg-white/40 dark:bg-gray-900/40 backdrop-blur-md rounded-2xl border border-gray-300 dark:border-gray-700">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-300 dark:border-gray-700">
                <th className="px-6 py-4 font-bold text-gray-900 dark:text-white cursor-pointer hover:bg-black/5" onClick={() => handleSort('school')}>
                  <div className="flex items-center justify-between">
                    <span>School</span>
                    <span className="text-lg">{sortConfig.key === 'school' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '⇅'}</span>
                  </div>
                </th>
                <th className="px-6 py-4 font-bold text-gray-900 dark:text-white cursor-pointer hover:bg-black/5" onClick={() => handleSort('start_date')}>
                  <div className="flex items-center justify-between">
                    <span>Start Date</span>
                    <span className="text-lg">{sortConfig.key === 'start_date' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '⇅'}</span>
                  </div>
                </th>
                <th className="px-6 py-4 font-bold text-gray-900 dark:text-white cursor-pointer hover:bg-black/5" onClick={() => handleSort('end_date')}>
                  <div className="flex items-center justify-between">
                    <span>End Date</span>
                    <span className="text-lg">{sortConfig.key === 'end_date' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '⇅'}</span>
                  </div>
                </th>
                <th className="px-6 py-4 font-bold text-gray-900 dark:text-white cursor-pointer hover:bg-black/5" onClick={() => handleSort('remaining_days')}>
                  <div className="flex items-center justify-between">
                    <span>Remaining Days</span>
                    <span className="text-lg">{sortConfig.key === 'remaining_days' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '⇅'}</span>
                  </div>
                </th>
                <th className="px-6 py-4 font-bold text-gray-900 dark:text-white cursor-pointer hover:bg-black/5" onClick={() => handleSort('credits')}>
                  <div className="flex items-center justify-between">
                    <span>Credits Available</span>
                    <span className="text-lg">{sortConfig.key === 'credits' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '⇅'}</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className={isRefetching ? "opacity-50 transition-opacity" : "transition-opacity"}>
              {expirations.length > 0 ? (
                expirations.map((item) => (
                  <tr key={item.id} className="border-b border-gray-200 dark:border-gray-800 hover:bg-white/60 dark:hover:bg-gray-800/60 transition-colors">
                    <td
                      className="px-6 py-4 text-indigo-600 dark:text-indigo-400 font-semibold cursor-pointer hover:underline"
                      onClick={() => router.push(`/admin/institution-detail?id=${item.id}`)}
                    >
                      {item.school} {item.client_category === "Trial" && "(Trial)"}
                    </td>
                    <td className="px-6 py-4 text-gray-900 dark:text-gray-300 font-bold">{item.start_date}</td>
                    <td className="px-6 py-4 text-gray-900 dark:text-gray-300 font-bold">{item.end_date}</td>
                    <td className={`px-6 py-4 font-bold ${item.remaining_days <= 30 ? 'text-red-600 animate-pulse' : 'text-gray-900 dark:text-gray-100'}`}>
                      {item.remaining_days}
                    </td>
                    <td className={`px-6 py-4 font-bold ${item.credits <= 30 ? 'text-red-600' : 'text-gray-900 dark:text-gray-100'}`}>
                      {item.credits}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500 font-medium">
                    {search ? `No schools matching "${search}" found.` : "No upcoming expirations detected."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ================= PAGINATION ================= */}
        <div className="mt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-gray-500">Rows per page:</span>
            <select
              className="bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg px-2 py-1 text-sm focus:outline-none"
              value={limit}
              onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">
              Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)
            </span>
            <div className="flex gap-2">
              <button
                disabled={pagination.page <= 1 || isRefetching}
                onClick={() => setPage(prev => prev - 1)}
                className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold"
              >
                Previous
              </button>
              <button
                disabled={pagination.page >= pagination.total_pages || isRefetching}
                onClick={() => setPage(prev => prev + 1)}
                className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 text-center text-sm font-semibold text-gray-600 dark:text-gray-400 italic">
          NOTE: An alert will be triggered when the remaining days are 30 or fewer, and the school credits are 30 or fewer.
        </div>
      </div>
    </div>
  );
}