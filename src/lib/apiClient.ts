import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

// Environment variable for API URL, defaulting to local backend
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

/**
 * Axios instance configured for the new Node.js/Fastify backend.
 * ensures 'withCredentials' is true to handle httpOnly cookies.
 */
export const apiClient: AxiosInstance = axios.create({
    baseURL: API_URL,
    withCredentials: true, // Critical for httpOnly cookies
    headers: {
        'Content-Type': 'application/json',
    },
});

// Response interceptor for global error handling (optional but recommended)
apiClient.interceptors.response.use(
    (response: AxiosResponse) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            // Handle unauthorized access (e.g., redirect to login)
            // window.location.href = '/auth'; // Uncomment if you want auto-redirect
        }
        return Promise.reject(error);
    }
);

/**
 * Helper to mimic Supabase-like data selection.
 * Usage: const { data, error } = await apiCall(() => apiClient.get('/projects'));
 */
export async function apiCall<T>(
    request: () => Promise<AxiosResponse<T>>
): Promise<{ data: T | null; error: any | null }> {
    try {
        const response = await request();
        return { data: response.data, error: null };
    } catch (err: any) {
        return {
            data: null,
            error: err.response?.data?.error || err.message || 'Unknown error',
        };
    }
}
