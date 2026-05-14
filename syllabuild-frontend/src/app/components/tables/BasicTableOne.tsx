'use client';

import { getActiveUserList } from "@/services/api/user";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { IoIosAddCircle } from "react-icons/io";
import apiClient from "@/services/api/apiClient";
// import Swal from "sweetalert2";
import ProgressBar from "./progressBar";
import { getPermission } from "@/app/layout/AppSidebar";
import UploadExcelModal from "./uploadExcelModal";
import { ModalWithInput } from "./courseModal";
import { Tooltip, Chip as MuiChip } from "@mui/material";
// import { FaToggleOff } from "react-icons/fa6";

// import { getRoles } from "@/services/api/role"; // ✅ You should have an API for fetching roles

interface User {
  id: number;
  name: string;
  email: string;
  role: Role | null;
  university: University | null;
  university_id: number | null;
  department: string;
  is_active: boolean;
  last_login: string | null;
  total_credited_courses: number;
  total_debited_courses: number;
  modifier: UserMinimal | null;
  updated_at: string;
}

interface UserMinimal {
  id: number;
  name: string;
  email: string;
}

interface Role {
  id: number;
  name: string;
}

interface University {
  id: number;
  name: string;
}

export default function UsersTable() {
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [orderBy, setOrderBy] = useState<string>("name");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [data, setData] = useState<User[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [roleId, setRoleId] = useState<number | null>(null); // ✅ New
  const [userStatus, setUserStatus] = useState<string>(""); // ✅ New
  const [roles, setRoles] = useState<Role[]>([]); // ✅ New for dropdown

  const router = useRouter();
  const searchParams = useSearchParams();
  const status = searchParams.get("status") || "active";
  const platformId = searchParams.get("platform_id") || null;
  const platformName = searchParams.get("platform_name");

  const permission = getPermission("Customers");

  // ✅ Fetch roles for dropdown
  useEffect(() => {
    const fetchRolesByApi = async () => {
      try {
        const res = await apiClient.get("/role/roles-list");
        if (res.data?.role) {
          setRoles(res.data.role);
        } else {
          // Fallback to corrected hardcoded roles
          setRoles([
            { id: 1, name: "Super Admin" },
            { id: 2, name: "School Admin" },
            { id: 3, name: "Teacher" },
          ]);
        }
      } catch (err) {
        console.error("Failed to fetch roles:", err);
        setRoles([
          { id: 1, name: "Super Admin" },
          { id: 2, name: "School Admin" },
          { id: 3, name: "Teacher" },
        ]);
      }
    };
    fetchRolesByApi();
  }, []);

  // ✅ Fetch users
  const getActiveUsersList = useCallback(async () => {
    try {
      if (platformId) {
        setLoading(true);
        const res = await getActiveUserList({
          search: searchQuery,
          pageNo: page,
          recordsPerPage: rowsPerPage,
          sortBy: orderBy,
          sortOrder: order,
          status: status,
          platform_id: +platformId,
          role_id: roleId,
          user_status: userStatus,
        });

        if (res?.users) {
          setData(res.users);
          setTotalCount(res.total_count);
        } else {
          setData([]);
          setTotalCount(0);
        }
      }
    } catch (err: unknown) {
      console.error("Failed to fetch users:", err);
      setData([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }

  }, [page, rowsPerPage, searchQuery, orderBy, order, status, roleId, userStatus, open, platformId]);

  useEffect(() => {
    getActiveUsersList();
  }, [getActiveUsersList]);

  const handleSort = (column: string) => {
    const isAsc = orderBy === column && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(column);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(1);
  };
  // async function handleChangeStatus(id: number, status: string) {
  //   try {
  //     const res = await userStatusChange(id, status);
  //      if(res.data.status_code==200){
  //       getActiveUsersList();

  //     }
  //   } catch (error) {
  //     console.log(error);
  //   }
  // }
  return (
    <div className="p-6">
      <div className="bg-white shadow-lg rounded-2xl overflow-hidden border border-gray-200">

        <div className="flex items-center justify-start px-6 pt-4">
          <button
            type="button"
            onClick={() => router.push(`/admin/university`)}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
        </div>


        {/* 🔹 Toolbar with Filters */}
        <div className="flex flex-col sm:flex-row justify-between items-center px-6 py-4 border-b bg-gray-50 gap-3">
          <h2 className="text-xl font-bold text-gray-800">
            👥 {platformName ? platformName : "Users List"}
          </h2>

          <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
            {/* Role Filter */}
            <select
              value={roleId || ""}
              onChange={(e) => setRoleId(e.target.value ? Number(e.target.value) : null)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={userStatus}
              onChange={(e) => setUserStatus(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            {/* Search */}
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-44 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        {/* 🔹 Table */}
        <div className="overflow-x-auto overflow-y-auto max-h-[600px]">
          <table className="min-w-full border-collapse text-sm">
            {/* ===== Table Header ===== */}
            <thead className="bg-gray-100 sticky top-0 shadow-sm">
              <tr>
                {
                  [
                    { label: "Name", key: "name" },
                    { label: "Email", key: "email" },
                    { label: "Department", key: "department" },
                    { label: "Credits", key: "used_courses" },
                    { label: "Role", key: "role" },
                    { label: "Last Login", key: "last_login" },
                    { label: "Last Modified", key: "modifier", sortable: false },
                    { label: "Action", key: "action" },
                  ]
                    .map((col) => {
                      const isSortable = !["action", "used_courses"].includes(col.key);
                      return (
                        <th
                          key={col.key}
                          className={`p-3 border text-left font-semibold text-gray-700 ${isSortable ? "hover:bg-gray-200 cursor-pointer" : ""
                            }`}
                          onClick={() => isSortable && handleSort(col.key)}
                        >
                          <div className="flex items-center justify-between">
                            {col.label}
                            {orderBy === col.key && isSortable && (
                              <span className="text-xs">{order === "asc" ? "▲" : "▼"}</span>
                            )}
                          </div>
                        </th>
                      );
                    })}
              </tr>
            </thead>

            {/* ===== Table Body ===== */}
            <tbody>
              {data.length > 0 ? (
                data.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="p-3 border">
                      <Link
                        href={`/admin/user-detail/${row.id}`}
                        className="text-blue-600 hover:text-blue-800 hover:underline font-bold transition-all decoration-2 underline-offset-4"
                      >
                        {row.name}
                      </Link>
                    </td>
                    <td className="p-3 border">{row.email}</td>
                    <td className="p-3 border text-center">{row.department || "N/A"}</td>
                    <td className="p-3 border text-center">
                      <div className="flex flex-col gap-1 items-center">
                        <Tooltip title="Total Credits">
                          <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 w-16 text-center">Tot: {row.total_credited_courses || 0}</span>
                        </Tooltip>
                        <Tooltip title="Credits Used">
                          <span className="text-[10px] uppercase font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-200 w-16 text-center">Used: {row.total_debited_courses || 0}</span>
                        </Tooltip>
                      </div>
                    </td>
                    <td className="p-3 border text-center">
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                        {row.role?.name}
                      </span>
                    </td>
                    <td className="p-3 border text-center text-gray-500">{row.last_login || "Never"}</td>
                    <td className="p-3 border">
                      {row.modifier ? (
                        <Tooltip
                          title={
                            <div className="p-1 space-y-1">
                              <p className="font-bold border-b border-white/20 pb-1 mb-1">Modifier Details</p>
                              <p><span className="opacity-70">Name:</span> {row.modifier.name}</p>
                              <p><span className="opacity-70">Email:</span> {row.modifier.email}</p>
                              <p><span className="opacity-70">Date:</span> {new Date(row.updated_at).toLocaleString()}</p>
                            </div>
                          }
                        >
                          <div className="flex flex-col gap-1 cursor-help">
                            <span className="text-xs font-bold text-gray-900 dark:text-white truncate max-w-[120px]">
                              {row.modifier.name}
                            </span>
                            <span className="text-[10px] text-gray-400 italic">
                              {new Date(row.updated_at).toLocaleDateString()}
                            </span>
                          </div>
                        </Tooltip>
                      ) : (
                        <span className="text-xs text-gray-400 italic">No modifications</span>
                      )}
                    </td>

                    {/* Usages of Modules or N/A */}


                    {/* <td className="p-3 border">
              {row.activation_date
                ? new Date(row.activation_date).toLocaleDateString("en-GB")
                : "N/A"}
            </td> */}

                    {/* Actions */}
                    <td className="p-3 flex items-center justify-center text-xl border">
                      {/* <FaToggleOff
                className={`m-2 cursor-pointer ${
                  row.is_active ? "text-green-600" : "text-red-600"
                }`}
                onClick={() =>
                  handleChangeStatus(row.id, row.is_active ? "inactive" : "active")
                }
              /> */}

                      {permission?.can_create &&
                        platformId &&
                        row.role?.id === 3 && (
                          <IoIosAddCircle
                            className="m-2 cursor-pointer text-blue-600"
                            onClick={() => {
                              setUserId(row.id);
                              setOpen(true);
                            }}
                          />
                        )}
                    </td>
                  </tr>
                ))
              ) : loading ? (
                <tr>
                  <td colSpan={8} className="text-center p-12">
                    <div className="flex flex-col items-center gap-2">
                      <div className="size-8 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
                      <p className="text-gray-500 italic">Fetching users...</p>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr>
                  <td colSpan={8} className="text-center text-gray-500 p-6 italic">
                    No records found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>


        {/* Pagination */}
        <div className="flex flex-col sm:flex-row justify-between items-center px-6 py-4 border-t bg-gray-50 gap-3">
          <div className="flex items-center gap-2 text-sm">
            <span>Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(parseInt(e.target.value));
                setPage(1);
              }}
              className="border rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {[5, 10, 25].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1 border rounded-lg disabled:opacity-50 hover:bg-gray-100"
            >
              Prev
            </button>
            <span>
              Page {page} of {Math.ceil(totalCount / rowsPerPage) || 1} ({totalCount} records)
            </span>
            <button
              disabled={page >= Math.ceil(totalCount / rowsPerPage)}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1 border rounded-lg disabled:opacity-50 hover:bg-gray-100"
            >
              Next
            </button>
          </div>
        </div>

        <UploadExcelModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        <ModalWithInput
          isOpen={open}
          title="Add Number Of Courses"
          label="Number Of Courses"
          placeholder="e.g. 10"
          initialValue=""
          submitLabel="Save"
          userId={userId || 0}
          platform_id={platformId ? +platformId : 0}
          onClose={() => setOpen(false)}
          onSubmit={() => setOpen(true)}
        />
      </div>
    </div>
  );
}
