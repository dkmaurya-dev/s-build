"use client";

import { useEffect, useRef } from "react";
import Swal from "sweetalert2";

export default function SubscriptionExpiryCheck() {
  const hasChecked = useRef(false);

  useEffect(() => {
    if (hasChecked.current) return;

    const storedUser = localStorage.getItem("user");
    if (!storedUser || storedUser === "undefined") return;

    try {
      const user = JSON.parse(storedUser);
      // Check for School Admin (Role 2) or Educator (Role 3)
      if (user.role_id === 2 || user.role_id === 3) {
        if (user.subscription_expiry) {
          const expiryDate = new Date(user.subscription_expiry);
          const today = new Date();
          const diffTime = expiryDate.getTime() - today.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays >= 0 && diffDays <= 14) {
            Swal.fire({
              title: "Subscription Expiring Soon!",
              html: `
                <div class="text-left space-y-4">
                  <p>Your institution's subscription for <b>${user.institution_name || "your institution"}</b> is set to expire in <b>${diffDays} days</b>.</p>
                  <p>Expiry Date: <b>${expiryDate.toLocaleDateString()}</b></p>
                  <p>Please contact your administrator or support to renew the subscription and ensure uninterrupted access.</p>
                </div>
              `,
              icon: "warning",
              confirmButtonColor: "#465fff",
              confirmButtonText: "I Understand",
            });
            hasChecked.current = true;
          }
        }
      }
    } catch (e) {
      console.error("Failed to parse user for subscription check", e);
    }
  }, []);

  return null;
}
