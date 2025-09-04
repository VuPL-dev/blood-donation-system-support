import axios from '../utils/axiosConfig';

const roleChangeService = {
  // Get all role change requests (admin only)
  getAllRequests: async () => {
    try {
      const response = await axios.get('/role-change/');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get my role change request status (member only)
  getMyRequestStatus: async () => {
    try {
      const response = await axios.get('/role-change/my-request');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Check for status updates (for polling)
  checkStatusUpdate: async (lastKnownStatus) => {
    try {
      const response = await axios.get('/role-change/my-request');
      const currentStatus = response.data?.status;
      
      // Return true if status has changed
      return {
        hasChanged: currentStatus !== lastKnownStatus,
        currentStatus: currentStatus,
        request: response.data
      };
    } catch (error) {
      if (error.response?.status === 404) {
        // No request found
        return {
          hasChanged: lastKnownStatus !== null,
          currentStatus: null,
          request: null
        };
      }
      throw error;
    }
  },

  // Request role change (member only)
  requestRoleChange: async (requestData) => {
    try {
      const response = await axios.post('/role-change/request', requestData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Approve role change request (admin only)
  approveRequest: async (requestId) => {
    try {
      const response = await axios.patch(`/role-change/${requestId}/approve`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Reject role change request (admin only)
  rejectRequest: async (requestId) => {
    try {
      const response = await axios.patch(`/role-change/${requestId}/reject`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

export default roleChangeService; 