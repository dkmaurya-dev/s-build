import apiClient from "./apiClient";

export interface RebootRequestPayload {
  university_id: number;
  request_message?: string;
  report_name?: string;
}

export const submitRebootRequest = async (payload: RebootRequestPayload) => {
  const response = await apiClient.post("/reboot", payload);
  return response.data;
};

export const getRebootRequests = async () => {
  const response = await apiClient.get("/reboot");
  return response.data;
};

export const approveRebootRequest = async (reboot_id: number) => {
  const response = await apiClient.post(`/reboot/${reboot_id}/approve`);
  return response.data;
};
export const executeRebootRequest = async (reboot_id: number) => {
  const response = await apiClient.post(`/reboot/${reboot_id}/execute`);
  return response.data;
};
