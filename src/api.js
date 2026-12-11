import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// REPLACE THIS WITH YOUR COMPUTER'S ACTUAL IP ADDRESS
// const BASE_URL = 'http://192.168.1.104:5000/api'; 
// const BASE_URL = 'http://10.10.51.45:5000/api'; 
const BASE_URL = 'https://mega-admin-backend.onrender.com/api'; 
// const BASE_URL = 'http://10.0.2.2:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
});

// This "Interceptor" automatically attaches the JWT token to every request
// api.interceptors.request.use(
//   async (config) => {
//     const token = await AsyncStorage.getItem('adminToken');
//     if (token) {
//       config.headers['x-auth-token'] = token;
//       config.headers['Authorization'] = `Bearer ${token}`;
//     }
//     return config;
//   },
//   (error) => {
//     return Promise.reject(error);
//   }
// );


api.interceptors.request.use(
  async (config) => {
    const token =
      (await AsyncStorage.getItem('adminToken')) ||
      (await AsyncStorage.getItem('userToken'));

    console.log('Calling:', `${config.baseURL}${config.url}`);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config; // Must be present
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    console.log('API Success:', response.config.url, response.status);
    return response;
  },
  (error) => {
    console.log(
      'API Error:',
      error.config?.url,
      error.response?.status || error.code,
      error.response?.data || error.message
    );
    return Promise.reject(error);
  }
);

export default api;