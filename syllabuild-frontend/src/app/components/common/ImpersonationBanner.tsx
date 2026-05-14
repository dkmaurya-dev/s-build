"use client";

import React, { useEffect, useState } from "react";
import { HiOutlineLogout, HiOutlineExclamationCircle } from "react-icons/hi";
import { toast } from "react-toastify";
import { authMeData } from "@/services/api/auth";

const ImpersonationBanner = () => {
  const [isImpersonated, setIsImpersonated] = useState(false);
  const [impersonatorName, setImpersonatorName] = useState("");

  useEffect(() => {
    const isImp = localStorage.getItem("is_impersonated") === "true";
    setIsImpersonated(isImp);
    
    if (isImp) {
      // We should ideally have the impersonator name from the token payload
      // or stored in localStorage during login
      const userStr = localStorage.getItem("user");
      if (userStr) {
        try {
           const user = JSON.parse(userStr);
           // If we're impersonating, the 'name' in 'user' is the Educator
           // We might want to store the admin name separately
           setImpersonatorName(localStorage.getItem("impersonator_name") || "Publisher Admin");
        } catch (e) {}
      }
    }
  }, []);

  const handleStopImpersonating = async () => {
    const adminToken = localStorage.getItem("admin_token");
    if (adminToken) {
      localStorage.setItem("token", adminToken);
      localStorage.removeItem("admin_token");
      localStorage.removeItem("is_impersonated");
      localStorage.removeItem("impersonator_name");
      
      // Refresh user details and permissions in localStorage as Admin before reloading
      await authMeData();
      
      toast.info("Restoring Admin session...");
      window.location.href = "/admin/enrolled-users";
    } else {
      // Fallback if something went wrong
      localStorage.clear();
      window.location.href = "/admin/login";
    }
  };

  if (!isImpersonated) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[9999] bg-cyan-600 dark:bg-cyan-900 text-white py-2 px-4 shadow-lg flex items-center justify-between animate-in fade-in slide-in-from-bottom duration-500">
      <div className="flex items-center gap-3">
        <div className="bg-white/20 p-1.5 rounded-lg">
          <HiOutlineExclamationCircle className="size-5" />
        </div>
        <div className="text-sm font-medium">
          <span className="hidden sm:inline">You are in Impersonation Mode. </span>
          Signed in as Educator (Viewing as: <span className="font-bold underline decoration-white/30">{impersonatorName}</span>)
        </div>
      </div>
      
      <button
        onClick={handleStopImpersonating}
        className="flex items-center gap-2 bg-white text-cyan-700 hover:bg-cyan-50 px-4 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm active:scale-95"
      >
        <HiOutlineLogout className="size-4" />
        Exit Mode
      </button>
    </div>
  );
};

export default ImpersonationBanner;
