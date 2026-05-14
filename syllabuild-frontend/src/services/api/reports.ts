import axios from "axios";
import { endpoints } from "./endpoints";

const API_BASE_URL = process.env.NEXT_PUBLIC_BASE_API_URL || "http://localhost:8000";

const getAuthToken = () => {
    if (typeof window !== "undefined") {
        return localStorage.getItem("token");
    }
    return null;
};

const authHeader = () => ({
    headers: {
        Authorization: `Bearer ${getAuthToken()}`,
    },
});

export const reportService = {
    getUserActivity: async (universityId: number, start?: string, end?: string) => {
        const response = await axios.get(
            `${API_BASE_URL}${endpoints.reports.userActivity(universityId, start, end)}`,
            authHeader()
        );
        return response.data;
    },
    getDeviceUtilization: async (universityId?: number, start?: string, end?: string) => {
        const response = await axios.get(
            `${API_BASE_URL}${endpoints.reports.deviceUtilization(universityId, start, end)}`,
            authHeader()
        );
        return response.data;
    },
    getCourseGeneration: async (universityId?: number, start?: string, end?: string) => {
        const response = await axios.get(
            `${API_BASE_URL}${endpoints.reports.courseGeneration(universityId, start, end)}`,
            authHeader()
        );
        return response.data;
    },
    getTopCreators: async (universityId?: number, limit: number = 5, start?: string, end?: string) => {
        const response = await axios.get(
            `${API_BASE_URL}${endpoints.reports.topCreators(universityId, limit, start, end)}`,
            authHeader()
        );
        return response.data;
    },
    exportReport: async (type: string, universityId?: number, start?: string, end?: string) => {
        const windowUrl = `${API_BASE_URL}${endpoints.reports.export(type, universityId, start, end)}`;
        const token = getAuthToken();
        const downloadUrl = `${windowUrl}&token=${token}`; // If backend supports token in query for exports
        // Alternatively, fetch with axios and create blob
        const response = await axios.get(windowUrl, {
            ...authHeader(),
            responseType: 'blob',
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${type}_report.xlsx`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    }
};
