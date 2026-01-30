import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Container,
  Paper,
  Title,
  Text,
  TextInput,
  Button,
  Stack,
  Anchor,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX, IconMail, IconArrowLeft } from '@tabler/icons-react';
import { authService } from '../services/authService';

const ResendVerification = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const form = useForm({
    initialValues: {
      email: '',
    },
    validate: {
      email: (value:any) => (/^\S+@\S+$/.test(value) ? null : 'Geçerli bir e-posta adresi giriniz'),
    },
  });

  const handleSubmit = async (values: typeof form.values) => {
    setLoading(true);
    try {
      const response = await authService.resendVerificationEmail(values.email);
      
      notifications.show({
        title: 'Başarılı',
        message: response.message || 'Doğrulama e-postası gönderildi',
        color: 'green',
        icon: <IconCheck />,
      });

      // Geliştirme ortamında preview URL'i göster
      if (response.emailPreview) {
        notifications.show({
          title: 'E-posta Önizleme',
          message: 'E-postayı önizlemek için konsola bakın',
          color: 'blue',
        });
        console.log('E-posta önizleme linki:', response.emailPreview);
      }

      form.reset();
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: error instanceof Error ? error.message : 'E-posta gönderilemedi',
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container size={420} my={40}>
      <Paper withBorder shadow="md" p={30} mt={30} radius="md">
        <Stack gap="md">
          <Title order={2} ta="center">
            Doğrulama E-postası Gönder
          </Title>
          
          <Text size="sm" c="dimmed" ta="center">
            E-posta adresinizi girin, size yeni bir doğrulama bağlantısı gönderelim.
          </Text>

          <Stack gap="md">
            <TextInput
              label="E-posta"
              placeholder="ornek@email.com"
              withAsterisk
              leftSection={<IconMail size={16} />}
              {...form.getInputProps('email')}
            />

            <Button 
              onClick={() => form.onSubmit(handleSubmit)()} 
              fullWidth 
              loading={loading}
            >
              Doğrulama E-postası Gönder
            </Button>
          </Stack>

          <Stack gap="xs">
            <Anchor
              component={Link}
              to="/login"
              size="sm"
              ta="center"
            >
              <IconArrowLeft size={14} style={{ marginRight: 4 }} />
              Giriş sayfasına dön
            </Anchor>
            
            <Text size="sm" c="dimmed" ta="center">
              E-postanızı aldınız mı?{' '}
              <Anchor component={Link} to="/login">
                Giriş yapın
              </Anchor>
            </Text>
          </Stack>
        </Stack>
      </Paper>
    </Container>
  );
};

export default ResendVerification;