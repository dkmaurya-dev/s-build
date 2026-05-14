"use client";

import React, { useState, useEffect, useCallback } from "react";
import { courseList } from "@/services/api/courseLog";
import { universityDropdown } from "@/services/api/university";
import {
  HiOutlineSearch,
  HiChevronUp,
  HiChevronDown,
} from "react-icons/hi";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import Select from "@/app/components/form/Select";
import { getPermission } from "@/app/layout/AppSidebar";
import { useRouter } from "next/navigation";




interface Course {
  course_id: string;
  topic: string;
  degree: string;
  language: string;
  skills: string;
  status: string;
  created_at: string;
  email: string;
}

interface CourseResponse {
  data: Course[];
  total_count: number;
  total_pages: number;
  page_no: number;
  records_per_page: number;
  message: string;
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [orderBy, setOrderBy] = useState<keyof Course>("created_at");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [institutions, setInstitutions] = useState<{ id: number; institution_name: string; client_category?: string }[]>([]);
  const [selectedInstitution, setSelectedInstitution] = useState<number | string>("");
  const [userRole, setUserRole] = useState<number | null>(null);
  const router = useRouter();
  const permission = getPermission("Courses Management");

  useEffect(() => {
    if (permission && !permission.can_view) {
      router.push("/admin");
    }
  }, [permission, router]);

  if (permission && !permission.can_view) return null;


  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res: CourseResponse = await courseList({
        search: searchQuery,
        recordsPerPage: rowsPerPage,
        pageNo: page,
        sortBy: orderBy,
        sortOrder: order,
        university_id: selectedInstitution ? Number(selectedInstitution) : null,
      });

      if (res) {
        console.log("API Response:", res);
        setCourses(res.data || []);
        setTotalCount(res.total_count || 0);
        setTotalPages(
          Math.ceil((res.total_count || 0) / rowsPerPage) || 1
        );
      }
    } catch (err) {
      setCourses([]);

      console.error("Error fetching courses:", err);
    } finally {

      setLoading(false);
    }
  }, [order, orderBy, page, rowsPerPage, searchQuery, selectedInstitution]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    const fetchInstitutions = async () => {
      try {
        const data = await universityDropdown();
        if (Array.isArray(data)) {
          setInstitutions(data);
        }
      } catch (err) {
        console.error("Failed to fetch institutions", err);
      }
    };

    const storedUser = typeof window !== "undefined" ? localStorage.getItem('user') : null;
    if (storedUser && storedUser !== 'undefined') {
      try {
        const user = JSON.parse(storedUser);
        setUserRole(user.role_id);
      } catch (e) {
        console.error("Failed to parse user", e);
      }
    }

    fetchInstitutions();
  }, []);

  const handleSort = (property: keyof Course) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
  };

  return (
    <div className="p-0">
      <ComponentCard
        title="Courses List"
        desc="View and manage all available courses in the system."
        backButton={false}
      >
        <div className="p-0">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800 bg-white/50 dark:bg-gray-900/50 gap-4">
            <div className="relative w-full sm:w-80">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <HiOutlineSearch className="size-5" />
              </span>
              <input
                type="text"
                placeholder="Search by topic, degree..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="block w-full pl-10 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg bg-transparent focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
              />
            </div>

            {(userRole === 1 || userRole === 4) && (
              <div className="w-64">
                <Select
                  options={[
                    { value: "", label: "All Institutions" },
                    ...institutions.map((inst) => ({
                      value: inst.id.toString(),
                      label: inst.client_category === "Trial"
                        ? `${inst.institution_name} (Trial)`
                        : inst.institution_name,
                    }))
                  ]}
                  placeholder="Select Institution"
                  onChange={(value) => {
                    setSelectedInstitution(value);
                    setPage(1);
                  }}
                  value={selectedInstitution.toString()}
                />
              </div>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                <tr>
                  {[
                    { label: "Topic", key: "topic" },
                    { label: "Degree", key: "degree" },
                    { label: "Language", key: "language" },
                    { label: "Skills", key: "skills" },
                    { label: "Status", key: "status" },
                    { label: "Email", key: "email" },
                    { label: "Created At", key: "created_at" },
                  ].map((col) => (
                    <th
                      key={col.key}
                      className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider text-gray-500 cursor-pointer group hover:text-brand-500 transition-colors"
                      onClick={() => handleSort(col.key as keyof Course)}
                    >
                      <div className="flex items-center gap-2">
                        {col.label}
                        <span className="flex flex-col">
                          <HiChevronUp className={`size-3 ${orderBy === col.key && order === "asc" ? "text-brand-500" : "text-gray-400 opacity-0 group-hover:opacity-100"}`} />
                          <HiChevronDown className={`size-3 ${orderBy === col.key && order === "desc" ? "text-brand-500" : "text-gray-400 opacity-0 group-hover:opacity-100"}`} />
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <div className="size-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
                        <p className="text-gray-500 font-medium italic">Loading courses...</p>
                      </div>
                    </td>
                  </tr>
                ) : courses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500 italic">
                      No matching records found
                    </td>
                  </tr>
                ) : (
                  courses.map((row) => (
                    <tr
                      key={row.course_id}
                      className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-all duration-200 group"
                    >
                      <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        {row.topic}
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                        {row.degree}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-500 text-[10px] font-bold uppercase">
                          {row.language}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        <div className="max-w-xs truncate" title={row.skills}>
                          {row.skills}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase
                          ${row.status === "Ready" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" :
                            row.status === "Pending" ? "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400" :
                              "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400"}`}
                        >
                          <span className={`size-1.5 rounded-full mr-1.5
                            ${row.status === "Ready" ? "bg-emerald-500" :
                              row.status === "Pending" ? "bg-amber-500" :
                                "bg-gray-500"}`}
                          />
                          {row.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-brand-600 dark:text-brand-400 hover:underline cursor-pointer">
                        {row.email}
                      </td>
                      <td className="px-6 py-4 text-gray-500 dark:text-gray-400">
                        {new Date(row.created_at).toLocaleDateString("en-GB", { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-5 flex items-center justify-between border-t border-gray-100 dark:border-gray-800 gap-4">
            <div className="flex items-center gap-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Showing <span className="font-bold text-gray-900 dark:text-white">{courses.length}</span> of <span className="font-bold text-gray-900 dark:text-white">{totalCount}</span> results
              </p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Rows:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(parseInt(e.target.value, 10));
                    setPage(1);
                  }}
                  className="bg-transparent border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 text-sm rounded-lg focus:ring-brand-500 focus:border-brand-500 p-1 px-2 outline-none"
                >
                  {[5, 10, 25].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Prev
              </Button>
              <div className="flex items-center gap-1.5 px-1">
                {[...Array(totalPages)].map((_, i) => {
                  const p = i + 1;
                  if (totalPages > 5 && (p > page + 2 || p < page - 2) && p !== 1 && p !== totalPages) {
                    if (p === page + 3 || p === page - 3) return <span key={p} className="text-gray-400">...</span>;
                    return null;
                  }
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`size-8 rounded-lg text-xs font-bold transition-all ${page === p ? "bg-brand-500 text-white shadow-lg shadow-brand/20" : "text-gray-500 hover:bg-white dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"}`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </ComponentCard>
    </div>
  );

}
