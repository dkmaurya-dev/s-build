"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Edit } from "@mui/icons-material";
import {
    Card,
    CardContent,
    Typography,
    Divider,
    Chip,
    Skeleton,
    Grid,
    Avatar,
    Box,
    IconButton,
    Tooltip,
} from "@mui/material";
import {
    Person,
    Email,
    Phone,
    Work,
    Business,
    School,
    AccessTime,
    ArrowBack,
    AdminPanelSettings,
    History,
} from "@mui/icons-material";
import Button from "@/app/components/ui/button/Button";
import ComponentCard from "@/app/components/common/ComponentCard";
import { getDetailUser } from "@/services/api/user";
import UserEditModal from "@/app/components/new-admin/UserEditModal";

/* ================= TYPES ================= */

interface UserMinimal {
    id: number;
    name: string;
    email: string;
}

interface UserDetail {
    id: number;
    name: string;
    email: string;
    phone_number: string;
    designation: string;
    department: string;
    educational_degree: string;
    role: { id: number; name: string };
    university: { id: number; institution_name: string } | null;
    is_active: boolean;
    status: string;
    last_login: string | null;
    created_at: string;
    updated_at: string;
    creator: UserMinimal | null;
    modifier: UserMinimal | null;
    assigned_credits: number;
}

/* ================= HELPER COMPONENTS ================= */

const DetailItem: React.FC<{
    icon: React.ReactNode;
    label: string;
    value: string | React.ReactNode;
    onClick?: () => void;
    clickable?: boolean;
}> = ({
    icon,
    label,
    value,
    onClick,
    clickable
}) => (
        <div
            className={`flex items-start gap-4 p-3 rounded-lg transition-all ${clickable ? 'cursor-pointer hover:bg-brand-50 hover:shadow-sm border border-transparent hover:border-brand-200 group' : 'hover:bg-gray-50'}`}
            onClick={onClick}
        >
            <div className={`mt-1 p-2 rounded-lg transition-colors ${clickable ? 'text-brand-600 bg-brand-100 group-hover:bg-brand-500 group-hover:text-white' : 'text-brand-500 bg-brand-50'}`}>
                {icon}
            </div>
            <div>
                <Typography variant="caption" className="text-gray-400 font-medium uppercase tracking-wider block">
                    {label}
                </Typography>
                <Typography variant="body1" className={`text-gray-800 font-semibold truncate max-w-[250px] ${clickable ? 'text-brand-600 font-bold underline decoration-brand-200' : ''}`}>
                    {value || "Not Set"}
                </Typography>
            </div>
        </div>
    );

const SectionCard: React.FC<{ title: string; children: React.ReactNode; icon?: React.ReactNode }> = ({
    title,
    children,
    icon,
}) => (
    <Card className="shadow-smooth border border-gray-100 rounded-2xl h-full overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50 flex items-center justify-between">
            <Typography variant="h6" className="text-gray-800 font-bold flex items-center gap-2">
                {icon}
                {title}
            </Typography>
        </div>
        <CardContent className="p-6">
            {children}
        </CardContent>
    </Card>
);

