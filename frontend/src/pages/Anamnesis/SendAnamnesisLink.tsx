import React, { useState } from 'react';
import {
  Modal,
  Button,
  Group,
  Stack,
  Radio,
  Alert,
  Text,
  Image,
  Paper,
  CopyButton,
  ActionIcon,
  Tooltip
} from '@mantine/core';
import { 
  IconSend, 
  IconMail, 
  IconBrandWhatsapp, 
  IconCheck, 
  IconCopy,
  IconQrcode
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../services/api';

interface SendAnamnesisLinkProps {
  patientId: number;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
}

const SendAnamnesisLink: React.FC<SendAnamnesisLinkProps> = ({
  patientId,
  patientName,
  patientPhone,
  patientEmail
}) => {
  const [opened, setOpened] = useState(false);
  const [method, setMethod] = useState<'sms' | 'email' | 'both'>('both');
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);

  const handleSendLink = async () => {
    setLoading(true);
    try {
      const response = await api.post('/anamnesis/send-link', {
        patient_id: patientId,
        method: method
      });

      setQrCode(response.data.data.qrCode);
      setLink(response.data.data.link);

      notifications.show({
        title: 'Başarılı!',
        message: 'Anamnez formu linki gönderildi',
        color: 'green',
        icon: <IconCheck />
      });

    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Link gönderilemedi',
        color: 'red'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        leftSection={<IconSend size={16} />}
        onClick={() => setOpened(true)}
        variant="light"
        color="blue"
      >
        Anamnez Formu Gönder
      </Button>

      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title="Anamnez Formu Gönder"
        size="lg"
      >
        <Stack gap="md">
          <Alert color="blue" title="Hasta Bilgileri">
            <Text size="sm"><strong>Ad:</strong> {patientName}</Text>
            <Text size="sm"><strong>Telefon:</strong> {patientPhone || 'Yok'}</Text>
            <Text size="sm"><strong>Email:</strong> {patientEmail || 'Yok'}</Text>
          </Alert>

          <Radio.Group
            value={method}
            onChange={(value) => setMethod(value as any)}
            label="Gönderim Yöntemi"
            description="Hasta anamnez formunu nasıl dolduracak?"
          >
            <Stack mt="xs" gap="xs">
              <Radio 
                value="sms" 
                label="SMS ile gönder" 
                disabled={!patientPhone}
                icon={IconBrandWhatsapp}
              />
              <Radio 
                value="email" 
                label="Email ile gönder" 
                disabled={!patientEmail}
                icon={IconMail}
              />
              <Radio 
                value="both" 
                label="Her ikisini de gönder" 
                disabled={!patientPhone || !patientEmail}
              />
            </Stack>
          </Radio.Group>

          {qrCode && (
            <Paper withBorder p="md" radius="md">
              <Text fw={500} mb="sm">QR Kod (Klinikte Okutma İçin)</Text>
              <Image src={qrCode} alt="QR Code" maw={200} mx="auto" />
            </Paper>
          )}

          {link && (
            <Paper withBorder p="md" radius="md">
              <Group justify="space-between" mb="xs">
                <Text fw={500}>Form Linki</Text>
                <CopyButton value={link}>
                  {({ copied, copy }) => (
                    <Tooltip label={copied ? 'Kopyalandı' : 'Kopyala'}>
                      <ActionIcon
                        color={copied ? 'teal' : 'gray'}
                        onClick={copy}
                        variant="subtle"
                      >
                        {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                      </ActionIcon>
                    </Tooltip>
                  )}
                </CopyButton>
              </Group>
              <Text size="xs" style={{ wordBreak: 'break-all' }} c="dimmed">
                {link}
              </Text>
            </Paper>
          )}

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={() => setOpened(false)}>
              Kapat
            </Button>
            <Button 
              onClick={handleSendLink} 
              loading={loading}
              leftSection={<IconSend size={16} />}
            >
              Gönder
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
};

export default SendAnamnesisLink;