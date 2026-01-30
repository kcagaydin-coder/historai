import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Center, Loader } from '@mantine/core';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

// Korumalı route bileşeni, sadece giriş yapmış kullanıcılar için
const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, loading, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  //Token kontrolü ve yönlendirme mantığı
  useEffect(() => {
    if (!loading) {
      const token = localStorage.getItem('accessToken');
      
      // Token yoksa login'e yönlendir
      if (!token || !isAuthenticated) {
        console.log('❌ Token yok veya authenticated değil, login sayfasına yönlendiriliyor');
        navigate('/login', { replace: true });
        return;
      }

      // Kullanıcı bilgisi yüklenmişse role kontrolü yap
      if (user) {
        const isMasterAdminRoute = location.pathname.startsWith('/master-admin');
        const isMasterAdmin = user.role === 'master_admin';

        // Master admin sayfasına normal kullanıcı erişmeye çalışıyorsa
        if (isMasterAdminRoute && !isMasterAdmin) {
          console.log('❌ Normal kullanıcı master admin sayfasına erişmeye çalıştı');
          navigate('/dashboard', { replace: true });
          return;
        }

        // Normal sayfaya master admin erişmeye çalışıyorsa (opsiyonel)
        // if (!isMasterAdminRoute && isMasterAdmin) {
        //   console.log('ℹ️ Master admin normal sayfaya yönlendirildi');
        //   navigate('/master-admin', { replace: true });
        //   return;
        // }
      }
    }
  }, [isAuthenticated, loading, navigate, location.pathname, user]);

  // Yükleniyor durumu için bir loading gösterimi
  if (loading) {
    return (
      <Center style={{ height: 'calc(100vh - 120px)' }}>
        <Loader size="xl" color="dental" />
      </Center>
    );
  }

   // Kullanıcı giriş yapmamışsa, Navigate kullanmak yerine null döndür
  // çünkü useEffect zaten yönlendirmeyi hallediyor
  if (!isAuthenticated) {
    return null;
  }

  // Kullanıcı giriş yapmışsa, istenen sayfayı göster
  return <>{children}</>;
};

export default ProtectedRoute;