"use client";

import React, { useEffect, useState, useCallback } from "react";
import { getMyCredits } from "@/services/api/courseLog";

interface CreditHistoryEntry {
    id: number;
    type: "Credit" | "Debit";
    amount: number;
    date: string | null;
}

interface CreditData {
    assigned_credits: number;
    history: CreditHistoryEntry[];
}

function formatDate(isoDate: string | null): string {
    if (!isoDate) return "—";
    const d = new Date(isoDate);
    return d.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
    });
}

/** Compute total credits ever allocated (sum of all Credit entries) */
function computeTotalAllocated(history: CreditHistoryEntry[]): number {
    return history
        .filter((h) => h.type === "Credit")
        .reduce((sum, h) => sum + h.amount, 0);
}

/** Running balance after each entry (ascending order) */
function runningBalance(history: CreditHistoryEntry[]): number[] {
    let bal = 0;
    return history.map((h) => {
        bal = h.type === "Credit" ? bal + h.amount : bal - h.amount;
        return bal;
    });
}

export default function CreditPage() {
    const [creditData, setCreditData] = useState<CreditData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchCredits = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getMyCredits();
            setCreditData({
                assigned_credits: data.assigned_credits ?? 0,
                history: data.history ?? [],
            });
        } catch (err) {
            console.error("Failed to fetch credits:", err);
            setError("Failed to load credit information. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCredits();
    }, [fetchCredits]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="flex gap-2 items-center text-indigo-600">
                    <svg className="animate-spin h-6 w-6" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    <span className="text-sm font-medium text-gray-500">Loading credits...</span>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center space-y-3">
                    <div className="text-red-500 text-4xl">⚠️</div>
                    <p className="text-gray-600 text-sm">{error}</p>
                    <button
                        onClick={fetchCredits}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 transition"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const history = creditData?.history ?? [];
    const remaining = creditData?.assigned_credits ?? 0;
    const totalAllocated = computeTotalAllocated(history);
    const used = totalAllocated - remaining;
    const percentUsed = totalAllocated > 0 ? Math.round((used / totalAllocated) * 100) : 0;

    // Color logic: 50–26% → orange, ≤ 25% → red, otherwise indigo
    const remaining_pct = totalAllocated > 0 ? Math.round((remaining / totalAllocated) * 100) : 100;
    let barColor = "#6366f1"; // indigo
    let textColor = "#6366f1";
    if (remaining_pct <= 25) {
        barColor = "#ef4444"; // red
        textColor = "#ef4444";
    } else if (remaining_pct <= 50) {
        barColor = "#f97316"; // orange
        textColor = "#f97316";
    }

    const balanceArr = runningBalance(history);

    // Rows to display: show history entries + final remaining balance row
    const displayRows = history.map((entry, idx) => ({
        date: formatDate(entry.date),
        label: entry.type === "Credit"
            ? `${entry.amount} Credits`
            : `- ${entry.amount} Credits`,
        isPositive: entry.type === "Credit",
        runningBal: balanceArr[idx],
    }));

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 p-6">
            {/* Page Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Credit Overview</h1>
                <p className="text-sm text-gray-500 mt-1">Track your allocated credits and usage history.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                {/* ── LEFT PANEL : Progress Meter ── */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 flex flex-col items-center gap-6">
                    {/* Segmented Progress Bar */}
                    <div className="w-full">
                        <div className="relative h-12 rounded-full bg-gray-100 overflow-hidden shadow-inner">
                            {/* Filled portion */}
                            <div
                                className="absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-in-out"
                                style={{
                                    width: `${Math.min(percentUsed, 100)}%`,
                                    background: `linear-gradient(90deg, ${barColor}99, ${barColor})`,
                                }}
                            />
                            {/* White rounded handle on the right edge of fill */}
                            {percentUsed < 100 && (
                                <div
                                    className="absolute top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full border-2 border-gray-300 shadow-md flex items-center justify-center transition-all duration-700"
                                    style={{ left: `calc(${Math.min(percentUsed, 95)}% - 16px)` }}
                                >
                                    <div className="w-2 h-2 rounded-full" style={{ background: barColor }} />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="flex flex-col items-center gap-1 text-center">
                        <p className="text-3xl font-extrabold" style={{ color: barColor }}>
                            {percentUsed}% Used
                        </p>
                        <p className="text-base text-gray-500 font-medium">
                            {used} out of {totalAllocated} Credits
                        </p>
                    </div>

                    {/* Legend */}
                    <div className="w-full border-t border-dashed border-gray-200 pt-4 space-y-1">
                        <p className="text-sm font-medium" style={{ color: "#f97316" }}>
                            50% – 26%&nbsp;&nbsp;→ color orange
                        </p>
                        <p className="text-sm font-medium" style={{ color: "#ef4444" }}>
                            25% and below → color red
                        </p>
                    </div>

                    {/* Summary pills */}
                    <div className="grid grid-cols-3 gap-4 w-full">
                        <div className="flex flex-col items-center bg-indigo-50 rounded-xl p-3">
                            <span className="text-xs text-indigo-400 font-bold uppercase tracking-wide">Total</span>
                            <span className="text-xl font-extrabold text-indigo-700">{totalAllocated}</span>
                            <span className="text-xs text-indigo-400">credits</span>
                        </div>
                        <div className="flex flex-col items-center bg-orange-50 rounded-xl p-3">
                            <span className="text-xs text-orange-400 font-bold uppercase tracking-wide">Used</span>
                            <span className="text-xl font-extrabold text-orange-600">{used}</span>
                            <span className="text-xs text-orange-400">credits</span>
                        </div>
                        <div className="flex flex-col items-center rounded-xl p-3"
                            style={{ background: `${barColor}15` }}>
                            <span className="text-xs font-bold uppercase tracking-wide" style={{ color: textColor }}>Left</span>
                            <span className="text-xl font-extrabold" style={{ color: textColor }}>{remaining}</span>
                            <span className="text-xs" style={{ color: textColor }}>credits</span>
                        </div>
                    </div>
                </div>

                {/* ── RIGHT PANEL : History Table ── */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                        <h2 className="text-base font-bold text-gray-800">Transaction History</h2>
                        <span className="text-xs bg-indigo-100 text-indigo-700 rounded-full px-3 py-1 font-semibold">
                            {history.length} entries
                        </span>
                    </div>

                    {history.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                            <svg className="w-12 h-12 mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <p className="text-sm">No transactions yet</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-100">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                                        <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Credits</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-50">
                                    {displayRows.map((row, idx) => (
                                        <tr key={idx} className="hover:bg-gray-50 transition-colors duration-150">
                                            <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                                                {row.date}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className={`text-sm font-bold ${row.isPositive
                                                    ? "text-emerald-600"
                                                    : "text-rose-500"
                                                    }`}>
                                                    {row.label}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-gray-50 border-t-2 border-gray-200">
                                        <td className="px-6 py-4 text-sm font-extrabold text-gray-800">
                                            Remaining Balance
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-sm font-extrabold" style={{ color: textColor }}>
                                                {remaining} Credits
                                            </span>
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
