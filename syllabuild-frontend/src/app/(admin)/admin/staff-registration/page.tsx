"use client";

import {
  TextField,
  MenuItem,
  CircularProgress,
  Typography,
  InputAdornment,
  IconButton,
  Grid,
  Avatar,
  Divider,
  Stack,
} from "@mui/material";

import {
  HiOutlineUser,
  HiOutlineBriefcase,
  HiOutlineOfficeBuilding,
  HiOutlineMail,
  HiOutlineShieldCheck,
  HiOutlineLockClosed,
  HiOutlineUsers,
  HiOutlineChartBar,
  HiOutlineBookOpen,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineAcademicCap,
  HiOutlineUserGroup,
  HiOutlineClipboardList,
  HiOutlineDocumentReport,
  HiOutlineRefresh,
} from "react-icons/hi";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import apiClient from "@/services/api/apiClient";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

type FormState = {
  fullName: string;
  email: string;
  phone_number: string;
  password?: string;
  confirmPassword?: string;
};

type Section = {
  key: string;
  label: string;
  icon?: React.ReactNode;
  description?: string;
};

const permissionConfig: Section[] = [
  {
    key: "institutionManagement",
    label: "Institutions Management",
    icon: <HiOutlineOfficeBuilding className="size-5" />,
    description: "Manage institution records",
  },
  {
    key: "courseManagement",
    label: "Courses Management",
    icon: <HiOutlineAcademicCap className="size-5" />,
    description: "Manage system courses",
  },
  {
    key: "userManagement",
    label: "User Management",
    icon: <HiOutlineUserGroup className="size-5" />,
    description: "Manage platform users",
  },
  {
    key: "staffManagement",
    label: "Publisher Management",
    icon: <HiOutlineShieldCheck className="size-5" />,
    description: "Manage publisher accounts",
  },
  {
    key: "activityLogs",
    label: "Activity Logs",
    icon: <HiOutlineClipboardList className="size-5" />,
    description: "View system audit logs",
  },
  {
    key: "reportsAnalytics",
    label: "Reports & Analytics",
    icon: <HiOutlineDocumentReport className="size-5" />,
    description: "Explore system analytics",
  },
  {
    key: "reboot",
    label: "Reboot",
    icon: <HiOutlineRefresh className="size-5" />,
    description: "System maintenance controls",
  },
];

const ACTIONS = ["Create", "Edit", "View", "Delete"] as const;

