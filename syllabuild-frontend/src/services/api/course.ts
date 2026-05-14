import apiClient from "./apiClient";
import { endpoints } from "./endpoints";

export const createCourse = async (data: any) => {
  const response = await apiClient.post(endpoints.course.create, data);
  return response.data;
};

export const updateCourse = async (id: string, data: any, step: string = "1") => {
  const response = await apiClient.put(`${endpoints.course.update(id)}?step=${step}`, data);
  return response.data;
};

export const getCourse = async (id: string) => {
  const response = await apiClient.get(endpoints.course.get(id));
  return response.data;
};

export const getCoursesList = async (params: any) => {
  const response = await apiClient.get(endpoints.course.list, { params });
  return response.data;
};

export const deleteCourse = async (id: string) => {
  const response = await apiClient.delete(endpoints.course.delete(id));
  return response.data;
};

export const regenerateCourse = async (id: string) => {
  const response = await apiClient.get(endpoints.course.regenerate(id));
  return response.data;
};

export const generateAICourseContent = async (courseId: string, fieldType: string, taxonomy?: string) => {
  const response = await apiClient.post(`${endpoints.course.generateAI}?course_id=${courseId}`, {
    field_type: fieldType,
    taxonomy: taxonomy
  });
  return response.data;
};

export const importCourse = async (courseId: string, userId: number) => {
  const response = await apiClient.post(`${endpoints.course.import}?course_id=${courseId}&user_id=${userId}`);
  return response.data;
};

export const getTaskStatus = async (taskId: string) => {
  const response = await apiClient.get(endpoints.course.taskStatus(taskId));
  return response.data;
};
