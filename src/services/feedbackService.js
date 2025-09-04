import axios from '../utils/axiosConfig';

const feedbackService = {
  // Member gửi feedback cho 1 event
  submitFeedback: async (eventId, data) => {
    const res = await axios.post(`/donation-feedback/${eventId}`, data);
    return res.data;
  },
  // Member lấy feedback của mình
  getMyFeedback: async () => {
    const res = await axios.get('/donation-feedback/my');
    return res.data;
  },
  // Manager lấy tất cả feedback
  getAllFeedback: async () => {
    const res = await axios.get('/donation-feedback');
    return res.data;
  }
};

export default feedbackService; 