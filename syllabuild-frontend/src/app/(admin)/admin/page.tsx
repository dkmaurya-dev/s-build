"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { EcommerceMetrics } from "@/app/components/ecommerce/EcommerceMetrics";
import swal from "sweetalert";
import { requestCredits } from "@/services/api/notification";

export default function AdminPage() {
  const [roleId, setRoleId] = useState<number | null>(null);
  const [userName, setUserName] = useState<string>("");
  const [assignedCredits, setAssignedCredits] = useState<number>(0);
  const [isImpersonated, setIsImpersonated] = useState<boolean>(false);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    const d = localStorage.getItem("is_impersonated");
    const isImp = (d === "true");
    setIsImpersonated(isImp);
    console.log(isImp, "=====iiiii=======", d);
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setRoleId(user.role_id);
        setUserName(user.name || "Instructor");
        setAssignedCredits(user.assigned_credits ?? 0);
      } catch (e) {
        console.error("Failed to parse user from localStorage", e);
      }
    }
  }, []);

  const handleNotifyAdmin = async () => {
    try {
      await requestCredits();
      swal("Success", "A notification request has been sent to your administrator.", "success");
    } catch (error: any) {
      if (error.response?.status === 429) {
        swal("Notice", error.response.data.detail || "You have already notified your administrator today.", "info");
      } else {
        swal("Error", "Failed to send notification. Please try again later.", "error");
      }
    }
  };

  if (roleId === 3) {
    const hasCredits = assignedCredits > 0;

    return (
      <div className="flex flex-col items-center justify-center min-dh-[80vh] w-full mt-20">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-12">
          Welcome, {userName}!
        </h1>

        <div className="mb-10">
          <Image
            src="/images/Syllabuild_AI_log.png"
            alt="Syllabuild Logo"
            width={280}
            height={80}
            className="dark:hidden opacity-90"
          />
          <Image
            src="/images/syllabuild_logo.png"
            alt="Syllabuild Logo"
            width={280}
            height={80}
            className="hidden dark:block opacity-90"
          />
        </div>

        {hasCredits ? (
          isImpersonated ? (
            <div className="group flex items-center gap-4">
              <div className="px-8 py-4 border-2 border-gray-200 dark:border-gray-700 rounded-xl shadow-sm text-xl md:text-2xl font-bold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800/50 transition-all text-center opacity-50 cursor-not-allowed">
                Start Creating Courses
              </div>
            </div>
          ) : (
            <Link href="/admin/create-course-page" className="group flex items-center gap-4">
              <div className="px-8 py-4 border-2 border-gray-200 dark:border-gray-700 rounded-xl shadow-sm text-xl md:text-2xl font-bold text-gray-900 dark:text-white hover:border-brand-500 hover:text-brand-600 dark:hover:border-brand-400 dark:hover:text-brand-400 bg-white dark:bg-gray-800 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-all text-center">
                Start Creating Courses
              </div>
            </Link>
          )
        ) : (
          <div className="flex flex-col items-center gap-6">
            <div className="bg-gray-100 dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 rounded-3xl p-8 max-w-sm text-center shadow-lg">
              <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white leading-relaxed">
                'Start Creating Courses' is disabled due to insufficient credits.
              </p>
            </div>

            <button
              onClick={handleNotifyAdmin}
              className="px-10 py-4 bg-blue-100 dark:bg-blue-900/30 border-2 border-blue-200 dark:border-blue-700/50 rounded-2xl text-xl font-bold text-blue-800 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/40 transition-all shadow-md active:scale-95"
            >
              Notify your administrator
            </button>

            <p className="mt-4 text-sm font-medium text-red-500 max-w-xs text-center italic">
              Once the educator has no credits, the ‘Start Creating Courses’ option is disabled.
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 mt-6">
        <EcommerceMetrics />
      </div>
    </div>
  );
}
