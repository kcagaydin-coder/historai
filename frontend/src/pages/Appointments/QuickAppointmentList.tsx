import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Title,
  Button,
  Group,
  Badge,
  Table,
  Text,
  Avatar,
  ActionIcon,
  Menu,
  TextInput,
  Select,
  Stack,
  Box
} from '@mantine/core';
import { 
  IconBolt, 
  IconPlus, 
  IconDots, 
  IconEdit, 
  IconTrash,
  IconEye,
  IconSearch,
  IconCalendar,
  IconPhone
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { getAllAppointments, deleteAppointment, Appointment } from '../../services/appointmentService';

const QuickAppointmentList: React.FC = () => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [filteredAppointments, setFilteredAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    fetchAppointments();
  }, []);

  useEffect(() => {
    filterAppointments();
  }, [searchTerm, statusFilter, appointments]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const data = await getAllAppointments();
      // Sadece hızlı randevuları filtrele
      const quickAppointments = data.filter(apt => apt.is_quick_appointment);
      setAppointments(quickAppointments);
      setFilteredAppointments(quickAppointments);
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Randevular yüklenirken bir hata oluştu',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const filterAppointments = () => {
    let filtered = [...appointments];

    // Arama filtresi
    if (searchTerm) {
      filtered = filtered.filter(apt => 
        apt.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        apt.phone_number?.includes(searchTerm)
      );
    }

    // Durum filtresi
    if (statusFilter !== 'all') {
      filtered = filtered.filter(apt => apt.status === statusFilter);
    }

    setFilteredAppointments(filtered);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bu hızlı randevuyu silmek istediğinizden emin misiniz?')) {
      return;
    }

    try {
      await deleteAppointment(id);
      notifications.show({
        title: 'Başarılı',
        message: 'Randevu başarıyla silindi',
        color: 'green',
      });
      fetchAppointments();
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Randevu silinirken bir hata oluştu',
        color: 'red',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { color: string; label: string }> = {
      scheduled: { color: 'yellow', label: 'Planlandı' },
      confirmed: { color: 'blue', label: 'Onaylandı' },
      waiting: { color: 'cyan', label: 'Beklemede' },
      completed: { color: 'green', label: 'Tamamlandı' },
      cancelled: { color: 'red', label: 'İptal' },
      no_show: { color: 'gray', label: 'Gelmedi' },
    };

    const config = statusConfig[status] || { color: 'gray', label: status };
    return (
      <Badge color={config.color} variant="light">
        {config.label}
      </Badge>
    );
  };

  return (
    <Container size="xl" px="xs">
      <Paper p="lg" radius="md" withBorder>
        <Group justify="space-between" mb="lg">
          <Group gap="xs">
            <IconBolt size={28} color="var(--mantine-color-orange-6)" />
            <div>
              <Title order={2}>Hızlı Randevular</Title>
              <Text size="sm" c="dimmed">
                Sistemde kayıtlı olmayan hastalar için oluşturulan randevular
              </Text>
            </div>
          </Group>
          <Button
            leftSection={<IconPlus size={16} />}
            color="orange"
            onClick={() => navigate('/appointments/quick/new')}
          >
            Yeni Hızlı Randevu
          </Button>
        </Group>

        {/* Filtreleme */}
        <Stack gap="md" mb="lg">
          <Group grow>
            <TextInput
              placeholder="Hasta adı veya telefon ara..."
              leftSection={<IconSearch size={16} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Select
              placeholder="Durum filtrele"
              data={[
                { value: 'all', label: 'Tümü' },
                { value: 'scheduled', label: 'Planlandı' },
                { value: 'confirmed', label: 'Onaylandı' },
                { value: 'waiting', label: 'Beklemede' },
                { value: 'completed', label: 'Tamamlandı' },
                { value: 'cancelled', label: 'İptal' },
                { value: 'no_show', label: 'Gelmedi' },
              ]}
              value={statusFilter}
              onChange={(value) => setStatusFilter(value || 'all')}
            />
          </Group>
        </Stack>

        {/* İstatistikler */}
        <Group mb="lg" gap="md">
          <Badge size="lg" variant="light" color="orange">
            Toplam: {filteredAppointments.length}
          </Badge>
          <Badge size="lg" variant="light" color="blue">
            Bugün: {filteredAppointments.filter(apt => 
              new Date(apt.appointment_date).toDateString() === new Date().toDateString()
            ).length}
          </Badge>
        </Group>

        {/* Tablo */}
        {loading ? (
          <Text ta="center" py="xl">Yükleniyor...</Text>
        ) : filteredAppointments.length === 0 ? (
          <Box ta="center" py="xl">
            <IconBolt size={48} color="var(--mantine-color-gray-5)" />
            <Text size="lg" fw={500} mt="md">Hızlı randevu bulunamadı</Text>
            <Text size="sm" c="dimmed" mt="xs">
              Yeni bir hızlı randevu oluşturmak için yukarıdaki butona tıklayın
            </Text>
          </Box>
        ) : (
          <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Hasta Bilgileri</Table.Th>
                <Table.Th>Doktor</Table.Th>
                <Table.Th>Tarih & Saat</Table.Th>
                <Table.Th>İşlem</Table.Th>
                <Table.Th>Durum</Table.Th>
                <Table.Th>İşlemler</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filteredAppointments.map((appointment) => (
                <Table.Tr key={appointment.id}>
                  <Table.Td>
                    <Group gap="sm">
                      <Avatar color="orange" radius="xl">
                        <IconBolt size={16} />
                      </Avatar>
                      <div>
                        <Group gap="xs">
                          <Text size="sm" fw={500}>
                            {appointment.patient_name}
                          </Text>
                          <Badge color="orange" size="xs" variant="dot">
                            Hızlı
                          </Badge>
                        </Group>
                        <Group gap={4}>
                          <IconPhone size={12} />
                          <Text size="xs" c="dimmed">
                            {appointment.phone_number}
                          </Text>
                        </Group>
                      </div>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">
                      Dr. {appointment.doctor_first_name} {appointment.doctor_last_name}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Group gap={4}>
                      <IconCalendar size={14} />
                      <div>
                        <Text size="sm">
                          {new Date(appointment.appointment_date).toLocaleDateString('tr-TR')}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {new Date(appointment.appointment_date).toLocaleTimeString('tr-TR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </Text>
                      </div>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{appointment.appointment_type}</Text>
                  </Table.Td>
                  <Table.Td>{getStatusBadge(appointment.status)}</Table.Td>
                  <Table.Td>
                    <Menu shadow="md" width={200}>
                      <Menu.Target>
                        <ActionIcon variant="subtle" color="gray">
                          <IconDots size={16} />
                        </ActionIcon>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item
                          leftSection={<IconEdit size={14} />}
                          onClick={() => navigate(`/appointments/${appointment.id}/edit`)}
                        >
                          Düzenle
                        </Menu.Item>
                        <Menu.Item
                          leftSection={<IconTrash size={14} />}
                          color="red"
                          onClick={() => handleDelete(appointment.id)}
                        >
                          Sil
                        </Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Paper>
    </Container>
  );
};

export default QuickAppointmentList;