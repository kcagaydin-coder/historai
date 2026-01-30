import React, { useState } from 'react';
import {
  Container,
  Title,
  Paper,
  Text,
  Avatar,
  Group,
  Button,
  Grid,
  Card,
  Badge,
  ActionIcon,
  Divider,
  RingProgress,
  Center,
  List,
  Stack,
  useMantineTheme,
  Modal,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { 
  IconEdit, 
  IconCheck, 
  IconPhone, 
  IconAt, 
  IconCalendar, 
  IconBuildingHospital,
  IconShieldCheck,
  IconStethoscope,
  IconUserCheck,
  IconReceipt2,
  IconPackage,
} from '@tabler/icons-react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

// --- ROLLER VE İZİNLER ---
const ROLES = {
  SUPER_ADMIN: 'super_admin',
  CLINIC_ADMIN: 'clinic_admin',
  DOCTOR: 'doctor',
  ASSISTANT: 'assistant',
  OPTIVA_SUPPORT: 'optiva_support',
  MASTER_ADMIN: 'master_admin'
};

const PERMISSIONS: Record<string, string[]> = {
  'patients.view_full': [ROLES.SUPER_ADMIN, ROLES.CLINIC_ADMIN, ROLES.DOCTOR, ROLES.MASTER_ADMIN, ROLES.ASSISTANT],
  'appointments.view': [ROLES.SUPER_ADMIN, ROLES.CLINIC_ADMIN, ROLES.DOCTOR, ROLES.ASSISTANT, ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT],
  'medical_records.view': [ROLES.SUPER_ADMIN, ROLES.CLINIC_ADMIN, ROLES.DOCTOR, ROLES.MASTER_ADMIN],
  'treatments.create': [ROLES.DOCTOR, ROLES.CLINIC_ADMIN, ROLES.MASTER_ADMIN],
  'invoices.view': [ROLES.SUPER_ADMIN, ROLES.CLINIC_ADMIN, ROLES.DOCTOR, ROLES.ASSISTANT, ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT],
  'inventory.view': [ROLES.SUPER_ADMIN, ROLES.CLINIC_ADMIN, ROLES.DOCTOR, ROLES.ASSISTANT, ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT],
};

const Profile = () => {
  const { user } = useAuth();
  const [editModalOpened, setEditModalOpened] = useState(false);
  const theme = useMantineTheme();

  // Tarih Düzeltici: ISO formatını (1997-05-07T...) input formatına (1997-05-07) çevirir
  const formatDateForInput = (dateString: string | undefined | null) => {
    if (!dateString) return '';
    return dateString.split('T')[0];
  };

  // Profil tamamlama oranını hesapla
  const calculateProfileCompletion = () => {
    const fields = [
      user?.first_name,
      user?.last_name,
      user?.email,
      user?.phone_number,
      user?.birth_date,
    ];
    
    const filledFields = fields.filter(field => field && field !== '').length;
    const totalFields = fields.length;
    
    return Math.round((filledFields / totalFields) * 100);
  };

  const completionRate = calculateProfileCompletion();

  const form = useForm({
    initialValues: {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      phone_number: user?.phone_number || '',
      email: user?.email || '',
      birth_date: formatDateForInput(user?.birth_date),
    }
  });

  const openEditModal = () => {
    form.setValues({
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      phone_number: user?.phone_number || '',
      email: user?.email || '',
      birth_date: formatDateForInput(user?.birth_date),
    });
    setEditModalOpened(true);
  };

  const handleEditProfile = async (values: typeof form.values) => {
    try {
      const { data } = await api.put('/auth/me', {
        firstName: values.first_name,
        lastName: values.last_name,
        email: values.email,
        phone: values.phone_number,
        birthDate: values.birth_date || null
      });
      
      if (data.user) {
        window.location.reload();
      }
      
      notifications.show({
        title: 'Başarılı',
        message: 'Profil bilgileriniz güncellendi',
        color: 'green',
        icon: <IconCheck />,
      });
      setEditModalOpened(false);
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Profil güncellenemedi',
        color: 'red',
        icon: <IconCheck />,
      });
    }
  };

  const getRoleTitle = (role: string | undefined) => {
    switch (role) {
      case 'clinic_admin': return 'Sistem Yöneticisi';
      case 'master_admin': return 'Master Sistem Yöneticisi';
      case 'doctor': return 'Diş Hekimi';
      case 'assistant': return 'Asistan';
      default: return 'Kullanıcı';
    }
  };

  const hasPermission = (key: string) => user?.role ? PERMISSIONS[key]?.includes(user.role) : false;

  return (
    <Container size="xl" px="xs">
      <Title order={2} mb="md">Profil Bilgilerim</Title>
      
      <Grid gutter="md">
        {/* SOL KOLON */}
        <Grid.Col span={{ base: 12, md: 4 }}>
          <Paper withBorder p="lg" radius="md">
            <div style={{ textAlign: 'center' }}>
              <Avatar
                src={user?.profile_image || null}
                size={120}
                radius={120}
                mx="auto"
                bg="dental"
                color="white"
              >
                {user?.first_name?.[0]}{user?.last_name?.[0]}
              </Avatar>
            </div>
            
            <Text ta="center" size="lg" fw={500} mt="md">
              {user?.first_name} {user?.last_name}
            </Text>
            <Text ta="center" c="dimmed" size="sm">{user?.email}</Text>
            
            <Badge size="lg" mt="md" fullWidth variant="light" color="dental">
              {getRoleTitle(user?.role)}
            </Badge>
            
            <Divider my="md" />
            
            <Stack gap="xs">
              <Group gap="xs"><IconPhone size={16} /><Text size="sm">{user?.phone_number}</Text></Group>
              <Group gap="xs"><IconAt size={16} /><Text size="sm">{user?.email}</Text></Group>
              <Group gap="xs">
                <IconCalendar size={16} />
                <Text size="sm">Üyelik: {user?.created_at ? new Date(user.created_at).toLocaleDateString('tr-TR') : '-'}</Text>
              </Group>
              {user?.birth_date && (
                <Group gap="xs">
                  <IconCalendar size={16} />
                  <Text size="sm">Doğum Tarihi: {new Date(user.birth_date).toLocaleDateString('tr-TR')}</Text>
                </Group>
              )}
              <Group gap="xs"><IconBuildingHospital size={16} /><Text size="sm">{user?.tenant_name}</Text></Group>
            </Stack>
          </Paper>

          <Card withBorder p="lg" radius="md" mt="md">
            <Text fw={500} size="lg" mb="sm">Profil Tamamlama</Text>
            <Center>
              <RingProgress
                sections={[{ value: completionRate, color: 'dental' }]}
                label={<Text fw={700} ta="center" size="xl">{completionRate}%</Text>}
                size={140}
                thickness={14}
              />
            </Center>
            <Text size="sm" c="dimmed" mt="md">Profil bilgilerinizin %{completionRate}'i tamamlanmış durumda.</Text>
            <Button variant="light" fullWidth mt="md" onClick={openEditModal}>Profili Tamamla</Button>
          </Card>
        </Grid.Col>
        
        {/* SAĞ KOLON */}
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Stack gap="md">
            <Paper withBorder p="lg" radius="md">
              <Group justify="space-between" mb="md">
                <Text fw={500} size="lg">Genel Bilgiler</Text>
                <ActionIcon variant="light" color="blue" onClick={openEditModal}><IconEdit size={16} /></ActionIcon>
              </Group>
              <Grid>
                <Grid.Col span={6}><Text size="sm" c="dimmed">Ad</Text><Text>{user?.first_name}</Text></Grid.Col>
                <Grid.Col span={6}><Text size="sm" c="dimmed">Soyad</Text><Text>{user?.last_name}</Text></Grid.Col>
                <Grid.Col span={6} mt="sm"><Text size="sm" c="dimmed">E-posta</Text><Text>{user?.email}</Text></Grid.Col>
                <Grid.Col span={6} mt="sm"><Text size="sm" c="dimmed">Telefon</Text><Text>{user?.phone_number}</Text></Grid.Col>
                <Grid.Col span={6} mt="sm">
                   <Text size="sm" c="dimmed">Doğum Tarihi</Text>
                   <Text>{user?.birth_date ? new Date(user.birth_date).toLocaleDateString('tr-TR') : '-'}</Text>
                </Grid.Col>
                <Grid.Col span={6} mt="sm"><Text size="sm" c="dimmed">Klinik</Text><Text>{user?.tenant_name}</Text></Grid.Col>
                <Grid.Col span={6} mt="sm"><Text size="sm" c="dimmed">Durum</Text><Badge color="green">Aktif</Badge></Grid.Col>
                <Grid.Col span={6} mt="sm"><Text size="sm" c="dimmed">E-posta Doğrulama</Text><Badge color="green">Doğrulanmış</Badge></Grid.Col>
              </Grid>
            </Paper>

            {user?.role === 'doctor' && (
              <Paper withBorder p="lg" radius="md">
                <Text fw={500} size="lg" mb="md">Hekim Bilgileri</Text>
                <Grid>
                  <Grid.Col span={6}><Text size="sm" c="dimmed">Uzmanlık Alanı</Text><Text>{getRoleTitle(user?.role)}</Text></Grid.Col>
                  <Grid.Col span={6}><Text size="sm" c="dimmed">Klinik</Text><Text>{user?.tenant_name}</Text></Grid.Col>
                </Grid>
              </Paper>
            )}

            <Paper withBorder p="lg" radius="md">
              <Text fw={500} size="lg" mb="md">İzinler</Text>
              <List spacing="xs" size="sm" center>
                {hasPermission('clinic.settings') ? (
                   <List.Item icon={<IconShieldCheck size={18} color="red" />}>Tam sistem erişimi</List.Item>
                ) : (
                   <List.Item icon={<IconShieldCheck size={18} color="gray" />}>Sınırlı sistem erişimi</List.Item>
                )}
                
                {hasPermission('patients.view_full') && (
                  <List.Item icon={<IconUserCheck size={18} color="green" />}>Hasta kayıtlarına erişim</List.Item>
                )}

                {hasPermission('medical_records.view') && (
                  <List.Item icon={<IconStethoscope size={18} color="blue" />}>Tıbbi kayıtlara erişim</List.Item>
                )}

                {hasPermission('treatments.create') && (
                  <List.Item icon={<IconShieldCheck size={18} color="teal" />}>Tedavi planlama yetkisi</List.Item>
                )}

                {hasPermission('invoices.view') && (
                  <List.Item icon={<IconReceipt2 size={18} color="orange" />}>Fatura ve ödeme işlemleri</List.Item>
                )}
                
                {hasPermission('inventory.view') && (
                  <List.Item icon={<IconPackage size={18} color="violet" />}>Envanter yönetimi</List.Item>
                )}
              </List>
            </Paper>
          </Stack>
        </Grid.Col>
      </Grid>

      {/* DÜZENLEME MODALI */}
      <Modal opened={editModalOpened} onClose={() => setEditModalOpened(false)} title="Profil Bilgilerini Düzenle" size="lg">
        <form onSubmit={form.onSubmit(handleEditProfile)}>
          <Stack gap="md">
            <Grid>
              <Grid.Col span={6}><TextInput label="Ad" {...form.getInputProps('first_name')} required /></Grid.Col>
              <Grid.Col span={6}><TextInput label="Soyad" {...form.getInputProps('last_name')} required /></Grid.Col>
            </Grid>
            <TextInput label="E-posta" {...form.getInputProps('email')} required />
            <TextInput label="Telefon" {...form.getInputProps('phone_number')} />
            <TextInput label="Doğum Tarihi" type="date" {...form.getInputProps('birth_date')} />
            <Group justify="flex-end" mt="md">
              <Button variant="subtle" onClick={() => setEditModalOpened(false)}>İptal</Button>
              <Button type="submit" color="dental">Güncelle</Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Container>
  );
};

export default Profile;