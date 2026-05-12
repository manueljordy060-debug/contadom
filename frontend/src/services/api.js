import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
};

export const uploadsApi = {
  upload: (file) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/uploads', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  getAll: () => api.get('/uploads'),
  getOne: (id) => api.get(`/uploads/${id}`),
  delete: (id) => api.delete(`/uploads/${id}`),
  exportExcel: (id) => api.get(`/uploads/${id}/export/excel`, { responseType: 'blob' }),
  exportPdf: (id) => api.get(`/uploads/${id}/export/pdf`, { responseType: 'blob' }),
};

export const dashboardApi = {
  getSummary: () => api.get('/dashboard'),
};

export const templateApi = {
  download: () => api.get('/template/excel', { responseType: 'blob' }),
};

export const suppliersApi = {
  getAll: () => api.get('/suppliers'),
  create: (data) => api.post('/suppliers', data),
  update: (id, data) => api.patch(`/suppliers/${id}`, data),
  remove: (id) => api.delete(`/suppliers/${id}`),
};

export const customersApi = {
  getAll: () => api.get('/customers'),
  create: (data) => api.post('/customers', data),
  update: (id, data) => api.patch(`/customers/${id}`, data),
  remove: (id) => api.delete(`/customers/${id}`),
};

export const productsApi = {
  getAll: () => api.get('/products'),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.patch(`/products/${id}`, data),
  remove: (id) => api.delete(`/products/${id}`),
};

export const accountsPayableApi = {
  getAll: () => api.get('/accounts-payable'),
  create: (data) => api.post('/accounts-payable', data),
  update: (id, data) => api.patch(`/accounts-payable/${id}`, data),
  markPaid: (id, data) => api.patch(`/accounts-payable/${id}/pay`, data),
  remove: (id) => api.delete(`/accounts-payable/${id}`),
  export606Excel: (periodo) =>
    api.get('/accounts-payable/report/606/excel', { params: { periodo }, responseType: 'blob' }),
  export606Txt: (periodo) =>
    api.get('/accounts-payable/report/606/txt', { params: { periodo }, responseType: 'blob' }),
};

export const invoicesApi = {
  getAll: (params) => api.get('/invoices', { params }),
  getOne: (id) => api.get(`/invoices/${id}`),
  create: (data) => api.post('/invoices', data),
  addPayment: (id, data) => api.post(`/invoices/${id}/payments`, data),
  cancel: (id) => api.patch(`/invoices/${id}/cancel`),
  export607Excel: (periodo) =>
    api.get('/invoices/report/607/excel', { params: { periodo }, responseType: 'blob' }),
  export607Txt: (periodo) =>
    api.get('/invoices/report/607/txt', { params: { periodo }, responseType: 'blob' }),
};

export const ncfApi = {
  preview: (type) => api.get('/ncf/preview', { params: { type } }),
  sequences: () => api.get('/ncf/sequences'),
};

export const cashApi = {
  getActive: () => api.get('/cash/session/active'),
  getSessions: () => api.get('/cash/sessions'),
  open: (data) => api.post('/cash/session', data),
  close: (id, data) => api.post(`/cash/session/${id}/close`, data),
  getMovements: (id) => api.get(`/cash/session/${id}/movements`),
};

export const pettyCashApi = {
  getActive: () => api.get('/petty-cash/fund/active'),
  getFunds: () => api.get('/petty-cash/funds'),
  open: (data) => api.post('/petty-cash/fund', data),
  close: (id, data) => api.post(`/petty-cash/fund/${id}/close`, data),
  addExpense: (id, data) => api.post(`/petty-cash/fund/${id}/expenses`, data),
  deleteExpense: (fundId, expenseId) => api.delete(`/petty-cash/fund/${fundId}/expenses/${expenseId}`),
};

export default api;
