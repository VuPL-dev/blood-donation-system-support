import api from '../utils/axiosConfig';

// const API_URL = '/api'; // Base URL is configured in axiosConfig

export const staffService = {
  // Get all events
  getEvents: async () => {
    const response = await api.get(`/donation-events`);
    return response.data;
  },

  // Get registrations for a specific event
  getEventRegistrations: async (eventId) => {
    const response = await api.get(`/event-registrations/${eventId}`);
    return response.data;
  },

  // Update check-in status
  updateCheckIn: async (registrationEventId) => {
    const response = await api.put(`/event-registrations/${registrationEventId}`, { checkin_status: 1 });
    return response.data;
  },

  // Update units
  updateUnits: async (registrationEventId, units_collected) => {
    const response = await api.put(`/event-registrations/${registrationEventId}`, { units_collected });
    return response.data;
  },

  // Update member information
  updateMemberInfo: async (memberId, memberInfo) => {
    const response = await api.put(`/members/${memberId}`, memberInfo);
    return response.data;
  },

  // Create a new test result
  createTestResult: async (labTestData) => {
    const response = await api.post(`/labtest`, labTestData);
    return response.data;
  },

  // Get test results by user ID, name, or event name (search)
  getLabTestsByUser: async (keyword) => {
    const response = await api.get(`/labtest/${keyword}`);
    return response.data;
  },

  // Update a test result
  updateTestResult: async (labTestId, labTestData) => {
    const response = await api.put(`/labtest/${labTestId}`, labTestData);
    return response.data;
  },

  getTotalUnitsByEvent: async (eventId) => {
    const response = await api.get(`/event-registrations/total-units/${eventId}`);
    return response.data;
  }
}; 