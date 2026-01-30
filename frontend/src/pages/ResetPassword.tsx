import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  TextInput,
  PasswordInput,
  Button,
  Text,
  Container,
  Paper,
  Anchor,
  Stack,
  Title,
  Image,
  Flex,
  rem,
  Box,
  PinInput,
  Group
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX, IconLock, IconArrowLeft, IconAt } from '@tabler/icons-react';
import { authService } from '../services/authService';

const ResetPassword = () => {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'code' | 'password'>('code');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  // ForgotPassword'dan gelen email'i al
  const emailFromState = (location.state as any)?.email || '';

  const codeForm = useForm({
    initialValues: {
      email: emailFromState,
      code: '',
    },
    validate: {
      email: (value: string) => (/^\S+@\S+$/.test(value) ? null : 'Geçerli bir e-posta adresi girin'),
      code: (value: string) => (value.length === 6 ? null : 'Kod 6 haneli olmalıdır'),
    },
  });

  const passwordForm = useForm({
    initialValues: {
      newPassword: '',
      confirmPassword: '',
    },
    validate: {
      newPassword: (value: string) => {
        if (value.length < 8) return 'Şifre en az 8 karakter olmalıdır';
        if (!/(?=.*[a-z])/.test(value)) return 'En az bir küçük harf içermelidir';
        if (!/(?=.*[A-Z])/.test(value)) return 'En az bir büyük harf içermelidir';
        if (!/(?=.*\d)/.test(value)) return 'En az bir rakam içermelidir';
        return null;
      },
      confirmPassword: (value: string, values: any) =>
        value !== values.newPassword ? 'Şifreler eşleşmiyor' : null,
    },
  });

  // Email'den gelmediyse uyarı göster
  useEffect(() => {
    if (!emailFromState) {
      notifications.show({
        title: 'Bilgi',
        message: 'Lütfen önce e-posta adresinizi girin',
        color: 'blue',
      });
    }
  }, [emailFromState]);

  const handleVerifyCode = async (values: { email: string; code: string }) => {
    try {
      setLoading(true);
      await authService.verifyResetCode(values.email, values.code);
      setVerifiedEmail(values.email);
      setStep('password');
      notifications.show({
        title: 'Kod Doğrulandı',
        message: 'Artık yeni şifrenizi belirleyebilirsiniz',
        color: 'green',
        icon: <IconCheck />,
      });
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: error instanceof Error ? error.message : 'Kod doğrulanamadı',
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (values: { newPassword: string }) => {
    try {
      setLoading(true);
      await authService.resetPassword(verifiedEmail, codeForm.values.code, values.newPassword);
      notifications.show({
        title: 'Başarılı',
        message: 'Şifreniz başarıyla değiştirildi. Giriş yapabilirsiniz.',
        color: 'green',
        icon: <IconCheck />,
      });
      setTimeout(() => navigate('/login'), 2000);
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: error instanceof Error ? error.message : 'Şifre değiştirilemedi',
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setLoading(false);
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
        <Flex justify="center" direction="column" align="center" mb={35}>
          <Box
            style={{
              background: 'white',
              border: '1px solid rgba(99, 102, 241, 0.1)',
              borderRadius: '50%',
              padding: '12px',
              marginBottom: '20px',
              boxShadow: '0 8px 24px rgba(99, 102, 241, 0.12)'
            }}
          >
            <Image
              radius="md"
              src="/images/historai-logo.png"
              alt="HistorAI Clinic Logo"
              style={{ width: '120px', height: '120px' }}
            />
          </Box>
          <Title 
            ta="center" 
            fw={800} 
            size="h1"
            style={{ 
              color: '#1e293b',
              fontSize: '2rem',
              marginBottom: '8px',
              letterSpacing: '-0.02em'
            }}
          >
            {step === 'code' ? 'Kodu Doğrula' : 'Yeni Şifre Belirle'}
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
          {step === 'code' ? (
            <>
              <Text size="sm" ta="center" mb={24} style={{ color: '#64748b' }}>
                E-postanıza gönderilen 6 haneli kodu girin
              </Text>
              <form onSubmit={codeForm.onSubmit(handleVerifyCode)}>
                <Stack gap="lg">
                  <TextInput
                    label="E-posta"
                    placeholder="ornek@mail.com"
                    required
                    size="md"
                    leftSection={<IconAt style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...codeForm.getInputProps('email')}
                    styles={{
                      label: { fontWeight: 600, marginBottom: '8px', color: '#334155' },
                      input: {
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#1e293b',
                        '&:focus': { borderColor: '#2563EB', background: 'white' },
                        '&::placeholder': { color: '#94a3b8' }
                      }
                    }}
                  />

                  <Box>
                    <Text size="sm" fw={600} mb={8} style={{ color: '#334155' }}>
                      Doğrulama Kodu
                    </Text>
                    <Group justify="center">
                      <PinInput
                        length={6}
                        size="lg"
                        type="number"
                        {...codeForm.getInputProps('code')}
                        styles={{
                          input: {
                            background: '#f8fafc',
                            border: '2px solid #e2e8f0',
                            color: '#1e293b',
                            fontWeight: 700,
                            fontSize: '20px',
                            '&:focus': { 
                              borderColor: '#2563EB', 
                              background: 'white' 
                            }
                          }
                        }}
                      />
                    </Group>
                    <Text size="xs" ta="center" mt={8} style={{ color: '#94a3b8' }}>
                      Kod 15 dakika geçerlidir
                    </Text>
                  </Box>
                  
                  <Button 
                    fullWidth 
                    type="submit" 
                    loading={loading}
                    size="lg"
                    style={{
                      background: 'linear-gradient(135deg, #0F172A 0%, #2563EB 100%)',
                      height: '48px',
                      fontSize: '15px',
                      fontWeight: 600,
                      border: 'none',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 4px 16px rgba(37, 99, 235, 0.25)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 20px rgba(37, 99, 235, 0.35)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 16px rgba(37, 99, 235, 0.25)';
                    }}
                  >
                    Kodu Doğrula
                  </Button>

                  <Text size="xs" ta="center" style={{ color: '#64748b' }}>
                    Kod almadınız mı?{' '}
                    <Anchor 
                      component={Link} 
                      to="/forgot-password"
                      size="xs"
                      fw={600}
                      style={{ color: '#2563EB' }}
                    >
                      Yeni kod gönder
                    </Anchor>
                  </Text>
                </Stack>
              </form>
            </>
          ) : (
            <>
              <Text size="sm" ta="center" mb={24} style={{ color: '#64748b' }}>
                Yeni şifrenizi oluşturun
              </Text>
              <form onSubmit={passwordForm.onSubmit(handleResetPassword)}>
                <Stack gap="lg">
                  <PasswordInput
                    label="Yeni Şifre"
                    placeholder="••••••••"
                    required
                    size="md"
                    leftSection={<IconLock style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...passwordForm.getInputProps('newPassword')}
                    styles={{
                      label: { fontWeight: 600, marginBottom: '8px', color: '#334155' },
                      input: {
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#1e293b',
                        '&:focus': { borderColor: '#2563EB', background: 'white' }
                      }
                    }}
                  />

                  <PasswordInput
                    label="Yeni Şifre (Tekrar)"
                    placeholder="••••••••"
                    required
                    size="md"
                    leftSection={<IconLock style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...passwordForm.getInputProps('confirmPassword')}
                    styles={{
                      label: { fontWeight: 600, marginBottom: '8px', color: '#334155' },
                      input: {
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#1e293b',
                        '&:focus': { borderColor: '#2563EB', background: 'white' }
                      }
                    }}
                  />

                  <Box 
                    p={12} 
                    style={{ 
                      background: '#f1f5f9', 
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0'
                    }}
                  >
                    <Text size="xs" style={{ color: '#64748b', lineHeight: 1.5 }}>
                      Şifre gereksinimleri:
                      <br />• En az 8 karakter
                      <br />• En az bir büyük harf
                      <br />• En az bir küçük harf
                      <br />• En az bir rakam
                    </Text>
                  </Box>
                  
                  <Button 
                    fullWidth 
                    type="submit" 
                    loading={loading}
                    size="lg"
                    style={{
                      background: 'linear-gradient(135deg, #0F172A 0%, #2563EB 100%)',
                      height: '48px',
                      fontSize: '15px',
                      fontWeight: 600,
                      border: 'none',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 4px 16px rgba(37, 99, 235, 0.25)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 20px rgba(37, 99, 235, 0.35)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 16px rgba(37, 99, 235, 0.25)';
                    }}
                  >
                    Şifreyi Değiştir
                  </Button>
                </Stack>
              </form>
            </>
          )}

          <Flex justify="center" mt={24}>
            <Anchor 
              component={Link} 
              to="/login" 
              size="sm"
              fw={600}
              style={{ 
                color: '#2563EB',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'color 0.2s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#1D4ED8'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#2563EB'}
            >
              <IconArrowLeft size={16} />
              Giriş sayfasına dön
            </Anchor>
          </Flex>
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

export default ResetPassword;