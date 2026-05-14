"use client";

import React, { useState } from "react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    TextField,
    Typography,
    Box,
    IconButton,
    InputAdornment,
    Divider,
} from "@mui/material";
import { Close, Add, Remove, Schedule } from "@mui/icons-material";
import Button from "@/app/components/ui/button/Button";
import Swal from "sweetalert2";
import { manageCredits } from "@/services/api/courseLog";

interface UserMinimal {
    id: number;
    name: string;
}

interface CreditManagementModalProps {
    open: boolean;
    onClose: () => void;
    user: {
        id: number;
        name: string;
        assigned_credits: number;
        modifier?: UserMinimal | null;
        updated_at?: string;
    };
    onSuccess: () => void;
}

const CreditManagementModal: React.FC<CreditManagementModalProps> = ({
    open,
    onClose,
    user,
    onSuccess,
}) => {
    const [action, setAction] = useState<"add" | "deduct">("add");
    const [amount, setAmount] = useState<number | "">("");
    const [reason, setReason] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        if (!amount || Number(amount) <= 0) {
            Swal.fire("Error", "Please enter a valid amount.", "error");
            return;
        }

        if (!reason || reason.trim().length === 0) {
            Swal.fire("Error", "Please provide a reason for this credit modification.", "error");
            return;
        }

        const confirmResult = await Swal.fire({
            title: "Are you sure?",
            text: `Are you sure you want to ${action} ${amount} credits to ${user.name}?`,
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#4F46E5",
            cancelButtonColor: "#EF4444",
            confirmButtonText: "Yes",
            cancelButtonText: "No",
        });

        if (!confirmResult.isConfirmed) return;

        setLoading(true);
        try {
            const res = await manageCredits(user.id, action, Number(amount), reason);
            if (res.status_code === 200) {
                await Swal.fire("Success", res.message, "success");
                setAmount("");
                setReason("");
                onSuccess();
                onClose();
            } else {
                Swal.fire("Error", res.message || "Failed to manage credits.", "error");
            }
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || "Something went wrong.";
            Swal.fire("Error", errorMsg, "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth className="rounded-2xl">
            <Box className="p-2">
                <div className="flex justify-between items-center p-4 border-b">
                    <Typography variant="h6" className="font-bold text-gray-800">
                        Manage User Credits
                    </Typography>
                    <IconButton onClick={onClose} size="small">
                        <Close />
                    </IconButton>
                </div>

                <DialogContent className="space-y-6 pt-6">
                    <Box className="text-center">
                        <Typography variant="subtitle2" className="text-gray-400 font-bold uppercase tracking-wider mb-1">
                            Current Instructor
                        </Typography>
                        <Typography variant="h5" className="text-gray-900 font-extrabold">
                            {user.name}
                        </Typography>
                    </Box>

                    {/* STATS */}
                    <Box className="bg-gray-50 rounded-xl p-4 border border-gray-100 flex justify-between">
                        <div>
                            <Typography variant="caption" className="text-gray-400 font-bold uppercase block">
                                Assigned Credits
                            </Typography>
                            <Typography variant="h6" className="font-extrabold text-brand-600">
                                {user.assigned_credits}
                            </Typography>
                        </div>
                        <div className="text-right">
                            {/*  Placeholder for Action indicator */}
                            {/* <div className={`size-10 rounded-full flex items-center justify-center ${action === 'add' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                {action === 'add' ? <Add /> : <Remove />}
                            </div> */}
                        </div>
                    </Box>

                    {/* ACTION TOGGLE */}
                    <div className="flex bg-gray-100 p-1 rounded-xl shadow-inner text-sm font-bold">
                        <button
                            onClick={() => setAction("add")}
                            className={`flex-1 py-2.5 rounded-lg transition-all ${action === "add" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            Add Credits
                        </button>
                        <button
                            onClick={() => setAction("deduct")}
                            className={`flex-1 py-2.5 rounded-lg transition-all ${action === "deduct" ? "bg-white text-rose-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            Deduct Credits
                        </button>
                    </div>

                    {/* INPUT */}
                    <Box>
                        <Typography variant="caption" className="text-gray-400 font-bold uppercase block mb-2 px-1">
                            Amount to {action}
                        </Typography>
                        <TextField
                            fullWidth
                            type="number"
                            placeholder="Enter amount"
                            value={amount}
                            onChange={(e) => {
                                const val = e.target.value === "" ? "" : Math.max(1, Number(e.target.value));
                                setAmount(val);
                            }}
                            inputProps={{ min: 1 }}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <div className={`p-1.5 rounded-lg ${action === 'add' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                                            {action === 'add' ? <Add fontSize="small" /> : <Remove fontSize="small" />}
                                        </div>
                                    </InputAdornment>
                                ),
                                className: "rounded-xl font-bold text-gray-800"
                            }}
                        />
                    </Box>

                    {/* REASON */}
                    <Box>
                        <Typography variant="caption" className="text-gray-400 font-bold uppercase block mb-2 px-1">
                            Reason for modification <span className="text-red-500">*</span>
                        </Typography>
                        <TextField
                            fullWidth
                            multiline
                            rows={2}
                            placeholder="e.g., Trial extension, new subscription..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            InputProps={{
                                className: "rounded-xl text-sm font-medium text-gray-700 bg-gray-50/50"
                            }}
                        />
                    </Box>

                    <Divider className="border-dashed" />

                    {/* LAST MODIFIED */}
                    <Box className="flex items-start gap-3 text-sm">
                        <div className="p-2 bg-gray-50 rounded-lg text-gray-400">
                            <Schedule fontSize="small" />
                        </div>
                        <div>
                            <Typography variant="caption" className="text-gray-400 font-bold uppercase block">
                                Last Modified By
                            </Typography>
                            <Typography variant="body2" className="text-gray-800 font-bold">
                                {user.modifier?.name || "No previous logs"}
                            </Typography>
                            <Typography variant="caption" className="text-gray-500 italic">
                                {user.updated_at ? new Date(user.updated_at).toLocaleDateString('en-US', {
                                    month: 'long',
                                    day: 'numeric',
                                    year: 'numeric'
                                }) : "-"}
                            </Typography>
                        </div>
                    </Box>

                    <div className="flex gap-3 pt-2">
                        <Button variant="outline" className="flex-1" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            className={`flex-1 ${action === 'add' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-rose-600 hover:bg-rose-700'}`}
                            onClick={handleSave}
                            loading={loading}
                        >
                            Save Changes
                        </Button>
                    </div>
                </DialogContent>
            </Box>
        </Dialog>
    );
};

export default CreditManagementModal;
