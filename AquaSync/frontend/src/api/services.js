import api from './client';

export const authApi = {
  login: (payload) => api.post('/api/auth/login', payload).then((r) => r.data),
  register: (payload) => api.post('/api/auth/register', payload).then((r) => r.data),
  me: () => api.get('/api/auth/me').then((r) => r.data),
};

export const reporterApi = {
  createIssue: (payload) => api.post('/api/reporter/issues', payload).then((r) => r.data),
  uploadPhoto: (issueId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post(`/api/reporter/issues/${issueId}/upload-photo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  getMyIssues: () => api.get('/api/reporter/issues/my').then((r) => r.data),
  getIssueById: (id) => api.get(`/api/reporter/issues/${id}`).then((r) => r.data),
  submitFeedback: (issueId, payload) =>
    api.post(`/api/reporter/issues/${issueId}/feedback`, payload).then((r) => r.data),
};

export const issuesApi = {
  search: (params) => api.get('/api/issues', { params }).then((r) => r.data),
  getDetail: (issueId) => api.get(`/api/issues/${issueId}`).then((r) => r.data),
  getEvents: (issueId) => api.get(`/api/issues/${issueId}/events`).then((r) => r.data),
  getMapPins: () => api.get('/api/issues/map').then((r) => r.data),
  getNearby: (lat, lng, radiusMeters = 200) =>
    api.get('/api/issues/nearby', { params: { lat, lng, radiusMeters } }).then((r) => r.data),
  getIntelligence: (issueId) => api.get(`/api/issues/${issueId}/intelligence`).then((r) => r.data),
  getAuthenticity: (issueId) => api.get(`/api/issues/${issueId}/authenticity`).then((r) => r.data),
  getTechnicianStats: (technicianId) =>
    api.get(`/api/issues/technicians/${technicianId}/stats`).then((r) => r.data),
  flagFake: (issueId, flagged = true) =>
    api.put(`/api/issues/${issueId}/mark-fake`, null, { params: { flagged } }).then((r) => r.data),
  linkDuplicate: (issueId, originalIssueId) =>
    api.put(`/api/issues/${issueId}/duplicate/${originalIssueId}`).then((r) => r.data),
};

export const coordinatorApi = {
  getIssues: (status) =>
    api.get('/api/coordinator/issues', { params: status ? { status } : {} }).then((r) => r.data),
  getTechnicians: () => api.get('/api/coordinator/technicians').then((r) => r.data),
  getPotentialDuplicates: (issueId, radiusMeters = 200, location) =>
    api
      .get(`/api/coordinator/issues/${issueId}/potential-duplicates`, {
        params: { radiusMeters, ...(location ? { location } : {}) },
      })
      .then((r) => r.data),
  triageIssue: (issueId, payload) =>
    api.patch(`/api/coordinator/issues/${issueId}/triage`, payload).then((r) => r.data),
  calculatePriority: (issueId, payload) =>
    api.post(`/api/coordinator/issues/${issueId}/priority`, payload).then((r) => r.data),
  assignTechnician: (issueId, payload) =>
    api.post(`/api/coordinator/issues/${issueId}/assign`, payload).then((r) => r.data),
  verifyIssue: (issueId, payload) =>
    api.post(`/api/coordinator/issues/${issueId}/verify`, payload).then((r) => r.data),
  markAsDuplicate: (issueId, payload) =>
    api.post(`/api/coordinator/issues/${issueId}/duplicate`, payload).then((r) => r.data),
};

export const technicianApi = {
  getWorkOrders: () => api.get('/api/technician/work-orders').then((r) => r.data),
  getWorkOrderById: (id) => api.get(`/api/technician/work-orders/${id}`).then((r) => r.data),
  updateStatus: (id, payload) =>
    api.patch(`/api/technician/work-orders/${id}/status`, payload).then((r) => r.data),
  uploadEvidence: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post(`/api/technician/work-orders/${id}/upload-evidence`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  resolveWorkOrder: (id, payload) =>
    api.post(`/api/technician/work-orders/${id}/resolve`, payload).then((r) => r.data),
};

export const analyticsApi = {
  getServicePerformance: () => api.get('/api/reports/service-performance').then((r) => r.data),
};

export const notificationsApi = {
  getAll: () => api.get('/api/notifications').then((r) => r.data),
  getUnreadCount: () => api.get('/api/notifications/unread-count').then((r) => r.data),
  markRead: (id) => api.patch(`/api/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/api/notifications/read-all').then((r) => r.data),
};

export const adminApi = {
  getUsers: () => api.get('/api/admin/users').then((r) => r.data),
  createStaff: (payload) => api.post('/api/admin/users', payload).then((r) => r.data),
  deleteUser: (id) => api.delete(`/api/admin/users/${id}`).then((r) => r.data),
};
