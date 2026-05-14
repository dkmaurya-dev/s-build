import { UniversityForm } from "@/app/(admin)/admin/university-registration/page";
import apiClient from "./apiClient";
import { endpoints, Params } from "./endpoints";




export const addUniversity = async (data: UniversityForm) => {
    const response = await apiClient.post(endpoints.university.addUniversity, data);
    return response.data;
}
export const lmsPlatformList = async (params: Params) => {
    const response = await apiClient.get(endpoints.university.lmsPlatformList(params));
    return response.data;
}
export const universityDropdown = async () => {
    const response = await apiClient.get(endpoints.university.universityDropdown);
    return response.data;
}
export const getCountries = async () => {
    const response = await apiClient.get(endpoints.university.countriesDropdown);
    return response.data;
}
export const universityDetail = async (id: number) => {
    const response = await apiClient.get(endpoints.university.universityDetail(id));
    return response.data;
}
export const getUniversityWithStats = async (id: number) => {
    const response = await apiClient.get(endpoints.university.universityWithStats(id));
    return response.data;
}
export const updateUniversity = async (id: number, data: UniversityForm) => {
    const response = await apiClient.put(endpoints.university.updateUniversity(id), data);
    return response.data;
}
export const deleteUniversity = async (id: number) => {
    const response = await apiClient.delete(endpoints.university.deleteUniversity(id));
    return response.data;
}
export const archiveUniversity = async (id: number, archived: boolean) => {
    const response = await apiClient.put(`${endpoints.university.archiveUniversity(id)}?archived=${archived}`);
    return response.data;
}
// University List
export const getUniversitiesList = async (params: Params) => {
    const response = await apiClient.get(endpoints.university.universityList(params));
    return response.data;
}

// Download institution list as Excel
export const downloadInstitutionExcel = async (archived?: boolean | null, search?: string) => {
    const url = endpoints.university.exportExcel(archived, search);
    const response = await apiClient.get(url, { responseType: 'blob' });
    const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    const timestamp = new Date().toISOString().slice(0, 10);
    link.download = `institutions_${archived ? 'deactivated' : 'active'}_${timestamp}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(link.href);
};
export const getSubscriptionHistory = async (id: number) => {
    const response = await apiClient.get(endpoints.university.subscriptionHistory(id));
    return response.data;
}
