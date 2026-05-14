"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { courseDetails } from "@/redux/courseSlice";
import {
    HiOutlineSparkles,
    HiOutlineCheck,
    HiOutlineChevronLeft,
    HiOutlineRocketLaunch,
    HiOutlinePuzzlePiece,
    HiOutlineBeaker,
    HiOutlineAdjustmentsHorizontal,
    HiOutlineChartBar,
    HiOutlineSquares2X2,
    HiOutlineQuestionMarkCircle,
} from "react-icons/hi2";

/* ─── Step Indicator ──────────────────────────────────────────────── */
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

/* ─── Chip selector ───────────────────────────────────────────────── */
function ChipGroup({
    options,
    value,
    onChange,
    multi = false,
}: {
    options: { label: string; value: string }[];
    value: string | string[];
    onChange: (v: string | string[]) => void;
    multi?: boolean;
}) {
    const selected = Array.isArray(value) ? value : [value];
    const toggle = (v: string) => {
        if (multi) {
            const arr = Array.isArray(value) ? value : [];
            onChange(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
        } else {
            onChange(v);
        }
    };
    return (
        <div className="flex flex-wrap gap-2">
            {options.map((opt) => {
                const active = selected.includes(opt.value);
                return (
                    <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggle(opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-200 ${active
                            ? "bg-brand-500 border-brand-500 text-white shadow-md shadow-brand-500/20"
                            : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-400 hover:text-brand-600"
                            }`}
                    >
                        {opt.label}
                    </button>
                );
            })}
        </div>
    );
}

/* ─── Number stepper ──────────────────────────────────────────────── */
function NumberStepper({
    value,
    onChange,
    min,
    max,
    label,
}: {
    value: number;
    onChange: (v: number) => void;
    min: number;
    max: number;
    label: string;
}) {
    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                onClick={() => onChange(Math.max(min, value - 1))}
                className="w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 font-bold text-lg leading-none transition-all"
            >
                −
            </button>
            <div className="flex-1 text-center">
                <div className="text-2xl font-extrabold text-gray-900 dark:text-white tabular-nums">
                    {value}
                </div>
                <div className="text-[10px] text-gray-400 uppercase tracking-wider">
                    {label}
                </div>
            </div>
            <button
                type="button"
                onClick={() => onChange(Math.min(max, value + 1))}
                className="w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 font-bold text-lg leading-none transition-all"
            >
                +
            </button>
        </div>
    );
}

/* ─── Section card wrapper ─────────────────────────────────────────── */
function SectionCard({
    icon,
    title,
    subtitle,
    accentClass,
    children,
}: {
    icon: React.ReactNode;
    title: string;
    subtitle: string;
    accentClass: string;
    children: React.ReactNode;
}) {
    return (
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg shadow-gray-200/60 dark:shadow-black/30 border border-gray-100 dark:border-gray-800 overflow-hidden">
            <div className={`h-1 ${accentClass}`} />
            <div className="p-5">
                <div className="flex items-center gap-2.5 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
                        {icon}
                    </div>
                    <div>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">
                            {title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {subtitle}
                        </p>
                    </div>
                </div>
                {children}
            </div>
        </div>
    );
}

/* ─── Form values type ─────────────────────────────────────────────── */
interface OutlineForm {
    outline: string;
    learning_approach: string;
    type_of_assessment: string[];
    level_of_difficulty: string;
    no_of_modules: number;
    no_of_questions: number;
}

/* ─── Page ─────────────────────────────────────────────────────────── */
export default function CourseOutlinePage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const courseId = searchParams.get("courseId");
    const dispatch = useAppDispatch();
    const courseDetail = useAppSelector((s) => s.course.courseDetail);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const defaultValues = useMemo<OutlineForm>(
        () => ({
            outline: courseDetail?.outline || "inquiry",
            learning_approach: courseDetail?.learning_approach || "design",
            type_of_assessment: courseDetail?.type_of_assessment
                ? courseDetail.type_of_assessment.split(",").map((x) => x.trim())
                : ["mcq"],
            level_of_difficulty: courseDetail?.level_of_difficulty || "average",
            no_of_modules:
                typeof courseDetail?.no_of_modules === "number"
                    ? courseDetail.no_of_modules
                    : courseDetail?.no_of_modules
                        ? parseInt(String(courseDetail.no_of_modules))
                        : 8,
            no_of_questions:
                typeof courseDetail?.no_of_questions === "number"
                    ? courseDetail.no_of_questions
                    : courseDetail?.no_of_questions
                        ? parseInt(String(courseDetail.no_of_questions))
                        : 10,
        }),
        [courseDetail]
    );

    const [form, setForm] = useState<OutlineForm>(defaultValues);

    useEffect(() => {
        if (courseId) dispatch(courseDetails(courseId));
    }, [dispatch, courseId]);

    useEffect(() => {
        setForm(defaultValues);
    }, [defaultValues]);

    const update = <K extends keyof OutlineForm>(key: K, val: OutlineForm[K]) => {
        setForm((prev) => ({ ...prev, [key]: val }));
        setError(null);
    };

    const handleSubmit = async () => {
        if (!courseId) return;
        if (!form.outline || !form.learning_approach) {
            setError("Please select both Content Outline and Learning Approach.");
            return;
        }
        if (!form.type_of_assessment.length) {
            setError("Please select at least one Assessment Type.");
            return;
        }
        setSaving(true);
        setError(null);
        try {
            const payload = {
                ...form,
                type_of_assessment: form.type_of_assessment.join(","),
                no_of_modules: String(form.no_of_modules),
                no_of_questions: String(form.no_of_questions),
            };
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_BASE_API_URL}/course/update/${courseId}?step=3`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                }
            );
            const result = await res.json();
            if (!res.ok || result.status >= 400)
                throw new Error(result.message || "Failed to save outline");

            toast.success("Course outline saved successfully!");
            setSuccess(true);
            setTimeout(() => {
                router.push("/admin/library");
            }, 600);
        } catch (e: unknown) {
            const errorMsg = e instanceof Error ? e.message : "Save failed";
            setError(errorMsg);
            toast.error(errorMsg);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 flex items-start justify-center py-10 px-4">
            <div className="w-full max-w-3xl">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center gap-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-4">
                        <HiOutlineSparkles className="w-3.5 h-3.5" />
                        AI-Powered Course Builder
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                        Course Outline
                    </h1>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Configure learning design, assessments, and structure.
                    </p>
                </div>

                <StepIndicator current={3} />

                <div className="flex flex-col gap-5">
                    {/* Content Outline */}
                    <SectionCard
                        icon={<HiOutlinePuzzlePiece className="w-4 h-4 text-brand-500" />}
                        title="Content Outline"
                        subtitle="Choose the instructional design framework"
                        accentClass="bg-gradient-to-r from-brand-400 to-violet-500"
                    >
                        <ChipGroup
                            options={[
                                { label: "Inquiry-based", value: "inquiry" },
                                { label: "ADDIE Model", value: "addie" },
                                { label: "Modular Design", value: "modular" },
                            ]}
                            value={form.outline}
                            onChange={(v) => update("outline", v as string)}
                        />
                    </SectionCard>

                    {/* Learning Approach */}
                    <SectionCard
                        icon={<HiOutlineBeaker className="w-4 h-4 text-violet-500" />}
                        title="Learning Approach"
                        subtitle="How learners will engage with the material"
                        accentClass="bg-gradient-to-r from-violet-400 to-purple-500"
                    >
                        <ChipGroup
                            options={[
                                { label: "Design Thinking", value: "design" },
                                { label: "Project-based", value: "project" },
                                { label: "Competency-based", value: "competency" },
                                { label: "21st Century Learning", value: "21century" },
                                { label: "Interdisciplinary", value: "interdisciplinary" },
                            ]}
                            value={form.learning_approach}
                            onChange={(v) => update("learning_approach", v as string)}
                        />
                    </SectionCard>

                    {/* Assessment Type */}
                    <SectionCard
                        icon={
                            <HiOutlineAdjustmentsHorizontal className="w-4 h-4 text-amber-500" />
                        }
                        title="Assessment Type"
                        subtitle="Select one or more assessment formats (multi-select)"
                        accentClass="bg-gradient-to-r from-amber-400 to-orange-500"
                    >
                        <ChipGroup
                            multi
                            options={[
                                { label: "Multiple Choice (MCQ)", value: "mcq" },
                                { label: "Fill-in-the-Blanks", value: "fill-in-the-blanks" },
                                { label: "True / False", value: "true-false" },
                                { label: "Short Essay", value: "short-essay" },
                            ]}
                            value={form.type_of_assessment}
                            onChange={(v) => update("type_of_assessment", v as string[])}
                        />
                    </SectionCard>

                    {/* Difficulty */}
                    <SectionCard
                        icon={<HiOutlineChartBar className="w-4 h-4 text-rose-500" />}
                        title="Level of Difficulty"
                        subtitle="Overall difficulty of this course"
                        accentClass="bg-gradient-to-r from-rose-400 to-pink-500"
                    >
                        <div className="flex gap-3">
                            {["easy", "average", "difficult"].map((level) => {
                                const labels: Record<string, string> = {
                                    easy: "Easy",
                                    average: "Average",
                                    difficult: "Difficult",
                                };
                                const colors: Record<string, string> = {
                                    easy: "from-emerald-500 to-teal-600",
                                    average: "from-amber-500 to-orange-600",
                                    difficult: "from-rose-500 to-pink-600",
                                };
                                const active = form.level_of_difficulty === level;
                                return (
                                    <button
                                        key={level}
                                        type="button"
                                        onClick={() => update("level_of_difficulty", level)}
                                        className={`flex-1 py-3 rounded-xl text-sm font-bold border-2 transition-all duration-200 ${active
                                            ? `bg-gradient-to-r ${colors[level]} border-transparent text-white shadow-lg`
                                            : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300"
                                            }`}
                                    >
                                        {labels[level]}
                                    </button>
                                );
                            })}
                        </div>
                    </SectionCard>

                    {/* Modules & Questions */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg shadow-gray-200/60 dark:shadow-black/30 border border-gray-100 dark:border-gray-800 overflow-hidden">
                            <div className="h-1 bg-gradient-to-r from-sky-400 to-blue-500" />
                            <div className="p-5">
                                <div className="flex items-center gap-2 mb-4">
                                    <HiOutlineSquares2X2 className="w-4 h-4 text-sky-500" />
                                    <p className="text-sm font-bold text-gray-800 dark:text-white">
                                        Modules
                                    </p>
                                </div>
                                <NumberStepper
                                    value={form.no_of_modules}
                                    onChange={(v) => update("no_of_modules", v)}
                                    min={1}
                                    max={20}
                                    label="modules"
                                />
                                <p className="text-[10px] text-gray-400 text-center mt-3">
                                    Range: 1 – 20 modules
                                </p>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg shadow-gray-200/60 dark:shadow-black/30 border border-gray-100 dark:border-gray-800 overflow-hidden">
                            <div className="h-1 bg-gradient-to-r from-indigo-400 to-violet-500" />
                            <div className="p-5">
                                <div className="flex items-center gap-2 mb-4">
                                    <HiOutlineQuestionMarkCircle className="w-4 h-4 text-indigo-500" />
                                    <p className="text-sm font-bold text-gray-800 dark:text-white">
                                        Questions
                                    </p>
                                </div>
                                <NumberStepper
                                    value={form.no_of_questions}
                                    onChange={(v) => update("no_of_questions", v)}
                                    min={1}
                                    max={50}
                                    label="questions"
                                />
                                <p className="text-[10px] text-gray-400 text-center mt-3">
                                    Range: 1 – 50 questions
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="flex items-start gap-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm rounded-xl p-4 mt-5">
                        <span className="text-lg leading-none">⚠️</span>
                        <span>{error}</span>
                    </div>
                )}

                {/* Navigation */}
                <div className="flex items-center justify-between mt-8">
                    <button
                        onClick={() =>
                            router.push(
                                `/admin/courses/course-description?courseId=${courseId}`
                            )
                        }
                        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-5 py-2.5 rounded-xl shadow-sm hover:shadow transition-all duration-200"
                    >
                        <HiOutlineChevronLeft className="w-4 h-4" />
                        Back
                    </button>

                    <button
                        onClick={handleSubmit}
                        disabled={saving}
                        className={`inline-flex items-center gap-2.5 font-semibold text-sm px-8 py-3 rounded-xl shadow-lg transition-all duration-200 active:scale-[.98] ${success
                            ? "bg-emerald-500 text-white shadow-emerald-500/25"
                            : "bg-gradient-to-r from-indigo-500 via-brand-500 to-violet-600 hover:from-indigo-600 hover:via-brand-600 hover:to-violet-700 text-white shadow-brand-500/25 hover:shadow-xl"
                            } disabled:opacity-60 disabled:cursor-not-allowed`}
                    >
                        {saving ? (
                            <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Generating Course...
                            </>
                        ) : success ? (
                            <>
                                <HiOutlineCheck className="w-4 h-4" />
                                Course Created!
                            </>
                        ) : (
                            <>
                                <HiOutlineRocketLaunch className="w-4 h-4" />
                                Create Course
                                <HiOutlineSparkles className="w-4 h-4" />
                            </>
                        )}
                    </button>
                </div>

                <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-6">
                    Step 3 of 3 — After submission the AI will generate your full course.
                </p>
            </div>
        </div>
    );
}
