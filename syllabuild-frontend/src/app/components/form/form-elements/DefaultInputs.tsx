"use client";
import React, { useEffect, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useRouter, useSearchParams } from "next/navigation";
import Swal from "sweetalert2";

import ComponentCard from "../../common/ComponentCard";
import Label from "../Label";
import Input from "../input/InputField";
import Select from "../Select";
import DatePicker from "@/components/form/date-picker";
import Button from "@/components/ui/button/Button";
import { ChevronDownIcon, EyeCloseIcon, EyeIcon } from "../../../icons";

import {
  createUser,
  getDetailUser,
  updateUser,
  uploadFile,
} from "@/services/api/user";
import { universityDropdown } from "@/services/api/university";

// ---------------------------
// Interfaces
// ---------------------------
export interface User {
  name: string;
  email: string;
  password: string;
  role_id: number;
  university_id: string;
  is_active: boolean;
  is_email_verified: boolean;
  is_phone_verified: boolean;
  phone_number: string;
  profile_picture: string;
  activation_date: string;
  educational_degree: string;
  department: string;
  subscription_package: string;
  subscription_start_date: string;
  subscription_end_date: string;
  subscription_status: string;
  subscription_renewal_date: string;
}

interface Role {
  id: number;
  name: string;
}

interface UserDetail {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  role: Role;
  activation_date: string;
  last_login: string;
  is_email_verified: boolean;
  is_phone_verified: boolean;
  phone_number: string;
  profile_picture: string;
  role_id: number;
  university_id: number;
  educational_degree: string | null;
  department: string | null;
  subscription_package: string | null;
  subscription_start_date: string | null;
  subscription_end_date: string | null;
  subscription_status: "active" | "inactive" | "pending";
  subscription_renewal_date: string | null;
  created_at: string;
  updated_at: string;
}

