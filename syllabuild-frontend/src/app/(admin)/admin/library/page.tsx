"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  Course,
  courseDetails,
  deleteCourse,
  downloadImscc,
  fetchCourses,
  getMail,
  importCourse,
} from "@/redux/courseSlice";
import swal from "sweetalert";

import {
  HiOutlineMagnifyingGlass,
  HiOutlineFunnel,
  HiOutlineInformationCircle,
  HiOutlineArrowPath,
  HiOutlineEye,
  HiOutlinePencilSquare,
  HiOutlineArrowDownTray,
  HiOutlineTrash,
  HiOutlineArrowUpTray,
  HiOutlineDocumentText,
  HiOutlineEllipsisVertical,
} from "react-icons/hi2";
import { CircularProgress } from "@mui/material";
import CourseProgress from "./course-progress";

/* ─── Dictionaries ──────────────────────────────────────────────────────── */

const modalDataFormate: { [key: string]: string } = {
  foundational: "Foundational Level",
  proficient: "Proficient Level",
  expert: "Expert Level",
  bachelor: "Bachelor's",
  master: "Master's",
  doctoral: "Doctoral",
  asynchronous: "Asynchronous",
  synchronous: "Synchronous",
  face_to_face: "Face to Face",
  design: "Design Thinking Process",
  project: "Project-based Approach",
  competency: "Competency-based Approach",
  "21century": "21st century learning",
  interdisciplinary: "Interdisciplinary Approach",
  bloom: "Revised Bloom's Taxonomy",
  solo: "Solo Taxonomy",
  webb: "Webb's Depth of Knowledge",
  inquiry: "Inquiry-based",
  addie: "ADDIE Model",
  modular: "Modular Design",
  mcq: "Multiple Choice Questions",
  fill_in_the_blanks: "Fill-in-the-Blanks",
  true_false: "True/False",
  short_essay: "Short Essay",
  easy: "Easy",
  average: "Average",
  difficult: "Difficult",
};

const menuOptions = [
  { action: "Info", icon: HiOutlineInformationCircle },
  { action: "Progress", icon: HiOutlineArrowPath },
  { action: "View", icon: HiOutlineEye },
  { action: "Edit", icon: HiOutlinePencilSquare },
  { action: "Markdown Edit", icon: HiOutlinePencilSquare },
  { action: "Import", icon: HiOutlineArrowUpTray },
  { action: "Download", icon: HiOutlineArrowDownTray },
  { action: "Delete", icon: HiOutlineTrash, danger: true },
];

const statusColors: Record<string, string> = {
  Ready:
    "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30",
  Processing:
    "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30",
  Pending:
    "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700",
  Failed:
    "bg-red-100 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30",
  Deleted:
    "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-400 dark:border-rose-500/30",
  Published:
    "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-400 dark:border-indigo-500/30",
  Unpublished:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
};

/* ─── Page Component ────────────────────────────────────────────────────── */

