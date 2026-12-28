import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('staysphere_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isCancel(error) ||
      error.name === 'CanceledError' ||
      error.code === 'ERR_CANCELED'
    ) {
      return Promise.reject(error);
    }

    const serverMessage = error.response?.data?.message;
    const details = error.response?.data?.details;
    const detailText = Array.isArray(details)
      ? details.map((d) => d.message).join(', ')
      : '';

    const normalized = new Error(
      detailText ? `${serverMessage}: ${detailText}` : serverMessage || error.message || 'Request failed'
    );
    normalized.status = error.response?.status;
    return Promise.reject(normalized);
  }
);

export default apiClient;
