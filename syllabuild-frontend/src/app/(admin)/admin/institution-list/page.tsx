"use client";
import React, { useEffect, useState, useCallback } from "react";
import {
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  LinearProgress,
  Tooltip,
  Tabs,
  Tab,
  Box,
  IconButton
} from "@mui/material";


import { useRouter, useSearchParams } from "next/navigation";
import InstitutionRegistrationDialog from "@/app/components/new-admin/registerInstitutionDialog";
import Button from "@/app/components/ui/button/Button";
import { HiOutlinePlus, HiOutlineSearch, HiOutlineOfficeBuilding, HiOutlineArchive, HiOutlineRefresh, HiChevronUp, HiChevronDown, HiOutlinePencil, HiOutlineArrowCircleUp, HiOutlineDownload } from "react-icons/hi";
import ComponentCard from "@/app/components/common/ComponentCard";
import UpgradeInstitutionModal from "@/app/components/new-admin/UpgradeInstitutionModal";
import { getPermission } from "@/app/layout/AppSidebar";
import Swal from "sweetalert2";
import { getUniversitiesList, archiveUniversity, downloadInstitutionExcel } from "@/services/api/university";
import { Params } from "@/services/api/endpoints";

type Institution = {
  institution_name: string;
  available: number;
  consumed: number;
  total: number;
  validity: string;
  subscriptionPeriod: string;
  client_category?: string;
};

const institutions: Institution[] = [
  {
    institution_name: "National University",
    available: 500,
    consumed: 500,
    total: 1000,
    validity: "1 year",
    subscriptionPeriod: "June 12, 2026 – June 11, 2027",
  },
  {
    institution_name: "University of Santo Tomas",
    available: 20,
    consumed: 80,
    total: 100,
    validity: "1 year",
    subscriptionPeriod: "August 12, 2026 – August 11, 2027",
  },
  {
    institution_name: "Pamantasan ng Lungsod ng Maynila",
    available: 50,
    consumed: 50,
    total: 100,
    validity: "1 year",
    subscriptionPeriod: "September 1, 2026 – August 31, 2027",
  },
];


