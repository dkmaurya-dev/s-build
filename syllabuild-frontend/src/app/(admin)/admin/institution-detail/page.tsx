"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  HiOutlineAcademicCap,
  HiOutlineCreditCard,
  HiOutlineBookOpen,
  HiOutlineCheckCircle,
  HiOutlineX,
  HiOutlineClock,
  HiOutlineArrowRight,
} from "react-icons/hi";
import { useRouter, useSearchParams } from "next/navigation";
// import { getPermission } from "@/app/layout/AppSidebar";

import {
  Card,
  CardContent,
  Typography,
  Divider,
  Chip,
  IconButton,
  Tooltip,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  LinearProgress,
  CircularProgress,
} from "@mui/material";

import {
  School,
  Person,
  Email,
  Group,
  Settings,
  VpnKey,
  Archive,
  Unarchive,
  ArrowBack,
  Edit,
  Add,
} from "@mui/icons-material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker as MuiDatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";

import SchoolAdminSignupDialog from "@/app/components/new-admin/schoolAdminSignupDialog";
import UpgradeInstitutionModal from "@/app/components/new-admin/UpgradeInstitutionModal";
import { addCourseLog } from "@/services/api/courseLog";
import { schoolAdminList } from "@/services/api/user";
import { updateUniversity, getUniversityWithStats, archiveUniversity, getSubscriptionHistory } from "@/services/api/university";
import Swal from "sweetalert2";
import { calculateDuration } from "@/util/date";
import { HiOutlineArrowCircleUp } from "react-icons/hi";

const API_BASE = "http://localhost:8000";

/* ================= COMPONENT ================= */

