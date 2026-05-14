import apiClient from './apiClient';
import { endpoints } from './endpoints';

export const fetchNotifications = async () => {
    const response = await apiClient.get(endpoints.notification.base);
    return response.data;
};

export const markAsRead = async (id: number) => {
    const response = await apiClient.put(endpoints.notification.markRead(id));
    return response.data;
};

export const requestCredits = async () => {
    const response = await apiClient.post(endpoints.notification.requestCredits);
    return response.data;
};
