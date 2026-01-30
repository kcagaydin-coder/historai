import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TextInput,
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
  Box
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX, IconAt, IconArrowLeft } from '@tabler/icons-react';
import { authService } from '../services/authService';

const ForgotPassword = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const form = useForm({
    initialValues: {
      email: '',
    },
    validate: {
      email: (value: string) => (/^\S+@\S+$/.test(value) ? null : 'Geçerli bir e-posta adresi girin'),
    },
  });

  const handleSubmit = async (values: { email: string }) => {
    try {
      setLoading(true);
      await authService.forgotPassword(values.email);
      
      notifications.show({
        title: 'E-posta Gönderildi',
        message: 'Şifre sıfırlama kodu e-posta adresinize gönderildi',
        color: 'green',
        icon: <IconCheck />,
      });

      // Kullanıcıyı reset-password sayfasına yönlendir ve email'i state ile gönder
      setTimeout(() => {
        navigate('/reset-password', { 
          state: { email: values.email } 
        });
      }, 1500);

    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: error instanceof Error ? error.message : 'Bir hata oluştu',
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
            Şifremi Unuttum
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
          <Text size="sm" ta="center" mb={24} style={{ color: '#64748b' }}>
            Şifrenizi sıfırlamak için kayıtlı e-posta adresinizi girin
          </Text>
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack gap="lg">
              <TextInput
                label="E-posta"
                placeholder="ornek@mail.com"
                required
                size="md"
                leftSection={<IconAt style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                {...form.getInputProps('email')}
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
                Kod Gönder
              </Button>
            </Stack>
          </form>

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

export default ForgotPassword;