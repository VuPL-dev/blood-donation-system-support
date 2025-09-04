import API from './api';

export const eventService = {
  getEvents: async (searchQuery = '') => {
    const response = await API.get(`/api/events?search=${searchQuery}`);
    return response.data;
  },

  submitDonation: async (donationData) => {
    const response = await API.post('/api/donations', donationData);
    return response.data;
  }
}; 