"use client";

import React, { useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { getMail } from "@/redux/courseSlice";
import {
    HiOutlineAcademicCap,
    HiOutlineGlobeAlt,
    HiOutlineClock,
    HiOutlineLightBulb,
    HiOutlineSparkles,
    HiOutlineBookOpen,
    HiOutlineLink,
    HiOutlineChevronRight,
    HiOutlineCheck,
} from "react-icons/hi";
import { HiOutlineMicrophone } from "react-icons/hi2";

/* ─── Step Indicator ──────────────────────────────────────────────── */
const steps = [
    { id: 1, label: "Course Setup" },
    { id: 2, label: "Description" },
    { id: 3, label: "Outline" },
];

function StepIndicator({ current }: { current: number }) {
    return (
        <div className="flex items-center justify-center gap-0 mb-10">
            {steps.map((step, idx) => {
                const done = step.id < current;
                const active = step.id === current;
                return (
                    <React.Fragment key={step.id}>
                        <div className="flex flex-col items-center">
                            <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300 ${done
                                    ? "bg-emerald-500 border-emerald-500 text-white"
                                    : active
                                        ? "bg-white border-brand-500 text-brand-600 shadow-lg shadow-brand-500/20"
                                        : "bg-gray-100 border-gray-200 text-gray-400"
                                    }`}
                            >
                                {done ? <HiOutlineCheck className="w-5 h-5" /> : step.id}
                            </div>
                            <span
                                className={`mt-1.5 text-xs font-semibold ${active
                                    ? "text-brand-600"
                                    : done
                                        ? "text-emerald-600"
                                        : "text-gray-400"
                                    }`}
                            >
                                {step.label}
                            </span>
                        </div>
                        {idx < steps.length - 1 && (
                            <div
                                className={`h-0.5 w-20 mx-1 mb-5 transition-all duration-500 ${done ? "bg-emerald-400" : "bg-gray-200"
                                    }`}
                            />
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
}

/* ─── Field wrapper ───────────────────────────────────────────────── */
function FieldWrap({
    icon,
    label,
    error,
    children,
}: {
    icon: React.ReactNode;
    label: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <span className="text-brand-500">{icon}</span>
                {label}
            </label>
            {children}
            {error && (
                <p className="text-xs text-red-500 flex items-center gap-1">
                    <span>⚠</span> {error}
                </p>
            )}
        </div>
    );
}

const inputClass =
    "w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all placeholder:text-gray-400";

const selectClass =
    "w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all appearance-none cursor-pointer";

/* ─── Validation ──────────────────────────────────────────────────── */
const validationSchema = Yup.object({
    topic: Yup.string()
        .required("Course topic is required")
        .min(5, "At least 5 characters")
        .max(100, "Maximum 100 characters"),
    degree: Yup.string().required("Degree is required"),
    mode_of_delivery: Yup.string().required("Mode of delivery is required"),
    language: Yup.string().required("Language is required"),
    skills: Yup.string().required("Skill level is required"),
    allocated_time: Yup.number()
        .typeError("Must be a number")
        .required("Allocated time is required")
        .min(5, "Minimum 5 hours")
        .max(200, "Maximum 200 hours"),
    tone: Yup.string().required("Tone is required"),
    weblinks: Yup.string()
        .nullable()
        .transform((value, original) => (original === "" ? null : value))
        .test("valid-urls", "Enter valid comma-separated URLs", (value) => {
            if (!value) return true;
            const urls = value.split(",").map((u) => u.trim());
            const regex =
                /^(https?:\/\/)?([\w-]+(\.[\w-]+)+)(:[0-9]+)?(\/[\w\-._~:/?#[\]@!$&'()*+,;=]*)?$/i;
            return urls.every((u) => regex.test(u));
        }),
});

/* ─── Page ────────────────────────────────────────────────────────── */
export default function CreateCoursePage() {
    const router = useRouter();
    const [submitError, setSubmitError] = useState<string | null>(null);

    const formik = useFormik({
        initialValues: {
            topic: "",
            degree: "bachelor",
            mode_of_delivery: "asynchronous",
            language: "English",
            skills: "foundational",
            allocated_time: "10",
            tone: "formal",
            weblinks: "",
        },
        validationSchema,
        onSubmit: async (values, { setSubmitting }) => {
            setSubmitError(null);
            try {
                const { email } = getMail();
                const payload = {
                    ...values,
                    email,
                    no_of_modules: "8",
                    taxonomy: "bloom",
                    outline: "inquiry",
                    learning_approach: "design",
                    allocated_time: String(values.allocated_time),
                };

                const res = await fetch(
                    `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/create`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload),
                    }
                );

                const result = await res.json();
                if (!res.ok || result.status >= 400) {
                    throw new Error(result.message || "Failed to create course");
                }

                const courseId = result.data?.course_id;
                toast.success("Course created successfully!");
                router.push(
                    `/admin/courses/course-description?courseId=${courseId}`
                );
            } catch (err: unknown) {
                const errorMsg = err instanceof Error ? err.message : "Something went wrong";
                setSubmitError(errorMsg);
                toast.error(errorMsg);
            } finally {
                setSubmitting(false);
            }
        },
    });

    const f = formik;

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 flex items-start justify-center py-10 px-4">
            <div className="w-full max-w-3xl">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center gap-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-4">
                        <HiOutlineSparkles className="w-3.5 h-3.5" />
                        AI-Powered Course Builder
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                        Create a New Course
                    </h1>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Fill in the details below — our AI will do the heavy lifting.
                    </p>
                </div>

                <StepIndicator current={1} />

                {/* Card */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl shadow-gray-200/60 dark:shadow-black/30 border border-gray-100 dark:border-gray-800 overflow-hidden">
                    {/* Card header strip */}
                    <div className="h-1.5 bg-gradient-to-r from-brand-400 via-violet-500 to-indigo-500" />

                    <form onSubmit={f.handleSubmit} className="p-8 flex flex-col gap-6">
                        {/* Course Topic */}
                        <FieldWrap
                            icon={<HiOutlineMicrophone className="w-4 h-4" />}
                            label="Course Topic"
                            error={f.touched.topic ? f.errors.topic : undefined}
                        >
                            <input
                                id="topic"
                                name="topic"
                                type="text"
                                placeholder="e.g. Introduction to Machine Learning"
                                value={f.values.topic}
                                onChange={f.handleChange}
                                onBlur={f.handleBlur}
                                className={`${inputClass} ${f.touched.topic && f.errors.topic
                                    ? "border-red-400 focus:ring-red-400/30"
                                    : ""
                                    }`}
                            />
                        </FieldWrap>

                        {/* Row: Degree + Mode */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <FieldWrap
                                icon={<HiOutlineAcademicCap className="w-4 h-4" />}
                                label="Degree in Education"
                                error={f.touched.degree ? f.errors.degree : undefined}
                            >
                                <div className="relative">
                                    <select
                                        id="degree"
                                        name="degree"
                                        value={f.values.degree}
                                        onChange={f.handleChange}
                                        onBlur={f.handleBlur}
                                        className={selectClass}
                                    >
                                        <option value="bachelor">Bachelor&apos;s</option>
                                        <option value="master">Master&apos;s</option>
                                        <option value="doctoral">Doctoral</option>
                                        <option value="associate">Associate</option>
                                        <option value="certificate">Certificate</option>
                                    </select>
                                    <HiOutlineChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
                                </div>
                            </FieldWrap>

                            <FieldWrap
                                icon={<HiOutlineBookOpen className="w-4 h-4" />}
                                label="Mode of Delivery"
                                error={
                                    f.touched.mode_of_delivery
                                        ? f.errors.mode_of_delivery
                                        : undefined
                                }
                            >
                                <div className="relative">
                                    <select
                                        id="mode_of_delivery"
                                        name="mode_of_delivery"
                                        value={f.values.mode_of_delivery}
                                        onChange={f.handleChange}
                                        onBlur={f.handleBlur}
                                        className={selectClass}
                                    >
                                        <option value="asynchronous">Asynchronous</option>
                                        <option value="synchronous">Synchronous</option>
                                        <option value="face_to_face">Face to Face</option>
                                        <option value="hybrid">Hybrid</option>
                                    </select>
                                    <HiOutlineChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
                                </div>
                            </FieldWrap>
                        </div>

                        {/* Row: Language + Skill */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <FieldWrap
                                icon={<HiOutlineGlobeAlt className="w-4 h-4" />}
                                label="Language"
                                error={f.touched.language ? f.errors.language : undefined}
                            >
                                <div className="relative">
                                    <select
                                        id="language"
                                        name="language"
                                        value={f.values.language}
                                        onChange={f.handleChange}
                                        onBlur={f.handleBlur}
                                        className={selectClass}
                                    >
                                        <option value="English">English</option>
                                        <option value="Spanish">Spanish</option>
                                        <option value="French">French</option>
                                        <option value="German">German</option>
                                        <option value="Arabic">Arabic</option>
                                        <option value="Chinese">Chinese</option>
                                    </select>
                                    <HiOutlineChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
                                </div>
                            </FieldWrap>

                            <FieldWrap
                                icon={<HiOutlineLightBulb className="w-4 h-4" />}
                                label="Skill Development"
                                error={f.touched.skills ? f.errors.skills : undefined}
                            >
                                <div className="relative">
                                    <select
                                        id="skills"
                                        name="skills"
                                        value={f.values.skills}
                                        onChange={f.handleChange}
                                        onBlur={f.handleBlur}
                                        className={selectClass}
                                    >
                                        <option value="foundational">Foundational Level</option>
                                        <option value="proficient">Proficient Level</option>
                                        <option value="expert">Expert Level</option>
                                    </select>
                                    <HiOutlineChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
                                </div>
                            </FieldWrap>
                        </div>

                        {/* Row: Allocated Time + Tone */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <FieldWrap
                                icon={<HiOutlineClock className="w-4 h-4" />}
                                label="Allocated Time (hours)"
                                error={
                                    f.touched.allocated_time
                                        ? f.errors.allocated_time
                                        : undefined
                                }
                            >
                                <input
                                    id="allocated_time"
                                    name="allocated_time"
                                    type="number"
                                    min={5}
                                    max={200}
                                    placeholder="e.g. 40"
                                    value={f.values.allocated_time}
                                    onChange={f.handleChange}
                                    onBlur={f.handleBlur}
                                    className={`${inputClass} ${f.touched.allocated_time && f.errors.allocated_time
                                        ? "border-red-400 focus:ring-red-400/30"
                                        : ""
                                        }`}
                                />
                            </FieldWrap>

                            <FieldWrap
                                icon={<HiOutlineSparkles className="w-4 h-4" />}
                                label="Tone"
                                error={f.touched.tone ? f.errors.tone : undefined}
                            >
                                <div className="relative">
                                    <select
                                        id="tone"
                                        name="tone"
                                        value={f.values.tone}
                                        onChange={f.handleChange}
                                        onBlur={f.handleBlur}
                                        className={selectClass}
                                    >
                                        <option value="formal">Formal</option>
                                        <option value="informal">Informal</option>
                                        <option value="descriptive">Descriptive</option>
                                        <option value="didactic">Didactic</option>
                                        <option value="conversational">Conversational</option>
                                    </select>
                                    <HiOutlineChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
                                </div>
                            </FieldWrap>
                        </div>

                        {/* Weblinks */}
                        <FieldWrap
                            icon={<HiOutlineLink className="w-4 h-4" />}
                            label="Reference Weblinks (optional, comma-separated)"
                            error={f.touched.weblinks ? f.errors.weblinks : undefined}
                        >
                            <input
                                id="weblinks"
                                name="weblinks"
                                type="text"
                                placeholder="https://example.com, https://another.com"
                                value={f.values.weblinks}
                                onChange={f.handleChange}
                                onBlur={f.handleBlur}
                                className={inputClass}
                            />
                        </FieldWrap>

                        {/* Error */}
                        {submitError && (
                            <div className="flex items-start gap-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm rounded-xl p-4">
                                <span className="text-lg leading-none">⚠️</span>
                                <span>{submitError}</span>
                            </div>
                        )}

                        {/* Submit */}
                        <div className="flex justify-end pt-2">
                            <button
                                type="submit"
                                disabled={f.isSubmitting}
                                className="inline-flex items-center gap-2.5 bg-gradient-to-r from-brand-500 to-violet-600 hover:from-brand-600 hover:to-violet-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm px-8 py-3 rounded-xl shadow-lg shadow-brand-500/25 hover:shadow-xl hover:shadow-brand-500/30 transition-all duration-200 active:scale-[.98]"
                            >
                                {f.isSubmitting ? (
                                    <>
                                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <HiOutlineSparkles className="w-4 h-4" />
                                        Continue to Description
                                        <HiOutlineChevronRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Footer note */}
                <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-6">
                    Step 1 of 3 — You can always come back and edit this later.
                </p>
            </div>
        </div>
    );
}
