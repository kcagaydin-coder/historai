import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  Paper,
  TextInput,
  PasswordInput,
  Button,
  Group,
  SimpleGrid,
  Stack,
  Switch,
  SegmentedControl,
  Box,
  Select,
  Accordion,
  ThemeIcon,
  Text,
  Modal,
  Divider,
  LoadingOverlay,
  Alert,
  Badge,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { 
  IconAt, 
  IconKey, 
  IconPhone, 
  IconBell, 
  IconLanguage, 
  IconPalette,
  IconCheck,
  IconX,
  IconDeviceFloppy,
  IconEdit,
  IconSettings,
  IconMail,
  IconLock,
  IconSnowflake,
  IconAlertTriangle,
  IconInfoCircle,
  IconAlertCircle,
} from '@tabler/icons-react';
import { useTheme } from '../../contexts/ThemeContext';
import api from '../../services/api';
import { User } from '../../services/authService';

interface PasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface NotificationPreferences {
  emailNotifications: boolean;
  smsNotifications: boolean;
  appointmentReminders: boolean;
  appUpdates: boolean;
  marketingEmails: boolean;
}

// Tenant bildirim ayarları için yeni interface
interface TenantNotificationSettings {
  appointment_reminder_enabled: boolean;
  send_email: boolean;
  send_sms: boolean;
}

const Settings = () => {
  const { colorScheme, toggleColorScheme, systemPreference } = useTheme();
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [language, setLanguage] = useState('tr');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailVerificationSent, setEmailVerificationSent] = useState(false);
  const [sendingVerification, setSendingVerification] = useState(false);
  const [freezeModalOpen, setFreezeModalOpen] = useState(false);
  const [freezingAccount, setFreezingAccount] = useState(false);
  const [privacyModalOpened, setPrivacyModalOpened] = useState(false);
  
  // Tenant bildirim ayarları state'i
  const [tenantSettings, setTenantSettings] = useState<TenantNotificationSettings | null>(null);

  const navigate = useNavigate();

  const profileForm = useForm({
    initialValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      birthDate: null as Date | null | undefined,
    },
    validate: {
      firstName: (value:string) => (value.length < 2 ? 'İsim en az 2 karakter olmalıdır' : null),
      lastName: (value:string) => (value.length < 2 ? 'Soyisim en az 2 karakter olmalıdır' : null),
      email: (value:string) => (/^\S+@\S+$/.test(value) ? null : 'Geçerli bir e-posta adresi giriniz'),
      phone: (value:String) => (value ? (/^\d{10,11}$/.test(value.replace(/\D/g, '')) ? null : 'Geçerli bir telefon numarası giriniz') : null),
    },
  });

  const passwordForm = useForm<PasswordFormValues>({
    initialValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
    validate: {
      currentPassword: (value: string) => (value.length < 6 ? 'Mevcut şifrenizi girin' : null),
      newPassword: (value: string) => {
        if (value.length < 8) return 'Şifre en az 8 karakter olmalıdır';
        if (!/[A-Z]/.test(value)) return 'Şifre en az bir büyük harf içermelidir';
        if (!/[a-z]/.test(value)) return 'Şifre en az bir küçük harf içermelidir';
        if (!/[0-9]/.test(value)) return 'Şifre en az bir rakam içermelidir';
        return null;
      },
      confirmPassword: (value: string, values: PasswordFormValues) =>
        value !== values.newPassword ? 'Şifreler eşleşmiyor' : null,
    },
  });

  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>({
    emailNotifications: true,
    smsNotifications: true,
    appointmentReminders: true,
    appUpdates: false,
    marketingEmails: false,
  });

