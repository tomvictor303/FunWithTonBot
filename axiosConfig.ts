import axios from 'axios';

const axiosServerInstance = axios.create({
  baseURL: 'https://funwithton.site',
});

export default axiosServerInstance;