// components/ProgressBar.tsx
import React from "react";

interface ProgressBarProps {
  current: number;
  total: number;
  className?: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ current, total, className }) => {
  // Handle divide-by-zero or invalid values safely
  const percentage = total > 0 ? Math.min(Math.round((current / total) * 100), 100) : 0;

  // Choose color dynamically based on percentage
  const bgColor =
    percentage === 0
      ? "bg-gray-500"
      : percentage < 50
      ? "bg-green-500"
      : percentage < 75
      ? "bg-yellow-500"
      : "bg-red-500";

  return (
    <div className={`w-full ${className || ""}`}>
      {/* Progress bar */}
      <div
        className="w-full bg-gray-300 rounded-full h-5 relative overflow-hidden"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {/* Filled part */}
        <div
          className={`${bgColor} h-full rounded-full transition-all duration-500 ease-out`}
          style={{ width: `${percentage}%` }}
        />

        {/* Centered percentage text */}
        <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white">
          {percentage}%
        </span>
      </div>

      {/* Current / Total numbers */}
      <div className="flex justify-between text-xs text-gray-700 font-semibold mt-1">
        <span>Progress:</span>
        <span>
          {current} / {total}
        </span>
      </div>
    </div>
  );
};



export default ProgressBar;
