"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Divider,
  Typography,
  Chip,
  Stack,
  Tooltip,
} from "@mui/material";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import apiClient from "@/services/api/apiClient";
import { getPermission } from "@/app/layout/AppSidebar";
import { getActiveUserList } from "@/services/api/user";
import { universityDropdown } from "@/services/api/university";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import { HiOutlinePlus, HiOutlineSearch, HiChevronUp, HiChevronDown, HiOutlinePencil } from "react-icons/hi";

type UserRow = {
  id: number;
  name: string;
  role: string;
  role_id: number;
  status: string;
  lastLogin: string;
};

const safeValue = (value: any) =>
  value === null || value === undefined || value === "" ? "-" : value;

const StaffList: React.FC = () => {
  const [rows, setRows] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState("id");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const router = useRouter();
  const permission = getPermission("Publisher Management");

  /* 🔐 Permission Guard */
  useEffect(() => {
    if (permission && !permission.can_view) {
      router.push("/admin");
    }
  }, [permission, router]);

  /* 🔄 Fetch Staff (Role ID 5) */
  const fetchStaffList = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getActiveUserList({
        search: searchQuery,
        pageNo: page,
        recordsPerPage: rowsPerPage,
        sortBy: orderBy,
        sortOrder: order,
        role_id: 4, // 🎯 Focus on Publisher Admin
        status: "active",
        user_status: "active",
      });

      if (res?.users) {
        setRows(
          res.users.map((user: any) => ({
            id: user.id,
            name: safeValue(user.name),
            role: safeValue(user.role?.name),
            role_id: user.role_id,
            status: user.is_active ? "Active" : "Inactive",
            lastLogin: safeValue(user.last_login),
          }))
        );
        setTotalCount(res.total_count || 0);
        setTotalPages(res.total_pages || 1);
      } else {
        setRows([]);
      }
    } catch (err) {
      console.error("Failed to fetch staff", err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, page, rowsPerPage, orderBy, order]);

  useEffect(() => {
    fetchStaffList();
  }, [fetchStaffList]);

  const handleSort = (property: string) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
    setPage(1);
  };

  if (permission && !permission.can_view) return null;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <p className="text-gray-500 dark:text-gray-400"></p>
        <div className="flex gap-3">
          {permission?.can_create && (
            <Button
              className="flex-1 sm:flex-none"
              onClick={() => router.push("/admin/staff-registration")}
              startIcon={<HiOutlinePlus className="size-5" />}
            >
              Add Publisher Admin
            </Button>
          )}
        </div>
      </div>

      <ComponentCard
        title="Publisher Admin Accounts"
        desc="Manage publisher administrative accounts and their specific system-wide permissions."
        backButton={false}
      >
        <div className="p-0">
          <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800">
            <div className="relative w-full max-w-md">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <HiOutlineSearch className="text-gray-400 size-5" />
              </span>
              <input
                placeholder="Search publisher name..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-transparent"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                <tr>
                  {[
                    { label: "Name", key: "name" },
                    { label: "Role", key: "role" },
                    { label: "Status", key: "user_status" },
                    { label: "Last Login", key: "activation_date" },
                    { label: "Actions", key: "actions", sortable: false },
                  ].map((col) => (
                    <th
                      key={col.key}
                      className={`px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500 ${col.sortable !== false ? "cursor-pointer hover:text-brand-500 transition-colors" : ""} ${col.key !== "name" ? "text-center" : ""}`}
                      onClick={() => col.sortable !== false && handleSort(col.key)}
                    >
                      <div className={`flex items-center gap-2 ${col.key !== "name" ? "justify-center" : "justify-start"}`}>
                        {col.label}
                        {col.sortable !== false && orderBy === col.key && (
                          <span className="flex flex-col">
                            {order === "asc" ? <HiChevronUp className="size-3" /> : <HiChevronDown className="size-3" />}
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500 italic">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <div className="size-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
                        <p className="text-gray-500 font-medium italic">Loading publisher records...</p>
                      </div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500 italic">
                      No publisher records found
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-all duration-200 group"
                    >
                      <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        <Link href={`/admin/user-detail/${row.id}`} className="hover:underline">
                          {row.name}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="px-3 py-1 rounded-full bg-cyan-50 text-cyan-700 dark:bg-cyan-500/10 dark:text-cyan-400 text-[10px] font-bold uppercase tracking-wider">
                          {row.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase
                          ${row.status === "Active" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" :
                            "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400"}`}
                        >
                          <span className={`size-1.5 rounded-full mr-1.5
                            ${row.status === "Active" ? "bg-emerald-500" : "bg-gray-500"}`}
                          />
                          {row.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-gray-500">{row.lastLogin}</td>
                      <td className="px-6 py-4 text-center">
                        {permission?.can_edit && (
                          <Tooltip title="Edit Publisher Permissions">
                            <button
                              onClick={() => router.push(`/admin/staff-registration?editId=${row.id}`)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-brand-200 text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-lg transition-all duration-150"
                            >
                              <HiOutlinePencil className="size-3.5" />
                              Manage
                            </button>
                          </Tooltip>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-5 flex items-center justify-between border-t border-gray-100 dark:border-gray-800 gap-4">
             <div className="flex items-center gap-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Total Publishers: <span className="font-bold text-gray-900 dark:text-white">{totalCount}</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Prev
              </Button>
              <div className="flex items-center gap-1.5 px-1">
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => setPage(i + 1)}
                    className={`size-8 rounded-lg text-xs font-bold transition-all ${page === i + 1 ? "bg-brand-500 text-white shadow-lg shadow-brand/20" : "text-gray-500 hover:bg-white dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"}`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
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
      </ComponentCard>
    </div>
  );
};

export default StaffList;
