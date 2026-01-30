import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TextInput,
  PasswordInput,
  Text,
  Paper,
  Button,
  Stack,
  Container,
  Title,
  Flex,
  rem,
  Box,
  Loader
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX, IconAt, IconLock, IconShieldLock } from '@tabler/icons-react';
import { useAuth } from '../contexts/AuthContext';

interface LoginResponse {
  user?: {
    role?: string;
    [key: string]: any;
  };
}

const MasterAdminLogin = () => {
  const { login, logout, isAuthenticated, user, loading } = useAuth();
  const navigate = useNavigate();
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const checkExistingSession = async () => {
      const token = localStorage.getItem('accessToken');
      
      // Eğer zaten giriş yapılmışsa ve kullanıcı master_admin ise direkt panele at
      if (token && isAuthenticated && user?.role === 'master_admin') {
        navigate('/master-admin');
        return;
      }

      // Eğer yanlış bir rolde (normal kullanıcı) oturum kalmışsa temizle
      if (token && isAuthenticated && user && user.role !== 'master_admin') {
        console.warn('⚠️ Farklı rol oturumu tespit edildi, temizleniyor...');
        await logout();
      }

      setIsInitializing(false);
    };

    checkExistingSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user]);

  const form = useForm({
    initialValues: {
      email: '',
      password: '',
    },
    validate: {
      email: (val: string) => (/^\S+@\S+$/.test(val) ? null : 'Geçerli bir e-posta adresi girin'),
      password: (val: string) => (val.length < 6 ? 'Şifre en az 6 karakter olmalıdır' : null),
    },
  });

  const handleSubmit = async (values: { email: string; password: string }) => {
    try {
      console.log('🔐 Master admin login isteği gönderiliyor...');
      
      const userData = (await login(values.email, values.password)) as LoginResponse;

      // 1. Rol Kontrolü
      if (userData?.user?.role !== 'master_admin') {
        console.error('🚫 Yetkisiz rol erişimi:', userData?.user?.role);
        await logout(); // Hatalı giriş yapıldıysa token'ı hemen sil
        
        notifications.show({
          title: 'Erişim Reddedildi',
          message: 'Bu panel sadece sistem yöneticileri içindir.',
          color: 'red',
          icon: <IconX />,
          autoClose: 5000,
        });
        return;
      }

      // 2. Başarılı Giriş
      notifications.show({
        title: 'Başarılı',
        message: 'Master Admin paneline yönlendiriliyorsunuz...',
        color: 'green',
        icon: <IconCheck />,
        autoClose: 3000,
      });

      // 3. Yönlendirme
      // Not: React state senkronizasyon sorunu yaşamamak için küçük bir gecikme veya 
      // window.location kullanımı yönlendirme döngüsünü kırar.
      setTimeout(() => {
        window.location.href = '/master-admin';
      }, 100);

    } catch (err: any) {
      console.error('❌ Login Hatası:', err.message);
      notifications.show({
        title: 'Giriş Başarısız',
        message: err.message || 'E-posta veya şifre hatalı',
        color: 'red',
        icon: <IconX />,
      });
    }
  };

  // Yükleme ekranı
  if (isInitializing) {
    return (
      <Flex h="100vh" bg="#0f172a" align="center" justify="center">
        <Loader color="red" size="xl" type="bars" />
      </Flex>
    );
  }

  return (
    <Box
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Arka Plan Efektleri */}
      <Box style={{ position: 'absolute', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(239, 68, 68, 0.15) 0%, transparent 70%)', top: '-300px', right: '-150px', filter: 'blur(100px)' }} />
      <Box style={{ position: 'absolute', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(234, 88, 12, 0.12) 0%, transparent 70%)', bottom: '-200px', left: '-150px', filter: 'blur(100px)' }} />

      <Container size={460} py={40} style={{ position: 'relative', zIndex: 1 }}>
        <Flex justify="center" direction="column" align="center" mb={40}>
          <Box style={{ background: 'linear-gradient(135deg, #dc2626 0%, #ea580c 100%)', borderRadius: '50%', padding: '20px', marginBottom: '24px', boxShadow: '0 0 40px rgba(239, 68, 68, 0.4)' }}>
            <IconShieldLock size={80} color="white" stroke={2} />
          </Box>
          <Title ta="center" fw={900} size="h1" c="white" style={{ fontSize: '2.4rem', textShadow: '0 2px 20px rgba(0, 0, 0, 0.5)' }}>
            Master Admin
          </Title>
          <Text size="md" ta="center" c="rgba(255, 255, 255, 0.7)" fw={500}>
            Sistem Yönetim Paneli
          </Text>
        </Flex>

        <Paper shadow="xl" p={40} radius="xl" style={{ background: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(10px)', boxShadow: '0 8px 40px rgba(0, 0, 0, 0.5)' }}>
          <Title order={2} ta="center" mb={32} fw={700} c="#0f172a">Güvenli Giriş</Title>
          
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack gap="lg">
              <TextInput
                label="Yönetici E-posta"
                placeholder="admin@system.com"
                required
                size="md"
                leftSection={<IconAt size={18} color="#94a3b8" />}
                {...form.getInputProps('email')}
              />

              <PasswordInput
                label="Yönetici Şifresi"
                placeholder="••••••••"
                required
                size="md"
                leftSection={<IconLock size={18} color="#94a3b8" />}
                {...form.getInputProps('password')}
              />

              <Button
                type="submit"
                fullWidth
                loading={loading}
                size="lg"
                mt="lg"
                leftSection={<IconShieldLock size={20} />}
                style={{
                  background: "linear-gradient(135deg, #dc2626 0%, #ea580c 100%)",
                  boxShadow: "0 4px 20px rgba(220, 38, 38, 0.4)",
                }}
              >
                Sistem Girişi
              </Button>
            </Stack>
          </form>

          <Text size="xs" ta="center" mt={28} c="#64748b" style={{ fontStyle: 'italic' }}>
            ⚠️ Bu alan sadece yetkili sistem yöneticileri içindir
          </Text>
        </Paper>
      </Container>
    </Box>
  );
};

export default MasterAdminLogin;