interface UniversityItem {
  id: number;
  name: string;
  email: string;
  state: string;
  country: string;
  established: string;
  accreditation: string;
}
// interface UniversityDropdown{
//    value: string;
//   label: string;
// }
// ---------------------------
// Component
// ---------------------------
export default function DefaultInputs() {
  const [showPassword, setShowPassword] = useState(false);
  const [universities, setUniversities] = useState<{value:string,label:string}[]>([]);
  const [userRole, setUserRole] = useState<number | null>(null);
  const [userUniversityId, setUserUniversityId] = useState<number | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId");
  const roleOptions = [{ value: 2, label: "Teacher" }];

  const subscriptionStatuses = [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
    { value: "pending", label: "Pending" },
  ];

  // ---------------------------
  // Formik Setup
  // ---------------------------
  const formik = useFormik<User>({
    initialValues: {
      name: "",
      email: "",
      password: "",
      role_id: 2,
      university_id: "",
      is_active: true,
      is_email_verified: false,
      is_phone_verified: false,
      phone_number: "",
      profile_picture: "",
      activation_date: "",
      educational_degree: "",
      department: "",
      subscription_package: "",
      subscription_start_date: "",
      subscription_end_date: "",
      subscription_status: "",
      subscription_renewal_date: "",
    },
    enableReinitialize: true,
    validationSchema: Yup.object({
      name: Yup.string().required("Name is required"),
      email: Yup.string().email("Invalid email").required("Email is required"),
      password: userId
        ? Yup.string().min(6, "Minimum 6 characters")
        : Yup.string().min(6, "Minimum 6 characters").required("Password is required"),
      phone_number: Yup.string().required("Phone number is required"),
      role_id: Yup.number().min(1).required("Role is required"),
      is_active: Yup.boolean().required(),
      is_email_verified: Yup.boolean().required(),
      is_phone_verified: Yup.boolean().required(),
      activation_date: Yup.string().required("Activation date is required"),
      educational_degree: Yup.string().required("Educational degree is required"),
      department: Yup.string().required("Department is required"),
      university_id: Yup.number().min(1).required("University is required"),
      // subscription_package: Yup.string().required("Subscription package is required"),
      // subscription_start_date: Yup.string().required("Subscription start date is required"),
      // subscription_end_date: Yup.string().required("Subscription end date is required"),
      subscription_status: Yup.string().required("Subscription status is required"),
      // subscription_renewal_date: Yup.string().required("Subscription renewal date is required"),
    }),
  
    onSubmit: async (values) => {
      try {
        console.log("first",values)
        const res = userId
          ? await updateUser(+userId, values)
          : await createUser(values);

        if (res.status_code === 200||res.status_code===201) {
          Swal.fire({
            title: "Success",
            text: userId ? "User updated successfully" : "User created successfully",
            icon: "success",
            confirmButtonText: "Ok",
          });
          router.push("/users-tables?status=active");
        }
      } catch (error) {
        console.error("Error saving user:", error);
        Swal.fire("Error", "Something went wrong while saving user", "error");
      }
    },
  });

  // ---------------------------
  // Fetch user details (Edit mode)
  // ---------------------------
// Fetch User Details (Edit Mode)
useEffect(() => {
  const storedUser = typeof window !== "undefined" ? localStorage.getItem('user') : null;
  if (storedUser && storedUser !== 'undefined') {
    try {
      const user = JSON.parse(storedUser);
      setUserRole(user.role_id);
      setUserUniversityId(user.university_id);
      // If creating new user and not global admin, auto-set university_id
      if (!userId && ![1, 4].includes(user.role_id) && user.university_id) {
        formik.setFieldValue("university_id", user.university_id.toString());
      }
    } catch (e) {
      console.error("Failed to parse user", e);
    }
  }

  if (!userId) {
    // Still need to fetch universities for dropdown if role is 1/5
    universityDropdown().then(univRes => {
       const options = univRes.map((u: UniversityItem) => ({
        value: u.id.toString(),
        label: u.name,
      }));
      setUniversities(options);
    });
    return;
  };

  const fetchData = async () => {
    try {
      const [userRes, univRes] = await Promise.all([
        getDetailUser(Number(userId)),
        universityDropdown(),
      ]);

      const options = univRes.map((u: UniversityItem) => ({
        value: u.id.toString(),
        label: u.name,
      }));

      setUniversities(options);

      const data: UserDetail = userRes.data.user;

      // Set Formik values **after universities are loaded**
      formik.setValues({
        ...formik.initialValues,
        name: data.name || "",
        email: data.email || "",
        role_id: data.role.id,
        university_id: data.university_id ? data.university_id.toString() : "",
        is_active: data.is_active,
        is_email_verified: data.is_email_verified,
        is_phone_verified: data.is_phone_verified,
        phone_number: data.phone_number || "",
        profile_picture: data.profile_picture || "",
        activation_date: data.activation_date || "",
        educational_degree: data.educational_degree || "",
        department: data.department || "",
        subscription_package: data.subscription_package || "",
        subscription_start_date: data.subscription_start_date || "",
        subscription_end_date: data.subscription_end_date || "",
        subscription_status: data.subscription_status || "",
        subscription_renewal_date: data.subscription_renewal_date || "",
      });
    } catch (err) {
      console.error(err);
    }
  };

  fetchData();
}, [userId, formik]);






 
  // ---------------------------
  // Upload Profile Picture
  // ---------------------------
  function setProfilePicture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadFile(file).then((res) => {
      console.log(res,"===================upload")
      formik.setFieldValue("profile_picture", res.data.filename);
    }).catch((err) => {
      console.error(err);
Swal.fire("Error","Something went wrong while uploading profile picture","error")
    })
  }
  return (
    <div className="w-full px-4 sm:px-6 md:px-8">
      <ComponentCard
        title={userId ? "Update User Account" : "Create User Account"}
        className="w-full max-w-4xl mx-auto text-4xl"
      >
        <form onSubmit={formik.handleSubmit} className="space-y-6">
          {/* Name */}
          <div>
            <Label>Name</Label>
            <Input
              type="text"
              {...formik.getFieldProps("name")}
              placeholder="Enter your name"
              className="w-full"
            />
            {formik.touched.name && formik.errors.name && (
              <p className="text-red-500 text-sm">{formik.errors.name}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <Label>Email</Label>
            <Input
              type="text"
              {...formik.getFieldProps("email")}
              placeholder="info@gmail.com"
              className="w-full"
            />
            {formik.touched.email && formik.errors.email && (
              <p className="text-red-500 text-sm">{formik.errors.email}</p>
            )}
          </div>

          {/* Phone Number */}
          <div>
            <Label>Contact Number</Label>
            <Input
  type="text"
  {...formik.getFieldProps("phone_number")}
  value={formik.values.phone_number}  // ✅ explicitly controlled
  placeholder="Enter your contact number"
  className="w-full"
/>

            {formik.touched.phone_number && formik.errors.phone_number && (
              <p className="text-red-500 text-sm">{formik.errors.phone_number}</p>
            )}
          </div>

          {/* Role */}
          <div>
            <Label>Role</Label>
            <div className="relative">
  <Select
    options={roleOptions.map((opt) => ({
      value: opt.value.toString(), // convert number to string
      label: opt.label,
    }))}
    value={formik.values.role_id.toString()} // convert selected value to string
    placeholder="Select role"
    onChange={(val) => formik.setFieldValue("role_id", Number(val))} // convert back to number for Formik
    className="dark:bg-dark-900"
  />
  <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
    <ChevronDownIcon />
  </span>
</div>

{formik.touched.role_id && formik.errors.role_id && (
  <p className="text-red-500 text-sm">{formik.errors.role_id}</p>
)}
          </div>
          {/* University */}
          {(userRole === 1 || userRole === 4) && (
            <div>
              <Label>University</Label>
              <div className="relative">
                {universities.length > 0 && (
                  <Select
                    options={universities}
                    value={formik.values.university_id || ""}
                    placeholder="Select University"
                    onChange={(val) => formik.setFieldValue("university_id", val)}
                  />
                )}
                <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
                  <ChevronDownIcon />
                </span>
              </div>

              {formik.touched.university_id && formik.errors.university_id && (
                <p className="text-red-500 text-sm">{formik.errors.university_id}</p>
              )}
            </div>
          )}
          {/* Activation Date */}
          <DatePicker
            id="activation-date"
            label="Activation Date"
            placeholder="Select a date"
            value={formik.values.activation_date}
            onChange={(_, dateStr) => formik.setFieldValue("activation_date", dateStr)}
          />

          {/* Educational Degree */}
          <div>
            <Label>Educational Degree</Label>
            <Input
              type="text"
              {...formik.getFieldProps("educational_degree")}
              placeholder="Enter educational degree"
              className="w-full"
            />
            {formik.touched.educational_degree && formik.errors.educational_degree && (
    <p className="text-red-500 text-sm">{formik.errors.educational_degree}</p>
  )}
          </div>

          {/* Department */}
          <div>
            <Label>Department</Label>
            <Input
              type="text"
              {...formik.getFieldProps("department")}
              placeholder="Enter department"
              className="w-full"
            />
            {formik.touched.department && formik.errors.department && (
    <p className="text-red-500 text-sm">{formik.errors.department}</p>
  )}
          </div>

          {/* Subscription Package */}
          <div>
            <Label>Subscription Package</Label>
            <Input
              type="text"
              {...formik.getFieldProps("subscription_package")}
              placeholder="Enter subscription package"
              className="w-full"
            />
            {formik.touched.subscription_package && formik.errors.subscription_package && (
    <p className="text-red-500 text-sm">{formik.errors.subscription_package}</p>
  )}
          </div>

          {/* Subscription Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DatePicker
              id="subscription-start"
              label="Subscription Start Date"
              placeholder="Select date"
              value={formik.values.subscription_start_date}
              onChange={(_, dateStr) => formik.setFieldValue("subscription_start_date", dateStr)}
            />
            {formik.touched.subscription_start_date && formik.errors.subscription_start_date && (
    <p className="text-red-500 text-sm">{formik.errors.subscription_start_date}</p>
  )}
            <DatePicker
              id="subscription-end"
              label="Subscription End Date"
              placeholder="Select date"
              value={formik.values.subscription_end_date}
              onChange={(_, dateStr) => formik.setFieldValue("subscription_end_date", dateStr)}
            />
            {formik.touched.subscription_end_date && formik.errors.subscription_end_date && (
    <p className="text-red-500 text-sm">{formik.errors.subscription_end_date}</p>
  )}
          </div>

          {/* Subscription Status */}
          <div>
  <Label>Subscription Status</Label>
  <Select
    options={subscriptionStatuses}
    value={formik.values.subscription_status} // ✅ pass string
    placeholder="Select status"
    onChange={(val) => formik.setFieldValue("subscription_status", val)}
  />
  {formik.touched.subscription_status && formik.errors.subscription_status && (
    <p className="text-red-500 text-sm">{formik.errors.subscription_status}</p>
  )}
</div>


          {/* Renewal Date */}
          <DatePicker
            id="subscription-renewal"
            label="Subscription Renewal Date"
            placeholder="Select date"
            value={formik.values.subscription_renewal_date}
            onChange={(_, dateStr) => formik.setFieldValue("subscription_renewal_date", dateStr)}
          />

          {/* Profile Picture */}
          <div>
            <Label>Profile Picture</Label>
            <Input
              type="file"
              // {...formik.getFieldProps("profile_picture")}
              placeholder="Enter profile picture"
              className="w-full"
              onChange={(e) => setProfilePicture(e)}
            />
            {formik.touched.profile_picture && formik.errors.profile_picture && (
    <p className="text-red-500 text-sm">{formik.errors.profile_picture}</p>
  )}
          </div>

          {/* Password */}
          {userId ? ('') : (  // ✅ hide password field on edit
<>
          <div>
            <Label>Password</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                {...formik.getFieldProps("password")}
                placeholder={userId ? "Leave empty to keep current password" : "Enter your password"}
                className="w-full"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
              >
                {showPassword ? (
                  <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                ) : (
                  <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                )}
              </button>
            </div>
            {formik.touched.password && formik.errors.password && (
              <p className="text-red-500 text-sm">{formik.errors.password}</p>
            )}
          </div>
          <div>
            <Label>Confirm Password</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                {...formik.getFieldProps("password")}
                placeholder={userId ? "Leave empty to keep current password" : "Enter your password"}
                className="w-full"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
              >
                {showPassword ? (
                  <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                ) : (
                  <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                )}
              </button>
            </div>
            {formik.touched.password && formik.errors.password && (
              <p className="text-red-500 text-sm">{formik.errors.password}</p>
            )}
          </div>
          </>
)}
          {/* Submit */}
          <div>
            <Button type="submit">{userId ? "Update" : "Create"}</Button>
          </div>
        </form>
      </ComponentCard>
    </div>
  );
}
