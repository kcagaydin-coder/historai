import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  login as loginService, 
  logout as logoutService, 
  getCurrentUser, 
  refreshAccessToken,
  setAuthToken,
  User,
  LoginResponse
} from '../services/authService';

// Context için tip tanımlaması
interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<LoginResponse | void>;
  logout: () => void;
  isAuthenticated: boolean;
  refreshToken: () => Promise<string | null>;
}

// Varsayılan değerlerle context oluştur
const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: false,
  error: null,
  login: async () => {},
  logout: () => {},
  isAuthenticated: false,
  refreshToken: async () => null
});

// Context hook'u
export const useAuth = () => useContext(AuthContext);

// Props tipi
interface AuthProviderProps {
  children: ReactNode;
}

// Provider bileşeni
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  // Token kontrol fonksiyonu
  const checkAuth = async () => {
    try {
      const accessToken = localStorage.getItem('accessToken');
      
      if (!accessToken) {
        console.log('❌ Access token bulunamadı, refresh token deneniyor...');
        const newToken = await refreshAccessToken();
        
        if (!newToken) {
          console.log('❌ Refresh token başarısız, çıkış durumu');
          setIsAuthenticated(false);
          setUser(null);
          setLoading(false);
          return;
        }
      }
      
      // Token var, kullanıcı bilgisini al
      const currentUser = await getCurrentUser();
      console.log('✅ Kullanıcı bilgisi alındı:', currentUser.email, currentUser.role);
      setUser(currentUser);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('❌ Oturum kontrolü başarısız:', error);
      setIsAuthenticated(false);
      setUser(null);
      // Token geçersizse temizle
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    } finally {
      setLoading(false);
    }
  };

  // Uygulama başlangıcında kimlik doğrulama durumunu kontrol et
  useEffect(() => {
    checkAuth();

    //Storage değişikliklerini dinle (diğer sekmeler için)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'accessToken' || e.key === 'refreshToken') {
        console.log('🔄 Storage değişikliği algılandı, auth kontrol ediliyor...');
        checkAuth();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Token yenileme fonksiyonu
  const refreshToken = async () => {
    try {
      return await refreshAccessToken();
    } catch (error) {
      console.error('❌ Token yenileme hatası:', error);
      return null;
    }
  };

// Giriş fonksiyonu
const login = async (email: string, password: string) => {
  setLoading(true);
  setError(null);
  
  try {
    // Servis dosyasındaki login'i çağırıyoruz
    const response = await loginService(email, password);
    
    if (response && response.user) {
      console.log('✅ Login başarılı, token localStorage\'a yazıldı');
      
      await new Promise(resolve => setTimeout(resolve, 50));
      
      try {
        const currentUser = await getCurrentUser();
        console.log('✅ Kullanıcı bilgisi güncellendi:', currentUser.email);
        setUser(currentUser);
      } catch (userError) {
        console.log('⚠️ getCurrentUser hatası, response.user kullanılıyor');
        setUser(response.user);
      }
      
      setIsAuthenticated(true);
      return response;
    } else {
      throw new Error("Geçersiz yanıt formatı");
    }
  } catch (err: any) {
    const errorMessage = err.message; 
    console.error("❌ Login hatası:", errorMessage);
    setError(errorMessage);
    setIsAuthenticated(false);
    throw err;
  } finally {
    setLoading(false);
  }
};
const logout = async () => {
  console.log('🚪 AuthContext logout çağrıldı');
  
  try {
    // API'ye logout isteği gönder
    await logoutService();
    console.log('✅ Logout servisi başarılı');
  } catch (error) {
    console.error('❌ Logout servisi hatası:', error);
  } finally {
    // State'i temizle
    setUser(null);
    setIsAuthenticated(false);
    
    console.log('✅ Auth state temizlendi');
  }
};

  // Context değerleri
  const value = {
    user,
    loading,
    error,
    login,
    logout,
    isAuthenticated,
    refreshToken
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};