// Checkbox component
const Checkbox = ({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) => (
  <button
    type="button"
    onClick={onChange}
    className={`w-9 h-9 flex items-center justify-center rounded-lg border transition-all duration-200
    ${
      checked
        ? "bg-cyan-50 border-cyan-500 shadow-sm text-cyan-600"
        : "bg-white border-gray-300 hover:border-cyan-400"
    }`}
  >
    <div
      className={`w-4 h-4 rounded-sm transition-all duration-200 ${
        checked ? "bg-cyan-600 scale-100" : "scale-0"
      }`}
    />
  </button>
);

export default function StaffRegistrationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("editId");
  const isEditing = !!editId;

  const [form, setForm] = useState<FormState>({
    fullName: "",
    email: "",
    phone_number: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  // Permissions state: { [sectionKey]: [create, edit, view, delete] }
  const [permissions, setPermissions] = useState<Record<string, boolean[]>>(
    permissionConfig.reduce((acc: any, item) => {
      acc[item.key] = [false, false, false, false];
      return acc;
    }, {}),
  );

  useEffect(() => {
    const fetchUser = async () => {
      if (!isEditing) return;
      try {
        setLoading(true);
        const res = await apiClient.get(`/users/view/${editId}`);
        const userData = res.data.user;

        if (userData.role_id !== 4) {
          toast.error("You are editing a non-publisher user. Redirecting...");
          router.push("/admin/enrolled-users");
          return;
        }

        setForm({
          fullName: userData.name || "",
          email: userData.email || "",
          password: "",
          confirmPassword: "",
          phone_number: userData.phone_number || "",
        });

        if (userData.user_permissions) {
          const up = userData.user_permissions;
          setPermissions({
            institutionManagement: [
              !!up.institution_mgmt_create,
              !!up.institution_mgmt_edit,
              !!up.institution_mgmt_view,
              !!up.institution_mgmt_delete,
            ],
            courseManagement: [
              !!up.course_mgmt_create,
              !!up.course_mgmt_edit,
              !!up.course_mgmt_view,
              !!up.course_mgmt_delete,
            ],
            userManagement: [
              !!up.user_mgmt_create,
              !!up.user_mgmt_edit,
              !!up.user_mgmt_view,
              !!up.user_mgmt_delete,
            ],
            staffManagement: [
              !!up.staff_mgmt_create,
              !!up.staff_mgmt_edit,
              !!up.staff_mgmt_view,
              !!up.staff_mgmt_delete,
            ],
            activityLogs: [
              !!up.activity_logs_create,
              !!up.activity_logs_edit,
              !!up.activity_logs_view,
              !!up.activity_logs_delete,
            ],
            reportsAnalytics: [
              !!up.reports_analytics_create,
              !!up.reports_analytics_edit,
              !!up.reports_analytics_view,
              !!up.reports_analytics_delete,
            ],
            reboot: [
              !!up.reboot_create,
              !!up.reboot_edit,
              !!up.reboot_view,
              !!up.reboot_delete,
            ],
          });
        }
      } catch (err) {
        console.error("Failed to fetch publisher record", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [editId, isEditing, router]);

  const togglePermission = (sectionKey: string, actionIndex: number) => {
    setPermissions((prev) => {
      const current = prev[sectionKey] || [false, false, false, false];
      const updated = [...current];
      updated[actionIndex] = !updated[actionIndex];
      // Grant View if granting others
      if (actionIndex !== 2 && updated[actionIndex]) updated[2] = true;
      return { ...prev, [sectionKey]: updated };
    });
  };

  const toggleAll = () => {
    const allChecked = permissionConfig.every((s) =>
      permissions[s.key]?.every(Boolean),
    );
    const newState = allChecked
      ? [false, false, false, false]
      : [true, true, true, true];
    const updated: Record<string, boolean[]> = {};
    permissionConfig.forEach((s) => {
      updated[s.key] = [...newState];
    });
    setPermissions(updated);
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!form.fullName.trim()) newErrors.fullName = "Name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      newErrors.email = "Invalid email";
    
    if (!isEditing) {
      if (!form.password) {
        newErrors.password = "Password is required";
      } else if (form.password.length < 6) {
        newErrors.password = "Password must be at least 6 characters";
      }
      
      if (form.password !== form.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    } else if (form.password) {
      // If editing and password is provided, validate it
      if (form.password.length < 6) {
        newErrors.password = "Password must be at least 6 characters";
      }
      if (form.password !== form.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    const result = await Swal.fire({
      title: isEditing ? "Update Publisher?" : "Add Publisher Admin?",
      text: `Are you sure you want to ${isEditing ? "update" : "add"} this publisher account?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#465fff",
      cancelButtonColor: "#d33",
      confirmButtonText: isEditing ? "Yes, Update" : "Yes, Add",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      const payload: any = {
        name: form.fullName.trim(),
        email: form.email.trim(),
        phone_number: form.phone_number.trim(),
        role_id: 4, // 🎯 Forced role as Publisher Admin
        is_active: true,
        permissions,
      };

      if (form.password) {
        payload.password = form.password;
      }

      if (!isEditing) {
        await apiClient.post("/users/create", payload);
        toast.success(
          "Publisher admin added. Login credentials sent via email.",
        );
      } else {
        await apiClient.put(`/users/update/${editId}`, payload);
        toast.success("Publisher record updated");
      }
      router.push("/admin/staff-list");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Operation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <ComponentCard
        title={
          isEditing ? "Edit Publisher Account" : "Register New Publisher Admin"
        }
        desc="Create a publisher administrative account with customized section permissions."
      >
        <div className="p-4 space-y-8">
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField
                label="Full Name"
                fullWidth
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                error={!!errors.fullName}
                helperText={errors.fullName}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                label="Email Address"
                fullWidth
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={!!errors.email}
                helperText={errors.email}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                label="Phone Number"
                fullWidth
                value={form.phone_number}
                onChange={(e) =>
                  setForm({ ...form, phone_number: e.target.value })
                }
              />
            </Grid>

            {/* Password Fields */}
            <Grid item xs={12} md={6}>
              <TextField
                label="Password"
                type={showPassword ? "text" : "password"}
                fullWidth
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                error={!!errors.password}
                helperText={errors.password}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                label="Confirm Password"
                type={showPassword ? "text" : "password"}
                fullWidth
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                error={!!errors.confirmPassword}
                helperText={errors.confirmPassword}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
          </Grid>

          <Divider />

          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <HiOutlineShieldCheck className="size-6 text-cyan-600" />
                <Typography variant="h6" fontWeight="bold">
                  Permission Matrix
                </Typography>
              </div>
              <Button
                variant="outline"
                className="mt-2"
                size="sm"
                onClick={toggleAll}
              >
                Toggle All Sections
              </Button>
            </div>

            <div className="border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="grid grid-cols-[1fr_repeat(4,100px)] bg-gray-50 dark:bg-gray-900 border-b p-4 text-sm font-bold text-gray-500 uppercase tracking-widest text-center">
                <div className="text-left font-bold">Category</div>
                {ACTIONS.map((a) => (
                  <div key={a}>{a}</div>
                ))}
              </div>
              {permissionConfig.map((section) => (
                <div
                  key={section.key}
                  className="grid grid-cols-[1fr_repeat(4,100px)] items-center border-b last:border-0 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                      {section.icon}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-gray-900 dark:text-white">
                        {section.label}
                      </p>
                      <p className="text-xs text-gray-400">
                        {section.description}
                      </p>
                    </div>
                  </div>
                  {ACTIONS.map((_, i) => (
                    <div key={i} className="flex justify-center">
                      <Checkbox
                        checked={!!permissions[section.key]?.[i]}
                        onChange={() => togglePermission(section.key, i)}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-4 mt-8">
            <Button variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading}
              className="min-w-[180px]"
            >
              {loading
                ? "Processing..."
                : isEditing
                  ? "Update Publisher"
                  : "Add Publisher Admin"}
            </Button>
          </div>
        </div>
      </ComponentCard>
    </div>
  );
}
