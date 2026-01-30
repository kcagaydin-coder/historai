import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TextInput,
  PasswordInput,
  Text,
  Paper,
  Group,
  Button,
  Checkbox,
  Anchor,
  Stack,
  Container,
  Title,
  Image,
  Flex,
  rem,
  Box,
  Tabs
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX, IconAt, IconLock, IconUser, IconShieldCheck } from '@tabler/icons-react';
import { useAuth } from '../contexts/AuthContext';

interface LoginResponse {
  success?: boolean;
  user?: {
    role?: string;
    [key: string]: any;
  };
  [key: string]: any;
}

const Login = () => {
  const { login, isAuthenticated, loading, error, user, logout } = useAuth();
  const [rememberMe, setRememberMe] = useState(false);
  const navigate = useNavigate();

  // Kullanıcı zaten giriş yaptıysa rolüne göre yönlendir
  useEffect(() => {
    if (isAuthenticated && user) {
      const role = user.role;
      
      if (role === 'master_admin') {
        navigate('/master-admin', { replace: true });
      } else if (role === 'clinic_admin') {
        navigate('/clinic-admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  const normalForm = useForm({
    initialValues: {
      email: '',
      password: '',
    },
    validate: {
      email: (val: string) => (/^\S+@\S+$/.test(val) ? null : 'Geçerli bir e-posta adresi girin'),
      password: (val: string) => (val.length < 6 ? 'Şifre en az 6 karakter olmalıdır' : null),
    },
  });

  const adminForm = useForm({
    initialValues: {
      email: '',
      password: '',
    },
    validate: {
      email: (val: string) => (/^\S+@\S+$/.test(val) ? null : 'Geçerli bir e-posta adresi girin'),
      password: (val: string) => (val.length < 6 ? 'Şifre en az 6 karakter olmalıdır' : null),
    },
  });
  const handleNormalSubmit = async (values: { email: string; password: string }) => {
    try {
      console.log('🔐 Normal giriş başladı');
      const userData = await login(values.email, values.password) as LoginResponse;
      
      const userRole = userData?.user?.role;
      console.log('👤 User role:', userRole);
      
      // Master admin bu sekmeyi kullanamaz
      if (userRole === 'master_admin') {
        console.log('⚠️ Master admin normal giriş kullanamaz');
        await logout();
  
        notifications.show({
          title: 'Yanlış Giriş Noktası',
          message: 'Master admin hesabınız için özel giriş sayfasını kullanmalısınız.',
          color: 'orange',
          icon: <IconX />,
          autoClose: 5000,
        });
        return;
      }
      
      // Clinic admin bu sekmeyi kullanamaz
      if (userRole === 'clinic_admin') {
        console.log('⚠️ Clinic admin için "Klinik Admin" sekmesini kullanın');
        await logout();
        notifications.show({
          title: 'Yanlış Sekme',
          message: 'Klinik admin hesabınız için "Klinik Admin" sekmesini kullanmalısınız.',
          color: 'orange',
          icon: <IconX />,
          autoClose: 5000,
        });
        return;
      }
      
      notifications.show({
        title: 'Başarılı',
        message: 'Giriş başarılı, yönlendiriliyorsunuz',
        color: 'green',
        icon: <IconCheck />,
      });
  
      navigate('/dashboard');
      
    } catch (err: any) {
      console.error('❌ Login hatası:', err.message);
      
      // E-POSTA DOĞRULAMA KONTROLÜ
      if (err.message?.includes('doğrulanmamış') || 
          err.message?.includes('verified') || 
          err.message?.includes('verify')) {
        notifications.show({
          title: 'E-posta Doğrulaması Gerekli',
          message: 'Giriş yapabilmek için e-posta adresinizi doğrulamanız gerekiyor.',
          color: 'orange',
          icon: <IconX />,
          autoClose: 8000,
        });
        
        // Yeniden gönderme sayfasına yönlendirme butonu
        setTimeout(() => {
          navigate('/resend-verification');
        }, 2000);
        return;
      }
      
      notifications.show({
        title: 'Hata',
        message: err.message || 'Giriş yapılırken bir hata oluştu',
        color: 'red',
        icon: <IconX />,
      });
    }
  };
  
  const handleAdminSubmit = async (values: { email: string; password: string }) => {
    try {
      console.log('🔐 Clinic admin girişi başladı');
      const userData = await login(values.email, values.password) as LoginResponse;
      
      const userRole = userData?.user?.role;
      console.log('👤 User role:', userRole);
      
      // Master admin bu sekmeyi kullanamaz
      if (userRole === 'master_admin') {
        console.log('⚠️ Master admin yanlış giriş noktası');
        await logout();
  
        notifications.show({
          title: 'Yanlış Giriş Noktası',
          message: 'Master admin hesabınız için özel giriş sayfasını kullanmalısınız.',
          color: 'orange',
          icon: <IconX />,
          autoClose: 5000,
        });
        return;
      }
      
      // Sadece clinic_admin girebilir
      if (userRole !== 'clinic_admin') {
        console.log('🚫 Yetkisiz erişim - beklenen: clinic_admin, gelen:', userRole);
        await logout();
  
        notifications.show({
          title: 'Erişim Reddedildi',
          message: 'Bu panele erişim yetkiniz bulunmamaktadır. Lütfen "Giriş" sekmesini kullanın.',
          color: 'red',
          icon: <IconX />,
          autoClose: 5000,
        });
        return;
      }
      
      console.log('✅ Clinic admin girişi başarılı');
  
      notifications.show({
        title: 'Başarılı',
        message: 'Klinik admin paneline yönlendiriliyorsunuz',
        color: 'green',
        icon: <IconCheck />,
      });
  
      navigate('/clinic-admin');
      
    } catch (err: any) {
      console.error('❌ Login hatası:', err.message);
      
      // E-POSTA DOĞRULAMA KONTROLÜ
      if (err.message?.includes('doğrulanmamış') || 
          err.message?.includes('verified') || 
          err.message?.includes('verify')) {
        notifications.show({
          title: 'E-posta Doğrulaması Gerekli',
          message: 'Giriş yapabilmek için e-posta adresinizi doğrulamanız gerekiyor.',
          color: 'orange',
          icon: <IconX />,
          autoClose: 8000,
        });
        
        setTimeout(() => {
          navigate('/resend-verification');
        }, 2000);
        return;
      }
      
      notifications.show({
        title: 'Giriş Başarısız',
        message: err.message || 'E-posta veya şifre hatalı',
        color: 'red',
        icon: <IconX />,
      });
    }
  };

  return (
    <Box
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #f5f7fa 0%, #e8ecf1 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Subtle animated gradient orbs */}
      <Box
        style={{
          position: 'absolute',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.08) 0%, transparent 70%)',
          borderRadius: '50%',
          top: '-250px',
          right: '-100px',
          filter: 'blur(80px)',
          animation: 'float 8s ease-in-out infinite'
        }}
      />
      <Box
        style={{
          position: 'absolute',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.06) 0%, transparent 70%)',
          borderRadius: '50%',
          bottom: '-150px',
          left: '-100px',
          filter: 'blur(80px)',
          animation: 'float 10s ease-in-out infinite reverse'
        }}
      />

      <Container size={460} py={40} style={{ position: 'relative', zIndex: 1 }}>
        <Flex justify="center" direction="column" align="center" mb={40}>
          <Box
            style={{
              background: 'white',
              border: '1px solid rgba(99, 102, 241, 0.1)',
              borderRadius: '50%',
              padding: '16px',
              marginBottom: '24px',
              boxShadow: '0 8px 24px rgba(99, 102, 241, 0.12)'
            }}
          >
            <Image
              radius="md"
              src="/images/historai-logo.png"
              alt="HistorAI Clinic Logo"
              style={{ width: '140px', height: '140px' }}
            />
          </Box>
          <Title 
            ta="center" 
            fw={800} 
            size="h1"
            style={{ 
              color: '#1e293b',
              fontSize: '2.2rem',
              marginBottom: '8px',
              letterSpacing: '-0.02em'
            }}
          >
            HistorAI Clinic
          </Title>
        </Flex>

        <Paper 
          shadow="md" 
          p={36} 
          radius="xl" 
          style={{
            background: 'white',
            border: '1px solid rgba(0, 0, 0, 0.05)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)'
          }}
        >
          <Tabs defaultValue="normal" variant="pills">
            <Tabs.List grow mb={24}>
              <Tabs.Tab 
                value="normal" 
                leftSection={<IconUser size={16} />}
                style={{
                  fontWeight: 600,
                  background: '#152a47'
                }}
              >
                Giriş
              </Tabs.Tab>
              <Tabs.Tab 
                value="admin" 
                leftSection={<IconShieldCheck size={16} />}
                style={{
                  fontWeight: 600,
                  background: '#152a47'
                }}
              >
                Klinik Admin
              </Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="normal">
              <Title 
                order={2} 
                ta="center" 
                mb={28} 
                fw={700}
                style={{ color: '#1e293b' }}
              >
                Giriş Yap
              </Title>
              
              <form onSubmit={normalForm.onSubmit(handleNormalSubmit)}>
                <Stack gap="lg">
                  <TextInput
                    label="E-posta"
                    placeholder="ornek@mail.com"
                    required
                    size="md"
                    leftSection={<IconAt style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...normalForm.getInputProps('email')}
                    styles={{
                      label: { 
                        fontWeight: 600, 
                        marginBottom: '8px',
                        color: '#334155'
                      },
                      input: {
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#1e293b',
                        '&:focus': {
                          borderColor: '#6366f1',
                          background: 'white'
                        },
                        '&::placeholder': {
                          color: '#94a3b8'
                        }
                      }
                    }}
                  />

                  <PasswordInput
                    label="Şifre"
                    placeholder="Şifreniz"
                    required
                    size="md"
                    leftSection={<IconLock style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...normalForm.getInputProps('password')}
                    styles={{
                      label: { 
                        fontWeight: 600, 
                        marginBottom: '8px',
                        color: '#334155'
                      },
                      input: {
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#1e293b',
                        '&:focus': {
                          borderColor: '#6366f1',
                          background: 'white'
                        },
                        '&::placeholder': {
                          color: '#94a3b8'
                        }
                      }
                    }}
                  />

                  <Group justify="space-between" mt="xs">
                    <Checkbox
                      label="Beni hatırla"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.currentTarget.checked)}
                    />
                    <Anchor
                      component="a"
                      href="/forgot-password"
                      size="sm"
                      fw={600}
                      style={{
                        color: "#2563EB",
                        textDecoration: "none",
                        transition: "color 0.2s ease"
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "#1D4ED8")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "#2563EB")}
                    >
                      Şifremi unuttum
                    </Anchor>
                  </Group>

                  <Button
                    type="submit"
                    fullWidth
                    loading={loading}
                    size="lg"
                    mt="md"
                    style={{
                      background: "linear-gradient(135deg, #0F172A 0%, #2563EB 100%)",
                      height: "48px",
                      fontSize: "15px",
                      fontWeight: 600,
                      border: "none",
                      transition: "all 0.3s ease",
                      boxShadow: "0 4px 16px rgba(37, 99, 235, 0.25)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.boxShadow = "0 6px 20px rgba(37, 99, 235, 0.35)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "0 4px 16px rgba(37, 99, 235, 0.25)";
                    }}
                  >
                    Giriş Yap
                  </Button>
                </Stack>
              </form>
            </Tabs.Panel>

            <Tabs.Panel value="admin">
              <Title 
                order={2} 
                ta="center" 
                mb={28} 
                fw={700}
                style={{ color: '#1e293b' }}
              >
                Klinik Admin Girişi
              </Title>
              
              <form onSubmit={adminForm.onSubmit(handleAdminSubmit)}>
                <Stack gap="lg">
                  <TextInput
                    label="E-posta"
                    placeholder="admin@klinik.com"
                    required
                    size="md"
                    leftSection={<IconAt style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...adminForm.getInputProps('email')}
                    styles={{
                      label: { 
                        fontWeight: 600, 
                        marginBottom: '8px',
                        color: '#334155'
                      },
                      input: {
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#1e293b',
                        '&:focus': {
                          borderColor: '#6366f1',
                          background: 'white'
                        },
                        '&::placeholder': {
                          color: '#94a3b8'
                        }
                      }
                    }}
                  />

                  <PasswordInput
                    label="Şifre"
                    placeholder="Şifreniz"
                    required
                    size="md"
                    leftSection={<IconLock style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...adminForm.getInputProps('password')}
                    styles={{
                      label: { 
                        fontWeight: 600, 
                        marginBottom: '8px',
                        color: '#334155'
                      },
                      input: {
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#1e293b',
                        '&:focus': {
                          borderColor: '#6366f1',
                          background: 'white'
                        },
                        '&::placeholder': {
                          color: '#94a3b8'
                        }
                      }
                    }}
                  />

                  <Button
                    type="submit"
                    fullWidth
                    loading={loading}
                    size="lg"
                    mt="md"
                    style={{
                      background: "linear-gradient(135deg, #0F172A 0%, #2563EB 100%)",
                      height: "48px",
                      fontSize: "15px",
                      fontWeight: 600,
                      border: "none",
                      transition: "all 0.3s ease",
                      boxShadow: "0 4px 16px rgba(37, 99, 235, 0.25)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.boxShadow = "0 6px 20px rgba(37, 99, 235, 0.35)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "0 4px 16px rgba(37, 99, 235, 0.25)";
                    }}
                  >
                    Admin Girişi
                  </Button>
                </Stack>
              </form>
            </Tabs.Panel>
          </Tabs>

          <Text 
            size="sm" 
            ta="center" 
            mt={28} 
            style={{ color: "#475569" }}
          >
            Hesabınız yok mu?{" "}
            <Anchor
              component="a"
              href="/register"
              size="sm"
              fw={700}
              style={{
                color: "#2563EB",
                textDecoration: "none",
                transition: "color 0.2s ease"
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#1D4ED8")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#2563EB")}
            >
              Klinik Kaydı Başvurusu Yap
            </Anchor>
          </Text>
        </Paper>
      </Container>

      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translate(0, 0); }
            50% { transform: translate(30px, 30px); }
          }
        `}
      </style>
    </Box>
  );
};

export default Login;