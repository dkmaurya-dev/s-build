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
  HiOutlineCreditCard,
  HiOutlineArrowLeft,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineAcademicCap,
  HiOutlineLockClosed,
  HiOutlineUsers,
  HiOutlineChartBar,
  HiOutlineBookOpen,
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
  university_id: number | "";
  designation: string;
  department: string;
  email: string;
  phone_number: string;
  role: string;
  credits: number;
  isSchoolAdmin: boolean;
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
  // {
  //   key: "staffManagement",
  //   label: "Staff Management",
  //   icon: <HiOutlineShieldCheck className="size-5" />,
  //   description: "Manage staff accounts",
  // },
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
type Action = (typeof ACTIONS)[number];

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
        ? "bg-brand-50 border-brand-500 shadow-sm"
        : "bg-white border-gray-300 hover:border-brand-400"
    }`}
  >
    <div
      className={`w-4 h-4 rounded-sm transition-all duration-200 ${
        checked ? "bg-brand-600 scale-100" : "scale-0"
      }`}
    />
  </button>
);

export default function CreateUserPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("editId");
  const isEditing = !!editId;

  const [form, setForm] = useState<FormState>({
    fullName: "",
    university_id: "",
    designation: "",
    department: "",
    email: "",
    phone_number: "",
    role: "Instructor",
    credits: 0,
    isSchoolAdmin: false,
    password: "",
    confirmPassword: "",
  });

  const [universities, setUniversities] = useState<any[]>([]);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState<number | null>(null);
  const [userUniversityId, setUserUniversityId] = useState<number | null>(null);

  // Permissions state: { [sectionKey]: [create, edit, view, delete] }
  const [permissions, setPermissions] = useState<Record<string, boolean[]>>(
    permissionConfig.reduce((acc: any, item) => {
      acc[item.key] = [false, false, false, false];
      return acc;
    }, {}),
  );

  const roleMap: Record<string, number> = {
    Instructor: 3,
    "School Admin": 2,
  };

  /* ---------------- FETCH DATA ---------------- */

  useEffect(() => {
    const fetchUniversities = async () => {
      try {
        const res = await apiClient.get("/universities/dropdown");
        setUniversities(res.data);
      } catch (err) {
        console.error("Failed to fetch universities", err);
      }
    };

    const storedUser =
      typeof window !== "undefined" ? localStorage.getItem("user") : null;
    if (storedUser && storedUser !== "undefined") {
      try {
        const user = JSON.parse(storedUser);
        setUserRole(user.role_id);
        setUserUniversityId(user.university_id);
        // If not global admin, auto-set university_id in form
        if (
          ![1, 4].includes(user.role_id) &&
          user.university_id &&
          !isEditing
        ) {
          setForm((prev) => ({ ...prev, university_id: user.university_id }));
        }
      } catch (e) {
        console.error("Failed to parse user", e);
      }
    }

    fetchUniversities();
  }, [isEditing]);

  /* ---------------- FETCH USER IF EDITING ---------------- */
  useEffect(() => {
    const fetchUser = async () => {
      if (!isEditing) return;
      try {
        setLoading(true);
        const res = await apiClient.get(`/users/view/${editId}`);
        const userData = res.data.user;

        if (userData.role_id === 4) {
          toast.error(
            "Publisher Administrators must be managed through the Publisher Management section.",
          );
          router.push("/admin/staff-list");
          return;
        }

        const roleIdToName: Record<number, string> = {
          3: "Instructor",
          2: "School Admin",
        };

        setForm({
          fullName: userData.name || "",
          university_id:
            userData.university?.id || userData.university_id || "",
          designation: userData.designation || "",
          department: userData.department || "",
          email: userData.email || "",
          password: "",
          phone_number: userData.phone_number || "",
          role: roleIdToName[userData.role_id] || "Instructor",
          credits: userData.assigned_credits || 0,
          isSchoolAdmin: !!userData.is_school_admin,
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
            // staffManagement: [
            //   !!up.staff_mgmt_create,
            //   !!up.staff_mgmt_edit,
            //   !!up.staff_mgmt_view,
            //   !!up.staff_mgmt_delete,
            // ],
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
        console.error("Failed to fetch user Details", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [editId, isEditing]);

  /* ---------------- PERMISSION HELPERS ---------------- */

  const togglePermission = (sectionKey: string, actionIndex: number) => {
    setPermissions((prev) => {
      const current = prev[sectionKey] || [false, false, false, false];
      const updated = [...current];
      updated[actionIndex] = !updated[actionIndex];

      // If granting Create(0), Edit(1), or Delete(3), automatically grant View(2)
      if (actionIndex !== 2 && updated[actionIndex]) {
        updated[2] = true;
      }

      return { ...prev, [sectionKey]: updated };
    });
  };

  const toggleRow = (sectionKey: string) => {
    const current = permissions[sectionKey] || [false, false, false, false];
    const allChecked = current.every(Boolean);
    const newState = allChecked
      ? [false, false, false, false]
      : [true, true, true, true];
    setPermissions((prev) => ({ ...prev, [sectionKey]: newState }));
  };

  const toggleColumn = (actionIndex: number) => {
    const allChecked = permissionConfig.every(
      (s) => permissions[s.key]?.[actionIndex],
    );
    setPermissions((prev) => {
      const updated = { ...prev };
      permissionConfig.forEach((s) => {
        const current = [...(updated[s.key] || [false, false, false, false])];
        current[actionIndex] = !allChecked;
        // ensure View is on if non-View is on
        if (actionIndex !== 2 && !allChecked) {
          current[2] = true;
        }
        updated[s.key] = current;
      });
      return updated;
    });
  };

  const toggleAll = () => {
    const allChecked = permissionConfig.every((s) =>
      permissions[s.key]?.every(Boolean),
    );
    const newState = allChecked
      ? [false, false, false, false]
      : [true, true, true, true];

    setPermissions(() => {
      const updated: Record<string, boolean[]> = {};
      permissionConfig.forEach((s) => {
        updated[s.key] = [...newState];
      });
      return updated;
    });
  };

  /* ---------------- VALIDATION ---------------- */

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!form.fullName.trim() || form.fullName.length < 3)
      newErrors.fullName = "Full name must be at least 3 characters";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      newErrors.email = "Enter a valid email address";

    if (!form.phone_number.trim())
      newErrors.phone_number = "Phone number is required";

    if (!form.university_id)
      newErrors.university_id = "Please select an institution";

    if (!form.designation.trim())
      newErrors.designation = "Designation is required";

    if (!form.department.trim())
      newErrors.department = "Department is required";

    if (form.role === "Instructor" && !isEditing) {
      if (!form.password) {
        newErrors.password = "Password is required";
      } else if (form.password.length < 8) {
        newErrors.password = "Password must be at least 8 characters";
      }

      if (form.password !== form.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    }

    if (form.credits < 0) newErrors.credits = "Credits cannot be negative";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ---------------- HANDLE CHANGE ---------------- */

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setForm((prev) => {
      let newValue: any = value;
      if (name === "credits") {
        const val = parseInt(value);
        newValue = isNaN(val) ? 0 : Math.max(0, val);
      } else if (name === "university_id") {
        newValue = value === "" ? "" : Number(value);
      }

      return {
        ...prev,
        [name]: newValue,
      };
    });

    setErrors((prev) => {
      const updated = { ...prev };
      delete updated[name];
      return updated;
    });
  };

  /* ---------------- SUBMIT ---------------- */

  const handleSubmit = async () => {
    if (!validate()) return;

    const result = await Swal.fire({
      title: isEditing ? "Update User?" : "Create User?",
      text: `Are you sure you want to ${isEditing ? "update" : "create"} this user?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#465fff",
      cancelButtonColor: "#d33",
      confirmButtonText: isEditing ? "Yes, Update" : "Yes, Create",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);

      // The backend expects permissions grouped by key: userManagement, viewInstructors...
      // but in array [create, edit, view, delete, archive?]
      // we already have it precisely in this format!
      let permissionsPayload = permissions;

      const payload: any = {
        name: form.fullName.trim(),
        email: form.email.trim(),
        university_id: form.university_id,
        phone_number: form.phone_number.trim(),
        role_id: roleMap[form.role] || 3,
        designation: form.designation,
        department: form.department,
        assigned_credits: form.credits,
        is_active: true,
        is_school_admin: form.role !== "Instructor" || form.isSchoolAdmin,
        password: form.role === "Instructor" ? form.password : undefined,
        permissions:
          form.role !== "Instructor" || form.isSchoolAdmin
            ? permissionsPayload
            : null,
      };

      if (!isEditing) {
        await apiClient.post("/users/create", payload);
        toast.success(
          `User created successfully. ${form.role === "School Admin" ? "Credentials sent via email." : ""}`,
        );
      } else {
        await apiClient.put(`/users/update/${editId}`, payload);
        toast.success("User updated successfully");
      }

      router.push("/admin/enrolled-users");
    } catch (err: any) {
      toast.error(
        err.response?.data?.message ||
          `Failed to ${isEditing ? "update" : "create"} user`,
      );
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- UI ---------------- */

  const avatarLetter = form.fullName ? form.fullName[0].toUpperCase() : "U";

  return (
    <div className="space-y-6">
      {/* HEADER ACTIONS */}

      <ComponentCard
        title={isEditing ? "Edit User" : "Create User"}
        desc={
          isEditing ? "Update user records" : "Add a new user to the system"
        }
      >
        <div className="p-2 space-y-10">
          {/* Avatar Preview */}
          <div className="flex justify-center mb-6">
            <Avatar
              sx={{
                width: 70,
                height: 70,
                bgcolor: "#6366f1",
                fontSize: 28,
                fontWeight: "bold",
              }}
            >
              {avatarLetter}
            </Avatar>
          </div>

          <Stack spacing={4}>
            {/* BASIC INFO */}
            <div className="max-w-5xl mx-auto w-full">
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <TextField
                    label="Full Name"
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    error={!!errors.fullName}
                    helperText={errors.fullName}
                    fullWidth
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <HiOutlineUser className="size-5 text-brand-500" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    label="Email Address"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    error={!!errors.email}
                    helperText={errors.email}
                    fullWidth
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <HiOutlineMail className="size-5 text-brand-500" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    label="Phone Number"
                    name="phone_number"
                    value={form.phone_number}
                    onChange={handleChange}
                    error={!!errors.phone_number}
                    helperText={errors.phone_number}
                    fullWidth
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <HiOutlineCreditCard className="size-5 text-brand-500" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    label="Designation"
                    name="designation"
                    value={form.designation}
                    onChange={handleChange}
                    error={!!errors.designation}
                    helperText={errors.designation}
                    fullWidth
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <HiOutlineBriefcase className="size-5 text-brand-500" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    label="Department"
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    error={!!errors.department}
                    helperText={errors.department}
                    fullWidth
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <HiOutlineOfficeBuilding className="size-5 text-brand-500" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                {(userRole === 1 || userRole === 4) && (
                  <Grid item xs={12} md={6}>
                    <TextField
                      select
                      label="Institution"
                      name="university_id"
                      value={form.university_id}
                      onChange={handleChange}
                      error={!!errors.university_id}
                      helperText={errors.university_id}
                      fullWidth
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <HiOutlineAcademicCap className="size-5 text-brand-500" />
                          </InputAdornment>
                        ),
                      }}
                    >
                      {universities.map((uni) => (
                        <MenuItem key={uni.id} value={uni.id}>
                          {uni.institution_name}{" "}
                          {uni.client_category === "Trial" && "(Trial)"}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                )}

                <Grid item xs={12} md={6}>
                  <TextField
                    select
                    label="System Role"
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    fullWidth
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <HiOutlineUsers className="size-5 text-brand-500" />
                        </InputAdornment>
                      ),
                    }}
                  >
                    <MenuItem value="Instructor">Instructor</MenuItem>
                    <MenuItem value="School Admin">School Admin</MenuItem>
                  </TextField>
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    label="Assigned Credits"
                    name="credits"
                    type="number"
                    disabled={isEditing}
                    value={form.credits}
                    onChange={handleChange}
                    error={!!errors.credits}
                    helperText={errors.credits}
                    fullWidth
                    inputProps={{ min: 0 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <HiOutlineCreditCard className="size-5 text-brand-500" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                {form.role === "Instructor" && !isEditing && (
                  <>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={handleChange}
                        error={!!errors.password}
                        helperText={errors.password}
                        fullWidth
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <HiOutlineLockClosed className="size-5 text-brand-500" />
                            </InputAdornment>
                          ),
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                onClick={() => setShowPassword(!showPassword)}
                                edge="end"
                              >
                                {showPassword ? (
                                  <HiOutlineEyeOff className="size-5" />
                                ) : (
                                  <HiOutlineEye className="size-5" />
                                )}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Confirm Password"
                        name="confirmPassword"
                        type={showPassword ? "text" : "password"}
                        value={form.confirmPassword}
                        onChange={handleChange}
                        error={!!errors.confirmPassword}
                        helperText={errors.confirmPassword}
                        fullWidth
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <HiOutlineLockClosed className="size-5 text-brand-500" />
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>
                  </>
                )}

                {/* SCHOOL ADMIN CHECKBOX - Only for Instructor */}
                {form.role === "Instructor" && (
                  <Grid item xs={12}>
                    <div
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          isSchoolAdmin: !prev.isSchoolAdmin,
                        }))
                      }
                      className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 hover:bg-brand-50/30 dark:hover:bg-brand-500/5 transition-all cursor-pointer group"
                    >
                      <div
                        className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all duration-300
                        ${
                          form.isSchoolAdmin
                            ? "bg-brand-600 border-brand-600 shadow-lg shadow-brand-500/20"
                            : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 group-hover:border-brand-400"
                        }`}
                      >
                        <HiOutlineShieldCheck
                          className={`size-6 transition-colors duration-300 ${
                            form.isSchoolAdmin
                              ? "text-white"
                              : "text-gray-400 group-hover:text-brand-500"
                          }`}
                        />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900 dark:text-white leading-none mb-1">
                          Authorized as School Admin
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight">
                          Enable this to grant administrative control and custom
                          permissions.
                        </p>
                      </div>
                      <div className="ml-auto">
                        <div
                          className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${
                            form.isSchoolAdmin
                              ? "bg-brand-600"
                              : "bg-gray-300 dark:bg-gray-700"
                          }`}
                        >
                          <div
                            className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-300 ${
                              form.isSchoolAdmin
                                ? "translate-x-6"
                                : "translate-x-0"
                            }`}
                          />
                        </div>
                      </div>
                    </div>
                  </Grid>
                )}
              </Grid>
            </div>

            {/* PERMISSIONS MATRIX - Visible if SchoolAdmin toggled OR if role is an admin role */}
            {(form.isSchoolAdmin || form.role !== "Instructor") && (
              <>
                <Divider />
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <HiOutlineLockClosed className="size-5 text-brand-500" />
                      <Typography
                        fontWeight="bold"
                        className="text-gray-900 dark:text-white"
                      >
                        Section Permissions
                      </Typography>
                    </div>
                    <button
                      type="button"
                      onClick={toggleAll}
                      className="text-xs text-brand-600 hover:text-brand-700 font-bold uppercase tracking-wider"
                    >
                      Toggle All
                    </button>
                  </div>

                  <div className="border rounded-xl overflow-hidden">
                    {/* Header */}
                    <div className="grid grid-cols-[1fr_repeat(4,80px)] bg-gray-50 border-b text-sm font-semibold text-gray-600">
                      <div className="px-5 py-3">Section</div>
                      {ACTIONS.map((action, i) => (
                        <button
                          key={action}
                          type="button"
                          onClick={() => toggleColumn(i)}
                          className="py-3 hover:bg-brand-50 transition font-bold text-xs uppercase tracking-widest text-gray-500 text-center"
                        >
                          {action}
                        </button>
                      ))}
                    </div>

                    {/* Rows */}
                    {permissionConfig.map((section) => (
                      <div
                        key={section.key}
                        className="grid grid-cols-[1fr_repeat(4,80px)] border-b hover:bg-gray-50 transition"
                      >
                        <div className="flex items-center gap-3 px-5 py-3">
                          <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                            {section.icon}
                          </div>
                          <div>
                            <p className="font-medium text-sm text-gray-800">
                              {section.label}
                            </p>
                            <p className="text-xs text-gray-400 font-normal">
                              {section.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleRow(section.key)}
                            className="ml-auto text-xs text-brand-600 hover:text-brand-700 font-bold uppercase tracking-wider"
                          >
                            All
                          </button>
                        </div>
                        {ACTIONS.map((action, i) => (
                          <div
                            key={action}
                            className="flex justify-center items-center"
                          >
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
              </>
            )}
          </Stack>

          {/* ACTION BUTTONS */}
          <div className="flex justify-end gap-3 mt-10">
            <Button variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading}
              className="min-w-[150px]"
              startIcon={
                loading && <CircularProgress size={16} color="inherit" />
              }
            >
              {loading
                ? "Saving..."
                : isEditing
                  ? "Update User"
                  : "Create User"}
            </Button>
          </div>
        </div>
      </ComponentCard>
    </div>
  );
}
