"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { getRoleList } from "@/services/api/role";


import { getPermission } from "@/app/layout/AppSidebar";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import { HiOutlinePlus, HiOutlinePencil, HiChevronUp, HiChevronDown } from "react-icons/hi";


type Role = {
  id: number;
  name: string;
  createdAt: string;
};

export default function RoleListPage() {
  const router = useRouter();

  /* ======================
     Permission (STABLE)
  ======================= */
  const permission = useMemo(
    () => getPermission("Role Management"),
    []
  );

  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [sortField, setSortField] = useState<keyof Role>("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  /* ======================
     Permission Guard
  ======================= */
  useEffect(() => {
    if (!permission?.can_view) {
      router.push("/admin");
      return;
    }
    fetchRoles();
  }, []); // ✅ EMPTY dependency

  /* ======================
     API
  ======================= */
  const fetchRoles = async () => {
    try {
      setLoading(true);
      const response = await getRoleList();
      setRoles(response?.role || []);
    } catch (error) {
      console.error("Error fetching roles:", error);
    } finally {
      setLoading(false);
    }
  };

  /* ======================
     Sorting
  ======================= */
  const sortedRoles = useMemo(() => {
    return [...roles].sort((a, b) => {
      const aVal = a[sortField].toString().toLowerCase();
      const bVal = b[sortField].toString().toLowerCase();

      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
  }, [roles, sortField, sortOrder]);

  const toggleSort = (field: keyof Role) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const handleEdit = (id: number) => {
    router.push(`/admin/role-section/?role_id=${id}`);
  };

  if (!permission?.can_view) return null;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <p className="text-gray-500 dark:text-gray-400">Define and manage system roles and granular permissions.</p>
        {permission?.can_create && (
          <Button
            onClick={() => router.push("/admin/role-section")}
            startIcon={<HiOutlinePlus className="size-5" />}
          >
            Create Role
          </Button>
        )}
      </div>

      <ComponentCard
        title="Role Management"
      >
        <div className="p-0 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-800">
              <tr>
                <th
                  onClick={() => toggleSort("id")}
                  className="px-6 py-4 text-left font-semibold cursor-pointer text-gray-700 dark:text-gray-300"
                >
                  <div className="flex items-center gap-1">
                    ID {sortField === "id" && (sortOrder === "asc" ? <HiChevronUp /> : <HiChevronDown />)}
                  </div>
                </th>
                <th
                  onClick={() => toggleSort("name")}
                  className="px-6 py-4 text-left font-semibold cursor-pointer text-gray-700 dark:text-gray-300"
                >
                  <div className="flex items-center gap-1">
                    Role Name{" "}
                    {sortField === "name" && (sortOrder === "asc" ? <HiChevronUp /> : <HiChevronDown />)}
                  </div>
                </th>
                <th className="px-6 py-4 text-center font-semibold text-gray-700 dark:text-gray-300">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading && (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-gray-500">
                    Loading roles...
                  </td>
                </tr>
              )}

              {!loading && sortedRoles.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-gray-500 italic">
                    No roles found
                  </td>
                </tr>
              )}

              {!loading &&
                sortedRoles.map((role) => (
                  <tr
                    key={role.id}
                    className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition"
                  >
                    <td className="px-6 py-4 text-gray-500">#{role.id}</td>
                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                      {role.name}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {permission?.can_edit && (
                        <div className="flex justify-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(role.id)}
                            startIcon={<HiOutlinePencil className="size-4" />}
                          >
                            Edit
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </ComponentCard>
    </div>
  );
}