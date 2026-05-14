"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { lmsPlatformList, deleteUniversity } from "@/services/api/university";
import Swal from "sweetalert2";
import { GiTeacher } from "react-icons/gi";
import ProgressBar from "@/app/components/tables/progressBar";
import { getPermission } from "@/app/layout/AppSidebar";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import { HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash, HiOutlineUserGroup, HiChevronUp, HiChevronDown } from "react-icons/hi";



// interface University {
//   id: number;
//   name: string;
//   email: string;
//   institution_code: string;
//   phone: string;
//   address: string;
//   created_at: string;
//   updated_at: string;
// }

interface LMSPlatform {
  id: number;
  tenant_id: string;
  client_id: string;
  token_url: string;
  issuer: string;
  tenant_domain: string;
  tenant_name: string;
  jwks_url: string;
  total_credited_courses: number;
  total_debited_courses: number;
}

type Order = "asc" | "desc";

export default function UniversityListPage() {
  const [universities, setUniversities] = useState<LMSPlatform[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [order, setOrder] = useState<Order>("asc");
  const [orderBy, setOrderBy] = useState<keyof LMSPlatform>("id");
  const [page, setPage] = useState(1); // ✅ Server uses 1-based page index
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const router = useRouter();
  const permission = getPermission("University");

  useEffect(() => {
    if (!permission?.can_view) {
      router.push("/admin");
    }
  }, [permission, router]);

  if (!permission?.can_view) return null;

  // ✅ Fetch data from API
  const fetchUniversities = useCallback(async () => {
    try {
      const res = await lmsPlatformList({
        pageNo: page,
        recordsPerPage: rowsPerPage,
        search: searchQuery,
        sortBy: orderBy,
        sortOrder: order,
      });
      console.log(res, "res====1");
      setUniversities(res.data || []);
      setTotalPages(res.totalPages || 1);
      setTotalCount(res.totalRecords || 0);
    } catch (err) {
      console.error("Failed to fetch universities:", err);
      setUniversities([]);
    }
  }, [page, rowsPerPage, searchQuery, orderBy, order]);

  useEffect(() => {
    fetchUniversities();
  }, [fetchUniversities]);

  // ✅ Sorting handler
  const handleSort = (property: keyof LMSPlatform) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
  };

  // ✅ Delete handler
  const handleDelete = (id: number) => {
    Swal.fire({
      title: "Are you sure?",
      text: "This action cannot be undone!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#16a34a",
      cancelButtonColor: "#dc2626",
    }).then(async (result) => {
      if (result.isConfirmed) {
        await deleteUniversity(id);
        Swal.fire("Deleted!", "University has been deleted.", "success");
        fetchUniversities(); // ✅ Refresh after delete
      }
    });
  };
  console.log(universities, "universities====1")

  return (
    <div className="p-0">
      <ComponentCard
        title="Customers"
        desc="Manage and monitor university platforms and their usages."
      >
        <div className="p-0">
          {/* Header Actions */}
          <div className="flex flex-col sm:flex-row justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800 gap-4">
            <div className="relative w-full sm:w-64">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <HiOutlineSearch className="text-gray-400 size-5" />
              </span>
              <input
                placeholder="Search platforms..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-transparent"
              />
            </div>
            {permission?.can_create && (
              <Button
                onClick={() => router.push("/university-registration")}
                startIcon={<HiOutlinePlus />}
              >
                Add University
              </Button>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                <tr>
                  {[
                    { label: "Client ID", key: "client_id" },
                    { label: "Tenant Domain", key: "tenant_domain" },
                    { label: "Tenant Name", key: "tenant_name" },
                    { label: "Usages", key: "total_credited_courses" },
                    { label: "Action", key: "action" },
                  ].map((col) => (
                    <th
                      key={col.key}
                      className={`px-6 py-4 text-left font-semibold ${col.label !== "Action" && col.label !== "Usages" ? "cursor-pointer" : ""}`}
                      onClick={() =>
                        col.label !== "Action" && col.label !== "Usages" &&
                        handleSort(col.key as keyof LMSPlatform)
                      }
                    >
                      <div className="flex items-center gap-1">
                        {col.label}
                        {orderBy === col.key && col.label !== "Action" && (
                          order === "asc" ? <HiChevronUp /> : <HiChevronDown />
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {universities.length > 0 ? (
                  universities.map((uni) => (
                    <tr key={uni.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition">
                      <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-100">{uni.client_id}</td>
                      <td className="px-6 py-4 text-brand-600 dark:text-brand-400">{uni.tenant_domain}</td>
                      <td className="px-6 py-4">{uni.tenant_name}</td>
                      <td className="px-6 py-4 min-w-[200px]">
                        <ProgressBar
                          current={uni.total_debited_courses}
                          total={uni.total_credited_courses}
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {permission?.can_edit && (
                            <button
                              title="Edit"
                              className="p-2 text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 transition-colors"
                              onClick={() => router.push(`/university-registration/?id=${uni.id}`)}
                            >
                              <HiOutlinePencil className="size-5" />
                            </button>
                          )}
                          {permission?.can_delete && (
                            <button
                              title="Delete"
                              className="p-2 text-red-600 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 transition-colors"
                              onClick={() => handleDelete(uni.id)}
                            >
                              <HiOutlineTrash className="size-5" />
                            </button>
                          )}
                          <button
                            title="Manage Users"
                            className="p-2 text-purple-600 bg-purple-50 dark:bg-purple-900/20 rounded-lg hover:bg-purple-100 transition-colors"
                            onClick={() => {
                              router.push(`/admin/enrolled-users?platform_id=${uni?.id}&platform_name=${encodeURIComponent(uni?.tenant_name || "")}`);
                            }}
                          >
                            <HiOutlineUserGroup className="size-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="text-center text-gray-500 py-10 italic">
                      No universities found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row justify-between items-center p-6 border-t border-gray-100 dark:border-gray-800 gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <span>Rows per page:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(parseInt(e.target.value, 10));
                  setPage(1);
                }}
                className="border border-gray-200 dark:border-gray-800 rounded-lg px-2 py-1 bg-transparent focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {[5, 10, 25].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-4 text-sm">
              <span className="text-gray-500">
                Page {page} of {totalPages} <span className="mx-1">•</span> {totalCount} records
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        </div>
      </ComponentCard>
    </div>
  );

}
