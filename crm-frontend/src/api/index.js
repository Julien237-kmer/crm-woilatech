// src/api/index.js
// Toutes les calls HTTP passent ici — jamais de fetch direct dans les composants
import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

// ── Intercepteur requête : injecte le token JWT ───────────────
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('crm_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Intercepteur réponse : gestion globale des erreurs ───────
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status  = err.response?.status;
    const message = err.response?.data?.message || 'Erreur réseau';

    if (status === 401) {
      sessionStorage.removeItem('crm_token');
      sessionStorage.removeItem('crm_user');
      window.location.href = '/login';
      return Promise.reject(err);
    }

    if (status === 403) toast.error('Accès refusé');
    else if (status === 404) toast.error('Ressource introuvable');
    else if (status >= 500) toast.error('Erreur serveur — réessayez plus tard');
    else toast.error(message);

    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────
export const authAPI = {
  login:          (data)              => api.post('/auth/login', data),
  getProfile:     ()                  => api.get('/auth/me'),
  changePassword: (data)              => api.put('/auth/change-password', data),
};

// ── Clients ───────────────────────────────────────────────────
export const clientsAPI = {
  getAll:      (params)              => api.get('/clients', { params }),
  getById:     (id)                  => api.get(`/clients/${id}`),
  getTimeline: (id)                  => api.get(`/clients/${id}/timeline`),
  create:      (data)                => api.post('/clients', data),
  update:      (id, data)            => api.put(`/clients/${id}`, data),
  remove:      (id)                  => api.delete(`/clients/${id}`),
};

// ── Tâches ────────────────────────────────────────────────────
export const tasksAPI = {
  getAll:  (params)                  => api.get('/tasks', { params }),
  getById: (id)                      => api.get(`/tasks/${id}`),
  create:  (data)                    => api.post('/tasks', data),
  update:  (id, data)                => api.put(`/tasks/${id}`, data),
  remove:  (id)                      => api.delete(`/tasks/${id}`),
};

// ── Interactions ──────────────────────────────────────────────
export const interactionsAPI = {
  getAll:      (params)              => api.get('/interactions', { params }),
  getByClient: (clientId)            => api.get(`/interactions/client/${clientId}`),
  create:      (data)                => api.post('/interactions', data),
};

// ── Emails ────────────────────────────────────────────────────
export const emailsAPI = {
  status: ()      => api.get('/emails/status'),
  send:   (data)  => api.post('/emails', data),
};

// ── Journal d'actions (admin) ─────────────────────────────────
export const logsAPI = {
  getAll: (params) => api.get('/logs', { params }),
};

// ── Reporting ─────────────────────────────────────────────────
export const reportingAPI = {
  getDashboard:      ()              => api.get('/reporting/dashboard'),
  getByState:        ()              => api.get('/reporting/by-state'),
  getWeeklyTrend:    ()              => api.get('/reporting/weekly-trend'),
  getByCommercial:   ()              => api.get('/reporting/by-commercial'),
  getSources:        ()              => api.get('/reporting/sources'),
};

// ── Utilisateurs ────────────────────────────────────────────
export const usersAPI = {
  getAll:         (params)          => api.get(`/users`, { params }),
  getById:        (id)              => api.get(`/users/${id}`),
  getStats:       ()                => api.get(`/users/stats`),
  getRoles:       ()                => api.get(`/users/roles`),
  getDepartments: ()                => api.get(`/users/departments`),
  getLogs:        (id, params)      => api.get(`/users/${id}/logs`, { params }),
  create:         (data)            => api.post(`/users`, data),
  update:         (id, data)        => api.put(`/users/${id}`, data),
  toggleActive:   (id)              => api.patch(`/users/${id}/toggle-active`),
  resetPassword:  (id, newPassword) => api.patch(`/users/${id}/reset-password`, { newPassword }),
  remove:         (id)              => api.delete(`/users/${id}`),
};

// ── Pièces jointes ────────────────────────────────────────────
export const attachmentsAPI = {
  getByClient: (clientId)        => api.get(`/attachments/client/${clientId}`),
  upload:      (clientId, file)  => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post(`/attachments/client/${clientId}`, fd);
  },
  remove:      (id)              => api.delete(`/attachments/${id}`),
  // Téléchargement authentifié : récupère le blob (avec le JWT) puis déclenche l'enregistrement
  download:    async (id, name)  => {
    const res = await api.get(`/attachments/${id}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = name || 'document';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};

// ── Étapes du pipeline (config admin) ─────────────────────────
export const statesAPI = {
  getAll:  ()          => api.get('/states'),
  create:  (data)      => api.post('/states', data),
  update:  (id, data)  => api.put(`/states/${id}`, data),
  reorder: (order)     => api.patch('/states/reorder', { order }),
  remove:  (id)        => api.delete(`/states/${id}`),
};

// ── Notifications ─────────────────────────────────────────────
export const notificationsAPI = {
  getAll:      ()   => api.get('/notifications'),
  unreadCount: ()   => api.get('/notifications/unread-count'),
  markRead:    (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: ()   => api.patch('/notifications/read-all'),
};

export default api;
