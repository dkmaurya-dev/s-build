import apiClient from './apiClient';
import { endpoints } from './endpoints';

export const login = async (email: string, password: string, university_id?: number) => {
  const response = await apiClient.post(endpoints.auth.login, { email, password, university_id });
  return response.data;
};

export const register = async (userData: { email: string; password: string; name: string }) => {
  const response = await apiClient.post(endpoints.auth.register, userData);
  return response.data;
};

export const logout = async () => {
  const response = await apiClient.post(endpoints.auth.logout);
  return response.data;
};

export const authMeData = async () => {
  const response = await apiClient.get(endpoints.auth.authMe);
  console.log(response, "response=======1")
  const user = response.data.user;
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('permissions', JSON.stringify(response.data.permissions));
  // Write role_id to a cookie so middleware can enforce route-level access control
  if (user?.role_id) {
    document.cookie = `role_id=${user.role_id}; path=/; max-age=86400; SameSite=Lax`;
  }
  return response.data;
};

export const dashboardData = async (params: any = {}) => {
  const response = await apiClient.get(endpoints.auth.dashboard, { params });
  console.log(response, "response=======")
  return response.data;
};

export const forgotPassword = async (email: string) => {
  const response = await apiClient.post(endpoints.auth.forgotPassword, { email });
  return response.data;
};

export const resetPassword = async (token: string, new_password: string) => {
  const response = await apiClient.post(endpoints.auth.resetPassword, { token, new_password });
  return response.data;
};