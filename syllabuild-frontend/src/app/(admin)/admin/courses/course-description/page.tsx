"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { courseDetails } from "@/redux/courseSlice";
import { IconButton, Tooltip } from "@mui/material";
import { ArrowBack } from "@mui/icons-material";
import {
    HiOutlineSparkles,
    HiOutlineCheck,
    HiOutlineChevronLeft,
    HiOutlineChevronRight,
    HiOutlineDocumentText,
    HiOutlineClipboardDocumentList,
    HiOutlineBeaker,
    HiArrowPath,
} from "react-icons/hi2";

/* ─── Step Indicator (shared style) ──────────────────────────────── */
const stepsConfig = [
    { id: 1, label: "Course Setup" },
    { id: 2, label: "Description" },
    { id: 3, label: "Outline" },
];

function StepIndicator({ current }: { current: number }) {
    return (
        <div className="flex items-center justify-center gap-0 mb-10">
            {stepsConfig.map((step, idx) => {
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
                        {idx < stepsConfig.length - 1 && (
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

/* ─── Taxonomy options ────────────────────────────────────────────── */
const taxonomyOptions = [
    { label: "Revised Bloom's Taxonomy", value: "bloom" },
    { label: "Solo Taxonomy", value: "solo" },
    { label: "Webb's Depth of Knowledge", value: "webb" },
];

/* ─── Page ────────────────────────────────────────────────────────── */
export default function CourseDescriptionPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const courseId = searchParams.get("courseId");
    const dispatch = useAppDispatch();
    const courseDetail = useAppSelector((s) => s.course.courseDetail);

    const [taxonomy, setTaxonomy] = useState("bloom");
    const [contentDescription, setContentDescription] = useState("");
    const [contentOutcomes, setContentOutcomes] = useState("");
    const [generating, setGenerating] = useState<
        null | "content_description" | "content_outcomes"
    >(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    /* Fetch course on mount */
    useEffect(() => {
        if (courseId) dispatch(courseDetails(courseId));
    }, [dispatch, courseId]);

    /* Sync state when redux updates */
    useEffect(() => {
        if (courseDetail) {
            setContentDescription(courseDetail.content_description || "");
            setContentOutcomes(courseDetail.content_outcomes || "");
            setTaxonomy(courseDetail.taxonomy || "bloom");
        }
    }, [courseDetail]);

    /* AI Generate */
    const generateAI = async (type: "content_description" | "content_outcomes") => {
        if (!courseId) return;
        setGenerating(type);
        setError(null);
        try {
            const payload: Record<string, string> = { field_type: type };
            if (type === "content_outcomes") payload.taxonomy = taxonomy;

            const res = await fetch(
                `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/generate-ai?course_id=${courseId}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                }
            );
            const result = await res.json();
            if (!res.ok || result.status >= 400)
                throw new Error(result.message || "AI generation failed");

            if (type === "content_description") {
                setContentDescription(result?.data?.content_description || "");
            } else {
                setContentOutcomes(result?.data?.content_outcomes || "");
            }
        } catch (e: unknown) {
            setError(e instanceof Error ? e.message : "AI generation failed");
        } finally {
            setGenerating(null);
        }
    };

    /* Save & Proceed */
    const saveAndProceed = async () => {
        if (!courseId) return;
        if (!contentDescription.trim() || !contentOutcomes.trim()) {
            setError("Please fill in both Content Description and Content Outcomes before proceeding.");
            return;
        }
        setSaving(true);
        setError(null);
        try {
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/update/${courseId}?step=2`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        taxonomy,
                        content_description: contentDescription,
                        content_outcomes: contentOutcomes,
                    }),
                }
            );
            const result = await res.json();
            if (!res.ok || result.status >= 400)
                throw new Error(result.message || "Failed to save");

            setSuccess(true);
            setTimeout(() => {
                router.push(`/admin/courses/course-outline?courseId=${courseId}`);
            }, 400);
        } catch (e: unknown) {
            setError(e instanceof Error ? e.message : "Save failed");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 flex items-start justify-center py-10 px-4">
            <div className="w-full max-w-3xl">
                <div className="flex items-center justify-between mb-8">
                    <div className="flex-1 text-center">
                        <div className="inline-flex items-center gap-2 bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-4">
                            <HiOutlineSparkles className="w-3.5 h-3.5" />
                            AI-Powered Course Builder
                        </div>
                        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                            Course Description
                        </h1>
                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                            Use AI to generate professional descriptions or write your own.
                        </p>
                    </div>
                    <div className="absolute right-10 top-10">
                        <Tooltip title="Back">
                            <IconButton
                                onClick={() => router.back()}
                                color="primary"
                                size="small"
                                className="bg-white shadow-sm hover:bg-gray-50 border border-gray-100"
                            >
                                <ArrowBack />
                            </IconButton>
                        </Tooltip>
                    </div>
                </div>

                <StepIndicator current={2} />

                {/* Content Description Card */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl shadow-gray-200/60 dark:shadow-black/30 border border-gray-100 dark:border-gray-800 overflow-hidden mb-6">
                    <div className="h-1.5 bg-gradient-to-r from-sky-400 via-brand-500 to-violet-500" />

                    <div className="p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-500/10 flex items-center justify-center">
                                    <HiOutlineDocumentText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                                        Content Description
                                    </h2>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        Overview of the course content
                                    </p>
                                </div>
                            </div>

                            {/* AI Generate Button */}
                            <button
                                onClick={() => generateAI("content_description")}
                                disabled={generating !== null || !courseId}
                                className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-brand-600 hover:from-sky-600 hover:to-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-md shadow-sky-500/20 transition-all duration-200 active:scale-[.98]"
                            >
                                {generating === "content_description" ? (
                                    <>
                                        <HiArrowPath className="w-3.5 h-3.5 animate-spin" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <HiOutlineSparkles className="w-3.5 h-3.5" />
                                        Generate with AI
                                    </>
                                )}
                            </button>
                        </div>

                        <textarea
                            rows={6}
                            value={contentDescription}
                            onChange={(e) => {
                                setContentDescription(e.target.value);
                                setError(null);
                            }}
                            placeholder="Describe what this course covers, its objectives, and who it's intended for…"
                            className="w-full px-4 py-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 resize-y transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600"
                        />
                    </div>
                </div>

                {/* Content Outcomes Card */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl shadow-gray-200/60 dark:shadow-black/30 border border-gray-100 dark:border-gray-800 overflow-hidden mb-6">
                    <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />

                    <div className="p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center">
                                    <HiOutlineClipboardDocumentList className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                                        Content Outcomes
                                    </h2>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        Learning objectives learners will achieve
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => generateAI("content_outcomes")}
                                disabled={generating !== null || !courseId}
                                className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-md shadow-emerald-500/20 transition-all duration-200 active:scale-[.98]"
                            >
                                {generating === "content_outcomes" ? (
                                    <>
                                        <HiArrowPath className="w-3.5 h-3.5 animate-spin" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <HiOutlineSparkles className="w-3.5 h-3.5" />
                                        Generate with AI
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Taxonomy selector */}
                        <div className="mb-4">
                            <label className="flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 uppercase tracking-wider">
                                <HiOutlineBeaker className="w-3.5 h-3.5 text-teal-500" />
                                Taxonomy Framework
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {taxonomyOptions.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setTaxonomy(opt.value)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-200 ${taxonomy === opt.value
                                            ? "bg-teal-500 border-teal-500 text-white shadow-md shadow-teal-500/20"
                                            : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-teal-400 hover:text-teal-600"
                                            }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <textarea
                            rows={6}
                            value={contentOutcomes}
                            onChange={(e) => {
                                setContentOutcomes(e.target.value);
                                setError(null);
                            }}
                            placeholder="List the learning outcomes — what will learners be able to do after completing this course…"
                            className="w-full px-4 py-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 resize-y transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600"
                        />
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="flex items-start gap-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm rounded-xl p-4 mb-4">
                        <span className="text-lg leading-none">⚠️</span>
                        <span>{error}</span>
                    </div>
                )}

                {/* Navigation */}
                <div className="flex items-center justify-end">

                    <button
                        onClick={saveAndProceed}
                        disabled={saving || generating !== null}
                        className={`inline-flex items-center gap-2.5 font-semibold text-sm px-8 py-3 rounded-xl shadow-lg transition-all duration-200 active:scale-[.98] ${success
                            ? "bg-emerald-500 text-white shadow-emerald-500/25"
                            : "bg-gradient-to-r from-brand-500 to-violet-600 hover:from-brand-600 hover:to-violet-700 text-white shadow-brand-500/25 hover:shadow-xl"
                            } disabled:opacity-60 disabled:cursor-not-allowed`}
                    >
                        {saving ? (
                            <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Saving...
                            </>
                        ) : success ? (
                            <>
                                <HiOutlineCheck className="w-4 h-4" />
                                Saved!
                            </>
                        ) : (
                            <>
                                Save & Continue
                                <HiOutlineChevronRight className="w-4 h-4" />
                            </>
                        )}
                    </button>
                </div>

                <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-6">
                    Step 2 of 3 — Use AI generation or write your own content.
                </p>
            </div>
        </div>
    );
}
