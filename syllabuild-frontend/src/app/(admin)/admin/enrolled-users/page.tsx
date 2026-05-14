"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Divider,
  Typography,
  Tooltip,
  Tabs,
  Tab,
  Box,
} from "@mui/material";


import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import apiClient from "@/services/api/apiClient";
import { getPermission } from "@/app/layout/AppSidebar";
import { getActiveUserList } from "@/services/api/user";
import { universityDropdown } from "@/services/api/university";
import { authMeData } from "@/services/api/auth";
import BulkUserUploadDialog from "@/app/components/new-admin/BulkUserUploadDialog";
import CreditManagementModal from "@/app/components/new-admin/CreditManagementModal";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import { HiOutlinePlus, HiOutlineSearch, HiOutlineUpload, HiChevronUp, HiChevronDown, HiOutlinePencil, HiOutlineFingerPrint, HiOutlineArchive, HiOutlineRefresh } from "react-icons/hi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";


type UserRow = {
  id: number;
  name: string;
  department: string;
  role: string;
  role_id: number;
  status: string;
  published: number;
  available: number;
  assigned_credits: number;
  total: number;
  lastLogin: string;
  is_archived: boolean;
};

const safeValue = (value: any) =>
  value === null || value === undefined || value === "" ? "-" : value;

const EnrolledUsers: React.FC = () => {
  const [openBulkUpload, setOpenBulkUpload] = useState(false);
  const [rows, setRows] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState("id");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [institutions, setInstitutions] = useState<{ id: number; institution_name: string; client_category?: string }[]>([]);
  const [selectedInstitution, setSelectedInstitution] = useState<number | string>("");
  const [currentUserRole, setCurrentUserRole] = useState<number | null>(null);
  const [currentAdminName, setCurrentAdminName] = useState<string>("");
  const [activityTab, setActivityTab] = useState("all");

  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const platformId = searchParams.get("platform_id");
  const platformName = searchParams.get("platform_name");
  const activityParam = searchParams.get("activity");
  const permission = getPermission("User Management");

  /* 🔐 Permission Guard */
  useEffect(() => {
    if (permission && !permission.can_view) {
      router.push("/admin");
    }
  }, [permission, router]);

  /* 🔄 Fetch Users */
  const fetchUsersList = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getActiveUserList({
        search: searchQuery,
        pageNo: page,
        recordsPerPage: rowsPerPage,
        university_id: selectedInstitution ? Number(selectedInstitution) : (platformId ? Number(platformId) : null), // Use selected institution or from URL
        sortBy: orderBy,
        sortOrder: order,
        user_status: activityTab,
        role_ids: [2, 3],
      });

      if (res?.users) {
        setRows(
          res.users.map((user: any) => ({
            id: user.id,
            name: safeValue(user.name),
            department: safeValue(user.department),
            role: safeValue(user.role?.name),
            role_id: user.role_id,
            status: user.is_active ? "Active" : "Inactive",
            published: user.total_debited_courses ?? 0,
            available: user.assigned_credits ?? 0,
            assigned_credits: user.assigned_credits ?? 0,
            total: (user.total_credited_courses ?? 0) + (user.total_debited_courses ?? 0),
            lastLogin: safeValue(user.last_login),
            is_archived: !!user.is_archived,
            modifier: user.modifier,
            updated_at: user.updated_at,
          }))
        );
        setTotalCount(res.total_count || 0);
        setTotalPages(res.total_pages || 1);
      } else {
        setRows([]);
      }
    } catch (err) {
      console.error("Failed to fetch users", err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, page, rowsPerPage, orderBy, order, platformId, selectedInstitution, activityTab]);

  useEffect(() => {
    fetchUsersList();
  }, [fetchUsersList]);

  useEffect(() => {
    const fetchInstitutions = async () => {
      try {
        const res = await universityDropdown();
        if (res) {
          setInstitutions(res);
        }
      } catch (err) {
        console.error("Failed to fetch institutions", err);
      }
    };
    fetchInstitutions();
  }, []);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      const user = JSON.parse(userStr);
      setCurrentUserRole(user.role_id);
      setCurrentAdminName(user.name);
    }
  }, []);

  useEffect(() => {
    if (activityParam && ["active", "inactive", "all"].includes(activityParam)) {
      setActivityTab(activityParam);
    }
  }, [activityParam]);

  const handleImpersonate = async (userId: number, educatorName: string) => {
    const result = await Swal.fire({
      title: "Confirm Impersonation",
      text: `Are you sure you want to impersonate ${educatorName}? You will be logged in as this user.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#465fff",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, Impersonate",
    });

    if (!result.isConfirmed) return;

    try {
      const res = await apiClient.post(`/users/impersonate/${userId}`);
      if (res.data.access_token) {
        // Save current session
        const currentToken = localStorage.getItem("token");
        if (currentToken) {
          localStorage.setItem("admin_token", currentToken);
        }

        // Save impersonation state
        localStorage.setItem("token", res.data.access_token);
        localStorage.setItem("is_impersonated", "true");
        localStorage.setItem("impersonator_name", currentAdminName || "Publisher Admin");

        // Refresh user details and permissions in localStorage before reloading
        await authMeData();

        toast.info(`Switching session to Educator: ${educatorName}`);

        // Refresh and redirect to dashboard
        window.location.href = "/admin";
      }
    } catch (err: any) {
      console.error("Impersonation failed", err);
      toast.error(err.response?.data?.detail || "Failed to impersonate user");
    }
  };
  
  const handleArchive = async (userId: number, userName: string, isArchived: boolean) => {
    const action = isArchived ? "Restore" : "Archive";
    const result = await Swal.fire({
      title: `Confirm ${action}`,
      text: `Are you sure you want to ${action.toLowerCase()} account for ${userName}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: isArchived ? "#10b981" : "#f59e0b",
      cancelButtonColor: "#d33",
      confirmButtonText: `Yes, ${action}`,
    });

    if (!result.isConfirmed) return;

    try {
      await apiClient.put(`/users/archive/${userId}?archived=${!isArchived}`);
      toast.success(`User ${isArchived ? "restored" : "archived"} successfully`);
      fetchUsersList();
    } catch (err: any) {
      console.error(`${action} failed`, err);
      toast.error(err.response?.data?.detail || `Failed to ${action.toLowerCase()} user`);
    }
  };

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
              variant="outline"
              onClick={() => setOpenBulkUpload(true)}
              startIcon={<HiOutlineUpload className="size-5" />}
            >
              Bulk Upload
            </Button>
          )}
          {permission?.can_create && (
            <Button
              className="flex-1 sm:flex-none"
              onClick={() => router.push("/admin/user-registration")}
              startIcon={<HiOutlinePlus className="size-5" />}
            >
              Add User
            </Button>
          )}
        </div>
      </div>

      <ComponentCard
        title={platformName ? `Faculty & Admin List - ${platformName}` : "Faculty & Admin List"}
        desc="View and manage all faculty and administrative accounts."
        backButton={false}
      >
        <div className="p-0">
          <div className="border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 px-6">
            <Tabs
              value={activityTab}
              onChange={(_, newValue) => {
                setActivityTab(newValue);
                setPage(1);
              }}
              sx={{
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  minWidth: 'auto',
                  padding: '12px 16px',
                  color: '#64748b',
                  '&.Mui-selected': {
                    color: '#465fff',
                  },
                },
                '& .MuiTabs-indicator': {
                  backgroundColor: '#465fff',
                  height: 3,
                  borderRadius: '3px 3px 0 0',
                },
              }}
            >
              <Tab label="All Users" value="all" />
              <Tab label="Active Users" value="active" />
              <Tab label="Inactive Users" value="inactive" />
              <Tab label="Archived Users" value="archived" />
            </Tabs>
          </div>
          <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800">
            <div className="relative w-64">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <HiOutlineSearch className="text-gray-400 size-5" />
              </span>
              <input
                placeholder="Search name..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-transparent"
              />
            </div>

            {(currentUserRole === 1 || currentUserRole === 4) && (
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Filter by Institution:</span>
                <select
                  value={selectedInstitution}
                  onChange={(e) => {
                    setSelectedInstitution(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg bg-transparent focus:ring-2 focus:ring-brand-500 outline-none min-w-[200px]"
                >
                  <option value="">All Institutions</option>
                  {institutions.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.institution_name} {inst.client_category === "Trial" && "(Trial)"}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                <tr>
                  {[
                    { label: "Name", key: "name" },
                    { label: "Department", key: "department" },
                    { label: "Role", key: "role" },
                    { label: "Status", key: "user_status" },
                    { label: "Courses", key: "courses", sortable: false },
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
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500 italic">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <div className="size-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
                        <p className="text-gray-500 font-medium italic">Loading users...</p>
                      </div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500 italic">
                      No matching records found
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
                      <td className="px-6 py-4 text-center text-gray-600 dark:text-gray-300">{row.department}</td>
                      <td className="px-6 py-4 text-center">
                        <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400 text-[10px] font-bold uppercase tracking-wider">
                          {row.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase
                          ${row.is_archived ? "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400" :
                            row.status === "Active" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" :
                            "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400"}`}
                        >
                          <span className={`size-1.5 rounded-full mr-1.5
                            ${row.is_archived ? "bg-amber-500" : row.status === "Active" ? "bg-emerald-500" : "bg-gray-500"}`}
                          />
                          {row.is_archived ? "Archived" : row.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center border-b border-gray-100 dark:border-gray-800">
                        <div className="flex flex-row justify-center items-center gap-2">
                          <Tooltip title="Courses Published">
                            <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 whitespace-nowrap text-center">Published: {row.published}</span>
                          </Tooltip>
                          <Tooltip title="Available Credits">
                            <span className="text-[10px] uppercase font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-200 whitespace-nowrap text-center">Available: {row.available}</span>
                          </Tooltip>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center text-gray-500">{row.lastLogin}</td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center gap-2">
                          {permission?.can_edit && (
                            <Tooltip title={row.role_id === 1 ? "Cannot edit Super Admin" : "Edit User"}>
                              <button
                                onClick={() => row.role_id !== 1 && router.push(`/admin/user-registration?editId=${row.id}`)}
                                disabled={row.role_id === 1}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-lg transition-all duration-150
                                    ${row.role_id === 1
                                    ? "text-gray-400 bg-gray-100 border-gray-200 cursor-not-allowed opacity-60 grayscale"
                                    : "text-brand-600 bg-brand-50 hover:bg-brand-100 border border-brand-200"
                                  }`}
                              >
                                <HiOutlinePencil className="size-3.5" />
                                Edit
                              </button>
                            </Tooltip>
                          )}

                          {/* Impersonation Button for Super Admin (1) & Publisher Admin (4) targeting Educators (3) */}
                          {(currentUserRole === 1 || currentUserRole === 4) && row.role_id === 3 && (
                            <Tooltip title="Impersonate Educator">
                              <button
                                onClick={() => handleImpersonate(row.id, row.name)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-cyan-200 bg-cyan-50 text-cyan-700 hover:bg-cyan-100 rounded-lg transition-all shadow-sm active:scale-95"
                              >
                                <HiOutlineFingerPrint className="size-4" />
                                Impersonate
                              </button>
                            </Tooltip>
                          )}

                          {/* Credit Management Button */}
                          {permission?.can_edit && (
                            <Tooltip title="Manage Credits">
                              <button
                                onClick={() => {
                                  setSelectedUser(row);
                                  setIsCreditModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition-all shadow-sm active:scale-95"
                              >
                                <HiOutlinePlus className="size-4" />
                                Manage Credits
                              </button>
                            </Tooltip>
                          )}

                          {/* Archive/Restore Button */}
                          {permission?.can_edit && row.role_id !== 1 && (
                            <Tooltip title={row.is_archived ? "Restore User" : "Archive User"}>
                              <button
                                onClick={() => handleArchive(row.id, row.name, row.is_archived)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-lg transition-all duration-150
                                    ${row.is_archived
                                    ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border-emerald-200"
                                    : "text-amber-600 bg-amber-50 hover:bg-amber-100 border-amber-200"
                                  }`}
                              >
                                {row.is_archived ? <HiOutlineRefresh className="size-3.5" /> : <HiOutlineArchive className="size-3.5" />}
                                {row.is_archived ? "Restore" : "Archive"}
                              </button>
                            </Tooltip>
                          )}
                        </div>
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
                Showing <span className="font-bold text-gray-900 dark:text-white">{rows.length}</span> of <span className="font-bold text-gray-900 dark:text-white">{totalCount}</span> results
              </p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Rows:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(parseInt(e.target.value, 10));
                    setPage(1);
                  }}
                  className="bg-transparent border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 text-sm rounded-lg focus:ring-brand-500 focus:border-brand-500 p-1 px-2 outline-none"
                >
                  {[5, 10, 25].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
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
                {[...Array(totalPages)].map((_, i) => {
                  const p = i + 1;
                  if (totalPages > 5 && (p > page + 2 || p < page - 2) && p !== 1 && p !== totalPages) {
                    if (p === page + 3 || p === page - 3) return <span key={p} className="text-gray-400">...</span>;
                    return null;
                  }
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`size-8 rounded-lg text-xs font-bold transition-all ${page === p ? "bg-brand-500 text-white shadow-lg shadow-brand/20" : "text-gray-500 hover:bg-white dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"}`}
                    >
                      {p}
                    </button>
                  );
                })}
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


      {/* BULK UPLOAD */}
      <BulkUserUploadDialog
        open={openBulkUpload}
        onClose={() => setOpenBulkUpload(false)}
        onSuccess={fetchUsersList}
      />

      {/* CREDIT MANAGEMENT */}
      {selectedUser && (
        <CreditManagementModal
          open={isCreditModalOpen}
          onClose={() => {
            setIsCreditModalOpen(false);
            setSelectedUser(null);
          }}
          user={selectedUser}
          onSuccess={fetchUsersList}
        />
      )}
    </div>
  );
};

export default EnrolledUsers;