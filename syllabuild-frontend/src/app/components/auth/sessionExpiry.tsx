"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SessionExpiredModal() {
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("Your session has expired. Please log in again.");
  const [title, setTitle] = useState("Session Expired");
  const router = useRouter();

  useEffect(() => {
    // Listen for custom event from Axios interceptor
    const handleSessionExpired = () => {
      setTitle("Session Expired");
      setMessage("Your session has expired. Please log in again.");
      setShow(true);
    };

    const handleSubscriptionExpired = (e: any) => {
      setTitle("Access Denied");
      setMessage(e.detail || "Institution subscription has expired. Please contact your administrator.");
      setShow(true);
    };

    window.addEventListener("sessionExpired", handleSessionExpired);
    window.addEventListener("subscriptionExpired", handleSubscriptionExpired as any);

    return () => {
      window.removeEventListener("sessionExpired", handleSessionExpired);
      window.removeEventListener("subscriptionExpired", handleSubscriptionExpired as any);
    };
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-2xl shadow-2xl text-center w-80">
        <h2 className="text-lg font-semibold mb-3">{title}</h2>
        <p className="text-gray-600 mb-5">
          {message}
        </p>
        <Link
          href="/admin/login"
          onClick={() => setShow(false)} // Hide modal when clicking the link
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-block"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}
