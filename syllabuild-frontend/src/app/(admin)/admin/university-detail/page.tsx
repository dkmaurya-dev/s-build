"use client";

import { universityDetail } from "@/services/api/university";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import React, { Suspense } from "react";
import { useRouter } from "next/navigation";
import Skeleton from "@mui/material/Skeleton";
import { getPermission } from "@/app/layout/AppSidebar";
import { useEffect } from "react";
import ComponentCard from "@/app/components/common/ComponentCard";
import Button from "@/app/components/ui/button/Button";
import {
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineGlobeAlt,
  HiOutlineLocationMarker,
  HiOutlineCalendar,
  HiOutlineBadgeCheck,
  HiOutlinePencil
} from "react-icons/hi";

interface University {
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  state: string;
  country: string;
  established: number;
  accreditation: string;
  logo: string | null;


}
function UniversityDetail() {
  const searchParams = useSearchParams();
  const id = Number(searchParams.get("id"));
  const [university, setUniversity] = React.useState<University>({
    name: "",
    email: "",
    phone: "",
    website: "",
    address: "",
    city: "",
    state: "",
    country: "",
    established: 0,
    accreditation: "",
    logo: "null"
  });
  const router = useRouter();
  const permission = getPermission("University");

  useEffect(() => {
    if (!permission?.can_view) {
      router.push("/admin");
    } else {
      universityDetail(id).then((res) => {
        setUniversity(res);
      });
    }
  }, [id, permission, router]);

  if (!permission?.can_view) return null;

  return (
    <div className="p-0">
      <ComponentCard
        title={university?.name || "University Detail"}
        desc="Detailed profile and institutional information."
      >
        <div className="p-6">
          {/* Main Info Section */}
          <div className="flex flex-col md:flex-row gap-8 mb-8">
            {/* Logo */}
            <div className="shrink-0">
              <div className="w-32 h-32 rounded-2xl overflow-hidden bg-gray-50 dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-center group relative">
                {university?.logo && university?.logo !== "null" ? (
                  <Image
                    src={`${(process.env.NEXT_PUBLIC_BASE_API_URL || '').replace(/\/$/, '')}/${university.logo.replace(/^\//, '')}`}
                    alt={university?.name || "logo"}
                    className="object-cover w-full h-full transition-transform group-hover:scale-110"
                    width={128}
                    height={128}
                  />
                ) : (
                  <div className="text-gray-300 flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-widest mb-1">No Logo</span>
                  </div>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                    <HiOutlineMail className="size-5 text-brand-500" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Email Address</p>
                      <p className="text-sm font-medium">{university?.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                    <HiOutlinePhone className="size-5 text-brand-500" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Phone Number</p>
                      <p className="text-sm font-medium">{university.phone}</p>
                    </div>
                  </div>

                  {university.website && (
                    <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                      <HiOutlineGlobeAlt className="size-5 text-brand-500" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Website</p>
                        <a
                          href={university.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-brand-500 hover:underline"
                        >
                          {university.website}
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                    <HiOutlineLocationMarker className="size-5 text-brand-500" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Location</p>
                      <p className="text-sm font-medium">{university.city}, {university.state}</p>
                      <p className="text-xs text-gray-500">{university.country}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                    <HiOutlineCalendar className="size-5 text-brand-500" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Established</p>
                      <p className="text-sm font-medium">{university.established}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                    <HiOutlineBadgeCheck className="size-5 text-brand-500" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Accreditation</p>
                      <p className="text-sm font-medium">{university.accreditation}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Address */}
              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Full Address</p>
                <p className="text-sm text-gray-700 dark:text-gray-300">{university.address}</p>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end pt-6 border-t border-gray-100 dark:border-gray-800">
            {permission?.can_edit && (
              <Button
                variant="primary"
                onClick={() => router.push(`/university-registration/?id=${id}`)}
                startIcon={<HiOutlinePencil className="size-4" />}
              >
                Edit University
              </Button>
            )}
          </div>
        </div>
      </ComponentCard>
    </div>
  );
}

export default function UniversityDetailSuspense() {
  return (
    <Suspense
      fallback={<Skeleton variant="rectangular" width={800} height={400} />}
    >
      < UniversityDetail />
    </Suspense>
  );
}