import axios from '../utils/axiosConfig';

export const adminService = {
  // Fetch all staff and manager accounts
  getStaffManagers: async () => {
    try {
      const response = await axios.get('/accounts');
      return response.data.filter(user => 
        user.role === 'staff' || user.role === 'manager'
      );
    } catch (error) {
      console.error('Error fetching staff/managers:', error);
      throw error;
    }
  },

  // Search staff and managers with filters
  searchStaffManagers: async (searchTerm) => {
    try {
      const response = await axios.get('/accounts');
      const staffManagers = response.data.filter(user => 
        user.role === 'staff' || user.role === 'manager'
      );
      
      if (!searchTerm.trim()) {
        return staffManagers;
      }

      const lowerSearch = searchTerm.toLowerCase();
      return staffManagers.filter(user =>
        (user.full_name && user.full_name.toLowerCase().includes(lowerSearch)) ||
        (user.user_id && user.user_id.toString().includes(lowerSearch)) ||
        (user.email && user.email.toLowerCase().includes(lowerSearch)) ||
        (user.role && user.role.toLowerCase().includes(lowerSearch))
      );
    } catch (error) {
      console.error('Error searching staff/managers:', error);
      throw error;
    }
  },

  // Get all users (for admin dashboard)
  getAllUsers: async () => {
    try {
      const response = await axios.get('/accounts');
      return response.data;
    } catch (error) {
      console.error('Error fetching all users:', error);
      throw error;
    }
  },

  // Get all pending (unverified) accounts
  getPendingAccounts: async () => {
    try {
      const response = await axios.get('/accounts/pending');
      return response.data;
    } catch (error) {
      console.error('Error fetching pending accounts:', error);
      throw error;
    }
  },

  // Update a user's role
  updateUserRole: async (userId, newRole) => {
    try {
      const response = await axios.patch(`/accounts/${userId}/role`, { newRole });
      return response.data;
    } catch (error) {
      console.error('Error updating user role:', error);
      throw error;
    }
  },

  // Vô hiệu hóa tài khoản (admin)
  disableUser: async (userId) => {
    try {
      const response = await axios.delete(`/accounts/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error disabling user:', error);
      throw error;
    }
  },

  // Duyệt tài khoản (admin)
  approveUser: async (userId) => {
    try {
      const response = await axios.post('/accounts/approve-account', { user_id: userId });
      return response.data;
    } catch (error) {
      console.error('Error approving user:', error);
      throw error;
    }
  },

  // Từ chối tài khoản (admin)
  rejectUser: async (userId, reason) => {
    try {
      const response = await axios.post('/accounts/reject-account', { user_id: userId, reason });
      return response.data;
    } catch (error) {
      console.error('Error rejecting user:', error);
      throw error;
    }
  }
};

export default adminService; 