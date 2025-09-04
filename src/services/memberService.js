import axios from '../utils/axiosConfig';

export const memberService = {
  getLastDonationDate: async (memberId) => {
    const response = await axios.get(`/members/${memberId}/last-donation`);
    return response.data;
  },
  requestRoleUpdate: async (requested_role, reason) => {
    const response = await axios.post(
      '/role-change/request',
      { requested_role, reason }
    );
    return response.data;
  }
};
