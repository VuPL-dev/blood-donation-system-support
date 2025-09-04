import api from '../utils/axiosConfig';

// Fetch all blood requests
export const getBloodRequests = (params = {}) => api.get('/blood-requests', { params });

// Update the status of a blood request (use PATCH, matches backend route)
export const updateBloodRequestStatus = (id, status) =>
  api.patch(`/blood-requests/${id}/status`, { status });

// Update the status of a blood request by manager (PATCH)
export const updateRequestStatusByManager = (id, status, additionalData = {}) =>
  api.patch(`/blood-requests/${id}/status`, { status, ...additionalData });

export const markReceived = (id) =>
  api.put(`/blood-requests/${id}/received`);

export const markFailed = (id, fail_reason) =>
  api.put(`/blood-requests/${id}/mark-failed`, { fail_reason });