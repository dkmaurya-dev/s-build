import { CourseLogForm } from "@/app/components/tables/courseModal";
import apiClient from "./apiClient";
import { endpoints, Params } from "./endpoints";

export const addCourseLog = async (data: CourseLogForm) => {
    const response = await apiClient.post(endpoints.courseLog.addCourseLog, data);
    return response.data;
}
export const courseLogList = async (id: number) => {
    const response = await apiClient.get(endpoints.courseLog.courseLogList(id));
    return response.data.user_course_log;
}
export const courseList = async (params: Params) => {
    const response = await apiClient.get(endpoints.courseLog.courseList(params));
    return response.data;
}

export const manageCredits = async (id: number, action: "add" | "deduct", amount: number, reason?: string) => {
    const response = await apiClient.post(endpoints.courseLog.manageCredits(id), { action, amount, reason });
    return response.data;
}

export const getMyCredits = async () => {
    const response = await apiClient.get(endpoints.courseLog.myCredits);
    return response.data;
}