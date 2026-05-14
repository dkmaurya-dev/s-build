"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import {
  TextField,
  IconButton,
  Skeleton,
  Tooltip,
  MenuItem,
  InputAdornment,
  Divider,
} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";


import {
  ArrowBack,
  PhotoCamera,
  Business,
  Settings,
  Key,
} from "@mui/icons-material";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

import {
  addUniversity,
  updateUniversity,
  universityDetail,
  getCountries,
} from "@/services/api/university";

import { uploadFile } from "@/services/api/user";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import { calculateDuration } from "@/util/date";

export interface UniversityForm {
  institution_name: string;
  email: string;
  phone: string;
  website: string;
  address: string;

  client_category: string;
  settings: string;
  tenant_id: string;

  validity: string;
  subscription_date: string;
  subscription_period: string;
  package_validity: string;
  country_id: string;
}

interface Country {
  id: number;
  name: string;
  code: string;
}

function UniversityRegistrationForm() {
  const router = useRouter();
  const id = useSearchParams().get("id");
  const isEdit = Boolean(id);

  const [logo, setLogo] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [countries, setCountries] = useState<Country[]>([]);

  const [initialValues, setInitialValues] = useState<UniversityForm>({
    institution_name: "",
    email: "",
    phone: "",
    website: "",
    address: "",

    client_category: "New Client",
    settings: "Stand-alone",
    tenant_id: "",

    validity: "",
    subscription_date: "",
    subscription_period: "",
    package_validity: "1 year",
    country_id: "",
  });

  /* -------------------------------- FETCH DATA ------------------------------- */

  useEffect(() => {
    const storedUser = typeof window !== "undefined" ? localStorage.getItem('user') : null;
    if (storedUser && storedUser !== 'undefined') {
      try {
        const user = JSON.parse(storedUser);
        if (![1, 4].includes(user.role_id)) {
          toast.error("Access denied. Global admins only.");
          router.push("/admin");
          return;
        }
      } catch (e) {
        console.error("Failed to parse user", e);
      }
    }

    // Fetch countries
    getCountries().then((res) => {
      setCountries(res);
    });

    if (!id) return;

    universityDetail(Number(id)).then((res) => {
      setLogo(res.logo);

      setInitialValues({
        institution_name: res.institution_name,
        email: res.email,
        phone: res.phone,
        website: res.website,
        address: res.address,

        client_category: res.client_category || "New Client",
        settings: res.settings || "",
        tenant_id: res.tenant_id || "",
        validity: res.validity || "",
        subscription_date: res.subscription_date || "",
        subscription_period: res.subscription_period || "",
        package_validity: res.package_validity || "1 year",
        country_id: res.country_id?.toString() || "",
      });
    });
  }, [id, router]);

  /* -------------------------------- VALIDATION ------------------------------- */

  const validationSchema = useMemo(
    () =>
      Yup.object({
        institution_name: Yup.string().required("Institution name required"),
        email: Yup.string().email().required("Email required"),
        phone: Yup.string().required("Phone required"),
        website: Yup.string().url("Invalid URL"),
        address: Yup.string().required("Address required"),

        client_category: Yup.string().required("Client category required"),
        settings: Yup.string().required("Settings required"),
        validity: Yup.date().required("End date required").nullable(),
        subscription_date: Yup.date().required("Start date required").nullable(),
        subscription_period: Yup.string().nullable(),
        package_validity: Yup.string().nullable(),
        country_id: Yup.string().required("Country required"),
      }),
    [isEdit]
  );

  /* -------------------------------- UPLOAD LOGO ------------------------------ */

  const uploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Optional: client-side file size check
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo size exceeds 2MB limit");
      return;
    }

    setUploading(true);

    try {
      const res = await uploadFile(file);
      // Backend returns structure like { filename: "uploads/logo/..." }
      if (res.data && res.data.filename) {
        setLogo(res.data.filename);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || "Logo upload failed";
      toast.error(errorMsg);
    } finally {
      setUploading(false);
    }
  };

  /* -------------------------------- SUBMIT ---------------------------------- */

  const handleSubmit = async (values: UniversityForm, { setSubmitting }: any) => {
    const result = await Swal.fire({
      title: isEdit ? "Update Institution?" : "Register Institution?",
      text: `Are you sure you want to ${isEdit ? "update" : "register"} this institution?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#465fff",
      cancelButtonColor: "#d33",
      confirmButtonText: isEdit ? "Yes, Update" : "Yes, Register",
    });

    if (!result.isConfirmed) {
      setSubmitting(false);
      return;
    }

    try {
      const payload: any = { ...values, logo };

      await (id
        ? updateUniversity(Number(id), payload)
        : addUniversity(payload));

      toast.success(isEdit ? "Updated Successfully" : "Registered Successfully");

      router.push("/admin/institution-list");
    } catch (err: any) {
      // Better error message extraction
      const errorMsg = err.response?.data?.detail || err.response?.data?.message || err.message || "Something went wrong";
      toast.error(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const getLogoUrl = (logoPath: string | null): string => {
    if (!logoPath) return "";
    const baseUrl = process.env.NEXT_PUBLIC_BASE_API_URL || "";
    const cleanBase = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
    const cleanPath = logoPath.startsWith("/") ? logoPath : `/${logoPath}`;
    return `${cleanBase}${cleanPath}`;
  };

  /* -------------------------------- UI -------------------------------------- */

  return (
    <div className="space-y-6">


      <ComponentCard title={isEdit ? "Edit Institution Information" : "Institution Registration"}>
        <div className="p-2">

          <Formik
            enableReinitialize
            initialValues={initialValues}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
          >
            {({
              values,
              handleChange,
              handleBlur,
              handleSubmit: formikHandleSubmit,
              touched,
              errors,
              isSubmitting,
              setFieldValue,
            }) => (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  formikHandleSubmit(e);
                }}
                className="space-y-10"
              >

                {/* LOGO */}

                <div className="flex justify-center">
                  <Tooltip title="Upload Logo">
                    <IconButton component="label">
                      <div className="relative w-36 h-36 rounded-full border-4 border-dashed border-indigo-400 flex items-center justify-center hover:scale-105 transition">
                        {logo ? (
                          <Image
                            src={getLogoUrl(logo)}
                            alt="logo"
                            fill
                            className="rounded-full object-cover"
                          />
                        ) : (
                          <PhotoCamera fontSize="large" color="primary" />
                        )}
                      </div>

                      <input hidden type="file" accept="image/*" onChange={uploadLogo} />
                    </IconButton>
                  </Tooltip>
                </div>

                {/* INSTITUTION INFO */}

                <div>
                  <h2 className="text-lg font-semibold mb-4 text-gray-700">
                    Institution Information
                  </h2>

                  <div className="grid md:grid-cols-2 gap-6">

                    <TextField
                      label="University Name"
                      name="institution_name"
                      value={values.institution_name}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={!!touched.institution_name && !!errors.institution_name}
                      helperText={touched.institution_name && errors.institution_name}
                      fullWidth
                    />

                    <TextField
                      label="Email"
                      name="email"
                      value={values.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={!!touched.email && !!errors.email}
                      helperText={touched.email && errors.email}
                      fullWidth
                    />

                    <TextField
                      label="Phone"
                      name="phone"
                      value={values.phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={!!touched.phone && !!errors.phone}
                      helperText={touched.phone && errors.phone}
                      fullWidth
                    />

                    <TextField
                      label="Website"
                      name="website"
                      value={values.website}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={!!touched.website && !!errors.website}
                      helperText={touched.website && errors.website}
                      fullWidth
                    />

                    <TextField
                      select
                      label="Country"
                      name="country_id"
                      value={values.country_id}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={!!touched.country_id && !!errors.country_id}
                      helperText={touched.country_id && errors.country_id}
                      fullWidth
                    >
                      {countries.map((c) => (
                        <MenuItem key={c.id} value={c.id.toString()}>
                          {c.name}
                        </MenuItem>
                      ))}
                    </TextField>

                  </div>

                  <div className="mt-6">
                    <TextField
                      label="Address"
                      name="address"
                      value={values.address}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={!!touched.address && !!errors.address}
                      helperText={touched.address && errors.address}
                      multiline
                      rows={3}
                      fullWidth
                    />
                  </div>
                </div>

                <Divider />

                {/* CLIENT CONFIGURATION */}

                <div>
                  <h2 className="text-lg font-semibold mb-4 text-gray-700">
                    Client Configuration
                  </h2>

                  <div className="grid md:grid-cols-3 gap-6">

                    <TextField
                      select
                      label="Client Category"
                      name="client_category"
                      value={values.client_category}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={!!touched.client_category && !!errors.client_category}
                      helperText={touched.client_category && errors.client_category}
                      fullWidth
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Business />
                          </InputAdornment>
                        ),
                      }}
                    >
                      <MenuItem value="Existing Client">Existing Client</MenuItem>
                      <MenuItem value="New Client">New Client</MenuItem>
                      <MenuItem value="Trial">Trial Client</MenuItem>
                    </TextField>

                    <TextField
                      select
                      label="Settings"
                      name="settings"
                      value={values.settings}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={!!touched.settings && !!errors.settings}
                      helperText={touched.settings && errors.settings}
                      fullWidth
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Settings />
                          </InputAdornment>
                        ),
                      }}
                    >
                      <MenuItem value="Stand-alone">Stand-alone</MenuItem>
                      <MenuItem value="Bundled (LTI integrated)">
                        Bundled (LTI integrated)
                      </MenuItem>
                      <MenuItem value="White Labelled">
                        White Labelled
                      </MenuItem>
                    </TextField>


                  </div>
                </div>

                <Divider />

                {/* SUBSCRIPTION DETAILS */}

                <div>
                  <h2 className="text-lg font-semibold mb-4 text-gray-700">
                    Subscription Details
                  </h2>

                  <div className="grid md:grid-cols-3 gap-6">
                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                      <DatePicker
                        label="Start Date"
                        value={values.subscription_date ? dayjs(values.subscription_date) : null}
                        onChange={(newValue) => {
                          const dateStr = newValue && dayjs(newValue).isValid() ? dayjs(newValue).format("YYYY-MM-DD") : "";
                          setFieldValue("subscription_date", dateStr);
                          if (values.validity) {
                            const duration = calculateDuration(dateStr, values.validity);
                            setFieldValue("subscription_period", duration);
                          }
                        }}
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            error: !!touched.subscription_date && !!errors.subscription_date,
                            helperText: touched.subscription_date && (errors.subscription_date as string),
                          },
                        }}
                      />

                      <DatePicker
                        label="End Date"
                        value={values.validity ? dayjs(values.validity) : null}
                        onChange={(newValue) => {
                          const dateStr = newValue && dayjs(newValue).isValid() ? dayjs(newValue).format("YYYY-MM-DD") : "";
                          setFieldValue("validity", dateStr);
                          if (values.subscription_date) {
                            const duration = calculateDuration(values.subscription_date, dateStr);
                            setFieldValue("subscription_period", duration);
                          }
                        }}
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            error: !!touched.validity && !!errors.validity,
                            helperText: touched.validity && (errors.validity as string),
                          },
                        }}
                      />
                    </LocalizationProvider>

                    <TextField
                      label="Subscription Period"
                      name="subscription_period"
                      value={values.subscription_period}
                      placeholder="e.g. 1 year, 2 months"
                      InputProps={{
                        readOnly: true,
                      }}
                      fullWidth
                    />
                  </div>
                </div>


                {/* SUBMIT */}

                <div className="flex justify-end gap-3 pt-6">
                  <Button
                    variant="outline"
                    onClick={() => router.back()}
                    className="px-8"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="min-w-[200px] py-4 text-base font-bold shadow-brand"
                    disabled={isSubmitting || uploading}
                  >
                    {isEdit ? "Update Institution" : "Register Institution"}
                  </Button>
                </div>
              </form>
            )}
          </Formik>
        </div>
      </ComponentCard>
    </div>
  );
}

export default function UniversityFormSuspense() {
  return (
    <Suspense fallback={<Skeleton variant="rectangular" height={600} />}>
      <UniversityRegistrationForm />
    </Suspense>
  );
}