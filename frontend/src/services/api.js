import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lifelink_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // A rejected session signs the person out. Private pages then send them to the login page
    // (see ProtectedRoute) while public pages keep working. The calls that run on every page
    // load (who am I, log out) handle their own failure.
    const url = error.config?.url || '';
    const quiet = url.includes('/auth/me') || url.includes('/auth/logout') || url.includes('/auth/login');
    if (error.response?.status === 401 && !quiet) {
      localStorage.removeItem('lifelink_token');
      localStorage.removeItem('lifelink_user');
      window.dispatchEvent(new Event('lifelink:session-expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
