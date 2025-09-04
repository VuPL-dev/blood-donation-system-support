import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
  withCredentials: true, // nếu backend dùng cookie
});

export const registerUser = (data) => API.post('/api/register', data);

export default API;
