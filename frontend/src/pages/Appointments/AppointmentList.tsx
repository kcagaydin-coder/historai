import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  Container,
  Table,
  Button,
  TextInput,
  Group,
  Text,
  Badge,
  ActionIcon,
  Menu,
  Loader,
  Paper,
  Title,
  ScrollArea,
  Flex,
  Modal,
  Stack,
  ThemeIcon,
  Select,
  Drawer
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { notifications } from '@mantine/notifications';
import { 
  IconSearch, 
  IconDotsVertical, 
  IconEdit, 
  IconTrash, 
  IconCalendarPlus,
  IconUser,
  IconCheck,
  IconX,
  IconStethoscope,
  IconCalendar,
  IconClock,
  IconNotes,
  IconMoodSmile,
  IconDental
} from '@tabler/icons-react';
import { Appointment, getAllAppointments, deleteAppointment, getAppointmentsByDoctor } from '../../services/appointmentService';
import { patientService, Patient } from '../../services/patientService';

const AppointmentList = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [filteredAppointments, setFilteredAppointments] = useState<Appointment[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [appointmentToDelete, setAppointmentToDelete] = useState<number | null>(null);
  const [filterDate, setFilterDate] = useState<Date | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);

  const navigate = useNavigate();

  useEffect(() => { fetchAppointments(); }, [user]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') fetchAppointments();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user]);  

  useEffect(() => { filterAppointments(); fetchPatients(); }, [searchQuery, appointments, filterDate, filterStatus]);

  const fetchAppointments = async () => {
    if (!user) return;
  
    try {
      setLoading(true);
      let data: Appointment[] = [];
  
      if (user.role === 'clinic_admin' || user.role==='master_admin' || user.role==='optiva_support' || user.role==='assistant') {
        data = await getAllAppointments();
      } else if (user.role === 'doctor') {
        data = await getAppointmentsByDoctor(user.id);
      }
  
      setAppointments(data);
      setFilteredAppointments(data);
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Randevular yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />
      });
      setAppointments([]);
      setFilteredAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const data = await patientService.getAllPatients();
      setPatients(data);
      setFilteredPatients(data);
    } catch (error) {
      console.error("Hasta verisi getirme hatası:", error);
      setPatients([]);
      setFilteredPatients([]);
      notifications.show({
        title: 'Hata',
        message: 'Hastalar yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setLoading(false);
    }
  };
  
  const filterAppointments = () => {
    let filtered = [...appointments];
  
    if (searchQuery.trim()) {
      const lower = searchQuery.toLowerCase();
  
      filtered = filtered.filter(a => {
        const patientInfo = patients.find(p => p.id === a.patient_id);
        return (
          (a.patient_first_name?.toLowerCase() || '').includes(lower) ||
          (a.patient_last_name?.toLowerCase() || '').includes(lower) ||
          (a.doctor_first_name?.toLowerCase() || '').includes(lower) ||
          (a.doctor_last_name?.toLowerCase() || '').includes(lower) ||
          (a.appointment_type?.toLowerCase() || '').includes(lower) ||
          (patientInfo?.identity_number?.includes(lower))
        );
      });
    }
    
    if (filterDate) {
      filtered = filtered.filter(a => {
        const d = new Date(a.appointment_date);
        return d.getFullYear() === filterDate.getFullYear() &&
               d.getMonth() === filterDate.getMonth() &&
               d.getDate() === filterDate.getDate();
      });
    }
    
    if (filterStatus) filtered = filtered.filter(a => a.status === filterStatus);
    setFilteredAppointments(filtered);
  };

  const handleDeleteAppointment = (id: number) => { setAppointmentToDelete(id); setDeleteModalOpen(true); };
  
  const confirmDelete = async () => {
    if (!appointmentToDelete) return;
    try {
      await deleteAppointment(appointmentToDelete);
      setAppointments(prev => prev.filter(a => a.id !== appointmentToDelete));
      notifications.show({ title: 'Başarılı', message: 'Randevu silindi', color: 'green', icon: <IconCheck /> });
    } catch {
      notifications.show({ title: 'Hata', message: 'Silme işlemi başarısız', color: 'red', icon: <IconX /> });
    } finally {
      setDeleteModalOpen(false);
      setAppointmentToDelete(null);
    }
  };

  const handleCreateAppointment = () => navigate('/appointments/new');
  const handleOpenDetails = (appointment: Appointment) => { setSelectedAppointment(appointment); setDetailModalOpen(true); };
  
  const formatDate = (dateString: string) => { 
    const date = new Date(dateString);
    return date.toLocaleString('tr-TR', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit'
    }); 
  };

  const renderStatusBadge = (status: string) => {
    switch(status){
      case 'scheduled': return <Badge color="blue">Planlandı</Badge>;
      case 'confirmed': return <Badge color="green">Onaylandı</Badge>;
      case 'waiting': return <Badge color="orange">Beklemede</Badge>;
      case 'completed': return <Badge color="green">Tamamlandı</Badge>;
      case 'cancelled': return <Badge color="red">İptal Edildi</Badge>;
      case 'no-show': return <Badge color="gray">Gelmedi</Badge>;
      default: return <Badge color="gray">{status}</Badge>;
    }
  };
  
  const clearFilters = () => { setFilterDate(null); setFilterStatus(null); setSearchQuery(''); };
  
  return (
    <Container size="xl" px="xs">
      <Paper p="md" withBorder>
        <Group mb="md" justify="apart">
          <Title order={2}>Randevular</Title>
          <Button leftSection={<IconCalendarPlus size={16} />} onClick={handleCreateAppointment}>Yeni Randevu</Button>
        </Group>
  
        <Group mb="md" align="flex-end">
          <TextInput
            placeholder="Ara..."
            leftSection={<IconSearch size={16} />}
            value={searchQuery}
            onChange={e => setSearchQuery(e.currentTarget.value)}
            style={{ flexGrow: 1 }}
          />
          <DatePickerInput label="Tarih" placeholder="Tarih seçin" value={filterDate} onChange={setFilterDate} clearable w={200} />
          <Select
            label="Durum"
            placeholder="Durum seçin"
            value={filterStatus}
            onChange={setFilterStatus}
            clearable
            data={[
              { value: 'scheduled', label: 'Planlandı' },
              { value: 'confirmed', label: 'Onaylandı' },
              { value: 'waiting', label: 'Beklemede' },
              { value: 'completed', label: 'Tamamlandı' },
              { value: 'cancelled', label: 'İptal Edildi' },
              { value: 'no-show', label: 'Gelmedi' },
            ]}
            w={200}
          />
          {(filterDate || filterStatus || searchQuery) && <Button variant="outline" onClick={clearFilters}>Filtreleri Temizle</Button>}
        </Group>
  
        <ScrollArea>
          {loading ? (
            <Flex justify="center" align="center" h={200}><Loader /></Flex>
          ) : !filteredAppointments.length ? (
            <Flex justify="center" align="center" h={200}><Text c="dimmed">Randevu bulunamadı</Text></Flex>
          ) : (
            <Table striped highlightOnHover>
              <thead>
                <tr>
                  <th>Tarih & Saat</th><th>Hasta</th><th>Doktor</th><th>Tedavi Çeşidi</th><th>Diş Bilgisi</th><th>Süre</th><th>Durum</th><th></th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map(a => (
                  <tr key={a.id}>
                    <td>{formatDate(a.appointment_date)}</td>
                    <td
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedAppointment(a)}
                    >
                      {a.patient_first_name} {a.patient_last_name}
                    </td>
                    <td>Dr. {a.doctor_first_name} {a.doctor_last_name}</td>
                    <td>{a.appointment_type}</td>
                    <td>{a.tooth_count ? `${a.tooth_count} adet (${a.tooth_number})` : '-'}</td>
                    <td>{a.duration} dk</td>
                    <td>{renderStatusBadge(a.status)}</td>
                    <td>
                      <Menu position="bottom-end" withinPortal>
                        <Menu.Target>
                          <ActionIcon onClick={(e) => e.stopPropagation()}>
                            <IconDotsVertical size={16} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item leftSection={<IconEdit size={16} />} component={Link} to={`/appointments/${a.id}/edit`}>Düzenle</Menu.Item>
                          <Menu.Divider />
                          <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={() => handleDeleteAppointment(a.id)}>Sil</Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </ScrollArea>
      </Paper>
  
      <Drawer
        opened={!!selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
        position="right"
        size="md"
        padding="md"
        title="Randevu Detayları"
        withOverlay={false}
        withCloseButton
      >
        {selectedAppointment && (
          <Stack>
            <Group>
              <ThemeIcon variant="light" color="blue"><IconUser size={20} /></ThemeIcon>
              <Text size="lg"><strong>Hasta:</strong> {selectedAppointment.patient_first_name} {selectedAppointment.patient_last_name}</Text>
            </Group>
            <Group>
              <ThemeIcon variant="light" color="teal"><IconStethoscope size={20} /></ThemeIcon>
              <Text size="lg"><strong>Doktor:</strong> {selectedAppointment.doctor_first_name} {selectedAppointment.doctor_last_name}</Text>
            </Group>
            <Group>
              <ThemeIcon variant="light" color="violet"><IconCalendar size={20} /></ThemeIcon>
              <Text size="lg"><strong>Tarih:</strong> {formatDate(selectedAppointment.appointment_date)}</Text>
            </Group>
            <Group>
              <ThemeIcon variant="light" color="orange"><IconCheck size={20} /></ThemeIcon>
              <Text size="lg"><strong>Randevu Çeşidi:</strong> {selectedAppointment.appointment_type}</Text>
            </Group>
            <Group>
              <ThemeIcon variant="light" color="orange"><IconDental size={20} /></ThemeIcon>
              <strong>Diş Bilgisi:</strong> {selectedAppointment.tooth_count || '-'}{' '}
              {selectedAppointment.tooth_number ? `adet diş (${selectedAppointment.tooth_number})` : ''}
            </Group>
            <Group>
              <ThemeIcon variant="light" color="grape"><IconClock size={20} /></ThemeIcon>
              <Text size="lg"><strong>Süre:</strong> {selectedAppointment.duration} dk</Text>
            </Group>
            {selectedAppointment.notes && (
              <Group>
                <ThemeIcon variant="light" color="gray"><IconNotes size={20} /></ThemeIcon>
                <Text size="lg"><strong>Not:</strong> {selectedAppointment.notes}</Text>
              </Group>
            )}
            <Group>
              <ThemeIcon variant="light" color="pink"><IconMoodSmile size={20} /></ThemeIcon>
              <Text size="lg">
                <strong>Hasta Durumu:</strong> { 
                  selectedAppointment.patient_condition === 'easy' ? 'Kolay' :
                  selectedAppointment.patient_condition === 'medium' ? 'Orta' :
                  selectedAppointment.patient_condition === 'hard' ? 'Zor' :
                  selectedAppointment.patient_condition
                }
              </Text>
            </Group>
          </Stack>
        )}
      </Drawer>
  
      <Modal opened={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Randevu Silme" centered>
        <Text>Bu randevuyu silmek istediğinize emin misiniz?</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>İptal</Button>
          <Button color="red" onClick={confirmDelete}>Sil</Button>
        </Group>
      </Modal>
    </Container>
  );
  
};

export default AppointmentList;