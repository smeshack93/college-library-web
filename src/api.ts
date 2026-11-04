import axios from 'axios';

// Base URL from environment variable, fallback to Render production
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://college-library-api-xyb6.onrender.com';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // CRITICAL: This sends the httpOnly cookie to the backend
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor to handle global 401s (Session Expired)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // ONLY dispatch if we get a 401 AND we are not already on the login page
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      // Dispatch a custom event that AuthContext listens for
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);