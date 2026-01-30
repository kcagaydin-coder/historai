import React, { useState, useEffect } from 'react';
import {
  Container,
  Title,
  Paper,
  Stack,
  Tabs,
  Divider,
  Switch,
  Text,
  TextInput,
  Select,
  Button,
  Group,
  Card,
  SimpleGrid,
  NumberInput,
  Alert,
  Badge,
  LoadingOverlay,
  Menu,
  ActionIcon,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import {
  IconMail,
  IconMessage,
  IconTemplate,
  IconSettings,
  IconClockHour4,
  IconCheck,
  IconAlertCircle,
  IconX,
  IconTrash,
  IconEdit,
  IconSend,
  IconPlus,
  IconDots,
  IconInfoCircle,
} from '@tabler/icons-react';
import { 
  notificationSettingsService, 
  NotificationTemplate,
  NotificationSettings as SettingsType
} from '../../services/notificationService';
import TemplateModal from './TemplateModal';
import SendTemplateModal from './SendTemplateModal';

const NotificationSettings = () => {
  const [activeTab, setActiveTab] = useState<string | null>('email');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [savedTemplates, setSavedTemplates] = useState<NotificationTemplate[]>([]);
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplate | null>(null);
  const [modalOpened, setModalOpened] = useState(false);
  
  const [sendModalOpened, setSendModalOpened] = useState(false);
  const [sendingTemplateId, setSendingTemplateId] = useState<number | null>(null);
  const [sendingTemplateType, setSendingTemplateType] = useState<'email' | 'sms'>('email');
  const [sendingTemplateCategory, setSendingTemplateCategory] = useState<string>('');

  const [notificationSettings, setNotificationSettings] = useState<SettingsType>({
    appointment_reminder_enabled: true,
    appointment_reminder_hours: 48,
    missed_appointment_enabled: true,
    birthday_notification_enabled: true,
    treatment_reminder_enabled: false,
    treatment_reminder_hours: 48,
    promotions_enabled: false,
    send_sms: false,
    send_email: true,
  });

  const emailForm = useForm({
    initialValues: {
      smtpHost: 'smtp.resend.com',
      smtpPort: 587,
      smtpUsername: 'resend',
      smtpPassword: '',
      senderEmail: 'auth@historai.co',
      senderName: 'APITEST',
      enableSSL: false,
    },
  });

  const smsForm = useForm({
    initialValues: {
      apiKey: '',
      apiHash: '',
      sender: 'DENTAL',
    },
  });

  const templateForm = useForm({
    initialValues: {
      templateName: '',
      templateType: 'email' as 'email' | 'sms',
      templateSubject: '',
      templateContent: '',
      templateCategory: 'custom' as any,
    },
    validate: {
      templateName: (value: string) => value ? null : 'Şablon adı gereklidir',
      templateContent: (value: string) => value ? null : 'Şablon içeriği gereklidir',
      templateSubject: (value: string, values: any) => 
        values.templateType === 'email' && !value 
          ? 'E-posta konusu gereklidir' 
          : null,
    },
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setPageLoading(true);
    try {
      await Promise.all([loadSettings(), loadTemplates()]);
    } catch (error) {
      console.error('Veriler yüklenemedi:', error);
    } finally {
      setPageLoading(false);
    }
  };

  const loadSettings = async () => {
    try {
      const settings = await notificationSettingsService.getSettings();
      setNotificationSettings(settings);
      
      if (settings.smtp_host) {
        emailForm.setValues({
          smtpHost: settings.smtp_host,
          smtpPort: settings.smtp_port || 587,
          smtpUsername: settings.smtp_username || 'resend',
          smtpPassword: '',
          senderEmail: settings.smtp_from_email || '',
          senderName: settings.smtp_from_name || '',
          enableSSL: settings.smtp_use_ssl || false,
        });
      }
      
      if (settings.sms_api_key) {
        smsForm.setValues({
          sender: settings.sms_sender_name || 'DENTAL',
          apiKey: '',
          apiHash: '',
        });
      }
    } catch (error) {
      console.error('Ayarlar yüklenemedi:', error);
    }
  };

  const loadTemplates = async () => {
    try {
      const templates = await notificationSettingsService.getTemplates();
      setSavedTemplates(templates);
    } catch (error) {
      console.error('Şablonlar yüklenemedi:', error);
    }
  };

  const saveEmailSettings = async () => {
    setLoading(true);
    try {
      await notificationSettingsService.updateSettings({
        ...notificationSettings,
        smtp_host: emailForm.values.smtpHost,
        smtp_port: emailForm.values.smtpPort,
        smtp_username: emailForm.values.smtpUsername,
        smtp_password: emailForm.values.smtpPassword || undefined,
        smtp_from_email: emailForm.values.senderEmail,
        smtp_from_name: emailForm.values.senderName,
        smtp_use_ssl: emailForm.values.enableSSL,
      });
      
      notifications.show({
        title: 'Başarılı',
        message: 'E-posta ayarları kaydedildi',
        color: 'green',
        icon: <IconCheck size={16} />,
      });
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Ayarlar kaydedilemedi',
        color: 'red',
        icon: <IconX size={16} />,
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSmsSettings = async () => {
    setLoading(true);
    try {
      await notificationSettingsService.updateSettings({
        ...notificationSettings,
        sms_sender_name: smsForm.values.sender,
        sms_api_key: smsForm.values.apiKey || undefined,
        sms_api_hash: smsForm.values.apiHash || undefined,
      });
      
      notifications.show({
        title: 'Başarılı',
        message: 'SMS ayarları kaydedildi',
        color: 'green',
        icon: <IconCheck size={16} />,
      });
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Ayarlar kaydedilemedi',
        color: 'red',
        icon: <IconX size={16} />,
      });
    } finally {
      setLoading(false);
    }
  };

  const saveTemplate = async () => {
    const validation = templateForm.validate();
    if (validation.hasErrors) return;
    
    setLoading(true);
    try {
      const templateData: NotificationTemplate = {
        name: templateForm.values.templateName,
        type: templateForm.values.templateType,
        subject: templateForm.values.templateSubject || undefined,
        content: templateForm.values.templateContent,
        category: templateForm.values.templateCategory,
      };
      
      if (editingTemplate) {
        await notificationSettingsService.updateTemplate(editingTemplate.id!, templateData);
        notifications.show({
          title: 'Başarılı',
          message: 'Şablon güncellendi',
          color: 'green',
          icon: <IconCheck size={16} />,
        });
      } else {
        await notificationSettingsService.createTemplate(templateData);
        notifications.show({
          title: 'Başarılı',
          message: 'Şablon oluşturuldu',
          color: 'green',
          icon: <IconCheck size={16} />,
        });
      }
      
      templateForm.reset();
      setEditingTemplate(null);
      setModalOpened(false);
      await loadTemplates();
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'İşlem başarısız',
        color: 'red',
        icon: <IconX size={16} />,
      });
    } finally {
      setLoading(false);
    }
  };

  const editTemplate = (template: NotificationTemplate) => {
    setEditingTemplate(template);
    templateForm.setValues({
      templateName: template.name,
      templateType: template.type,
      templateSubject: template.subject || '',
      templateContent: template.content,
      templateCategory: template.category || 'custom',
    });
    setModalOpened(true);
  };

  const deleteTemplate = async (id: number) => {
    if (!window.confirm('Bu şablonu silmek istediğinizden emin misiniz?')) return;
    
    setLoading(true);
    try {
      await notificationSettingsService.deleteTemplate(id);
      notifications.show({
        title: 'Silindi',
        message: 'Şablon silindi',
        color: 'blue',
      });
      await loadTemplates();
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Şablon silinemedi',
        color: 'red',
        icon: <IconX size={16} />,
      });
    } finally {
      setLoading(false);
    }
  };

  const saveNotificationSettings = async () => {
    setLoading(true);
    try {
      await notificationSettingsService.updateSettings(notificationSettings);
      notifications.show({
        title: 'Başarılı',
        message: 'Bildirim ayarları kaydedildi',
        color: 'green',
        icon: <IconCheck size={16} />,
      });
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Ayarlar kaydedilemedi',
        color: 'red',
        icon: <IconX size={16} />,
      });
    } finally {
      setLoading(false);
    }
  };

  const runManualTest = async () => {
    setLoading(true);
    try {
      await notificationSettingsService.runManualTest();
      notifications.show({
        title: 'Test Başlatıldı',
        message: 'Otomatik bildirimler test ediliyor. Backend loglarını kontrol edin.',
        color: 'blue',
        icon: <IconCheck size={16} />,
      });
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Test başlatılamadı',
        color: 'red',
        icon: <IconX size={16} />,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendTemplateClick = (template: NotificationTemplate) => {
    setSendingTemplateId(template.id!);
    setSendingTemplateType(template.type);
    setSendingTemplateCategory(template.category || 'custom');
    setSendModalOpened(true);
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      appointment: 'Randevu Hatırlatma',
      missed: 'Kaçırılan Randevu',
      birthday: 'Doğum Günü',
      treatment: 'Tedavi Hatırlatma',
      promotion: 'Kampanya/Duyuru',
      custom: 'Özel Şablon',
    };
    return labels[category] || category;
  };

  return (
    <Container size="xl" p="md" pos="relative">
      <LoadingOverlay visible={pageLoading} />
      
      <Title order={2} mb="xl">SMS ve E-posta Bildirim Yönetimi</Title>
      
      <Tabs value={activeTab} onChange={setActiveTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="email" leftSection={<IconMail size={16} />}>
            E-posta Ayarları
          </Tabs.Tab>
          <Tabs.Tab value="sms" leftSection={<IconMessage size={16} />}>
            SMS Ayarları
          </Tabs.Tab>
          <Tabs.Tab value="templates" leftSection={<IconTemplate size={16} />}>
            Şablonlar ({savedTemplates.length})
          </Tabs.Tab>
          <Tabs.Tab value="settings" leftSection={<IconSettings size={16} />}>
            Bildirim Ayarları
          </Tabs.Tab>
        </Tabs.List>

        {/* EMAIL SETTINGS TAB */}
        <Tabs.Panel value="email">
          <Paper p="md" withBorder>
            <Stack gap="md">
              <div>
                <Title order={4}>SMTP Sunucu Ayarları</Title>
                <Text size="sm" c="dimmed" mt={4}>
                  Resend SMTP ayarları (smtp.resend.com)
                </Text>
              </div>
              
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  label="SMTP Sunucu Adresi"
                  placeholder="smtp.resend.com"
                  required
                  {...emailForm.getInputProps('smtpHost')}
                />
                <NumberInput
                  label="SMTP Port"
                  placeholder="587"
                  required
                  {...emailForm.getInputProps('smtpPort')}
                />
              </SimpleGrid>
              
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  label="SMTP Kullanıcı Adı"
                  placeholder="resend"
                  required
                  {...emailForm.getInputProps('smtpUsername')}
                />
                <TextInput
                  label="SMTP Şifre (API Key)"
                  placeholder="re_xxxxxxxxxxxx"
                  type="password"
                  description="Resend API Key'inizi girin"
                  {...emailForm.getInputProps('smtpPassword')}
                />
              </SimpleGrid>
              
              <Divider my="sm" />
              
              <Title order={4}>Gönderici Bilgileri</Title>
              
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  label="Gönderen E-posta"
                  placeholder="auth@historai.co"
                  required
                  {...emailForm.getInputProps('senderEmail')}
                />
                <TextInput
                  label="Gönderen Adı"
                  placeholder="HistorAI Clinic"
                  required
                  {...emailForm.getInputProps('senderName')}
                />
              </SimpleGrid>
              
              <Switch
                label="SSL/TLS Güvenliği Kullan"
                description="Port 587 için kapalı, port 465 için açık olmalı"
                checked={emailForm.values.enableSSL}
                onChange={(event) => emailForm.setFieldValue('enableSSL', event.currentTarget.checked)}
                mt="md"
              />
              
              <Group justify="flex-end" mt="xl">
                <Button 
                  onClick={saveEmailSettings}
                  loading={loading}
                  leftSection={<IconCheck size={16} />}
                >
                  Kaydet
                </Button>
              </Group>
            </Stack>
          </Paper>
        </Tabs.Panel>

        {/* SMS SETTINGS TAB */}
        <Tabs.Panel value="sms">
          <Paper p="md" withBorder>
            <Stack gap="md">
              <div>
                <Title order={4}>SMS API Ayarları</Title>
                <Text size="sm" c="dimmed" mt={4}>
                  İletimerkezi SMS Servisi
                </Text>
              </div>
              
              <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light">
                <Text size="sm" fw={600}>İletimerkezi API Bilgileri</Text>
                <Text size="xs" mt={4}>
                  API Key ve Hash bilgilerinizi İletimerkezi panelinden alabilirsiniz.
                  <br />
                  <strong>Dikkat:</strong> Hash değeri, Key + Secret'in birleşimidir.
                </Text>
              </Alert>
              
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  label="API Key"
                  placeholder="API Key'inizi girin"
                  description="İletimerkezi API Key"
                  {...smsForm.getInputProps('apiKey')}
                />
                <TextInput
                  label="API Hash"
                  placeholder="API Hash'inizi girin"
                  type="password"
                  description="Key + Secret birleşimi"
                  {...smsForm.getInputProps('apiHash')}
                />
              </SimpleGrid>
              
              <TextInput
                label="Gönderen Adı (Sender Name)"
                placeholder="APITEST"
                description="SMS'lerde görünecek gönderen adı"
                required
                {...smsForm.getInputProps('sender')}
              />
              
              <Alert icon={<IconInfoCircle size={16} />} color="gray" variant="light">
                <Text size="xs">
                  <strong>Not:</strong> Gönderen adı İletimerkezi tarafından onaylanmış olmalıdır.
                  Maksimum 11 karakter ve sadece büyük harf kullanılmalıdır.
                </Text>
              </Alert>
              
              <Group justify="flex-end" mt="xl">
                <Button 
                  variant="outline"
                  onClick={async () => {
                    const phone = prompt('Test SMS göndermek için telefon numarası girin (örn: 5301234567):');
                    if (!phone) return;
                    
                    setLoading(true);
                    try {
                      const result = await notificationSettingsService.testSMS(phone);
                      
                      if (result.success) {
                        notifications.show({
                          title: 'Başarılı',
                          message: result.message,
                          color: 'green',
                          icon: <IconCheck size={16} />
                        });
                      } else {
                        notifications.show({
                          title: 'Hata',
                          message: result.message || 'SMS gönderilemedi',
                          color: 'red',
                          icon: <IconX size={16} />
                        });
                      }
                    } catch (error: any) {
                      notifications.show({
                        title: 'Hata',
                        message: error.response?.data?.message || 'Bağlantı hatası',
                        color: 'red',
                        icon: <IconX size={16} />
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                  loading={loading}
                  leftSection={<IconSend size={16} />}
                >
                  Test SMS Gönder
                </Button>
                <Button 
                  onClick={saveSmsSettings}
                  loading={loading}
                  leftSection={<IconCheck size={16} />}
                >
                  Kaydet
                </Button>
              </Group>
            </Stack>
          </Paper>
        </Tabs.Panel>

        {/* TEMPLATES TAB */}
        <Tabs.Panel value="templates">
          <Stack gap="md">
            <Group justify="space-between">
              <Title order={4}>Şablonlar</Title>
              <Button 
                leftSection={<IconPlus size={16} />}
                onClick={() => {
                  setEditingTemplate(null);
                  templateForm.reset();
                  setModalOpened(true);
                }}
              >
                Yeni Şablon
              </Button>
            </Group>
            
            {savedTemplates.length === 0 ? (
              <Paper p="xl" withBorder>
                <Text ta="center" c="dimmed">
                  Henüz kaydedilmiş şablon bulunmuyor.
                </Text>
              </Paper>
            ) : (
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                {savedTemplates.map((template) => {
                  const isPromotion = template.category === 'promotion';
                  
                  return (
                    <Card key={template.id} withBorder p="md">
                      <Stack gap="xs">
                        <Group justify="space-between">
                          <div>
                            <Text fw={600}>{template.name}</Text>
                            <Group gap="xs" mt={4}>
                              <Badge size="sm" color={template.type === 'email' ? 'blue' : 'green'}>
                                {template.type === 'email' ? 'E-posta' : 'SMS'}
                              </Badge>
                              {template.category && (
                                <Badge 
                                  size="sm" 
                                  variant="outline"
                                  color={isPromotion ? 'violet' : 'gray'}
                                >
                                  {getCategoryLabel(template.category)}
                                </Badge>
                              )}
                            </Group>
                          </div>
                          
                          <Menu shadow="md" width={200}>
                            <Menu.Target>
                              <ActionIcon variant="subtle" color="gray">
                                <IconDots size={16} />
                              </ActionIcon>
                            </Menu.Target>
                            <Menu.Dropdown>
                              <Menu.Item
                                leftSection={<IconSend size={14} />}
                                onClick={() => handleSendTemplateClick(template)}
                              >
                                Gerçek Veriyle Gönder
                              </Menu.Item>
                              
                              <Menu.Divider />
                              
                              <Menu.Item
                                leftSection={<IconEdit size={14} />}
                                onClick={() => editTemplate(template)}
                              >
                                Düzenle
                              </Menu.Item>
                              
                              <Menu.Item
                                leftSection={<IconTrash size={14} />}
                                onClick={() => deleteTemplate(template.id!)}
                                color="red"
                              >
                                Sil
                              </Menu.Item>
                            </Menu.Dropdown>
                          </Menu>
                        </Group>
                        
                        {template.subject && (
                          <Text size="sm" c="dimmed">
                            <strong>Konu:</strong> {template.subject}
                          </Text>
                        )}
                        <Text size="sm" c="dimmed" lineClamp={2}>
                          {template.content}
                        </Text>
                        {template.creator_name && (
                          <Text size="xs" c="dimmed">
                            Oluşturan: {template.creator_name}
                          </Text>
                        )}
                      </Stack>
                    </Card>
                  );
                })}
              </SimpleGrid>
            )}
          </Stack>
        </Tabs.Panel>

        {/* NOTIFICATION SETTINGS TAB */}
        <Tabs.Panel value="settings">
          <Paper p="md" withBorder>
            <Stack gap="md">
              <Title order={4}>Otomatik Bildirim Ayarları</Title>
              
              <Group wrap="nowrap" align="flex-start">
                <Switch
                  checked={notificationSettings.appointment_reminder_enabled}
                  onChange={(event) => setNotificationSettings({
                    ...notificationSettings, 
                    appointment_reminder_enabled: event.currentTarget.checked
                  })}
                />
                <div style={{ flex: 1 }}>
                  <Text fw={500}>Randevu Hatırlatma</Text>
                  <Text size="sm" c="dimmed">Hastalara randevularından önce otomatik hatırlatma mesajı gönder</Text>
                </div>
                {notificationSettings.appointment_reminder_enabled && (
                  <Select
                    style={{ width: 140 }}
                    data={[
                      { value: '24', label: '24 saat önce' },
                      { value: '48', label: '48 saat önce' },
                      { value: '72', label: '3 gün önce' },
                    ]}
                    value={notificationSettings.appointment_reminder_hours?.toString()}
                    onChange={(value) => setNotificationSettings({
                      ...notificationSettings,
                      appointment_reminder_hours: parseInt(value || '48')
                    })}
                    leftSection={<IconClockHour4 size={16} />}
                  />
                )}
              </Group>
              
              <Divider />
              
              <Group wrap="nowrap" align="flex-start">
                <Switch
                  checked={notificationSettings.missed_appointment_enabled}
                  onChange={(event) => setNotificationSettings({
                    ...notificationSettings, 
                    missed_appointment_enabled: event.currentTarget.checked
                  })}
                />
                <div style={{ flex: 1 }}>
                  <Text fw={500}>Kaçırılan Randevular</Text>
                  <Text size="sm" c="dimmed">Hastalara kaçırdıkları randevu sonrası otomatik mesaj gönder</Text>
                </div>
              </Group>
              
              <Divider />
              
              <Group wrap="nowrap" align="flex-start">
                <Switch
                  checked={notificationSettings.treatment_reminder_enabled}
                  onChange={(event) => setNotificationSettings({
                    ...notificationSettings, 
                    treatment_reminder_enabled: event.currentTarget.checked
                  })}
                />
                <div style={{ flex: 1 }}>
                  <Text fw={500}>Tedavi Hatırlatmaları</Text>
                  <Text size="sm" c="dimmed">Hastalara planlanmış tedavileri için otomatik hatırlatma gönder</Text>
                </div>
                {notificationSettings.treatment_reminder_enabled && (
                  <Select
                    style={{ width: 140 }}
                    data={[
                      { value: '24', label: '24 saat önce' },
                      { value: '48', label: '48 saat önce' },
                      { value: '72', label: '3 gün önce' },
                    ]}
                    value={notificationSettings.treatment_reminder_hours?.toString()}
                    onChange={(value) => setNotificationSettings({
                      ...notificationSettings,
                      treatment_reminder_hours: parseInt(value || '48')
                    })}
                    leftSection={<IconClockHour4 size={16} />}
                  />
                )}
              </Group>
              
              <Divider />
              
              <Group wrap="nowrap" align="flex-start">
                <Switch
                  checked={notificationSettings.birthday_notification_enabled}
                  onChange={(event) => setNotificationSettings({
                    ...notificationSettings, 
                    birthday_notification_enabled: event.currentTarget.checked
                  })}
                />
                <div style={{ flex: 1 }}>
                  <Text fw={500}>Doğum Günü Bildirimleri</Text>
                  <Text size="sm" c="dimmed">Hastalara doğum günlerinde otomatik kutlama mesajı gönder</Text>
                </div>
              </Group>
              
              <Divider />
              
              <Group wrap="nowrap" align="flex-start">
                <Switch
                  checked={notificationSettings.promotions_enabled}
                  onChange={(event) => setNotificationSettings({
                    ...notificationSettings, 
                    promotions_enabled: event.currentTarget.checked
                  })}
                />
                <div style={{ flex: 1 }}>
                  <Text fw={500}>Kampanya ve Duyurular</Text>
                  <Text size="sm" c="dimmed">Hastalara kampanya ve özel duyurular için bildirim gönder</Text>
                </div>
              </Group>
              
              <Alert icon={<IconAlertCircle size={16} />} color="blue" variant="light" mt="xl">
                <Text size="sm">
                  <strong>Otomatik Bildirimler:</strong><br />
                  • Her saat başı randevu hatırlatmaları kontrol edilir<br />
                  • Her 30 dakikada kaçırılan randevular kontrol edilir<br />
                  • Her gün saat 09:00'da doğum günü kutlamaları gönderilir
                </Text>
              </Alert>
              
              <Group justify="flex-end" mt="xl">
                <Button 
                  variant="outline"
                  onClick={runManualTest}
                  loading={loading}
                >
                  Manuel Test Çalıştır
                </Button>
                <Button 
                  onClick={saveNotificationSettings} 
                  loading={loading}
                  leftSection={<IconCheck size={16} />}
                >
                  Ayarları Kaydet
                </Button>
              </Group>
            </Stack>
          </Paper>
        </Tabs.Panel>
      </Tabs>

      <TemplateModal
        opened={modalOpened}
        onClose={() => {
          setModalOpened(false);
          setEditingTemplate(null);
          templateForm.reset();
        }}
        onSave={saveTemplate}
        loading={loading}
        editingTemplate={editingTemplate}
        templateForm={templateForm}
      />

      <SendTemplateModal
        opened={sendModalOpened}
        onClose={() => {
          setSendModalOpened(false);
          setSendingTemplateId(null);
          setSendingTemplateCategory('');
        }}
        templateId={sendingTemplateId}
        templateType={sendingTemplateType}
        templateCategory={sendingTemplateCategory}
      />
    </Container>
  );
};

export default NotificationSettings;