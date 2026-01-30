import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Container,
  Paper,
  Title,
  Text,
  Button,
  Center,
  Stack,
  Group,
  Loader,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX, IconAlertCircle } from '@tabler/icons-react';
import { authService } from '../services/authService';

const EmailVerification = () => {
  const { token } = useParams<{ token: string }>();
  const [verifying, setVerifying] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const hasVerified = useRef(false);

  useEffect(() => {
    if (!token || hasVerified.current) return;
  
    hasVerified.current = true;
  
    const verifyEmail = async () => {
      try {
        await authService.verifyEmail(token);
        setVerified(true);
        notifications.show({
          title: 'Başarılı',
          message: 'E-posta adresiniz başarıyla doğrulandı. Klinik başvurunuz onaylandıktan sonra, giriş yapabilmeniz için şifreniz e-posta adresinize gönderilecektir. Onay süreci tamamlanana kadar lütfen e-postanızı takip ediniz.',
          color: 'green',
        });
      } catch (err: any) {
        setError(err.message);
        notifications.show({
          title: 'Hata',
          message: err.message,
          color: 'red',
        });
      } finally {
        setVerifying(false);
      }
    };
  
    verifyEmail();
  }, [token]);

  const handleGoToLogin = () => {
    navigate('/login');
  };

  const handleResend = () => {
    navigate('/resend-verification');
  };

  if (verifying) {
    return (
      <Container size={420} my={40}>
        <Paper withBorder shadow="md" p={30} mt={30} radius="md">
          <Stack align="center" gap="md">
            <Title order={2}>E-posta Doğrulanıyor</Title>
            <Loader size="md" />
            <Text ta="center">E-posta adresiniz doğrulanıyor, lütfen bekleyin...</Text>
          </Stack>
        </Paper>
      </Container>
    );
  }

  return (
    <Container size={420} my={40}>
      <Paper withBorder shadow="md" p={30} mt={30} radius="md">
        <Stack align="center" gap="md">
          {verified ? (
            <>
              <Center>
                <IconCheck size={50} color="green" />
              </Center>
              <Title order={2}>E-posta Doğrulandı</Title>
              <Text ta="center">
              E-posta adresiniz başarıyla doğrulandı.
              Klinik başvurunuz onaylandıktan sonra, giriş yapabilmeniz için şifreniz e-posta adresinize gönderilecektir.
              Onay süreci tamamlanana kadar lütfen e-postanızı takip ediniz.
              </Text>
              <Button fullWidth onClick={handleGoToLogin}>
                Giriş Yap
              </Button>
            </>
          ) : (
            <>
              <Center>
                <IconAlertCircle size={50} color="red" />
              </Center>
              <Title order={2}>Doğrulama Hatası</Title>
              <Text ta="center" c="red">
                {error}
              </Text>
              <Text ta="center" size="sm">
                Doğrulama bağlantısı geçersiz veya süresi dolmuş olabilir.
              </Text>
              <Group grow>
                <Button variant="outline" onClick={handleResend}>
                  Yeniden Gönder
                </Button>
                <Button onClick={handleGoToLogin}>Giriş Yap</Button>
              </Group>
            </>
          )}
        </Stack>
      </Paper>
    </Container>
  );
};

export default EmailVerification; 