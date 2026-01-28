import axios from 'axios';
import { useAuthStore } from '@/stores/auth.store';

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // Only try validation if we have a refresh token and haven't retried yet
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            try {
                const refreshToken = useAuthStore.getState().refreshToken;
                if (!refreshToken) {
                    // No refresh token, just logout
                    useAuthStore.getState().logout();
                    return Promise.reject(error);
                }

                // Call refresh endpoint
                // Note: Using axios directly to avoid interceptors loop
                const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/refresh`, {
                    refreshToken,
                });

                // Backend returns { success: true, data: { accessToken, refreshToken } }
                const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data.data;

                // Update store with new tokens
                useAuthStore.getState().updateAccessToken(newAccessToken);
                if (newRefreshToken) {
                    useAuthStore.getState().updateRefreshToken(newRefreshToken);
                }

                // Update header and retry
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
                return api(originalRequest);
            } catch (refreshError) {
                // Refresh failed (e.g. token expired), logout
                useAuthStore.getState().logout();
                return Promise.reject(refreshError);
            }
        }
        return Promise.reject(error);
    }
);

export default api;
