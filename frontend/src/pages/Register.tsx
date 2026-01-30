import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TextInput,
  Text,
  Paper,
  Button,
  Anchor,
  Stack,
  Container,
  Title,
  Group,
  Image,
  Flex,
  rem,
  Box,
  Alert
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { 
  IconCheck, 
  IconX, 
  IconAt, 
  IconUser, 
  IconPhone,
  IconBuilding,
  IconInfoCircle
} from '@tabler/icons-react';

interface ClinicSignupFormValues {
  clinicName: string;
  contactEmail: string;
  contactPhone: string;
  adminFirstName: string;
  adminLastName: string;
}

const ClinicRegister = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  
  const form = useForm({
    initialValues: {
      clinicName: '',
      contactEmail: '',
      contactPhone: '',
      adminFirstName: '',
      adminLastName: '',
    },
    validate: {
      clinicName: (value: string) => 
        value.trim().length < 2 ? 'Klinik adı en az 2 karakter olmalıdır' : null,
      contactEmail: (value: string) => 
        !/^\S+@\S+$/.test(value) ? 'Geçerli bir e-posta adresi girin' : null,
      adminFirstName: (value: string) => 
        value.trim().length < 2 ? 'Admin adı en az 2 karakter olmalıdır' : null,
      adminLastName: (value: string) => 
        value.trim().length < 2 ? 'Admin soyadı en az 2 karakter olmalıdır' : null,
      contactPhone: (value: string) =>
        value && !/^\d{10,11}$/.test(value.replace(/\D/g, '')) ? 'Geçerli telefon numarası girin' : null,
    },
  });

  const handleSubmit = async (values: ClinicSignupFormValues) => {
    try {
      setLoading(true);
      
      const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';
      
      const response = await fetch(`${API_BASE_URL}/api/signup/clinic-signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          clinic_name: values.clinicName,
          contact_email: values.contactEmail,
          contact_phone: values.contactPhone,
          admin_first_name: values.adminFirstName,
          admin_last_name: values.adminLastName,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Başvuru sırasında bir hata oluştu');
      }

      notifications.show({
        title: 'Başvuru Alındı! 📧',
        message: 'Başvurunuz başarıyla alındı. E-posta adresinizi doğrulamayı unutmayın.',
        color: 'green',
        icon: <IconCheck />,
        autoClose: 8000,
      });
      
      if (data.emailPreview) {
        console.log('📧 Doğrulama e-postası önizleme:', data.emailPreview);
      }

      // Başarılı başvuru sonrası login sayfasına yönlendir
      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (error) {
      notifications.show({
        title: 'Başvuru Hatası',
        message: error instanceof Error ? error.message : 'Başvuru sırasında bir hata oluştu',
        color: 'red',
        icon: <IconX />,
        autoClose: 5000,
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

      <Container size={640} py={40} style={{ position: 'relative', zIndex: 1 }}>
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
            HistorAI Clinic'e Hoş Geldiniz
          </Title>
          <Text 
            size="md" 
            c="dimmed" 
            ta="center"
            style={{ maxWidth: '480px' }}
          >
            Kliniğinizi kaydedin ve gelişmiş hasta yönetim sisteminden yararlanın
          </Text>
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
          <Title 
            order={2} 
            ta="center" 
            mb={12} 
            fw={700}
            style={{ color: '#1e293b' }}
          >
            Klinik Başvurusu
          </Title>
          
          <Alert 
            icon={<IconInfoCircle size={20} />} 
            color="blue" 
            variant="light"
            mb={24}
            styles={{
              message: { fontSize: '14px' }
            }}
          >
            Başvurunuz incelendikten sonra onay durumu e-posta ile bildirilecektir.
          </Alert>

          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack gap="md">
              <Box>
                <Text size="sm" fw={600} mb={16} c="#334155">
                  Klinik Bilgileri
                </Text>
                
                <Stack gap="md">
                  <TextInput
                    label="Klinik Adı"
                    placeholder="Örn: Merkez Tıp Kliniği"
                    required
                    size="md"
                    leftSection={<IconBuilding style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...form.getInputProps('clinicName')}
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

                  <TextInput
                    label="İletişim E-posta"
                    placeholder="klinik@ornek.com"
                    required
                    size="md"
                    leftSection={<IconAt style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...form.getInputProps('contactEmail')}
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

                  <TextInput
                    label="İletişim Telefonu"
                    placeholder="5xxxxxxxxxx"
                    size="md"
                    leftSection={<IconPhone style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...form.getInputProps('contactPhone')}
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
                </Stack>
              </Box>

              <Box mt={8}>
                <Text size="sm" fw={600} mb={16} c="#334155">
                  Yönetici Bilgileri
                </Text>
                
                <Group grow mb="md">
                  <TextInput
                    label="Yönetici Adı"
                    placeholder="Adınız"
                    required
                    size="md"
                    leftSection={<IconUser style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...form.getInputProps('adminFirstName')}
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
                  <TextInput
                    label="Yönetici Soyadı"
                    placeholder="Soyadınız"
                    required
                    size="md"
                    leftSection={<IconUser style={{ width: rem(18), height: rem(18), color: '#94a3b8' }} />}
                    {...form.getInputProps('adminLastName')}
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
                </Group>
              </Box>

              <Button 
                type="submit" 
                loading={loading} 
                fullWidth 
                size="lg" 
                mt="lg"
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
                Başvuru Yap
              </Button>
            </Stack>
          </form>

          <Text size="sm" ta="center" mt={24} style={{ color: '#475569' }}>
            Zaten kayıtlı mısınız?{' '}
            <Anchor 
              component={Link} 
              to="/login" 
              size="sm" 
              fw={700}
              style={{ 
                color: '#2563EB',
                textDecoration: 'none',
                transition: 'color 0.2s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#1D4ED8'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#2563EB'}
            >
              Giriş Yap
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

export default ClinicRegister;