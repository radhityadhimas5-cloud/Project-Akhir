import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request Interceptor: Attach Auth Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('waste_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const errorData = error.response?.data || {
      success: false,
      message: error.message || 'Terjadi kesalahan pada jaringan.',
    };

    if (error.response?.status === 401) {
      // Clear token if invalid
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('waste_auth_token');
        localStorage.removeItem('waste_auth_user');
        window.location.href = '/login';
      }
    }

    return Promise.reject(errorData);
  }
);

// ================= API ENDPOINTS =================

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  getSupabaseStatus: () => api.get('/auth/supabase-status'),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
};

export const dashboardAPI = {
  getDashboard: (period = 'monthly') => api.get(`/dashboard?period=${period}`),
};

export const wasteAPI = {
  getAll: (params = {}) => api.get('/waste', { params }),
  getById: (id) => api.get(`/waste/${id}`),
  create: (data) => api.post('/waste', data),
  update: (id, data) => api.put(`/waste/${id}`, data),
  delete: (id) => api.delete(`/waste/${id}`),
};

export const categoryAPI = {
  getAll: (params = {}) => api.get('/categories', { params }),
  getById: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
};

export const customerAPI = {
  getAll: (params = {}) => api.get('/customers', { params }),
  getById: (id) => api.get(`/customers/${id}`),
  create: (data) => api.post('/customers', data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  delete: (id) => api.delete(`/customers/${id}`),
};

export const transactionAPI = {
  getAll: (params = {}) => api.get('/transactions', { params }),
  getById: (id) => api.get(`/transactions/${id}`),
  create: (data) => api.post('/transactions', data),
  delete: (id) => api.delete(`/transactions/${id}`),
};

export const reportAPI = {
  getReport: (params = {}) => api.get('/reports', { params }),
  getSummary: (params = {}) => api.get('/reports/summary', { params }),
};

export const userAPI = {
  getAll: (params = {}) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
};

export const settingAPI = {
  getSettings: () => api.get('/settings'),
  getPublicSettings: () => api.get('/settings/public'),
  updateSettings: (data) => api.put('/settings', data),
  resetData: () => api.post('/settings/reset'),
};

export const userPortalAPI = {
  getDashboard: () => api.get('/user/dashboard'),
  getTransactions: () => api.get('/user/transactions'),
  getDepositRequests: () => api.get('/user/deposit-requests'),
  createDepositRequest: (data) => api.post('/user/deposit-request', data),
  getWithdrawals: () => api.get('/user/withdrawals'),
  createWithdrawal: (data) => api.post('/user/withdrawals', data),
  getBalanceHistory: () => api.get('/user/balance-history'),
  getRewards: () => api.get('/user/rewards'),
  redeemReward: (data) => api.post('/user/redeem', data),
  getNotifications: () => api.get('/user/notifications'),
  updateProfile: (data) => api.put('/user/profile', data),
};

export const staffAPI = {
  getDashboard: () => api.get('/staff/dashboard'),
  getDepositRequests: (params = {}) => api.get('/staff/deposit-requests', { params }),
  updateRequestStatus: (id, data) => api.put(`/staff/deposit-requests/${id}/status`, data),
  weighAndVerify: (id, data) => api.post(`/staff/deposit-requests/${id}/weigh-and-verify`, data),
  getWarehouseStock: () => api.get('/staff/warehouse-stock'),
};

export const treasurerAPI = {
  getDashboard: () => api.get('/treasurer/dashboard'),
  getWarehouseStock: () => api.get('/treasurer/warehouse-stock'),
  getPengepul: () => api.get('/treasurer/pengepul'),
  createPengepul: (data) => api.post('/treasurer/pengepul', data),
  updatePengepul: (id, data) => api.put(`/treasurer/pengepul/${id}`, data),
  deletePengepul: (id) => api.delete(`/treasurer/pengepul/${id}`),
  getSales: () => api.get('/treasurer/sales'),
  createSale: (data) => api.post('/treasurer/sales', data),
  getExpenses: () => api.get('/treasurer/expenses'),
  createExpense: (data) => api.post('/treasurer/expenses', data),
  deleteExpense: (id) => api.delete(`/treasurer/expenses/${id}`),
  getProfitDistributions: () => api.get('/treasurer/profit-distributions'),
  distributeProfit: (data) => api.post('/treasurer/profit-distributions', data),
  getWithdrawals: () => api.get('/treasurer/withdrawals'),
  processWithdrawal: (id, data) => api.put(`/treasurer/withdrawals/${id}/process`, data),
};

export const wasteScannerAPI = {
  getSamples: () => api.get('/waste/scan/samples'),
  scan: (data) => api.post('/waste/scan', data),
};

export const reviewAPI = {
  getAll: () => api.get('/reviews'),
  create: (data) => api.post('/reviews', data),
};

export default api;