export default function MyLibrary() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { listStatus } = useAppSelector((state) => state.course);
  const coursesDetail = useAppSelector((state) => state.course.courseDetail);

  // States
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [tempId, setTempID] = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [courseStatus, setCourseStatus] = useState<string>("");
  const [downloadingCourseId, setDownloadingCourseId] = useState<string | null>(
    null,
  );

  // Menu States
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    show: boolean;
    item: string | null;
  }>({ x: 0, y: 0, show: false, item: null });
  const [downloadMenu, setDownloadMenu] = useState<{
    x: number;
    y: number;
    show: boolean;
  }>({ x: 0, y: 0, show: false });
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const downloadMenuRef = useRef<HTMLDivElement>(null);
  const observerTarget = useRef<HTMLDivElement>(null);

  // Pagination & Filters
  const [hasMore, setHasMore] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [progressTaskId, setProgressTaskId] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState<{
    searchTerm?: string;
    course_status:
    | "Ready"
    | "Processing"
    | "Pending"
    | "Failed"
    | "Deleted"
    | "Published"
    | "Unpublished";
    limit?: number;
    offset?: number;
  }>({
    searchTerm: "",
    course_status: "Ready",
    limit: 10,
    offset: 0,
  });

  /* ─── Data Fetching ───────────────────────────────────────────────────── */

  useEffect(() => {
    if (courseId) dispatch(courseDetails(courseId));
  }, [dispatch, courseId, openModal]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchTerm((prev) => ({
        ...prev,
        searchTerm: searchInput,
        offset: 0,
      }));
      setHasMore(true);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    const doFetch = async () => {
      if ((searchTerm.offset ?? 0) === 0) {
        setAllCourses([]); // Clear results on new search/filter
      } else {
        setIsFetchingMore(true);
      }

      try {
        const courses: Course[] = await dispatch(
          fetchCourses(searchTerm),
        ).unwrap();
        if (cancelled) return;

        if ((searchTerm.offset ?? 0) === 0) {
          setAllCourses(courses);
        } else {
          setAllCourses((prev) => [...prev, ...courses]);
        }
        setHasMore(courses.length >= (searchTerm.limit ?? 0));
      } catch (err) {
        console.error("Failed to fetch courses:", err);
      } finally {
        if (!cancelled) setIsFetchingMore(false);
      }
    };
    doFetch();
    return () => {
      cancelled = true;
    };
  }, [searchTerm, dispatch]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry.isIntersecting &&
          hasMore &&
          !isFetchingMore &&
          listStatus !== "loading"
        ) {
          setSearchTerm((prev) => ({
            ...prev,
            offset: (prev.offset ?? 0) + (prev.limit ?? 0),
          }));
        }
      },
      { threshold: 0.1, rootMargin: "100px" },
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) observer.observe(currentTarget);

    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [hasMore, isFetchingMore, listStatus]);

  /* ─── Handlers ────────────────────────────────────────────────────────── */

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(e.target as Node)
      ) {
        setContextMenu((prev) => ({ ...prev, show: false }));
      }
      // if (downloadMenuRef.current && !downloadMenuRef.current.contains(e.target as Node)) {
      //     setDownloadMenu((prev) => ({ ...prev, show: false }));
      // }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const openContextMenu = (
    e: React.MouseEvent,
    topic: string,
    cid: string,
    status: string,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setTempID(cid);
    setCourseStatus(status);

    // Position menu near cursor
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      show: true,
      item: topic,
    });
    setDownloadMenu({ ...downloadMenu, show: false });
  };

  const handleMenuClick = async (
    e: React.MouseEvent,
    action: string,
    cid: string,
  ) => {
    e.stopPropagation();
    setCourseId(cid);

    switch (action) {
      case "Info":
        setOpenModal(true);
        setContextMenu({ ...contextMenu, show: false });
        break;
      case "Progress":
        setCourseId(cid);
        setShowProgressModal(true);
        setContextMenu({ ...contextMenu, show: false });
        break;
      case "View":
        router.push(`/admin/courses/course-detail?courseId=${cid}`);
        setContextMenu({ ...contextMenu, show: false });
        break;
      case "Edit":
        router.push(`/admin/course-description/?courseId=${cid}`);
        setContextMenu({ ...contextMenu, show: false });
        break;
      case "Markdown Edit":
        router.push(`/admin/markdown-edit/?courseId=${cid}`);
        setContextMenu({ ...contextMenu, show: false });
        break;
      case "Import":
        dispatch(importCourse({ courseId: cid, userId: +getMail().userId }));
        setContextMenu({ ...contextMenu, show: false });
        break;
      case "Download":
        setDownloadMenu({
          x: e.clientX + 10,
          y: e.clientY + 10,
          show: true,
        });
        setContextMenu({ ...contextMenu, show: true });
        break;
      case "Delete":
        setContextMenu({ ...contextMenu, show: false });
        const willDelete = await swal({
          title: "Are you sure?",
          text: "Once deleted, you will not be able to recover this course!",
          icon: "warning",
          buttons: ["Cancel", "Yes, delete it!"],
          dangerMode: true,
        });
        if (willDelete) {
          await dispatch(deleteCourse(cid));
          swal("Deleted!", "Your course has been deleted.", "success");
          dispatch(fetchCourses(searchTerm));
        }
        break;
      default:
        setContextMenu({ ...contextMenu, show: false });
        break;
    }
  };

  const handleFormatDownload = (format: string) => {
    if (!courseId) return;
    setDownloadingCourseId(courseId);
    setDownloadMenu({ ...downloadMenu, show: false });

    dispatch(
      downloadImscc({
        courseId,
        topic: coursesDetail?.topic || "Download",
        format,
      }),
    ).finally(() => setDownloadingCourseId(null));
  };

  const dateConvert = (isoDate: string) => {
    const date = new Date(isoDate);
    const day = date.getDate().toString().padStart(2, "0");
    const month = date.toLocaleString("en-GB", { month: "short" });
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const setStatusFilter = (
    status:
      | "Ready"
      | "Processing"
      | "Pending"
      | "Failed"
      | "Deleted"
      | "Published"
      | "Unpublished",
  ) => {
    setSearchTerm((prev) => ({ ...prev, course_status: status, offset: 0 }));
    setHasMore(true);
  };

  /* ─── Render ──────────────────────────────────────────────────────────── */
  console.log(downloadMenu, "downloadMenudownloadMenudownloadMenudownloadMenu");
  return (
    <div className="min-h-[90vh] pb-20">
      {/* Premium Header Region - Sticky */}
      <div className="sticky top-[72px] z-30 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md -mx-4 md:-mx-6 px-4 md:px-6 py-6 border-b border-gray-100 dark:border-gray-800 mb-8 transition-all duration-300 shadow-sm first:-mt-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
              Course Library
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Manage, view, and export your generated courses.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <HiOutlineMagnifyingGlass className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search courses..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-shadow"
              />
            </div>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mr-2 flex items-center gap-1">
            <HiOutlineFunnel className="w-4 h-4" /> Filter
          </span>
          {(
            [
              "Ready",
              "Processing",
              "Pending",
              "Failed",
              "Deleted",
              "Published",
              "Unpublished",
            ] as const
          ).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${searchTerm.course_status === status
                ? "bg-brand-500 text-white shadow-md shadow-brand-500/20 scale-105"
                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
            >
              {status === "Pending" ? "Draft" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Container */}
      {listStatus === "loading" && allCourses.length === 0 ? (
        <div className="flex items-center justify-center p-20">
          <CircularProgress size={40} className="text-brand-500" />
        </div>
      ) : (
        <div className="w-full flex flex-col">
          {allCourses.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {allCourses.map((course) => (
                <div
                  key={course.course_id}
                  onClick={() =>
                    router.push(
                      `/admin/courses/course-detail?courseId=${course.course_id}`,
                    )
                  }
                  onContextMenu={(e) =>
                    openContextMenu(
                      e,
                      course.topic,
                      course.course_id,
                      course.status,
                    )
                  }
                  className="group relative bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col h-full overflow-hidden"
                >
                  {/* Subtle top gradient line */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-400 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />

                  {/* Header: Status badge & Menu button */}
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${statusColors[course.status] || statusColors.Pending}`}
                    >
                      {course.status}
                    </span>
                  </div>

                  {/* Body: Title */}
                  <div className="flex-1">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white line-clamp-2 leading-tight mb-2 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                      {course.topic}
                    </h3>
                  </div>

                  {/* Footer: Date & Downloading state */}
                  <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                      <HiOutlineDocumentText className="w-4 h-4" />
                      {dateConvert(course.created_at)}
                    </div>
                    {downloadingCourseId === course.course_id && (
                      <CircularProgress
                        size={16}
                        thickness={4}
                        className="text-brand-500"
                      />
                    )}
                  </div>

                  {/* Progress Overlay */}
                  {courseId === course.course_id && showProgressModal && (
                    <div
                      className="absolute inset-0 z-20 bg-white/95 dark:bg-gray-900/95 flex flex-col p-5 animate-in fade-in duration-300"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 flex items-center gap-1.5">
                            <HiOutlineArrowPath className="w-3 h-3 animate-spin-slow" />
                            Progress
                          </span>
                          <h4 className="text-xs font-bold text-gray-900 dark:text-white line-clamp-1">
                            {course.topic}
                          </h4>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowProgressModal(false);
                            setCourseId(null);
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="flex-1 flex flex-col justify-center">
                        <CourseProgress taskId={course.task_id} />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 p-16 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                <HiOutlineDocumentText className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                No courses found
              </h3>
              <p className="text-sm text-gray-500 max-w-sm">
                We couldn't find any courses matching your current filters. Try
                adjusting your search or switching tabs.
              </p>
            </div>
          )}

          {/* Load More Trigger Area */}
          <div ref={observerTarget} className="h-10 w-full" />

          {/* Loading indicator at bottom */}
          {(isFetchingMore ||
            (listStatus === "loading" && allCourses.length > 0)) && (
              <div className="flex justify-center mt-10">
                <CircularProgress size={24} className="text-brand-500" />
              </div>
            )}

          {/* End of results message */}
          {!hasMore && allCourses.length > 0 && (
            <div className="text-center mt-12 py-10 border-t border-gray-100 dark:border-gray-800">
              <p className="text-gray-400 text-sm font-medium">
                You've reached the end of the library.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ─── Context Menus ──────────────────────────────────────────────── */}

      {/* Primary Action Menu */}
      {contextMenu.show && (
        <div
          ref={contextMenuRef}
          className="fixed z-50 w-48 bg-white dark:bg-gray-900 rounded-xl shadow-2xl shadow-black/20 border border-gray-100 dark:border-gray-800 py-1.5 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          {menuOptions.map((option) => {
            // Hide edit option if not drafting/pending
            if (courseStatus !== "Pending" && option.action === "Edit")
              return null;
            // Show Progress only for processing courses
            if (option.action === "Progress" && courseStatus !== "Processing")
              return null;

            return (
              <button
                key={option.action}
                onClick={(e) => handleMenuClick(e, option.action, tempId)}
                className={`w-full text-left px-4 py-2 text-sm font-medium flex items-center gap-3 transition-colors ${option.danger
                  ? "text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                  : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
              >
                <option.icon className="w-4 h-4" />
                {option.action}
              </button>
            );
          })}
        </div>
      )}

      {/* Download Format Sub-Menu */}
      {downloadMenu.show && (
        <div
          ref={downloadMenuRef}
          className="fixed z-50 w-48 bg-white dark:bg-gray-900 rounded-xl shadow-2xl shadow-black/20 border border-gray-100 dark:border-gray-800 py-1.5 overflow-hidden animate-in fade-in slide-in-from-left-2 duration-200"
          style={{ top: downloadMenu.y, left: downloadMenu.x }}
        >
          {[
            { label: "Download IMSCC", format: "imscc" },
            { label: "Download PDF", format: "pdf" },
            { label: "Download Markdown", format: "md" },
          ].map((item) => (
            <button
              key={item.format}
              onClick={() => handleFormatDownload(item.format)}
              className="w-full text-left px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* ─── Info Modal ─────────────────────────────────────────────────── */}

      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50 dark:bg-gray-800/50">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <HiOutlineInformationCircle className="w-5 h-5 text-brand-500" />
                Course Details
              </h2>
              <button
                onClick={() => setOpenModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              {coursesDetail ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                  {[
                    { label: "Topic", value: coursesDetail.topic },
                    {
                      label: "Skill Development",
                      value: modalDataFormate[coursesDetail.skills],
                    },
                    {
                      label: "Degree",
                      value: modalDataFormate[coursesDetail.degree],
                    },
                    {
                      label: "Allocated Time (Hrs)",
                      value: coursesDetail.allocated_time,
                    },
                    {
                      label: "Mode of Delivery",
                      value: modalDataFormate[coursesDetail.mode_of_delivery],
                    },
                    {
                      label: "Tone",
                      value: coursesDetail.tone,
                      capitalize: true,
                    },
                    {
                      label: "Language",
                      value: coursesDetail.language,
                      capitalize: true,
                    },
                    {
                      label: "Taxonomy",
                      value:
                        modalDataFormate[
                        coursesDetail.taxonomy as keyof typeof modalDataFormate
                        ] || coursesDetail.taxonomy,
                    },
                    {
                      label: "Content Outline",
                      value: coursesDetail.outline
                        ? modalDataFormate[
                        coursesDetail.outline as keyof typeof modalDataFormate
                        ] || coursesDetail.outline
                        : "-",
                    },
                    {
                      label: "Learning Approach",
                      value: coursesDetail.learning_approach
                        ? modalDataFormate[
                        coursesDetail.learning_approach as keyof typeof modalDataFormate
                        ] || coursesDetail.learning_approach
                        : "-",
                    },
                    {
                      label: "Type Of Assessment",
                      value: coursesDetail.type_of_assessment
                        ? modalDataFormate[
                        coursesDetail.type_of_assessment as keyof typeof modalDataFormate
                        ] || coursesDetail.type_of_assessment
                        : "-",
                    },
                    {
                      label: "Number of Questions",
                      value: coursesDetail.no_of_questions,
                    },
                    {
                      label: "Level of Difficulty",
                      value: coursesDetail.level_of_difficulty
                        ? modalDataFormate[
                        coursesDetail.level_of_difficulty as keyof typeof modalDataFormate
                        ] || coursesDetail.level_of_difficulty
                        : "-",
                    },
                    {
                      label: "No of Modules",
                      value: coursesDetail.no_of_modules,
                    },
                  ].map((item, idx) => (
                    <div key={idx} className="flex flex-col">
                      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                        {item.label}
                      </span>
                      <span
                        className={`text-sm font-medium text-gray-900 dark:text-gray-100 ${item.capitalize ? "capitalize" : ""}`}
                      >
                        {item.value || "-"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex justify-center p-10">
                  <CircularProgress size={30} className="text-brand-500" />
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex justify-end">
              <button
                onClick={() => setOpenModal(false)}
                className="px-5 py-2 text-sm font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ─── Progress Modal removed in favor of card overlay ─── */}
    </div>
  );
}
