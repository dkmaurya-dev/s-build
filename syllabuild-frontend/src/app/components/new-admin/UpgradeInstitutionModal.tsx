"use client";

import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    IconButton,
    InputAdornment,
    Box,
    Typography,
    CircularProgress,
    Divider,
} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";
import { Close } from "@mui/icons-material";
import { useState, useEffect } from "react";
import Button from "@/app/components/ui/button/Button";
import { updateUniversity, getUniversityWithStats } from "@/services/api/university";
import Swal from "sweetalert2";
import { calculateDuration } from "@/util/date";
import { HiOutlineCalendar, HiOutlineOfficeBuilding, HiOutlineShieldCheck, HiOutlineArrowCircleUp } from "react-icons/hi";

type Props = {
    open: boolean;
    onClose: () => void;
    institutionId: number | null;
    onSuccess: () => void;
};

export default function UpgradeInstitutionModal({
    open,
    onClose,
    institutionId,
    onSuccess,
}: Props) {
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [institution, setInstitution] = useState<any>(null);
    const [formData, setFormData] = useState({
        subscription_date: dayjs().format("YYYY-MM-DD"),
        validity: dayjs().add(1, 'year').format("YYYY-MM-DD"),
        subscription_period: "1 yr",
    });

    useEffect(() => {
        if (open && institutionId) {
            fetchInstitutionDetails();
        } else {
            setInstitution(null);
            setFormData({
                subscription_date: dayjs().format("YYYY-MM-DD"),
                validity: dayjs().add(1, 'year').format("YYYY-MM-DD"),
                subscription_period: "1 yr",
            });
        }
    }, [open, institutionId]);

    const fetchInstitutionDetails = async () => {
        if (!institutionId) return;
        setFetching(true);
        try {
            const data = await getUniversityWithStats(institutionId);
            setInstitution(data);
            // Pre-calculate duration based on default values
            const duration = calculateDuration(formData.subscription_date, formData.validity);
            setFormData(prev => ({ ...prev, subscription_period: duration }));
        } catch (error) {
            console.error("Error fetching institution details:", error);
        } finally {
            setFetching(false);
        }
    };

    const handleSubmit = async () => {
        if (!institutionId || !institution) return;
        
        const result = await Swal.fire({
            title: "Confirm Upgrade",
            text: `Are you sure you want to upgrade ${institution.institution_name} to a premium subscription?`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#465fff",
            cancelButtonColor: "#d33",
            confirmButtonText: "Yes, Upgrade Now",
        });

        if (!result.isConfirmed) return;

        setLoading(true);
        try {
            const updatePayload: any = {
                institution_name: institution.institution_name,
                email: institution.email,
                phone: institution.phone || "",
                website: institution.website || "",
                address: institution.address || "",
                client_category: "Existing Client", 
                settings: institution.settings || "{}",
                tenant_id: institution.tenant_id || "",
                package_validity: null,
                subscription_period: formData.subscription_period,
                subscription_date: formData.subscription_date,
                validity: formData.validity,
            };

            await updateUniversity(institutionId, updatePayload);
            
            Swal.fire({
                title: "Upgrade Successful!",
                text: `${institution.institution_name} has been upgraded to a premium subscription.`,
                icon: "success",
                timer: 3000,
                showConfirmButton: false,
                background: '#fff',
                color: '#111827',
                iconColor: '#10b981',
            });
            
            onSuccess();
            onClose();
        } catch (error) {
            console.error("Error upgrading institution:", error);
            Swal.fire({
                title: "Error",
                text: "Failed to upgrade institution. Please try again.",
                icon: "error",
                confirmButtonColor: '#465fff',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog 
            open={open} 
            onClose={onClose} 
            fullWidth 
            maxWidth="sm"
            PaperProps={{
                className: "rounded-2xl overflow-hidden shadow-2xl",
                sx: { borderRadius: '1rem' }
            }}
        >
            {/* Gradient Header */}
            <div className="relative bg-gradient-to-r from-brand-600 to-indigo-600 px-6 py-8 text-white">
                <div className="absolute top-4 right-4">
                    <IconButton 
                        onClick={onClose} 
                        size="small" 
                        sx={{ color: 'white', backgroundColor: 'rgba(255,255,255,0.1)', '&:hover': { backgroundColor: 'rgba(255,255,255,0.2)' } }}
                    >
                        <Close fontSize="small" />
                    </IconButton>
                </div>
                
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-white/20 rounded-xl backdrop-blur-md">
                        <HiOutlineArrowCircleUp className="size-8" />
                    </div>
                    <div>
                        <DialogTitle className="p-0 font-bold text-2xl leading-tight">
                            Upgrade Institution
                        </DialogTitle>
                        <Typography variant="body2" className="opacity-80">
                            Transition from Trial to Premium Subscription
                        </Typography>
                    </div>
                </div>
            </div>

            <DialogContent className="p-6">
                {fetching ? (
                    <div className="flex flex-col items-center justify-center py-10 gap-4">
                        <CircularProgress size={40} className="text-brand-500" />
                        <p className="text-gray-500 font-medium animate-pulse">Loading institution data...</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Institution Info Card */}
                        {institution && (
                            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-100 dark:border-gray-800 flex items-start gap-4">
                                <div className="p-2 bg-brand-50 dark:bg-brand-500/10 rounded-lg text-brand-600 dark:text-brand-400">
                                    <HiOutlineOfficeBuilding className="size-6" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-gray-900 dark:text-white truncate">
                                        {institution.institution_name}
                                    </h4>
                                    <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                                        <span className="inline-block size-2 rounded-full bg-orange-400"></span>
                                        Current Status: Trial Period
                                    </p>
                                </div>
                                <div className="px-2 py-1 bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 text-[10px] font-bold rounded uppercase">
                                    ID: {institution.id}
                                </div>
                            </div>
                        )}

                        <div className="space-y-4">
                            <div className="flex items-center gap-2 mb-2">
                                <HiOutlineShieldCheck className="text-brand-500 size-5" />
                                <span className="font-bold text-gray-700 dark:text-gray-200 text-sm">Subscription Details</span>
                            </div>
                            
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <DatePicker
                                        label="Subscription Start Date"
                                        value={formData.subscription_date ? dayjs(formData.subscription_date) : null}
                                        onChange={(newValue) => {
                                            const dateStr = newValue && dayjs(newValue).isValid() ? dayjs(newValue).format("YYYY-MM-DD") : "";
                                            setFormData((prev) => {
                                                const next = { ...prev, subscription_date: dateStr };
                                                next.subscription_period = calculateDuration(next.subscription_date, next.validity);
                                                return next;
                                            });
                                        }}
                                        slotProps={{ 
                                            textField: { 
                                                fullWidth: true,
                                                size: "medium",
                                                sx: { '& .MuiOutlinedInput-root': { borderRadius: '10px' } }
                                            } 
                                        }}
                                    />

                                    <DatePicker
                                        label="Subscription Expiry Date"
                                        value={formData.validity ? dayjs(formData.validity) : null}
                                        onChange={(newValue) => {
                                            const dateStr = newValue && dayjs(newValue).isValid() ? dayjs(newValue).format("YYYY-MM-DD") : "";
                                            setFormData((prev) => {
                                                const next = { ...prev, validity: dateStr };
                                                next.subscription_period = calculateDuration(next.subscription_date, next.validity);
                                                return next;
                                            });
                                        }}
                                        slotProps={{ 
                                            textField: { 
                                                fullWidth: true,
                                                size: "medium",
                                                sx: { '& .MuiOutlinedInput-root': { borderRadius: '10px' } }
                                            } 
                                        }}
                                    />
                                </div>
                            </LocalizationProvider>

                            <TextField
                                fullWidth
                                label="Calculated Duration"
                                name="subscription_period"
                                value={formData.subscription_period}
                                InputProps={{ 
                                    readOnly: true,
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <HiOutlineCalendar className="text-gray-400 size-5" />
                                        </InputAdornment>
                                    ),
                                    sx: { borderRadius: '10px', backgroundColor: 'rgba(0,0,0,0.02)' }
                                }}
                                placeholder="e.g. 1 year, 2 months"
                                helperText="The system will automatically calculate the duration based on start and end dates."
                            />
                        </div>

                        <Divider className="opacity-50" />
                        
                        <div className="bg-blue-50 dark:bg-blue-500/5 border border-blue-100 dark:border-blue-500/20 rounded-xl p-4">
                            <Typography variant="caption" className="text-blue-700 dark:text-blue-300 font-medium leading-relaxed block">
                                <strong>Note:</strong> Upgrading will change the category to <strong>"Existing Client"</strong>. This action will grant full institutional permissions and remove trial limitations.
                            </Typography>
                        </div>
                    </div>
                )}
            </DialogContent>

            <DialogActions className="p-6 bg-gray-50/50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-800 gap-3">
                <Button 
                    variant="outline" 
                    onClick={onClose} 
                    disabled={loading}
                    className="px-6 py-2.5"
                >
                    Cancel
                </Button>
                <Button
                    onClick={handleSubmit}
                    className="min-w-[140px] px-6 py-2.5 shadow-lg shadow-brand-500/20"
                    loading={loading}
                    disabled={fetching || !formData.subscription_date || !formData.validity}
                >
                    Upgrade Now
                </Button>
            </DialogActions>
        </Dialog>
    );
}
