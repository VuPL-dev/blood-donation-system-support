import api from '../utils/axiosConfig';

export const managerService = {
  // Lấy tất cả sự kiện
  getEvents: async () => {
    const response = await api.get('/donation-events');
    return response.data;
  },

  // Lấy chi tiết 1 sự kiện
  getEventById: async (eventId) => {
    const response = await api.get(`/donation-events/${eventId}`);
    return response.data;
  },

  // Tạo sự kiện mới
  createEvent: async (eventData) => {
    const response = await api.post('/donation-events', eventData);
    return response.data;
  },

  // Cập nhật sự kiện
  updateEvent: async (eventId, eventData) => {
    const response = await api.put(`/donation-events/${eventId}`, eventData);
    return response.data;
  },

  // Xóa sự kiện
  deleteEvent: async (eventId) => {
    const response = await api.delete(`/donation-events/${eventId}`);
    return response.data;
  },

  // BLOOD UNIT APIs
  getAllBloodUnits: async () => {
    const response = await api.get('/blood-units');
    return response.data;
  },
  getBloodUnitById: async (id) => {
    const response = await api.get(`/bloodunits/${id}`);
    return response.data;
  },
  createBloodUnit: async (data) => {
    const response = await api.post('/bloodunits', data);
    return response.data;
  },
  updateBloodUnit: async (id, data) => {
    const response = await api.put(`/bloodunits/${id}`, data);
    return response.data;
  },
  deleteBloodUnit: async (id) => {
    const response = await api.delete(`/bloodunits/${id}`);
    return response.data;
  },
  searchBloodUnitsByGroup: async (blood_group_id) => {
    const response = await api.get('/bloodunits/search', { params: { blood_group_id } });
    return response.data;
  },
  searchBloodUnitsByStatus: async (status) => {
    const response = await api.get('/bloodunits/search/status', { params: { status } });
    return response.data;
  },
  searchBloodUnitsByComponent: async (component_type) => {
    const response = await api.get('/bloodunits/search/component', { params: { component_type } });
    return response.data;
  },
  getTotalUnitsByEvent: async (eventId) => {
    const response = await api.get(`/event-registrations/total-units/${eventId}`);
    return response.data;
  },
}; 