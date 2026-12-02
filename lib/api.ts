import axios from 'axios';
import { toast } from 'sonner';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8888/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Fraud-flagged account — browse/search/checkout all return this. One
      // shared toast id so a page firing several requests shows it once.
      if (error.response.status === 403 && error.response.data?.code === 'account_restricted' && typeof window !== 'undefined') {
        toast.error(error.response.data.message, { id: 'account-restricted', duration: 10000 });
      }
      // The server locked this sign-in after inactivity: show the lock screen.
      if (error.response.status === 423 && error.response.data?.code === 'session_locked' && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('session-locked'));
      }
      // Server responded with error
      return Promise.reject(error);
    } else if (error.request) {
      // Request made but no response
      return Promise.reject(new Error('Network error. Please check if the backend server is running.'));
    } else {
      // Something else happened
      return Promise.reject(error);
    }
  }
);

export default api;

