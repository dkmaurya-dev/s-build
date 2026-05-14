import apiClient from './apiClient';
import { endpoints, Params } from './endpoints';

export const getProfile = async () => {
  const response = await apiClient.get(endpoints.user.profile);
  return response.data;
};

export const updateProfile = async (data: any) => {
  const response = await apiClient.put(endpoints.auth.updateProfile, data);
  if (response.data.user) {
    localStorage.setItem('user', JSON.stringify(response.data.user));
  }
  if (response.data.permissions) {
    localStorage.setItem('permissions', JSON.stringify(response.data.permissions));
  }
  return response.data;
};
export const getActiveUserList = async (params: Params) => {
  const response = await apiClient.get(endpoints.user.users(params));
  return response.data;
};
export const getDetailUser = async (id: number) => {
  const response = await apiClient.get(endpoints.user.userDetail(id))
  return response.data;

};
export const createUser = async (data: unknown) => {
  const response = await apiClient.post(endpoints.user.createUser, data
  );
  return response.data;
};
export const updateUser = async (id: number, data: unknown) => {
  const response = await apiClient.put(endpoints.user.userUpdate(id), data);
  return response.data;
};
export const userStatusChange = async (id: number, status: string) => {
  const response = await apiClient.put(endpoints.user.userStatusChange(id, status));
  return response;
};

export const archiveUser = async (id: number, archived: boolean) => {
  const response = await apiClient.put(endpoints.user.userArchive(id, archived));
  return response.data;
};

export const deleteUser = async (id: number) => {
  const response = await apiClient.delete(endpoints.user.userDelete(id));
  return response.data;
};

//Sacool Admin
export const schoolAdminList = async (universityId: number) => {
  const response = await apiClient.get(endpoints.user.schoolAdmin(universityId));
  return response.data;
};

export const uploadFile = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("type", 'logo');
  const response = await apiClient.post(endpoints.user.fileUpload, formData);
  console.log(response, "kuchh")
  return response;
};

export const bulkUserUpload = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await apiClient.post(endpoints.user.bulkUpload, formData);
  return response.data;
};

export const downloadSampleCSV = async () => {
  const response = await apiClient.get(endpoints.user.downloadSample, {
    responseType: 'blob',
  });

  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'sample_user_upload.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
};