/* ── Status helper ──────────────────────────────────────────────────────── */
function getInstStatus(inst: any, archived: boolean): { label: string; color: string; dot: string } {
  if (archived) {
    return { label: "Deactivated", color: "text-gray-500 bg-gray-100 dark:bg-gray-700/50 dark:text-gray-400", dot: "bg-gray-400" };
  }
  if (!inst.validity) {
    return { label: "Active", color: "text-emerald-700 bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400", dot: "bg-emerald-500" };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const validityDate = new Date(inst.validity);
  if (validityDate < today) {
    return { label: "Expired", color: "text-red-600 bg-red-100 dark:bg-red-500/10 dark:text-red-400", dot: "bg-red-500" };
  }
  const daysLeft = Math.ceil((validityDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft <= 90) {
    return { label: `Expiring in ${daysLeft}d`, color: "text-orange-600 bg-orange-100 dark:bg-orange-500/10 dark:text-orange-400", dot: "bg-orange-500" };
  }
  return { label: "Active", color: "text-emerald-700 bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400", dot: "bg-emerald-500" };
}

/* ── Date format helper ─────────────────────────────────────────────────── */
function fmtDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const InstitutionList: React.FC = () => {
  const [openRegister, setOpenRegister] = useState(false);
  const [universities, setUniversities] = useState<any>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState("id");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [openUpgrade, setOpenUpgrade] = useState(false);
  const [selectedUpgradeId, setSelectedUpgradeId] = useState<number | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [activityTab, setActivityTab] = useState("active");
  const searchParams = useSearchParams();
  const router = useRouter();

  const permission = getPermission("Customers");

  const fetchUniversities = useCallback(() => {
    setLoading(true);
    const params: Params = {
      search: searchQuery,
      recordsPerPage: rowsPerPage,
      pageNo: page,
      sortBy: orderBy,
      sortOrder: order,
      archived: activityTab === "deactivated",
    };
    getUniversitiesList(params).then((res) => {
      setUniversities(res.universities || []);
      setTotalCount(res.total_count || 0);
      setTotalPages(res.total_pages || 1);
    }).finally(() => {
      setLoading(false);
    });
  }, [searchQuery, page, rowsPerPage, orderBy, order, activityTab]);

  useEffect(() => {
    fetchUniversities();
  }, [fetchUniversities]);

  const handleSort = (property: string) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
    setPage(1);
  };

  const handleArchive = async (id: number, currentArchived: boolean) => {
    const action = currentArchived ? "Activate" : "Deactivate";
    const result = await Swal.fire({
      title: "Are you sure?",
      text: `Do you want to ${action} this institution?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#465fff",
      cancelButtonColor: "#d33",
      confirmButtonText: `Yes, ${action} it!`,
    });

    if (result.isConfirmed) {
      try {
        await archiveUniversity(id, !currentArchived);
        Swal.fire("Success", `Institution ${action}d successfully`, "success");
        fetchUniversities();
      } catch (error) {
        Swal.fire("Error", `Failed to ${action} institution`, "error");
      }
    }
  };

  const handleDownloadExcel = async () => {
    setDownloading(true);
    try {
      await downloadInstitutionExcel(activityTab === "deactivated", searchQuery || undefined);
    } catch (error) {
      Swal.fire("Error", "Failed to download the institution list. Please try again.", "error");
    } finally {
      setDownloading(false);
    }
  };

  if (!permission?.can_view) return null;

  return (
    <div className="p-0">
      <ComponentCard
        title="System Institutions"
        desc="Manage institutional access, subscriptions, and usage analytics."
        backButton={false}
      >
        <div className="p-0">
          {/* Tabs Section */}
          <div className="border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 px-6">
            <Tabs
              value={activityTab}
              onChange={(_, newValue) => {
                setActivityTab(newValue);
                setPage(1);
              }}
              sx={{
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  minWidth: 'auto',
                  padding: '12px 16px',
                  color: '#64748b',
                  '&.Mui-selected': {
                    color: '#465fff',
                  },
                },
                '& .MuiTabs-indicator': {
                  backgroundColor: '#465fff',
                  height: 3,
                  borderRadius: '3px 3px 0 0',
                },
              }}
            >
              <Tab label="Active Institutions" value="active" />
              <Tab label="Deactivated Institutions" value="deactivated" />
            </Tabs>
          </div>

          {/* Header Section */}
          <div className="p-6 border-b border-gray-100 dark:border-gray-800 bg-white/50 dark:bg-gray-900/50 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
              <div className="relative w-full sm:w-80">
                <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 size-5" />
                <input
                  type="text"
                  placeholder="Search institutions..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 bg-transparent border border-gray-200 dark:border-gray-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                />
              </div>
            </div>

            {/* Right side: Download + Register buttons */}
            <div className="flex items-center gap-3">
              {/* Download Excel Button */}
              <button
                id="download-institution-excel-btn"
                onClick={handleDownloadExcel}
                disabled={downloading}
                title="Download institutions as Excel"
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {downloading ? (
                  <>
                    <span className="size-4 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
                    Downloading…
                  </>
                ) : (
                  <>
                    <HiOutlineDownload className="size-4" />
                    Download Excel
                  </>
                )}
              </button>

              {permission?.can_create && (
                <Button
                  onClick={() => router.push("/admin/university-registration")}
                  startIcon={<HiOutlinePlus className="size-5" />}
                >
                  Register Institution
                </Button>
              )}
            </div>
          </div>

          {/* Table Content */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                <tr>
                  {[
                    { label: "Name of Institution", key: "institution_name" },
                    { label: "Country", key: "country", sortable: false },
                    { label: "Institution Code", key: "institution_code" },
                    { label: "Available", key: "available" },
                    { label: "Consumed", key: "consumed" },
                    { label: "Total", key: "total" },
                    { label: "Usage", key: "usage", sortable: false },
                    { label: "Validity", key: "validity" },
                    { label: "Subscription Period", key: "subscriptionPeriod", sortable: false },
                    { label: "Status", key: "status", sortable: false },
                    { label: "Last Modified", key: "modifier", sortable: false },
                    { label: "Actions", key: "actions", sortable: false },
                  ].map((col) => (
                    <th
                      key={col.key}
                      className={`px-6 py-4 font-bold text-xs uppercase tracking-wider text-gray-500 text-left ${col.sortable !== false ? "cursor-pointer hover:text-brand-500 transition-colors" : ""} ${col.key === "actions" || col.key === "available" || col.key === "consumed" || col.key === "total" ? "text-center" : ""}`}
                      onClick={() => col.sortable !== false && handleSort(col.key)}
                    >
                      <div className={`flex items-center gap-2 ${col.key === "actions" || col.key === "available" || col.key === "consumed" || col.key === "total" ? "justify-center" : "justify-start"}`}>
                        {col.label}
                        {col.sortable !== false && orderBy === col.key && (
                          <span className="flex flex-col">
                            {order === "asc" ? <HiChevronUp className="size-3" /> : <HiChevronDown className="size-3" />}
                          </span>
                        )}
                        {col.key === "actions" && <span className="text-[#465fff]"></span>}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                                    <tr>
                      <td colSpan={11} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center gap-3">
                          <div className="size-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
                          <p className="text-gray-500 font-medium italic">Loading institutions...</p>
                        </div>
                      </td>
                    </tr>
                ) : universities.length === 0 ? (
                                    <tr>
                      <td colSpan={11} className="px-6 py-12 text-center text-gray-500 italic">
                        No matching records found
                      </td>
                    </tr>
                ) : (
                  universities.map((inst: any, index: any) => {
                    const usagePercent = inst.total > 0 ? Math.round((inst.consumed / inst.total) * 100) : 0;

                    return (
                      <tr
                        key={index}
                        className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-all duration-200 group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <div
                              className="text-brand-600 dark:text-brand-400 font-bold hover:text-brand-700 transition-colors cursor-pointer flex items-center gap-2"
                              onClick={() => router.push(`/admin/institution-detail/?id=${inst.id}`)}
                            >
                              {inst.institution_name}
                              {inst.client_category === "Trial" && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-orange-100 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400 border border-orange-200 dark:border-orange-500/20 uppercase tracking-tighter">
                                  Trial
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-gray-400 italic">Click to view details</div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-xs font-semibold">
                            {inst.country?.name || inst.country || "N/A"}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-center">
                          <code className="px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-brand-600 dark:text-brand-400 font-mono text-xs font-bold uppercase border border-gray-200 dark:border-gray-700 shadow-sm">
                            {inst.institution_code || "N/A"}
                          </code>
                        </td>

                        <td className="px-6 py-4 text-center text-gray-600 dark:text-gray-300 font-medium">{inst.available ?? 0}</td>
                        <td className="px-6 py-4 text-center text-gray-600 dark:text-gray-300 font-medium">{inst.consumed ?? 0}</td>
                        <td className="px-6 py-4 text-center font-bold text-gray-900 dark:text-white">{inst.total ?? 0}</td>

                        <td className="px-6 py-4">
                          <Tooltip title={`${usagePercent}% used`}>
                            <div className="w-32">
                              <LinearProgress
                                variant="determinate"
                                value={usagePercent}
                                className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800"
                                sx={{
                                  "& .MuiLinearProgress-bar": {
                                    borderRadius: 5,
                                    backgroundColor: usagePercent > 80 ? "#f04438" : "#465fff",
                                  },
                                }}
                              />
                              <div className="text-[10px] text-gray-500 font-bold mt-1">
                                {usagePercent}% used
                              </div>
                            </div>
                          </Tooltip>
                        </td>

                        {/* Validity — date range */}
                        <td className="px-6 py-4">
                          {inst.subscription_date || inst.validity ? (
                            <div className="flex flex-col gap-0.5">
                              {inst.subscription_date && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">{fmtDate(inst.subscription_date)}</span>
                              )}
                              {inst.subscription_date && inst.validity && (
                                <span className="text-[9px] text-gray-300 dark:text-gray-600 font-bold leading-none">↓</span>
                              )}
                              {inst.validity && (
                                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{fmtDate(inst.validity)}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400 italic">N/A</span>
                          )}
                        </td>

                        {/* Subscription Period */}
                        <td className="px-6 py-4 text-gray-500 dark:text-gray-400 text-xs">
                          {inst.subscription_period ?? "Not specified"}
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4">
                          {(() => {
                            const s = inst.computed_status
                              ? {
                                  label: inst.computed_status,
                                  color: inst.computed_status === "Active"
                                    ? "text-emerald-700 bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400"
                                    : inst.computed_status === "Expired"
                                    ? "text-red-600 bg-red-100 dark:bg-red-500/10 dark:text-red-400"
                                    : inst.computed_status === "Deactivated"
                                    ? "text-gray-500 bg-gray-100 dark:bg-gray-700/50 dark:text-gray-400"
                                    : "text-orange-600 bg-orange-100 dark:bg-orange-500/10 dark:text-orange-400",
                                  dot: inst.computed_status === "Active"
                                    ? "bg-emerald-500"
                                    : inst.computed_status === "Expired"
                                    ? "bg-red-500"
                                    : inst.computed_status === "Deactivated"
                                    ? "bg-gray-400"
                                    : "bg-orange-500",
                                }
                              : getInstStatus(inst, inst.is_archived);
                            return (
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${s.color}`}>
                                <span className={`size-1.5 rounded-full shrink-0 ${s.dot}`} />
                                {s.label}
                              </span>
                            );
                          })()}
                        </td>

                        <td className="px-6 py-4">
                          {inst.modifier ? (
                            <Tooltip
                              title={
                                <div className="p-1 space-y-1">
                                  <p className="font-bold border-b border-white/20 pb-1 mb-1">Modifier Details</p>
                                  <p><span className="opacity-70">Name:</span> {inst.modifier.name}</p>
                                  <p><span className="opacity-70">Email:</span> {inst.modifier.email}</p>
                                  <p><span className="opacity-70">Date:</span> {new Date(inst.updated_at).toLocaleString()}</p>
                                </div>
                              }
                            >
                              <div className="flex flex-col gap-1 cursor-help items-center justify-center">
                                <span className="text-xs font-bold text-gray-900 dark:text-white truncate max-w-[120px]">
                                  {inst.modifier.name}
                                </span>
                                <span className="text-[10px] text-gray-400 italic">
                                  {new Date(inst.updated_at).toLocaleDateString()}
                                </span>
                              </div>
                            </Tooltip>
                          ) : (
                            <div className="text-xs text-gray-400 italic text-center">No modifications</div>
                          )}
                        </td>

                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {permission?.can_edit && (
                              <Tooltip title="Edit Institution">
                                <IconButton
                                  onClick={() => router.push(`/admin/university-registration?id=${inst.id}`)}
                                  className="text-brand-600 hover:bg-brand-50 size-9"
                                >
                                  <HiOutlinePencil className="size-5" />
                                </IconButton>
                              </Tooltip>
                            )}

                            {permission?.can_edit && inst.client_category === "Trial" && (
                              <Tooltip title="Upgrade to Premium">
                                <IconButton
                                  onClick={() => { setSelectedUpgradeId(inst.id); setOpenUpgrade(true); }}
                                  className="bg-orange-50 text-orange-600 hover:bg-orange-100 dark:bg-orange-500/10 dark:text-orange-400 dark:hover:bg-orange-500/20 size-9 ring-1 ring-orange-200 dark:ring-orange-500/30"
                                >
                                  <HiOutlineArrowCircleUp className="size-5" />
                                </IconButton>
                              </Tooltip>
                            )}

                            {permission?.can_delete && (
                              <Tooltip title={inst.is_archived ? "Activate" : "Deactivate"}>
                                <IconButton
                                  onClick={() => handleArchive(inst.id, inst.is_archived)}
                                  className={inst.is_archived ? "text-emerald-500 hover:bg-emerald-50 size-9" : "text-gray-400 hover:text-red-500 hover:bg-red-50 size-9"}
                                >
                                  {inst.is_archived ? <HiOutlineRefresh className="size-5" /> : <HiOutlineArchive className="size-5" />}
                                </IconButton>
                              </Tooltip>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-5 flex items-center justify-between border-t border-gray-100 dark:border-gray-800 gap-4">
            <div className="flex items-center gap-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Showing <span className="font-bold text-gray-900 dark:text-white">{universities.length}</span> of <span className="font-bold text-gray-900 dark:text-white">{totalCount}</span> results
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

      {/* Register Institution Dialog */}
      <InstitutionRegistrationDialog
        open={openRegister}
        onClose={() => setOpenRegister(false)}
      />

      <UpgradeInstitutionModal
        open={openUpgrade}
        onClose={() => setOpenUpgrade(false)}
        institutionId={selectedUpgradeId}
        onSuccess={fetchUniversities}
      />
    </div>
  );
};

export default InstitutionList;
