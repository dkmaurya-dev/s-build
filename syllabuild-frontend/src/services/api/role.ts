



import apiClient from './apiClient';
import { endpoints } from './endpoints';

export const getRoleList = async () => {
  const response = await apiClient.get(endpoints.role.roleList);
  console.log(response.data);
  return response.data;
};
export const rolesWithPermission = async (id: number) => {
  const response = await apiClient.get(endpoints.role.rolePermission(id));
  return response.data;
};

export const updateRole = async (id: number, data: unknown) => {
  const response = await apiClient.put(endpoints.role.rolePermissionUpdate(id), data);
  return response.data;
};

export const deleteRole = async (id: number) => {
  const response = await apiClient.delete(endpoints.role.roleDelete(id));
  return response.data;
};