const UserDetailPage: React.FC = () => {
    const params = useParams();
    const router = useRouter();
    const id = params?.id;

    const [user, setUser] = useState<UserDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const fetchUser = async () => {
        try {
            setLoading(true);
            const res = await getDetailUser(Number(id));
            if (res.user) {
                setUser(res.user);
            }
        } catch (err) {
            console.error("Failed to fetch user details:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) fetchUser();
    }, [id]);

    if (loading) {
        return (
            <div className="space-y-6">
                <Skeleton variant="rectangular" height={100} className="rounded-2xl" />
                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                        <Skeleton variant="rectangular" height={400} className="rounded-2xl" />
                    </Grid>
                    <Grid item xs={12} md={6}>
                        <Skeleton variant="rectangular" height={400} className="rounded-2xl" />
                    </Grid>
                </Grid>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] text-gray-500 italic">
                <Typography variant="h5">User not found</Typography>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    Go Back
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* HEADER SECTION */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-smooth border border-gray-100">
                <div className="flex items-center gap-4">
                    <Avatar
                        sx={{ width: 64, height: 64, bgcolor: 'primary.main', fontSize: '1.5rem', fontWeight: 'bold' }}
                        className="shadow-brand"
                    >
                        {user.name.charAt(0)}
                    </Avatar>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <Typography variant="h4" className="font-extrabold text-gray-900 tracking-tight">
                                {user.name}
                            </Typography>
                            <Chip
                                label={user.is_active ? "Active" : "Inactive"}
                                className={`${user.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} font-bold px-2 py-0.5 rounded-lg text-xs uppercase border border-current opacity-70`}
                            />
                        </div>
                        <Typography variant="body1" className="text-gray-500 font-medium">
                            {user.role.name} • {user.email}
                        </Typography>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {/* <Button
                        variant="primary"
                        size="sm"
                        startIcon={<Edit />}
                        onClick={() => setIsEditModalOpen(true)}
                        className="px-6 bg-brand-500 hover:bg-brand-600"
                    >
                        Edit User
                    </Button> */}
                    <Tooltip title="Back to List">
                        <IconButton
                            onClick={() => router.push('/admin/enrolled-users')}
                            color="primary"
                            size="small"
                            className="bg-white shadow-sm hover:bg-gray-50 border border-gray-100"
                        >
                            <ArrowBack />
                        </IconButton>
                    </Tooltip>
                </div>
            </div>

            <Grid container spacing={4}>
                {/* ACCOUNT INFORMATION */}
                <Grid item xs={12} md={6}>
                    <SectionCard title="Account Information" icon={<Person className="text-brand-500" />}>
                        <div className="grid grid-cols-1 gap-1">
                            <DetailItem icon={<Person />} label="Full Name" value={user.name} clickable />
                            <DetailItem icon={<Email />} label="Email Address" value={user.email} clickable />
                            <DetailItem icon={<Phone />} label="Phone Number" value={user.phone_number} />
                            <DetailItem icon={<Work />} label="Designation" value={user.designation} clickable />
                            <DetailItem icon={<Business />} label="Department" value={user.department} clickable />
                            <DetailItem icon={<School />} label="Degree" value={user.educational_degree} />
                        </div>
                    </SectionCard>
                </Grid>

                {/* SYSTEM & ACCESS */}
                <Grid item xs={12} md={6}>
                    <SectionCard title="System & Access" icon={<AdminPanelSettings className="text-brand-500" />}>
                        <div className="grid grid-cols-1 gap-1">
                            <DetailItem
                                icon={<AdminPanelSettings />}
                                label="Privilege Level"
                                value={user.role.name}
                                clickable
                            />
                            <DetailItem
                                icon={<School />}
                                label="Associated University"
                                value={user.university?.institution_name || "Self-Registered / No University"}
                                clickable
                            />
                            <DetailItem
                                icon={<AccessTime />}
                                label="Last Logged In"
                                value={user.last_login ? new Date(user.last_login).toLocaleString() : "Never"}
                                clickable
                            />
                            <DetailItem
                                icon={<History />}
                                label="Assigned Credits"
                                value={`${user.assigned_credits || 0} Courses`}
                                clickable
                            />
                        </div>
                    </SectionCard>
                </Grid>

                {/* META INFORMATION */}
                <Grid item xs={12}>
                    <SectionCard title="Meta Information" icon={<History className="text-brand-500" />}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* CREATOR */}
                            <div className="bg-gray-50/50 p-4 rounded-xl border border-dashed border-gray-200">
                                <Typography variant="subtitle2" className="text-gray-400 font-bold mb-3 uppercase tracking-wider flex items-center gap-2">
                                    Created By
                                </Typography>
                                {user.creator ? (
                                    <div className="flex items-center gap-3">
                                        <Avatar sx={{ width: 40, height: 40, bgcolor: 'brand.100', color: 'brand.600' }}>
                                            {user.creator.name.charAt(0)}
                                        </Avatar>
                                        <div>
                                            <Typography variant="body2" className="font-bold text-gray-800 leading-tight">
                                                {user.creator.name}
                                            </Typography>
                                            <Typography variant="caption" className="text-gray-500 block">
                                                {user.creator.email}
                                            </Typography>
                                            <Typography variant="caption" className="text-indigo-400 font-medium italic">
                                                {new Date(user.created_at).toLocaleString()}
                                            </Typography>
                                        </div>
                                    </div>
                                ) : (
                                    <Typography variant="body2" className="text-gray-400 italic">No creator record available</Typography>
                                )}
                            </div>

                            {/* MODIFIER */}
                            <div className="bg-gray-50/50 p-4 rounded-xl border border-dashed border-gray-200">
                                <Typography variant="subtitle2" className="text-gray-400 font-bold mb-3 uppercase tracking-wider flex items-center gap-2">
                                    Last Modified By
                                </Typography>
                                {user.modifier ? (
                                    <div className="flex items-center gap-3">
                                        <Avatar sx={{ width: 40, height: 40, bgcolor: 'green.50', color: 'green.600' }}>
                                            {user.modifier.name.charAt(0)}
                                        </Avatar>
                                        <div>
                                            <Typography variant="body2" className="font-bold text-gray-800 leading-tight">
                                                {user.modifier.name}
                                            </Typography>
                                            <Typography variant="caption" className="text-gray-500 block">
                                                {user.modifier.email}
                                            </Typography>
                                            <Typography variant="caption" className="text-green-400 font-medium italic">
                                                {new Date(user.updated_at).toLocaleString()}
                                            </Typography>
                                        </div>
                                    </div>
                                ) : (
                                    <Typography variant="body2" className="text-gray-400 italic">No modification record available</Typography>
                                )}
                            </div>
                        </div>
                    </SectionCard>
                </Grid>
            </Grid>

            {/* MODALS */}
            {user && (
                <UserEditModal
                    open={isEditModalOpen}
                    onClose={() => setIsEditModalOpen(false)}
                    user={user}
                    onSuccess={fetchUser}
                />
            )}
        </div>
    );
};

export default UserDetailPage;
