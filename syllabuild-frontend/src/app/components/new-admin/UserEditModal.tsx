"use client";

import React, { useState, useEffect } from "react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    TextField,
    Typography,
    Box,
    IconButton,
    MenuItem,
    Grid,
    Divider,
    FormControl,
    InputLabel,
    Select,
} from "@mui/material";
import { Close, Person, Business, Email, Work, School, Schedule } from "@mui/icons-material";
import Button from "@/app/components/ui/button/Button";
import Swal from "sweetalert2";
import { updateUser } from "@/services/api/user";
import { universityDropdown } from "@/services/api/university";
import { getRoleList } from "@/services/api/role";

interface UserEditModalProps {
    open: boolean;
    onClose: () => void;
    user: any; // UserDetail
    onSuccess: () => void;
}

const UserEditModal: React.FC<UserEditModalProps> = ({ open, onClose, user, onSuccess }) => {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        designation: "",
        department: "",
        university_id: 0,
        role_id: 0,
        last_login: "",
    });

    const [universities, setUniversities] = useState<any[]>([]);
    const [roles, setRoles] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [userRole, setUserRole] = useState<number | null>(null);

    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name || "",
                email: user.email || "",
                designation: user.designation || "",
                department: user.department || "",
                university_id: user.university?.id || 0,
                role_id: user.role?.id || 0,
                last_login: user.last_login ? new Date(user.last_login).toISOString().slice(0, 16) : "",
            });
        }
    }, [user]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [uniRes, roleRes] = await Promise.all([universityDropdown(), getRoleList()]);
                setUniversities(uniRes.universities || []);
                // Filter out Publisher Admin (Role 4) from general edit modal
                const filteredRoles = (roleRes.roles || []).filter((r: any) => r.id !== 4);
                setRoles(filteredRoles);
            } catch (err) {
                console.error("Failed to fetch dropdown data:", err);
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

        if (open) fetchData();
    }, [open]);

    const handleChange = (e: any) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        if (!formData.name || !formData.email) {
            Swal.fire("Error", "Name and Email are required.", "error");
            return;
        }

        const result = await Swal.fire({
            title: "Update User?",
            text: `Are you sure you want to save changes for ${formData.name}?`,
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#465fff",
            cancelButtonColor: "#d33",
            confirmButtonText: "Yes, Update",
        });

        if (!result.isConfirmed) return;

        setLoading(true);
        try {
            const res = await updateUser(user.id, formData);
            if (res.status_code === 200) {
                await Swal.fire("Success", "User updated successfully.", "success");
                onSuccess();
                onClose();
            } else {
                Swal.fire("Error", res.message || "Failed to update user.", "error");
            }
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || "Something went wrong.";
            Swal.fire("Error", errorMsg, "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth className="rounded-2xl">
            <div className="flex justify-between items-center p-4 border-b">
                <Typography variant="h6" className="font-bold text-gray-800">
                    Edit User Details
                </Typography>
                <IconButton onClick={onClose} size="small">
                    <Close />
                </IconButton>
            </div>

            <DialogContent className="space-y-6 pt-6">
                <Typography variant="subtitle2" className="text-gray-400 font-bold uppercase tracking-wider mb-4 px-1">
                    General Information
                </Typography>

                <Grid container spacing={3}>
                    {/* Full Name */}
                    <Grid item xs={12} md={6}>
                        <TextField
                            fullWidth
                            label="Full Name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            variant="outlined"
                            className="rounded-xl"
                        />
                    </Grid>

                    {/* Email */}
                    <Grid item xs={12} md={6}>
                        <TextField
                            fullWidth
                            label="Email Address"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            variant="outlined"
                        />
                    </Grid>

                    {/* Designation */}
                    <Grid item xs={12} md={6}>
                        <TextField
                            fullWidth
                            label="Designation"
                            name="designation"
                            value={formData.designation}
                            onChange={handleChange}
                            variant="outlined"
                        />
                    </Grid>

                    {/* Department */}
                    <Grid item xs={12} md={6}>
                        <TextField
                            fullWidth
                            label="College or Department"
                            name="department"
                            value={formData.department}
                            onChange={handleChange}
                            variant="outlined"
                        />
                    </Grid>

                    {/* Institution */}
                    {(userRole === 1 || userRole === 5) && (
                        <Grid item xs={12} md={6}>
                            <FormControl fullWidth>
                                <InputLabel>Institution</InputLabel>
                                <Select
                                    name="university_id"
                                    value={formData.university_id}
                                    label="Institution"
                                    onChange={handleChange}
                                >
                                    <MenuItem value={0}>None</MenuItem>
                                    {universities.map((u) => (
                                        <MenuItem key={u.id} value={u.id}>
                                            {u.institution_name} {u.client_category === "Trial" && "(Trial)"}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                    )}

                    {/* System Role */}
                    <Grid item xs={12} md={6}>
                        <FormControl fullWidth>
                            <InputLabel>System Role</InputLabel>
                            <Select
                                name="role_id"
                                value={formData.role_id}
                                label="System Role"
                                onChange={handleChange}
                            >
                                <MenuItem value={0}>Select Role</MenuItem>
                                {roles.map((r) => (
                                    <MenuItem key={r.id} value={r.id}>
                                        {r.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>

                    {/* Last Login */}
                    <Grid item xs={12}>
                        <TextField
                            fullWidth
                            label="Last Log-in"
                            name="last_login"
                            type="datetime-local"
                            value={formData.last_login}
                            onChange={handleChange}
                            InputLabelProps={{ shrink: true }}
                            variant="outlined"
                        />
                    </Grid>
                </Grid>

                <Divider className="my-6 border-dashed" />

                <div className="flex gap-4 pt-4">
                    <Button variant="outline" className="flex-1" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button className="flex-1 bg-brand-500 hover:bg-brand-600" onClick={handleSave} loading={loading}>
                        Save Changes
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default UserEditModal;