useEffect(() => {
  const fetchUserData = async () => {
    try {
      const { data: userData } = await api.get('/auth/me');
      setUser(userData.user);

      profileForm.setValues({
        firstName: userData.user.first_name,
        lastName: userData.user.last_name,
        email: userData.user.email,
        phone: userData.user.phone_number || '',
        birthDate: userData.user.birth_date ? new Date(userData.user.birth_date) : undefined,
      });

      // KULLANICI BİLDİRİM TERCİHLERİ
      try {
        const { data: prefsData } = await api.get('/auth/notification-preferences');
        if (prefsData.success && prefsData.data) {
          setNotificationPrefs({
            emailNotifications: prefsData.data.email_notifications ?? true,
            smsNotifications: prefsData.data.sms_notifications ?? true,
            appointmentReminders: prefsData.data.appointment_reminders ?? true,
            appUpdates: prefsData.data.app_updates ?? false,
            marketingEmails: prefsData.data.marketing_emails ?? false,
          });
        }
      } catch (prefsError) {
        console.error('Bildirim tercihleri alınamadı:', prefsError);
      }

      // TENANT BİLDİRİM AYARLARI (scheduler için)
      try {
        const { data: tenantData } = await api.get('/notifications');
        if (tenantData.success && tenantData.data) {
          setTenantSettings({
            appointment_reminder_enabled: tenantData.data.appointment_reminder_enabled ?? false,
            send_email: tenantData.data.send_email ?? false,
            send_sms: tenantData.data.send_sms ?? false,
          });
        }
      } catch (tenantError) {
        console.error('Tenant bildirim ayarları alınamadı:', tenantError);
        setTenantSettings({
          appointment_reminder_enabled: false,
          send_email: false,
          send_sms: false,
        });
      }
    } catch (err: any) {
      notifications.show({
        title: 'Hata',
        message: err?.response?.data?.message || 'Veriler alınamadı',
        color: 'red',
        icon: <IconX size={16} />
      });
    } finally {
      setLoading(false);
    }
  };

  fetchUserData();
}, []);

  const handleProfileSubmit = async (values: typeof profileForm.values) => {
    setLoadingProfile(true);
    try {
      const { data } = await api.put('/auth/me', {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
        birthDate: values.birthDate ? values.birthDate.toISOString().split('T')[0] : null
      });
      
      if (data.emailChanged) {
        setUser({ ...data.user, email_verified: false });
        notifications.show({
          title: 'E-posta Değiştirildi',
          message: data.message,
          color: 'blue',
          icon: <IconMail size={16} />,
          autoClose: 8000
        });
      } else {
        setUser(data.user);
        notifications.show({
          title: 'Başarılı',
          message: 'Profiliniz güncellendi',
          color: 'green',
          icon: <IconCheck size={16} />
        });
      }
    } catch (err: any) {
      notifications.show({
        title: 'Hata',
        message: err?.response?.data?.message || 'Profil güncellenemedi',
        color: 'red',
        icon: <IconX size={16} />
      });
    } finally {
      setLoadingProfile(false);
    }
  };

  const handlePasswordSubmit = async (values: typeof passwordForm.values) => {
    setLoadingPassword(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
      notifications.show({
        title: 'Başarılı',
        message: 'Şifreniz başarıyla değiştirildi',
        color: 'green',
        icon: <IconCheck size={16} />,
      });
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Şifre değiştirilemedi',
        color: 'red',
        icon: <IconX size={16} />,
      });
    } finally {
      setLoadingPassword(false);
    }
  };

  const handleSendVerification = async () => {
    if (!user?.email) {
      notifications.show({
        title: 'Hata',
        message: 'E-posta adresi bulunamadı',
        color: 'red',
        icon: <IconX size={16} />
      });
      return;
    }

    setSendingVerification(true);
    try {
      const response = await api.post('/auth/resend-verification', {
        email: user.email
      });

      setEmailVerificationSent(true);
      notifications.show({
        title: 'Başarılı',
        message: response.data.message || 'Doğrulama e-postası gönderildi',
        color: 'green',
        icon: <IconCheck size={16} />
      });

      if (response.data.emailPreview) {
        console.log('E-posta önizleme:', response.data.emailPreview);
      }
    } catch (err: any) {
      notifications.show({
        title: 'Hata',
        message: err?.response?.data?.message || 'Doğrulama e-postası gönderilemedi',
        color: 'red',
        icon: <IconX size={16} />
      });
    } finally {
      setSendingVerification(false);
    }
  };

  const handleFreezeAccount = async () => {
    setFreezingAccount(true);
    try {
      await api.post('/auth/freeze-account');
      
      notifications.show({
        title: 'Hesap Donduruldu',
        message: 'Hesabınız başarıyla donduruldu. Oturumunuz kapatılıyor...',
        color: 'orange',
        icon: <IconSnowflake size={16} />,
        autoClose: 3000
      });

      setTimeout(() => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }, 2000);
      
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Hesap dondurulurken bir hata oluştu',
        color: 'red',
        icon: <IconX size={16} />
      });
    } finally {
      setFreezingAccount(false);
      setFreezeModalOpen(false);
    }
  };

  // Bildirim ayarları kaydet
  const handleNotificationSave = async () => {
    setLoadingNotifications(true);
    try {
      await api.put('/auth/notification-preferences', notificationPrefs);
      notifications.show({
        title: 'Başarılı',
        message: 'Bildirim tercihleriniz güncellendi',
        color: 'green',
        icon: <IconCheck size={16} />,
      });
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Bildirim tercihleri kaydedilemedi',
        color: 'red',
        icon: <IconX size={16} />,
      });
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleThemeChange = (value: string) => {
    if (value === 'auto') {
      toggleColorScheme('auto');
    } else if (value === 'light' || value === 'dark') {
      toggleColorScheme(value as 'light' | 'dark');
    }
  };

  // ✅ Bildirim durumu kontrolü
  const getNotificationStatus = () => {
    if (!tenantSettings) {
      return { active: false, message: 'Sistem ayarları yüklenemedi' };
    }

    const userWantsNotifications = notificationPrefs.appointmentReminders;
    const systemEnabled = tenantSettings.appointment_reminder_enabled;
    const hasChannel = tenantSettings.send_email || tenantSettings.send_sms;

    if (userWantsNotifications && systemEnabled && hasChannel) {
      return { active: true, message: 'Bildirimler aktif' };
    }

    if (!userWantsNotifications) {
      return { active: false, message: 'Kişisel tercihlerinizde kapalı' };
    }

    if (!systemEnabled) {
      return { active: false, message: 'Sistem ayarlarında kapalı (Yöneticinizle iletişime geçin)' };
    }

    if (!hasChannel) {
      return { active: false, message: 'Email/SMS ayarları yapılmamış (Yöneticinizle iletişime geçin)' };
    }

    return { active: false, message: 'Bilinmeyen durum' };
  };

  const notificationStatus = getNotificationStatus();

  return (
    <Container size="xl" px="xs" pos="relative">
      <LoadingOverlay visible={loading} />
      
      <Title order={2} mb="md">Ayarlar</Title>
      
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Box>
          <Accordion defaultValue="profile" variant="separated">
            <Accordion.Item value="profile">
              <Accordion.Control icon={<IconSettings size={18} />}>
                <Text fw={500}>Profil Bilgileri</Text>
              </Accordion.Control>
              <Accordion.Panel>
                <form onSubmit={profileForm.onSubmit(handleProfileSubmit)}>
                  <Stack gap="md">
                    <SimpleGrid cols={2}>
                      <TextInput
                        label="İsim"
                        placeholder="İsim giriniz"
                        withAsterisk
                        {...profileForm.getInputProps('firstName')}
                      />
                      <TextInput
                        label="Soyisim"
                        placeholder="Soyisim giriniz"
                        withAsterisk
                        {...profileForm.getInputProps('lastName')}
                      />
                    </SimpleGrid>

                    <TextInput
                      label="E-posta"
                      placeholder="E-posta adresinizi giriniz"
                      withAsterisk
                      leftSection={<IconAt size={16} />}
                      {...profileForm.getInputProps('email')}
                    />

                    <TextInput
                      label="Telefon"
                      placeholder="Telefon numaranızı giriniz"
                      leftSection={<IconPhone size={16} />}
                      {...profileForm.getInputProps('phone')}
                    />

                    <DateInput
                      label="Doğum Tarihi"
                      placeholder="Doğum tarihinizi seçiniz"
                      clearable
                      {...profileForm.getInputProps('birthDate')}
                    />

                    <Group justify="flex-end" mt="md">
                      <Button
                        type="submit"
                        loading={loadingProfile}
                        leftSection={<IconDeviceFloppy size={16} />}
                      >
                        Değişiklikleri Kaydet
                      </Button>
                    </Group>
                  </Stack>
                </form>
              </Accordion.Panel>
            </Accordion.Item>

            <Accordion.Item value="password">
              <Accordion.Control icon={<IconLock size={18} />}>
                <Text fw={500}>Şifre Değiştir</Text>
              </Accordion.Control>
              <Accordion.Panel>
                <form onSubmit={passwordForm.onSubmit(handlePasswordSubmit)}>
                  <Stack gap="md">
                    <PasswordInput
                      label="Mevcut Şifre"
                      placeholder="Mevcut şifrenizi giriniz"
                      withAsterisk
                      leftSection={<IconKey size={16} />}
                      {...passwordForm.getInputProps('currentPassword')}
                    />

                    <PasswordInput
                      label="Yeni Şifre"
                      placeholder="Yeni şifrenizi giriniz"
                      withAsterisk
                      leftSection={<IconKey size={16} />}
                      {...passwordForm.getInputProps('newPassword')}
                    />

                    <PasswordInput
                      label="Yeni Şifre (Tekrar)"
                      placeholder="Yeni şifrenizi tekrar giriniz"
                      withAsterisk
                      leftSection={<IconKey size={16} />}
                      {...passwordForm.getInputProps('confirmPassword')}
                    />

                    <Text size="xs" c="dimmed">
                      Şifreniz en az 8 karakter uzunluğunda olmalı ve en az bir büyük harf,
                      bir küçük harf ve bir rakam içermelidir.
                    </Text>

                    <Group justify="flex-end" mt="md">
                      <Button
                        type="submit"
                        loading={loadingPassword}
                        leftSection={<IconDeviceFloppy size={16} />}
                      >
                        Şifreyi Değiştir
                      </Button>
                    </Group>
                  </Stack>
                </form>
              </Accordion.Panel>
            </Accordion.Item>

            {/* GELİŞTİRİLMİŞ Bildirim Ayarları */}
            <Accordion.Item value="notifications">
              <Accordion.Control icon={<IconBell size={18} />}>
                <Group gap="xs">
                  <Text fw={500}>Bildirim Tercihleri</Text>
                  <Badge 
                    size="xs" 
                    color={notificationStatus.active ? 'green' : 'red'}
                    variant="filled"
                  >
                    {notificationStatus.active ? 'Aktif' : 'Pasif'}
                  </Badge>
                </Group>
              </Accordion.Control>
              <Accordion.Panel>
                <Stack gap="md">
                  {/* Durum Bildirimi */}
                  <Alert 
                    icon={notificationStatus.active ? <IconCheck size={16} /> : <IconAlertCircle size={16} />} 
                    color={notificationStatus.active ? 'green' : 'orange'} 
                    variant="light"
                  >
                    <Text size="sm" fw={600}>
                      {notificationStatus.message}
                    </Text>
                    {!notificationStatus.active && tenantSettings && (
                      <Stack gap={4} mt={8}>
                        <Text size="xs">
                          <strong>Sistem Durumu:</strong>
                        </Text>
                        <Text size="xs">
                          • Randevu hatırlatmaları: {tenantSettings.appointment_reminder_enabled ? '✅ Açık' : '❌ Kapalı'}
                        </Text>
                        <Text size="xs">
                          • Email gönderimi: {tenantSettings.send_email ? '✅ Açık' : '❌ Kapalı'}
                        </Text>
                        <Text size="xs">
                          • SMS gönderimi: {tenantSettings.send_sms ? '✅ Açık' : '❌ Kapalı'}
                        </Text>
                      </Stack>
                    )}
                  </Alert>

                  <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light">
                    <Text size="sm">
                      Bu ayarlar <strong>sizin kişisel tercihlerinizdir</strong>. Sistem ayarları için yöneticinizle iletişime geçin.
                    </Text>
                  </Alert>

                  <Switch
                    label="E-posta Bildirimleri"
                    description="Randevu ve işlem bilgilendirmelerini e-posta ile al"
                    checked={notificationPrefs.emailNotifications}
                    onChange={(event) => setNotificationPrefs({
                      ...notificationPrefs,
                      emailNotifications: event.currentTarget.checked
                    })}
                  />

                  <Switch
                    label="SMS Bildirimleri"
                    description="Randevu ve işlem bilgilendirmelerini SMS ile al"
                    checked={notificationPrefs.smsNotifications}
                    onChange={(event) => setNotificationPrefs({
                      ...notificationPrefs,
                      smsNotifications: event.currentTarget.checked
                    })}
                  />

                  <Switch
                    label="Randevu Hatırlatıcıları"
                    description="Yaklaşan randevular için hatırlatma al"
                    checked={notificationPrefs.appointmentReminders}
                    onChange={(event) => setNotificationPrefs({
                      ...notificationPrefs,
                      appointmentReminders: event.currentTarget.checked
                    })}
                  />

                  <Switch
                    label="Uygulama Güncellemeleri"
                    description="Uygulama güncellemeleri ve yeni özellikler hakkında bilgi al"
                    checked={notificationPrefs.appUpdates}
                    onChange={(event) => setNotificationPrefs({
                      ...notificationPrefs,
                      appUpdates: event.currentTarget.checked
                    })}
                  />

                  <Switch
                    label="Pazarlama E-postaları"
                    description="Kampanyalar ve özel teklifler hakkında bilgi al"
                    checked={notificationPrefs.marketingEmails}
                    onChange={(event) => setNotificationPrefs({
                      ...notificationPrefs,
                      marketingEmails: event.currentTarget.checked
                    })}
                  />

                  <Group justify="flex-end" mt="md">
                    <Button
                      onClick={handleNotificationSave}
                      loading={loadingNotifications}
                      leftSection={<IconDeviceFloppy size={16} />}
                    >
                      Bildirim Tercihlerini Kaydet
                    </Button>
                  </Group>
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>

            <Accordion.Item value="appearance">
              <Accordion.Control>
                <Group>
                  <ThemeIcon color="blue" variant="light" size="lg">
                    <IconPalette size={20} />
                  </ThemeIcon>
                  <Text fw={500}>Görünüm Ayarları</Text>
                </Group>
              </Accordion.Control>
              <Accordion.Panel>
                <Stack gap="md">
                  <div>
                    <Text fw={500} size="sm" mb="xs">Tema</Text>
                    <SegmentedControl
                      fullWidth
                      value={systemPreference ? 'auto' : colorScheme}
                      onChange={handleThemeChange}
                      data={[
                        { label: 'Açık', value: 'light' },
                        { label: 'Koyu', value: 'dark' },
                        { label: 'Sistem', value: 'auto' }
                      ]}
                    />
                  </div>

                  <div>
                    <Text fw={500} size="sm" mb="xs">Dil</Text>
                    <Select
                      value={language}
                      onChange={(value) => setLanguage(value || 'tr')}
                      leftSection={<IconLanguage size={16} />}
                      data={[
                        { label: 'Türkçe', value: 'tr' },
                        { label: 'English', value: 'en' },
                      ]}
                    />
                  </div>

                  <Group justify="flex-end" mt="md">
                    <Button
                      onClick={() => {
                        notifications.show({
                          title: 'Başarılı',
                          message: 'Görünüm ayarlarınız güncellendi',
                          color: 'green',
                          icon: <IconCheck size={16} />,
                        });
                      }}
                      leftSection={<IconPalette size={16} />}
                    >
                      Görünüm Ayarlarını Kaydet
                    </Button>
                  </Group>
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        </Box>

        <Stack gap="md">
          <Paper withBorder p="md" radius="md">
            <Title order={4} mb="sm">Hesap Ayarları</Title>

            <Stack gap="md">
              {user?.email_verified ? (
                <Button
                  variant="light"
                  color="green"
                  leftSection={<IconCheck size={16} />}
                  fullWidth
                  disabled
                >
                  E-posta Doğrulandı
                </Button>
              ) : (
                <Button
                  variant="outline"
                  color="orange"
                  leftSection={<IconMail size={16} />}
                  fullWidth
                  onClick={handleSendVerification}
                  loading={sendingVerification}
                  disabled={emailVerificationSent}
                >
                  {emailVerificationSent ? 'Doğrulama E-postası Gönderildi' : 'E-posta Adresimi Doğrula'}
                </Button>
              )}

              <Button
                variant="outline"
                color="red"
                leftSection={<IconSnowflake size={16} />}
                fullWidth
                onClick={() => setFreezeModalOpen(true)}
              >
                Hesabımı Dondur
              </Button>
            </Stack>
          </Paper>

          <Paper withBorder p="md" radius="md">
            <Title order={4} mb="sm">Veri ve Gizlilik</Title>

            <Stack gap="md">
              <Button
                variant="outline"
                leftSection={<IconEdit size={16} />}
                fullWidth
                onClick={() => navigate('/profile')}
              >
                Kişisel Verilerimi Düzenle
              </Button>

              <Button
                variant="outline"
                fullWidth
                onClick={() => setPrivacyModalOpened(true)}
              >
                Gizlilik Politikasını Görüntüle
              </Button>
            </Stack>
          </Paper>
        </Stack>
      </SimpleGrid>

      {/* Hesap Dondurma Modalı */}
      <Modal
        opened={freezeModalOpen}
        onClose={() => setFreezeModalOpen(false)}
        title={
          <Group>
            <ThemeIcon color="orange" size="lg" variant="light">
              <IconAlertTriangle size={20} />
            </ThemeIcon>
            <Text fw={600} size="lg">Hesabınızı Dondurmak İstediğinize Emin misiniz?</Text>
          </Group>
        }
        centered
        size="md"
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            Hesabınızı dondurduğunuzda:
          </Text>
          <Stack gap="xs" ml="md">
            <Text size="sm">• Oturumunuz kapatılacak</Text>
            <Text size="sm">• Hesabınız pasif duruma geçecek</Text>
            <Text size="sm">• Giriş yapamazsınız</Text>
            <Text size="sm">• Tekrar aktifleştirmek için destek ekibi ile iletişime geçmeniz gerekecek</Text>
          </Stack>

          <Group justify="flex-end" mt="md">
            <Button
              variant="default"
              onClick={() => setFreezeModalOpen(false)}
            >
              İptal
            </Button>
            <Button
              color="red"
              leftSection={<IconSnowflake size={16} />}
              onClick={handleFreezeAccount}
              loading={freezingAccount}
            >
              Hesabımı Dondur
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Gizlilik Politikası Modalı */}
      <Modal
        opened={privacyModalOpened}
        onClose={() => setPrivacyModalOpened(false)}
        title="Gizlilik Politikası"
        size="lg"
        centered
      >
        <Stack gap="sm">
          <Text fw={700} size="lg">Gizlilik ve Veri Güvenliği</Text>
          
          <Text size="sm">
            Bu bölümde klinikte kullanılan verilerinizin nasıl işlendiği ve saklandığına dair detaylı bilgiler yer alacaktır. 
            Şu an için bu alan taslak aşamasındadır.
          </Text>

          <Text size="sm">
            1. **Veri Toplama:** Sistemimiz üzerinden girilen hasta ve hekim bilgileri KVKK standartlarına uygun olarak şifrelenmektedir.
          </Text>
          
          <Text size="sm">
            2. **Kullanım Amacı:** Bilgileriniz sadece klinik operasyonlarının takibi ve sağlık hizmeti sunumu amacıyla kullanılır.
          </Text>

          <Divider my="xs" />

          <Text size="xs" c="dimmed">
            Son güncelleme: {new Date().toLocaleDateString('tr-TR')}
          </Text>

          <Group justify="flex-end" mt="md">
            <Button onClick={() => setPrivacyModalOpened(false)}>
              Anladım
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
};

export default Settings;