const InstitutionDetails: React.FC = () => {
  const router = useRouter();

  const [editMode, setEditMode] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [openUpgrade, setOpenUpgrade] = useState(false);

  const [university, setUniversity] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [newPackageValue, setNewPackageValue] = useState<string>("");
  const [showPackageInput, setShowPackageInput] = useState(false);
  const [subscriptionHistory, setSubscriptionHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [formData, setFormData] = useState<any>({
    client_category: "",
    package_validity: "1 year",
    subscription_period: "",
    subscription_date: "",
    validity: "",
    tenant_id: "",
    settings: "",
  });


  const userId = 1;
  const universityId = useSearchParams().get("id");

  const [admins, setAdmins] = useState<any[]>([]);

  /* ================= API: GET University ================= */
  const fetchUniversityData = useCallback(async () => {
    if (!universityId) return;
    try {
      const data = await getUniversityWithStats(+universityId);
      setUniversity(data);
      setFormData({
        client_category: data.client_category || "Existing Client",
        package_validity: data.package_validity || "1 year",
        subscription_period: data.subscription_period || "Not specified",
        subscription_date: data.subscription_date || "",
        validity: data.validity || "",
        tenant_id: data.tenant_id || "Not Applicable",
        settings: data.settings || "Stand-alone",
      });
    } catch (error) {
      console.error("Error fetching university:", error);
    } finally {
      setLoading(false);
    }
  }, [universityId]);



  const fetchSubscriptionHistory = useCallback(async () => {
    if (!universityId) return;
    setLoadingHistory(true);
    try {
      const res = await getSubscriptionHistory(+universityId);
      setSubscriptionHistory(res.history || []);
    } catch (error) {
      console.error("Error fetching subscription history:", error);
    } finally {
      setLoadingHistory(false);
    }
  }, [universityId]);

  const fetchAdmins = useCallback(async () => {
    if (!universityId) return;
    try {
      const data = await schoolAdminList(+universityId);
      setAdmins(data.users || []);
    } catch (error) {
      console.error("Error fetching admins:", error);
    }
  }, [universityId]);

  /* ================= API: GET Admins ================= */
  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  useEffect(() => {
    fetchUniversityData();
    fetchSubscriptionHistory();
  }, [fetchUniversityData, fetchSubscriptionHistory]);


  const handleAddCustomPackage = async () => {
    if (!newPackageValue || isNaN(Number(newPackageValue)) || Number(newPackageValue) <= 0) {
      Swal.fire("Error", "Please enter a valid positive number", "error");
      return;
    }

    const value = Number(newPackageValue);
    if (!universityId) return;

    try {
      await addCourseLog({
        user_id: userId,
        number_of_course: value,
        university_id: +universityId,
      });

      // setRowSelections removed
      setNewPackageValue("");
      setShowPackageInput(false);

      // Refresh university data to see updated credits
      const data = await getUniversityWithStats(+universityId);
      setUniversity(data);

      Swal.fire({
        title: "Added!",
        text: `Course package of ${value} has been added successfully.`,
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Error adding package:", error);
      Swal.fire("Error", "Failed to add course package.", "error");
    }
  };

  const handleInputChange = (e: any) => {
    const { name, value } = e.target;
    setFormData((prev: any) => ({ ...prev, [name]: value }));
  };

  const handleDateChange = (name: string, newValue: any) => {
    const dateStr = newValue && dayjs(newValue).isValid() ? dayjs(newValue).format("YYYY-MM-DD") : "";
    const start = name === "subscription_date" ? dateStr : formData.subscription_date;
    const end = name === "validity" ? dateStr : formData.validity;
    const duration = calculateDuration(start, end);

    setFormData((prev: any) => ({
      ...prev,
      [name]: dateStr,
      subscription_period: duration,
    }));
  };

  const handleSave = async () => {
    if (!universityId) return;

    // Check if subscription dates changed
    const isDateChanged = 
      formData.subscription_date !== university.subscription_date || 
      formData.validity !== university.validity;

    if (isDateChanged) {
      const result = await Swal.fire({
        title: "Confirm Date Change",
        text: "You are about to modify the subscription dates. This will be recorded in the history log. Do you wish to proceed?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#465fff",
        cancelButtonColor: "#d33",
        confirmButtonText: "Yes, Update Dates",
      });

      if (!result.isConfirmed) return;
    }

    try {
      await updateUniversity(+universityId, {
        ...university,
        ...formData,
      });
      setUniversity((prev: any) => ({ ...prev, ...formData }));
      setEditMode(false);
      Swal.fire("Success", "Institution details updated successfully", "success");
      fetchSubscriptionHistory(); // Refresh history
    } catch (error) {
      console.error("Error updating university:", error);
      Swal.fire("Error", "Failed to update institution details", "error");
    }
  };

  const handleCancel = () => {
    setFormData({
      client_category: university?.client_category || "Existing Client",
      package_validity: university?.package_validity || "1 year",
      subscription_period: university?.subscription_period || "Not specified",
      subscription_date: university?.subscription_date || "",
      validity: university?.validity || "",
      tenant_id: university?.tenant_id || "Not Applicable",
      settings: university?.settings || "Stand-alone",
    });
    setEditMode(false);
  };

  const handleArchive = async () => {
    if (!universityId) return;
    const isArchived = university?.is_archived;
    const result = await Swal.fire({
      title: "Are you sure?",
      text: isArchived 
        ? "Do you want to unarchive this institution? It will be moved to the active list."
        : "Do you want to archive this institution? It will be moved to the archived list.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#465fff",
      cancelButtonColor: "#d33",
      confirmButtonText: isArchived ? "Yes, unarchive it!" : "Yes, archive it!",
    });

    if (result.isConfirmed) {
      try {
        await archiveUniversity(+universityId, !isArchived);
        Swal.fire(
          isArchived ? "Unarchived!" : "Archived!", 
          `The institution has been ${isArchived ? "unarchived" : "archived"}.`, 
          "success"
        );
        fetchUniversityData();
      } catch (error) {
        console.error("Error archiving university:", error);
        Swal.fire("Error", `Failed to ${isArchived ? "unarchive" : "archive"} the institution.`, "error");
      }
    }
  };

  if (!universityId) return null;

  return (
    <div className="min-h-screen bg-gray-100 px-6 py-8">
      {/* ===== Header ===== */}
      <div className="mb-6 flex items-center">
        <School className="text-blue-600 mr-4" fontSize="large" />
        <div>
          <div className="flex items-center gap-2">
            <Typography variant="h5" fontWeight="bold">
              {university?.institution_name || "Institution Details"}
            </Typography>
            {university?.client_category === "Trial" && (
              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-orange-100 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400 border border-orange-200 dark:border-orange-500/20 uppercase tracking-tighter shadow-sm">
                Trial Mode
              </span>
            )}
          </div>
          <Typography variant="body2" color="text.secondary">
            {university?.email || "Manage institution configuration & access"}
          </Typography>
          <div className="flex items-center gap-3 mt-1">
            <Chip
              label={university?.status || "Active"}
              color={university?.status === "Active" ? "success" : "warning"}
              size="small"
              className="font-semibold"
            />
            <code className="px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-800 text-brand-600 dark:text-brand-400 font-mono text-[10px] font-bold border border-gray-300 dark:border-gray-700">
              {university?.institution_code || "CODE-PENDING"}
            </code>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <Tooltip title="Back to List">
            <IconButton
              onClick={() => router.push("/admin/institution-list")}
              color="primary"
              size="small"
              className="bg-white shadow-sm hover:bg-gray-50 border border-gray-100"
            >
              <ArrowBack />
            </IconButton>
          </Tooltip>

          {university?.client_category === "Trial" && !editMode && (
            <Button
              variant="contained"
              color="warning"
              startIcon={<HiOutlineArrowCircleUp className="size-5" />}
              onClick={() => setOpenUpgrade(true)}
              sx={{ 
                textTransform: 'none', 
                fontWeight: 'bold', 
                borderRadius: '8px',
                backgroundColor: '#f59e0b',
                '&:hover': { backgroundColor: '#d97706' }
              }}
            >
              Upgrade to Premium
            </Button>
          )}
          
          {!editMode && (
            <Tooltip title={university?.is_archived ? "Unarchive Institution" : "Archive Institution"}>
              <IconButton
                color={university?.is_archived ? "success" : "error"}
                onClick={handleArchive}
                className="bg-white shadow-sm border border-gray-100"
              >
                {university?.is_archived ? <Unarchive /> : <Archive />}
              </IconButton>
            </Tooltip>
          )}

          {editMode ? (
            <div className="flex gap-2">
              <Button
                variant="contained"
                color="primary"
                size="small"
                onClick={handleSave}
              >
                Save
              </Button>
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                onClick={handleCancel}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Tooltip title="Edit Institution">
              <IconButton
                color="primary"
                onClick={() => setEditMode(true)}
                className="bg-white shadow-sm border border-gray-100"
              >
                <Edit />
              </IconButton>
            </Tooltip>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <CircularProgress size={40} />
          <p className="text-gray-500 font-medium">Loading institution profiles...</p>
        </div>
      ) : (
        /* ===== Main Grid ===== */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* ===== Client Info ===== */}
          <SectionCard title="Client Information">
            {editMode ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 pt-2">
                <FormControl fullWidth size="small">
                  <InputLabel>Client Category</InputLabel>
                  <Select
                    name="client_category"
                    value={formData.client_category}
                    label="Client Category"
                    onChange={handleInputChange}
                  >
                    <MenuItem value="Existing Client">Existing Client</MenuItem>
                    <MenuItem value="New Client">New Client</MenuItem>
                    <MenuItem value="Trial">Trial Client</MenuItem>
                  </Select>
                </FormControl>

                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <MuiDatePicker
                    label="Start Date"
                    value={formData.subscription_date ? dayjs(formData.subscription_date) : null}
                    onChange={(val) => handleDateChange("subscription_date", val)}
                    slotProps={{ textField: { size: "small", fullWidth: true } }}
                  />

                  <MuiDatePicker
                    label="End Date"
                    value={formData.validity ? dayjs(formData.validity) : null}
                    onChange={(val) => handleDateChange("validity", val)}
                    slotProps={{ textField: { size: "small", fullWidth: true } }}
                  />
                </LocalizationProvider>

                <TextField
                  fullWidth
                  size="small"
                  label="Subscription Period"
                  name="subscription_period"
                  value={formData.subscription_period}
                  InputProps={{ readOnly: true }}
                  placeholder="e.g. 1 year, 2 months"
                />
              </div>
            ) : (
              <>
                <InfoRow label="Client Category" value={university?.client_category || "Existing Client"} />
                <InfoRow label="Start Date" value={university?.subscription_date || "N/A"} />
                <InfoRow label="End Date" value={university?.validity || "N/A"} />
                <InfoRow label="Subscription Period" value={university?.subscription_period || "N/A"} />
              </>
            )}

            <div>
              <Typography variant="body2" color="text.secondary" className="mb-2">
                Course Packages
              </Typography>

              <div className="flex flex-wrap gap-2 mb-4">
                {university?.package_credits?.map((log: any, idx: number) => (
                  <Chip
                    key={idx}
                    label={`${log.number_of_course} Credits`}
                    color="success"
                    variant="outlined"
                    size="small"
                  />
                ))}
              </div>

              {showPackageInput ? (
                <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                  <TextField
                    size="small"
                    label="Credits"
                    type="number"
                    value={newPackageValue}
                    onChange={(e) => setNewPackageValue(e.target.value)}
                    sx={{ width: 120 }}
                    autoFocus
                  />
                  <Button
                    variant="contained"
                    size="small"
                    onClick={handleAddCustomPackage}
                    disabled={!newPackageValue}
                    startIcon={<HiOutlineCheckCircle />}
                    sx={{ textTransform: 'none' }}
                  >
                    Save
                  </Button>
                  <IconButton
                    color="error"
                    size="small"
                    onClick={() => { setShowPackageInput(false); setNewPackageValue(""); }}
                  >
                    <HiOutlineX className="size-5" />
                  </IconButton>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<Add />}
                    onClick={() => setShowPackageInput(true)}
                    sx={{ textTransform: 'none', borderStyle: 'dashed' }}
                  >
                    Add More Credits
                  </Button>
                </div>
              )}
            </div>
          </SectionCard>

          {/* ===== School Admin ===== */}
          <SectionCard title="Assigned School Admin">
            <div className="flex items-center mb-4">
              <Typography variant="body2" color="text.secondary">
                Administrators managing this institution
              </Typography>

              <IconButton
                className="ml-auto"
                onClick={() => { setSelectedUser(null); setOpenDialog(true); }}
              >
                <Add />
              </IconButton>
            </div>

            <div className="space-y-4">
              {admins.length > 0 ? (
                admins.map((admin) => (
                  <AdminCard
                    key={admin.id}
                    name={admin.name}
                    email={admin.email}
                    onClick={() => { setSelectedUser(admin); setOpenDialog(true); }}
                  />
                ))
              ) : (
                <Typography variant="body2" color="text.secondary" className="italic">
                  No admins assigned yet.
                </Typography>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Settings">
            <div className="pt-2" style={{ maxWidth: 400 }}>
              {editMode ? (
                <FormControl fullWidth size="small">
                  <InputLabel>Settings</InputLabel>
                  <Select
                    name="settings"
                    value={formData.settings}
                    label="Settings"
                    onChange={handleInputChange}
                  >
                    <MenuItem value="Stand-alone">Stand-alone</MenuItem>
                    <MenuItem value="Bundled (LTI integrated)">Bundled (LTI integrated)</MenuItem>
                    <MenuItem value="White Labelled">White Labelled</MenuItem>
                  </Select>
                </FormControl>
              ) : (
                <Chip
                  label={university?.settings || "Stand-alone"}
                  icon={<Settings />}
                  color="primary"
                  variant="filled"
                />
              )}
            </div>
          </SectionCard>


          <SectionCard title="Credits Usage">
            <div className="flex gap-4 flex-wrap pt-2">
              <StatChip label="Total" value={university?.total || 0} color="primary" icon={<HiOutlineCreditCard className="size-4" />} />
              <StatChip label="Consumed" value={university?.consumed || 0} color="warning" icon={<HiOutlineBookOpen className="size-4" />} />
              <StatChip label="Available" value={university?.available || 0} color="success" icon={<HiOutlineCheckCircle className="size-4" />} />
            </div>
          </SectionCard>

          <SectionCard title="Tenant Information">
            <div className="flex items-center gap-4 pt-2">
              <VpnKey color="action" />
              {/* {editMode ? (
                <TextField
                  fullWidth
                  size="small"
                  label="Tenant ID"
                  name="tenant_id"
                  value={formData.tenant_id}
                  onChange={handleInputChange}
                  sx={{ maxWidth: 400 }}
                />
              ) : ( */}

              <Typography fontWeight="medium">
                {university?.tenant_id || "No Tenant ID"}
              </Typography>
              {/* )} */}
            </div>
          </SectionCard>
          <SectionCard title="Instructors">
            <div
              className="flex gap-4 flex-wrap pt-2 cursor-pointer"
              onClick={() => router.push(`/admin/enrolled-users?platform_id=${universityId}`)}
            >
              <StatChip label="Active" value={university?.active_instructors || 0} color="success" />
              <StatChip label="Inactive" value={university?.inactive_instructors || 0} color="warning" />
              <StatChip label="Total" value={university?.total_instructors || 0} color="primary" />
            </div>
          </SectionCard>

          <SectionCard title="Meta Information">
            <div className="space-y-4 pt-2">
              <div className="flex flex-col gap-1">
                <Typography variant="caption" color="text.secondary" className="font-bold uppercase tracking-wider">Last Modified By</Typography>
                {university?.modifier ? (
                  <div className="flex items-center gap-2">
                    <div className="size-8 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-xs shadow-sm">
                      {university.modifier.name?.charAt(0)}
                    </div>
                    <div>
                      <Typography variant="body2" fontWeight="bold">{university.modifier.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{university.modifier.email}</Typography>
                    </div>
                  </div>
                ) : (
                  <Typography variant="body2" color="text.secondary">No modifications yet</Typography>
                )}
                <Typography variant="caption" color="text.secondary" className="mt-1 italic">
                  {university?.updated_at ? new Date(university.updated_at).toLocaleString() : "N/A"}
                </Typography>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Subscription History">
            <div className="space-y-4 pt-2">
              {loadingHistory ? (
                <div className="flex justify-center py-4">
                  <CircularProgress size={24} />
                </div>
              ) : subscriptionHistory.length > 0 ? (
                <div className="max-h-[300px] overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                  {subscriptionHistory.map((log) => (
                    <div key={log.id} className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-100 dark:border-gray-800 text-sm">
                      <div className="flex justify-between items-start mb-2">
                        <Chip 
                          label={log.action} 
                          size="small" 
                          color={log.action === "UPGRADE" ? "warning" : "default"} 
                          className="font-bold text-[10px]"
                        />
                        <span className="text-gray-400 text-[10px]">
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 mb-1">
                        <div className="text-gray-500 line-through text-xs">
                          {log.old_subscription_date || "Start"} - {log.old_validity || "End"}
                        </div>
                        <HiOutlineArrowRight className="text-gray-400" />
                        <div className="font-bold text-gray-900 dark:text-white">
                          {log.new_subscription_date || "Start"} - {log.new_validity || "End"}
                        </div>
                      </div>
                      
                      {log.subscription_period && (
                        <div className="text-[10px] text-brand-600 font-medium">
                          New Duration: {log.subscription_period}
                        </div>
                      )}
                      
                      <div className="mt-2 text-[10px] text-gray-400 flex items-center gap-1">
                        <Person className="text-[12px]" />
                        Modified by: {log.user_name || "System"}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <HiOutlineClock className="size-8 text-gray-200 mx-auto mb-2" />
                  <Typography variant="body2" color="text.secondary" className="italic">
                    No subscription changes recorded.
                  </Typography>
                </div>
              )}
            </div>
          </SectionCard>
        </div>
      )}

      <SchoolAdminSignupDialog
        open={openDialog}
        universityId={+universityId}
        user={selectedUser}
        onClose={() => {
          setOpenDialog(false);
          setSelectedUser(null);
        }}
        onSuccess={fetchAdmins}
      />

      <UpgradeInstitutionModal
        open={openUpgrade}
        onClose={() => setOpenUpgrade(false)}
        institutionId={universityId ? +universityId : null}
        onSuccess={() => { fetchUniversityData(); fetchSubscriptionHistory(); }}
      />
    </div>
  );
};

export default InstitutionDetails;

/* ================= SUB COMPONENTS ================= */

const SectionCard = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <Card className="shadow-md rounded-xl">
    <CardContent className="space-y-4">
      <Typography variant="h6">{title}</Typography>
      <Divider />
      {children}
    </CardContent>
  </Card>
);

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between">
    <Typography color="text.secondary">{label}</Typography>
    <Typography fontWeight="medium">{value}</Typography>
  </div>
);



const AdminCard = ({ name, email, onClick }: { name: string; email: string; onClick?: () => void }) => (
  <div
    className={`flex gap-3 items-start p-2 rounded-lg transition-colors ${onClick ? "cursor-pointer hover:bg-gray-50" : ""}`}
    onClick={onClick}
  >
    <Person color="primary" />
    <div>
      <Typography fontWeight="medium">{name}</Typography>
      <div className="flex items-center gap-2 text-gray-600">
        <Email fontSize="small" />
        <Typography variant="body2">{email}</Typography>
      </div>
    </div>
  </div>
);

const StatChip = ({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: number;
  color:
  | "default"
  | "primary"
  | "secondary"
  | "error"
  | "info"
  | "success"
  | "warning";
  icon?: React.ReactElement;
}) => (
  <Chip
    label={`${label}: ${value}`}
    color={color}
    icon={icon || <Group />}
    variant="outlined"
  />
);
