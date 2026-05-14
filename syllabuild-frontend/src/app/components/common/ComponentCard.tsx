'use client'
import React from "react";
import Button from "../ui/button/Button";
import { useRouter } from "next/navigation";
import { IconButton, Tooltip } from "@mui/material";
import { ArrowBack } from "@mui/icons-material";

interface ComponentCardProps {
  title: string;
  children: React.ReactNode;
  className?: string;
  desc?: string;
  route?: string;
  backButton?: boolean;
}

const ComponentCard: React.FC<ComponentCardProps> = ({
  title,
  children,
  className = "",
  desc = "",
  route = "",
  backButton = true,
}) => {

  const router = useRouter();

  return (
    <div
      className={`rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] ${className}`}
    >

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">

        {/* Title + Description */}
        <div>
          <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">
            {title}
          </h2>

          {desc && (
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {desc}
            </p>
          )}
        </div>

        {/* Button */}
        {route === "/user-registration" ? (
          <Button onClick={() => router.push(route)}>
            Add New
          </Button>
        ) : (
          backButton && (
            <Tooltip title="Back">
              <IconButton
                onClick={() => router.back()}
                color="primary"
                size="small"
                className="bg-white shadow-sm hover:bg-gray-50 border border-gray-100"
              >
                <ArrowBack />
              </IconButton>
            </Tooltip>
          ))}

      </div>

      {/* Body */}
      <div className="p-0 sm:p-0">
        <div className="space-y-6">{children}</div>
      </div>

    </div>
  );
};

export default ComponentCard;