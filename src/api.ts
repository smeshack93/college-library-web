import axios from 'axios';

// Base URL from environment variable, fallback to Render production[cite: 1]
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://college-library-api-xyb6.onrender.com';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // CRITICAL: This sends the httpOnly cookie to the backend[cite: 1]
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor to handle global 401s (Session Expired)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      // Use the same reason as Android's Reason.UNAUTHORIZED
      import('./SessionManager').then(({ forceLogout }) =>
        forceLogout('UNAUTHORIZED')
      );
    }
    return Promise.reject(error);
  }
);