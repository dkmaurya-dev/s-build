
"use client";

import React, { useState, useEffect } from "react";
import apiClient from "@/services/api/apiClient";
import Swal from "sweetalert2";
import {
  Dialog,
  TextField,
  InputAdornment,
  CircularProgress,
  IconButton,
} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";


import Button from "@/app/components/ui/button/Button";


import {
  HiOutlineUser,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineBriefcase,
  HiOutlineOfficeBuilding,
  HiOutlineCalendar,
  HiOutlineX,
  HiOutlineUsers,
  HiOutlineAcademicCap,
  HiOutlineChartBar,
  HiOutlineBookOpen,
  HiOutlineLockClosed,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineCreditCard,
  HiOutlineUserGroup,
  HiOutlineClipboardList,
  HiOutlineDocumentReport,
  HiOutlineRefresh,
  HiOutlineShieldCheck,
} from "react-icons/hi";


interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  universityId: number;
  user?: any;
}

const actions = ["Create", "Edit", "View", "Delete"];

/* PERMISSION CONFIG */

const permissionConfig = [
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
        label: "Staff Management",
        icon: <HiOutlineShieldCheck className="size-5" />,
        description: "Manage staff accounts",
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


/* MODERN CHECKBOX */

const Checkbox = ({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) => (
  <button
    onClick={onChange}
    className={`w-9 h-9 flex items-center justify-center rounded-lg border transition-all duration-200
    ${checked
        ? "bg-brand-50 border-brand-500 shadow-sm"
        : "bg-white border-gray-300 hover:border-brand-400"
      }`}
  >
    <div
      className={`w-4 h-4 rounded-sm transition-all duration-200 ${checked ? "bg-brand-600 scale-100" : "scale-0"
        }`}
    />
  </button>

);

export default function SchoolAdminSignupDialog({
  open,
  onClose,
  onSuccess,
  universityId,
  user,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone_number: "",
    designation: "",
    department: "",
    subscription_date: "",
    educational_degree: "Master",
    university_id: universityId,
    role_id: 2,
    assigned_credits: 0,
  });

  const [permissions, setPermissions] = useState(
    permissionConfig.reduce((acc: any, item) => {
      acc[item.key] = [false, false, false, false];
      return acc;
    }, {})
  );

  useEffect(() => {
    if (user && open) {
      setForm({
        name: user.name || "",
        email: user.email || "",
        phone_number: user.phone_number || "",
        designation: user.designation || "",
        department: user.department || "",
        subscription_date: user.subscription_date
          ? user.subscription_date.split("T")[0].split(" ")[0]
          : "",
        educational_degree: user.educational_degree || "Master",
        university_id: universityId,
        role_id: user.role_id || 2,
        assigned_credits: user.assigned_credits || 0,
      });

      if (user.user_permissions) {
        const up = user.user_permissions;
        setPermissions({
          institutionManagement: [!!up.institution_mgmt_create, !!up.institution_mgmt_edit, !!up.institution_mgmt_view, !!up.institution_mgmt_delete],
          courseManagement: [!!up.course_mgmt_create, !!up.course_mgmt_edit, !!up.course_mgmt_view, !!up.course_mgmt_delete],
          userManagement: [!!up.user_mgmt_create, !!up.user_mgmt_edit, !!up.user_mgmt_view, !!up.user_mgmt_delete],
          staffManagement: [!!up.staff_mgmt_create, !!up.staff_mgmt_edit, !!up.staff_mgmt_view, !!up.staff_mgmt_delete],
          activityLogs: [!!up.activity_logs_create, !!up.activity_logs_edit, !!up.activity_logs_view, !!up.activity_logs_delete],
          reportsAnalytics: [!!up.reports_analytics_create, !!up.reports_analytics_edit, !!up.reports_analytics_view, !!up.reports_analytics_delete],
          reboot: [!!up.reboot_create, !!up.reboot_edit, !!up.reboot_view, !!up.reboot_delete],
        });
      } else if (user.institution_mgmt_create !== undefined) {
        setPermissions({
          institutionManagement: [!!user.institution_mgmt_create, !!user.institution_mgmt_edit, !!user.institution_mgmt_view, !!user.institution_mgmt_delete],
          courseManagement: [!!user.course_mgmt_create, !!user.course_mgmt_edit, !!user.course_mgmt_view, !!user.course_mgmt_delete],
          userManagement: [!!user.user_mgmt_create, !!user.user_mgmt_edit, !!user.user_mgmt_view, !!user.user_mgmt_delete],
          staffManagement: [!!user.staff_mgmt_create, !!user.staff_mgmt_edit, !!user.staff_mgmt_view, !!user.staff_mgmt_delete],
          activityLogs: [!!user.activity_logs_create, !!user.activity_logs_edit, !!user.activity_logs_view, !!user.activity_logs_delete],
          reportsAnalytics: [!!user.reports_analytics_create, !!user.reports_analytics_edit, !!user.reports_analytics_view, !!user.reports_analytics_delete],
          reboot: [!!user.reboot_create, !!user.reboot_edit, !!user.reboot_view, !!user.reboot_delete],
        });
      } else {
        // Fallback: Reset permissions if no overrides are found
        setPermissions(
          permissionConfig.reduce((acc: any, item) => {
            acc[item.key] = [false, false, false, false];
            return acc;
          }, {})
        );
      }
    } else if (!user && open) {
      resetForm();
    }
  }, [user, open, universityId]);

  /* FORM CHANGE */

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    let newValue: any = value;
    if (name === "assigned_credits") {
      const val = parseInt(value);
      newValue = isNaN(val) ? 0 : Math.max(0, val);
    }
    setForm({ ...form, [name]: newValue });
    // Clear error on change
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  /* VALIDATION */

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!form.name.trim()) newErrors.name = "Full name is required";
    if (!form.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/.test(form.email)) {
      newErrors.email = "Invalid email format";
    }
    if (!form.phone_number.trim()) newErrors.phone_number = "Phone number is required";
    if (!form.designation.trim()) newErrors.designation = "Designation is required";
    if (!form.department.trim()) newErrors.department = "Department is required";
    if (!form.subscription_date) newErrors.subscription_date = "Subscription date is required";
    if (form.assigned_credits < 0) newErrors.assigned_credits = "Assigned credits cannot be negative";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* PERMISSION TOGGLE */

  const togglePermission = (row: string, col: number) => {
    setPermissions((prev: any) => {
      const updated = [...prev[row]];

      updated[col] = !updated[col];

      /* dependency logic */
      if (col !== 2 && updated[col]) updated[2] = true;

      return { ...prev, [row]: updated };
    });
  };

  /* ROW SELECT */

  const toggleRow = (row: string) => {
    const allChecked = permissions[row].every(Boolean);

    setPermissions((prev: any) => ({
      ...prev,
      [row]: prev[row].map(() => !allChecked),
    }));
  };

  /* COLUMN SELECT */

  const toggleColumn = (col: number) => {
    const columnChecked = permissionConfig.every(
      (p) => permissions[p.key][col]
    );

    setPermissions((prev: any) => {
      const updated: any = { ...prev };

      permissionConfig.forEach((p) => {
        updated[p.key][col] = !columnChecked;
      });

      return updated;
    });
  };

  /* GLOBAL SELECT */

  const toggleAll = () => {
    const allChecked = permissionConfig.every((p) =>
      permissions[p.key].every(Boolean)
    );

    setPermissions((prev: any) => {
      const updated: any = { ...prev };

      permissionConfig.forEach((p) => {
        updated[p.key] = prev[p.key].map(() => !allChecked);
      });

      return updated;
    });
  };

  /* RESET FORM */

  const resetForm = () => {
    setForm({
      name: "",
      email: "",
      phone_number: "",
      designation: "",
      department: "",
      subscription_date: "",
      educational_degree: "Master",
      university_id: universityId,
      role_id: 2,
      assigned_credits: 0,
    });
    setPermissions(
      permissionConfig.reduce((acc: any, item) => {
        acc[item.key] = [false, false, false, false];
        return acc;
      }, {})
    );
    setErrors({});
  };

  /* SAVE */

  const handleSave = async () => {
    if (!validate()) return;

    try {
      setLoading(true);

      if (user) {
        // UPDATE mode — no password sent
        await apiClient.put(`/users/update/${user.id}`, {
          ...form,
          permissions,
        });
        Swal.fire("Success", "School administrator updated successfully", "success");
      } else {
        // CREATE mode — password will be system generated in backend
        await apiClient.post("/users/create", {
          ...form,
          permissions,
        });
        Swal.fire("Success", "School administrator created successfully. Login credentials have been sent via email.", "success");
      }

      resetForm();
      onSuccess?.();
      onClose();
    } catch (err: any) {
      const message = err?.response?.data?.detail || err?.response?.data?.message || "Failed to save admin";
      Swal.fire("Error", message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>

      <div className="flex justify-between items-center px-8 py-6 border-b">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {user ? "Update School Administrator" : "Register School Administrator"}
          </h2>
          <p className="text-gray-500 text-sm">
            {user ? "Update account details and permissions" : "Configure account details and permissions"}
          </p>
        </div>

        <IconButton onClick={onClose} size="small">

          <HiOutlineX className="size-5" />
        </IconButton>
      </div>


      {/* FORM */}

      <div className="p-8 space-y-10">

        <div className="grid grid-cols-3 gap-6">

          <TextField
            label="Full Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            error={!!errors.name}
            helperText={errors.name}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <HiOutlineUser className="size-5 text-gray-400" />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="Email"
            name="email"
            value={form.email}
            onChange={handleChange}
            error={!!errors.email}
            helperText={errors.email}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <HiOutlineMail className="size-5 text-gray-400" />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="Phone"
            name="phone_number"
            value={form.phone_number}
            onChange={handleChange}
            error={!!errors.phone_number}
            helperText={errors.phone_number}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <HiOutlinePhone className="size-5 text-gray-400" />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="Designation"
            name="designation"
            value={form.designation}
            onChange={handleChange}
            error={!!errors.designation}
            helperText={errors.designation}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <HiOutlineBriefcase className="size-5 text-gray-400" />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="Department"
            name="department"
            value={form.department}
            onChange={handleChange}
            error={!!errors.department}
            helperText={errors.department}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <HiOutlineOfficeBuilding className="size-5 text-gray-400" />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="Assigned Credits"
            name="assigned_credits"
            type="number"
            disabled={!!user}
            value={form.assigned_credits}
            onChange={handleChange}
            error={!!errors.assigned_credits}
            helperText={errors.assigned_credits}
            inputProps={{ min: 0 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <HiOutlineCreditCard className="size-5 text-gray-400" />
                </InputAdornment>
              ),
            }}
          />

          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label="Subscription Date"
              value={form.subscription_date ? dayjs(form.subscription_date) : null}
              onChange={(newValue) => {
                const dateStr = newValue && dayjs(newValue).isValid() ? dayjs(newValue).format("YYYY-MM-DD") : "";
                setForm({ ...form, subscription_date: dateStr });
                if (errors.subscription_date) {
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.subscription_date;
                    return next;
                  });
                }
              }}
              slotProps={{
                textField: {
                  fullWidth: true,
                  error: !!errors.subscription_date,
                  helperText: errors.subscription_date,
                  InputProps: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <HiOutlineCalendar className="size-5 text-gray-400" />
                      </InputAdornment>
                    ),
                  },
                },
              }}
            />
          </LocalizationProvider>
        </div>

        {/* PERMISSION MATRIX */}

        <div className="border rounded-xl overflow-hidden">

          {/* MATRIX HEADER */}

          <div className="grid grid-cols-[320px_repeat(4,1fr)] bg-gray-50 border-b text-sm font-semibold text-gray-600">

            <div className="px-6 py-4 flex items-center justify-between">
              Permissions
              <button
                onClick={toggleAll}
                className="text-xs text-brand-600 hover:text-brand-700 font-bold uppercase tracking-wider"
              >
                Toggle All
              </button>

            </div>

            {actions.map((action, i) => (
              <button
                key={action}
                onClick={() => toggleColumn(i)}
                className="py-4 hover:bg-brand-50 transition font-bold text-xs uppercase tracking-widest text-gray-500"
              >
                {action}
              </button>

            ))}
          </div>

          {/* MATRIX ROWS */}

          {permissionConfig.map((perm) => (
            <div
              key={perm.key}
              className="grid grid-cols-[320px_repeat(4,1fr)] border-b hover:bg-gray-50 transition"
            >

              <div className="flex items-center gap-3 px-6 py-4">

                <div className="text-brand-500">{perm.icon}</div>


                <div>
                  <p className="font-medium">{perm.label}</p>
                  <p className="text-xs text-gray-500">
                    {perm.description}
                  </p>
                </div>

                <button
                  onClick={() => toggleRow(perm.key)}
                  className="ml-auto text-xs text-brand-600 hover:text-brand-700 font-bold uppercase tracking-wider"
                >
                  Select All
                </button>

              </div>

              {permissions[perm.key].map((checked: boolean, i: number) => (
                <div
                  key={i}
                  className="flex justify-center items-center"
                >
                  <Checkbox
                    checked={checked}
                    onChange={() =>
                      togglePermission(perm.key, i)
                    }
                  />
                </div>
              ))}
            </div>
          ))}
        </div>

      </div>

      {/* FOOTER */}

      <div className="flex justify-end gap-4 px-8 py-6 border-t bg-gray-50/50">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={loading}
          className="min-w-[150px]"
          startIcon={loading && <CircularProgress size={16} color="inherit" />}
        >
          {user ? "Update Admin" : "Save Admin"}
        </Button>
      </div>


    </Dialog>
  );
}

