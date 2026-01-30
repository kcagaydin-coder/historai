import axios from 'axios';

// API temel URL
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

// Axios instance oluştur
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// İstek interceptor - her istekte token ekler
api.interceptors.request.use(
  (config) => {
    let token = config.headers['Authorization'];
    
    if (!token) {
      const storageToken = localStorage.getItem('accessToken');
      if (storageToken) {
        token = `Bearer ${storageToken}`;
        config.headers['Authorization'] = token;
      }
    }
    
    if (token) {
      console.log('🔑 Token header\'a eklendi:', (token as string).substring(0, 27) + '...');
    } else {
      console.log('⚠️ Token bulunamadı, Authorization header eklenmedi');
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Yanıt interceptor - 401 hatalarını yakalar ve token yeniler
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // 401 hatası ve daha önce denenmemişse
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Refresh token ile yeni access token al
        const refreshToken = localStorage.getItem('refreshToken');
        
        if (!refreshToken) {
          throw new Error('Refresh token bulunamadı');
        }

        console.log('🔄 Token yenileniyor...');
        const response = await axios.post(`${API_URL}/auth/refresh-token`, {
          refreshToken
        });

        const { accessToken } = response.data;
        
        // Yeni token'ı kaydet
        localStorage.setItem('accessToken', accessToken);
        console.log('✅ Token başarıyla yenilendi');
        
        // Başarısız olan isteği yeni token ile tekrarla
        originalRequest.headers['Authorization'] = `Bearer ${accessToken}`;
        return api(originalRequest);
        
      } catch (refreshError) {
        // Refresh token da geçersizse logout
        console.error('❌ Token yenileme başarısız, logout yapılıyor...');
        
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        
        const currentPath = window.location.pathname;
        
        // Zaten login sayfasındaysa yönlendirme yapma
        if (!currentPath.includes('login')) {
          if (currentPath.includes('master-admin')) {
            window.location.href = '/master-admin-login';
          } else {
            window.location.href = '/login';
          }
        }
        
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;