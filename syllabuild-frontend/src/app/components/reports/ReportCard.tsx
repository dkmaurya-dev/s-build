"use client";

import React from "react";

interface ReportCardProps {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
    headerAction?: React.ReactNode;
}

const ReportCard: React.FC<ReportCardProps> = ({ title, subtitle, children, headerAction }) => {
    return (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-50 dark:border-gray-800 flex justify-between items-start">
                <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
                    {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{subtitle}</p>}
                </div>
                {headerAction && <div>{headerAction}</div>}
            </div>
            <div className="p-6">
                {children}
            </div>
        </div>
    );
};

export default ReportCard;
