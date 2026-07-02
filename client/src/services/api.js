import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleLogin: (data) => api.post('/auth/google', data),
  googleRegister: (data) => api.post('/auth/google/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.put('/auth/reset-password', data),
};

// NGOs
export const ngoAPI = {
  getAll: (params) => api.get('/ngos', { params }),
  getById: (id) => api.get(`/ngos/${id}`),
  register: (data) => api.post('/ngos/register', data),
  getMyProfile: () => api.get('/ngos/my/profile'),
  getDashboard: () => api.get('/ngos/my/dashboard'),
  submitFundRequest: (data) => api.post('/ngos/fund-request', data),
  getMyFundRequests: () => api.get('/ngos/my/fund-requests'),
  trackRequestStatus: () => api.get('/ngos/my/requests/status'),
  updateProfile: (data) => api.put('/ngos/profile', data),
  updateFundRequest: (id, data) => api.put(`/ngos/fund-request/${id}`, data),
  deleteFundRequest: (id) => api.delete(`/ngos/fund-request/${id}`),
  uploadDocuments: (formData) => api.post('/ngos/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getMyDocuments: () => api.get('/ngos/documents'),
};

// Donor
export const donorAPI = {
  getMyDonations: () => api.get('/donor/my-donations'),
  searchFundRequests: (params) => api.get('/donor/fund-requests', { params }),
  browseNGOs: (params) => api.get('/donor/browse-ngos', { params }),
};

// Admin
export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  approveUser: (id) => api.put(`/admin/user/${id}/approve`),
  rejectUser: (id) => api.put(`/admin/user/${id}/reject`),
  deactivateUser: (id) => api.put(`/admin/user/${id}/deactivate`),
  activateUser: (id) => api.put(`/admin/user/${id}/activate`),
  updateUserRole: (id, data) => api.put(`/admin/user/${id}/role`, data),
  getNGOs: (params) => api.get('/admin/ngos', { params }),
  verifyNGO: (id) => api.put(`/admin/ngo/${id}/verify`),
  approveNGO: (id) => api.put(`/admin/ngo/${id}/approve`),
  rejectNGO: (id) => api.put(`/admin/ngo/${id}/reject`),
  getFundRequests: (params) => api.get('/admin/fund-requests', { params }),
  reviewFundRequests: () => api.get('/admin/fund-requests/review'),
  approveFundRequest: (id) => api.put(`/admin/fund-request/${id}/approve`),
  rejectFundRequest: (id) => api.put(`/admin/fund-request/${id}/reject`),
  getTransactions: () => api.get('/admin/transactions'),
  getDashboard: () => api.get('/admin/dashboard'),
  getReports: (params) => api.get('/admin/reports', { params }),
};

// Payment
export const paymentAPI = {
  createPayment: (data) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return axios.post('/api/create-payment', data, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
  verifyPayment: (params) => api.get('/payment/verify', { params }),
  recordDonation: (data) => api.post('/payment/record', data),
};

// Public
export const publicAPI = {
  getDashboardStats: () => api.get('/public/dashboard'),
  getFundRequests: (params) => api.get('/public/fund-requests', { params }),
};

export default api;
