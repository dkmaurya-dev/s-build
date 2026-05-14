"use client";

import { authMeData } from "@/services/api/auth";
import { rolesWithPermission, updateRole } from "@/services/api/role";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { getPermission } from "@/app/layout/AppSidebar";
import { Skeleton, TextField } from "@mui/material";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import { HiOutlineSave, HiOutlineArrowLeft } from "react-icons/hi";


// ✅ Updated Type Definitions
type PermissionFields = {
  id?: number;
  can_create: boolean;
  can_edit: boolean;
  can_view: boolean;
  can_delete: boolean;
};

type SectionWithPermissions = {
  id: number;
  name: string;
  permissions: PermissionFields[];
};

function RoleManagementPage() {
  const getRoleId = useSearchParams().get("role_id");
  const [roleName, setRoleName] = useState("");
  const [sections, setSections] = useState<SectionWithPermissions[]>([]);
  const router = useRouter();
  const permission = getPermission("Role Management");

  // ✅ Handle Checkbox Change (Nested)
  const handleCheckboxChange = (
    sectionIndex: number,
    permIndex: number,
    field: keyof PermissionFields
  ) => {
    setSections((prev) =>
      prev.map((section, sIdx) => {
        if (sIdx !== sectionIndex) return section;

        const updatedPermissions = [...section.permissions];
        // If no permission exists, create a blank one
        if (updatedPermissions.length === 0) {
          updatedPermissions.push({
            can_create: false,
            can_edit: false,
            can_view: false,
            can_delete: false,
          });
        }

        updatedPermissions[permIndex] = {
          ...updatedPermissions[permIndex],
          [field]: !updatedPermissions[permIndex][field],
        };

        return { ...section, permissions: updatedPermissions };
      })
    );
  };

  // ✅ Handle Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!roleName.trim()) {
      toast.error("Role name cannot be empty!");
      return;
    }

    // Prepare payload
    const payload = sections.flatMap((section) =>
      section.permissions.map((perm) => ({
        section_id: section.id,
        ...perm,
      }))
    );

    try {
      if (getRoleId) {
        const response = await updateRole(+getRoleId, payload);
        console.log("Update Response:", response);
        await authMeData();
        toast.success("Role updated successfully!");
      }
      router.push("/admin/roles");
    } catch (error) {
      console.error("Error updating role:", error);
      toast.error("Failed to update role.");
    }
  };

  // ✅ Fetch Role and Permissions
  useEffect(() => {
    if (getRoleId) {
      rolesWithPermission(+getRoleId)
        .then((response) => {
          setRoleName(response.role.name);
          setSections(response.sections || []);
        })
        .catch((err) => console.error("Error fetching role permissions:", err));
    }
  }, [getRoleId]);

  // ✅ Render
  return (
    <div className="p-0">
      <ComponentCard
        title="Role Management"
        desc={`Configure permissions for ${roleName || "the selected role"}`}
      >
        <form onSubmit={handleSubmit} className="p-2 space-y-8">
          {/* Role Name Input */}
          <div className="max-w-md">
            <TextField
              label="Role Name"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Enter role name"
              fullWidth
              disabled
              variant="outlined"
            />
          </div>

          {/* Permissions Table */}
          <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-gray-700 dark:text-gray-300">
                    Section
                  </th>
                  {["Create", "Edit", "View", "Delete"].map((action) => (
                    <th
                      key={action}
                      className="px-6 py-4 text-center font-semibold text-gray-700 dark:text-gray-300"
                    >
                      {action}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {sections.length > 0 ? (
                  sections.map((section, sectionIdx) => (
                    <tr
                      key={section.id}
                      className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition"
                    >
                      <td className="px-6 py-4 font-medium text-gray-800 dark:text-gray-200">
                        {section.name}
                      </td>
                      {(["can_create", "can_edit", "can_view", "can_delete"] as const).map(
                        (field) => {
                          const perm = section.permissions[0] || {
                            can_create: false,
                            can_edit: false,
                            can_view: false,
                            can_delete: false,
                          };
                          return (
                            <td key={field} className="px-6 py-4 text-center">
                              <input
                                type="checkbox"
                                checked={!!perm[field]}
                                onChange={() =>
                                  handleCheckboxChange(sectionIdx, 0, field)
                                }
                                className="h-4 w-4 text-brand-600 border-gray-300 rounded cursor-pointer ring-offset-white focus:ring-2 focus:ring-brand-500"
                                disabled={roleName === "admin"}
                              />
                            </td>
                          );
                        }
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-10 text-gray-500 italic"
                    >
                      No permissions found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-100 dark:border-gray-800">
            <Button variant="outline" onClick={() => router.push("/admin/roles")} startIcon={<HiOutlineArrowLeft />}>
              Back to Roles
            </Button>
            {(permission?.can_create || permission?.can_edit) && (
              <Button
                type="submit"
                startIcon={<HiOutlineSave />}
                className="min-w-[120px]"
              >
                Save Changes
              </Button>
            )}
          </div>
        </form>
      </ComponentCard>
    </div>
  );

}

export default function RoleManagementPageSuspense() {
  return (
    <Suspense
      fallback={<Skeleton variant="rectangular" width={800} height={400} />}
    >
      < RoleManagementPage />
    </Suspense>
  );
}