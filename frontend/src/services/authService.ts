import axios from 'axios';
import api from './api';

// Kullanıcı türü
export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  profile_image?: string;
  phone_number?: string;
  birth_date?: string;
  tenant_name?: string;
  email_verified: boolean;
  verification_token?: string | null;
  verification_token_expires_at?: string | null;
  created_at?: string;
}

// Login yanıt türü
export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

// Register yanıt türü
export interface RegisterResponse {
  success: boolean;
  message: string;
  user: User;
  emailPreview?: string;
}

// Register veri türü
export interface RegisterData {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone_number?: string;
  birth_date?: string;
  role: string;
}

// Şifre sıfırlama veri türü (ESKİ - artık kullanılmıyor)
export interface ResetPasswordData {
  token: string;
  password: string;
  confirmPassword: string;
}

// E-posta doğrulama yanıt türü
export interface VerificationResponse {
  message: string;
  emailPreview?: string;
}

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

export const setAuthToken = (token: string | null, refreshToken?: string | null) => {
  if (token) {
    // ✅ Önce localStorage'a yaz
    localStorage.setItem('accessToken', token);
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
    }
    
    // ✅ Sonra axios header'ını güncelle
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    
    console.log('✅ Token localStorage ve axios header\'a eklendi');
  } else {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    delete api.defaults.headers.common['Authorization'];
    
    console.log('✅ Token temizlendi');
  }
};

// Başlangıçta token'ı ayarla
const token = localStorage.getItem('accessToken');
if (token) {
  setAuthToken(token);
}

// Doğrudan export edilen fonksiyonlar
export const login = async (email: string, password: string): Promise<LoginResponse> => {
  try {
    const response = await api.post(`${API_URL}/auth/login`, { email, password });
    const { accessToken, refreshToken } = response.data;
    
    setAuthToken(accessToken, refreshToken);
    return response.data;
  } catch (error: any) {
    const serverMessage = error.response?.data?.message || 'Giriş başarısız';
    throw new Error(serverMessage);
  }
};

export const logout = async (): Promise<void> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    
    if (accessToken) {      
      await api.post(`${API_URL}/auth/logout`, {}, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      console.log('✅ Logout başarılı');
    }
  } catch (error) {
    console.error('❌ Logout hatası:', error);
  } finally {
    localStorage.clear()
    
    delete api.defaults.headers.common['Authorization'];
    
    console.log('✅ Temizlik tamamlandı');
  }
};

export const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = localStorage.getItem('refreshToken');
  
  if (!refreshToken) {
    return null;
  }
  
  try {
    const response = await api.post(`${API_URL}/auth/refresh-token`, { refreshToken });
    const { accessToken } = response.data;
    
    localStorage.setItem('accessToken', accessToken);
    api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
    
    return accessToken;
  } catch (error) {
    logout();
    return null;
  }
};

export const getCurrentUser = async (): Promise<User> => {
  const accessToken = localStorage.getItem('accessToken');

  if (!accessToken) {
    console.log('❌ Access token bulunamadı, refresh token deneniyor...');
    const newToken = await refreshAccessToken();
    if (!newToken) {
      throw new Error('Kullanıcı oturumu bulunamadı');
    }
  }

  try {
    // ✅ Token'ın header'a eklendiğinden emin ol
    const response = await api.get('/auth/me', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
      }
    });
    return response.data.user;
  } catch (error: any) {
    console.error('❌ getCurrentUser hatası:', error.response?.data || error.message);
    throw new Error('Kullanıcı bilgileri alınamadı');
  }
};

// Orijinal authService objesini de export edelim, böylece her iki import yöntemi de çalışır
export const authService = {
  login,
  register: async (userData: RegisterData): Promise<RegisterResponse> => {
    try {
      const response = await api.post(`${API_URL}/auth/register`, userData);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Kayıt başarısız');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },
  logout,
  getCurrentUser,
  isAuthenticated: (): boolean => {
    return localStorage.getItem('accessToken') !== null;
  },
  verifyEmail: async (token: string): Promise<void> => {
    try {
      const response = await api.get(`${API_URL}/auth/verify-email/${token}`);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'E-posta doğrulama başarısız');
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'E-posta doğrulama başarısız');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  // Doğrulama e-postasını yeniden gönder
  resendVerificationEmail: async (email: string): Promise<VerificationResponse> => {
    try {
      const response = await api.post(`${API_URL}/auth/resend-verification`, { email });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'E-posta gönderilemedi');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },
  //Şifre sıfırlama isteği (email gönder)
  forgotPassword: async (email: string): Promise<void> => {
    try {
      await api.post(`${API_URL}/auth/forgot-password`, { email });
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Şifre sıfırlama isteği başarısız');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },
  // Şifre sıfırlama kodunu doğrula
  verifyResetCode: async (email: string, code: string): Promise<void> => {
    try {
      const response = await api.post(`${API_URL}/auth/verify-reset-code`, { 
        email, 
        code 
      });
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Kod doğrulanamadı');
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Kod doğrulanamadı');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  //Yeni şifre belirle
  resetPassword: async (email: string, code: string, newPassword: string): Promise<void> => {
    try {
      const response = await api.post(`${API_URL}/auth/reset-password`, {
        email,
        code,
        newPassword
      });
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Şifre değiştirilemedi');
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.message || 'Şifre değiştirilemedi');
      }
      throw new Error('Sunucuya bağlanırken bir hata oluştu');
    }
  },

  getAllDoctors: async () => {
    const res = await api.get(`${API_URL}/auth/doctors`);
    return res.data;
  },
  
  refreshToken: refreshAccessToken
};