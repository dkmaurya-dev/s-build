"use client";



import AuthGuard from "@/app/components/AuthGuard";
import { useSidebar } from "@/app/context/SidebarContext";
import AppHeader from "@/app/layout/AppHeader";
import AppSidebar from "@/app/layout/AppSidebar";
import Backdrop from "@/app/layout/Backdrop";
import { usePathname } from "next/navigation";
import React from "react";
import { IdleTimer } from "@/app/components/IdleTimer";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ImpersonationBanner from "@/app/components/common/ImpersonationBanner";
import SubscriptionExpiryCheck from "@/app/components/common/SubscriptionExpiryCheck";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();
  const pathname = usePathname();

  const isLoginPage = pathname === "/admin/login";

  // Dynamic class for main content margin based on sidebar state
  const mainContentMargin = isLoginPage
    ? "ml-0"
    : isMobileOpen
      ? "ml-0"
      : isExpanded || isHovered
        ? "lg:ml-[290px]"
        : "lg:ml-[90px]";

  if (isLoginPage) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <ToastContainer />
        {children}
      </div>
    );
  }

  return (
    <AuthGuard>
      <ToastContainer />
      <ImpersonationBanner />
      <SubscriptionExpiryCheck />
      <div className="min-h-screen xl:flex">
        {/* Sidebar and Backdrop */}
        <AppSidebar />
        <Backdrop />
        <IdleTimer />
        {/* Main Content Area */}
        <div
          className={`flex-1 transition-all  duration-300 ease-in-out ${mainContentMargin}`}
        >
          {/* Header */}
          <AppHeader />
          {/* Page Content */}
          <div className="p-4 mx-auto max-w-(--breakpoint-2xl) md:p-6">{children}</div>
        </div>
      </div>
    </AuthGuard>
  );
}
