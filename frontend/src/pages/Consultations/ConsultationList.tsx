import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  Table,
  Group,
  Button,
  TextInput,
  Paper,
  Select,
  ActionIcon,
  Menu,
  Text,
  Badge,
  Modal,
  Stack,
  SimpleGrid,
  Textarea,
  rem,
  Alert,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { DateInput } from '@mantine/dates';
import { notifications } from '@mantine/notifications';
import {
  IconPlus,
  IconSearch,
  IconFilter,
  IconDotsVertical,
  IconEdit,
  IconTrash,
  IconEye,
  IconCalendarTime,
  IconUser,
  IconClipboardCheck,
  IconAlertCircle,
  IconX
} from '@tabler/icons-react';
import api from '../../services/api'; // API servisi
import { authService} from '../../services/authService';
import { patientService, Patient } from '../../services/patientService';

// Konsültasyon durumları
const consultationStatuses = [
  { value: 'planlandi', label: 'Planlandı' },
  { value: 'tamamlandi', label: 'Tamamlandı' },
  { value: 'iptal', label: 'İptal Edildi' },
];

function formatDate(iso: string | Date) {
  const d = new Date(iso);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${yyyy}-${mm}-${dd}`;
}

function formatTime(iso: string | Date) {
  const d = new Date(iso);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mi = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mi}`;
}


const ConsultationList = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedConsultationType, setSelectedConsultationType] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [selectedDateRange, setSelectedDateRange] = useState<[Date | null, Date | null]>([null, null]);
  const [consultations, setConsultations] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [doctors, setDoctors] = useState<{ value: string; label: string; specialty?: string; phone?: string; email?: string }[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [consultationTypes, setConsultationTypes] = useState<{ value: string; label: string }[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);

  const [selectedConsultation, setSelectedConsultation] = useState<any>(null);
  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] = useDisclosure(false);
  const [detailsModalOpened, { open: openDetailsModal, close: closeDetailsModal }] = useDisclosure(false);

  useEffect(() => {
    let mounted = true;
  
    (async () => {
      try {
        setLoading(true);
        setError(null);
  
        const user = await authService.getCurrentUser();
  
        let url = '/consultations';
        if (user?.role === 'doctor') {
          url = `/consultations/doctor/${user.id}`; // Doktor sadece kendi hastalarını görür
        }
  
        const res = await api.get(url);
        const data = res.data?.data || [];
        if (mounted) setConsultations(data);
      } catch (e: any) {
        console.error('Konsültasyon listesi alınamadı:', e);
        setError(e?.response?.data?.message || 'Konsültasyon listesi alınırken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    })();
  
    return () => { mounted = false; };
  }, []);  
  
  useEffect(() => {
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await authService.getAllDoctors();
        const data = res.data?.map((d: any) => ({
          value: d.id.toString(),
          label: `Dr. ${d.first_name} ${d.last_name}`,
          specialty: d.role,
          phone: d.phone_number,
          email: d.email
        }));
        setDoctors(data);
      } catch (error) {
        console.error('Doktor çekme hatası:', error);
      } finally {
        setLoadingDoctors(false);
      }
    };
    const fetchConsultationTypes = async () => {
      setLoadingTypes(true);
      try {
        const res = await api.get('/consultations/types');
        const data = res.data?.data.map((t: any) => ({
          value: t.id.toString(),
          label: t.name,
        }));
        setConsultationTypes(data);
      } catch (err) {
        console.error('Consultation types fetch error:', err);
      } finally {
        setLoadingTypes(false);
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
    fetchConsultationTypes();
    fetchDoctors();
    fetchPatients();
  }, []);

const statusMap: Record<string, string> = {
  planned: 'planlandi',
  completed: 'tamamlandi',
  cancelled: 'iptal',
};

// Status badge render
const statusBadge = (status: string) => {
  let color: any = 'gray';
  const norm = status.toLowerCase();
  if (norm === 'completed') color = 'green';
  else if (norm === 'planned') color = 'blue';
  else if (norm === 'cancelled') color = 'red';
  return <Badge color={color}>{statusMap[status] || status}</Badge>;
};

// Filtrelenmiş liste
const filteredConsultations = useMemo(() => {
  const list = consultations.map((c) => {
    const dateIso = c.consultation_date || c.date;
    const d = dateIso ? new Date(dateIso) : null;
    const date = d ? formatDate(d) : '';
    const time = d ? formatTime(d) : '';

    const doctor = doctors.find((doc) => doc.value === String(c.user_id));
    const type = consultationTypes.find((t) => t.value === String(c.consultation_type));

    // Hasta bilgisi patients listesinden
    const patient = patients.find((p) => p.id === c.patient_id);

    return {
      ...c,
      _dateStr: date,
      _timeStr: time,
      _patientName: patient ? `${patient.first_name} ${patient.last_name}` : c.patient_name || '',
      _doctorName: doctor ? doctor.label : 'Bilinmiyor',
      _type: type ? type.label : c.consultation_type || '',
      _status: c.status || '',
      _dateObj: d,
      _identityNumber: patient ? patient.identity_number : '', // patients listesinden TCKN
    };
  });

  return list.filter((consultation) => {
    // Arama filtresi: hasta adı, doktor adı, TCKN ve type
    const matchesSearch = search === '' ||
      consultation._patientName.toLowerCase().includes(search.toLowerCase()) ||
      consultation._doctorName.toLowerCase().includes(search.toLowerCase()) ||
      (consultation._identityNumber || '').includes(search) ||
      String(consultation._type).toLowerCase().includes(search.toLowerCase());

    // Konsültasyon tipi filtresi
    const matchesType = !selectedConsultationType ||
      String(consultation._type).toLowerCase().includes(selectedConsultationType.toLowerCase());

    // Durum filtresi
    const matchesStatus = !selectedStatus ||
      (statusMap[consultation._status]?.toLowerCase() === selectedStatus.toLowerCase());

    // Tarih aralığı filtresi
    const dateOnly = consultation._dateObj;
    const startOk = !selectedDateRange[0] || (dateOnly && dateOnly >= selectedDateRange[0]);
    const endOk = !selectedDateRange[1] || (dateOnly && dateOnly <= selectedDateRange[1]);
    const matchesDateRange = startOk && endOk;

    return matchesSearch && matchesType && matchesStatus && matchesDateRange;
  });
}, [consultations, search, selectedConsultationType, selectedStatus, selectedDateRange, doctors, consultationTypes, patients]);



  // Konsültasyon detaylarını görüntüle
  const handleViewConsultation = (consultation: any) => {
    setSelectedConsultation(consultation);
    openDetailsModal();
  };

  // Konsültasyon silme
  const handleDeleteConsultation = (consultation: any) => {
    setSelectedConsultation(consultation);
    openDeleteModal();
  };

  // Konsültasyon silme işlemini onayla
  const confirmDelete = async () => {
    if (!selectedConsultation?.id) return;
    try {
      await api.delete(`/consultations/${selectedConsultation.id}`);
      setConsultations((prev) => prev.filter((c) => c.id !== selectedConsultation.id));
      closeDeleteModal();
      notifications.show({
        title: 'Başarılı',
        message: 'Konsültasyon başarıyla silindi',
        color: 'green',
      });
    } catch (e: any) {
      console.error('Silme hatası:', e);
      notifications.show({
        title: 'Hata',
        message: e?.response?.data?.message || 'Konsültasyon silinirken bir hata oluştu',
        color: 'red',
      });
    }
  };

  // Filtre temizleme
  const clearFilters = () => {
    setSearch('');
    setSelectedConsultationType(null);
    setSelectedStatus(null);
    setSelectedDateRange([null, null]);
  };

  // Yeni konsültasyon oluşturma sayfasına git
  const handleNewConsultation = () => {
    navigate('/consultations/new');
  };

  return (
    <Container size="xl" px="xs">
      <Group justify="space-between" mb="md">
        <Title order={2}>Konsültasyonlar</Title>
        <Button leftSection={<IconPlus size={16} />} onClick={handleNewConsultation}>
          Yeni Konsültasyon
        </Button>
      </Group>

      {error && (
        <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" mb="lg">
          {error}
        </Alert>
      )}

      <Paper withBorder p="md" mb="lg">
        <Group justify="space-between">
          <TextInput
            placeholder="Hasta veya doktor adı ara"
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            leftSection={<IconSearch size={16} />}
            style={{ flexGrow: 1 }}
          />
          
          <SimpleGrid cols={{ base: 1, sm: 4 }} spacing="md" style={{ flexGrow: 2 }}>
            <Select
              placeholder="Tür"
              value={selectedConsultationType}
              onChange={setSelectedConsultationType}
              data={consultationTypes}
              clearable
              leftSection={<IconClipboardCheck size={16} />}
            />
            
            <Select
              placeholder="Durum"
              value={selectedStatus}
              onChange={setSelectedStatus}
              data={consultationStatuses}
              clearable
              leftSection={<IconFilter size={16} />}
            />
            
            <DateInput
              placeholder="Başlangıç tarihi"
              value={selectedDateRange[0]}
              onChange={(value) => setSelectedDateRange([value, selectedDateRange[1]])}
              clearable
              leftSection={<IconCalendarTime size={16} />}
            />
            
            <DateInput
              placeholder="Bitiş tarihi"
              value={selectedDateRange[1]}
              onChange={(value) => setSelectedDateRange([selectedDateRange[0], value])}
              clearable
              leftSection={<IconCalendarTime size={16} />}
            />
          </SimpleGrid>
          
          <Button variant="outline" onClick={clearFilters}>
            Filtreleri Temizle
          </Button>
        </Group>
      </Paper>

      <Paper withBorder>
        <Table striped highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Tarih</Table.Th>
              <Table.Th>Saat</Table.Th>
              <Table.Th>Hasta</Table.Th>
              <Table.Th>Doktor</Table.Th>
              <Table.Th>Tür</Table.Th>
              <Table.Th>Durum</Table.Th>
              <Table.Th>İşlemler</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {filteredConsultations.map((consultation) => (
              <Table.Tr key={consultation.id}>
                <Table.Td>{consultation._dateStr}</Table.Td>
                <Table.Td>{consultation._timeStr}</Table.Td>
                <Table.Td>{consultation._patientName}</Table.Td>
                <Table.Td>{consultation._doctorName}</Table.Td>
                <Table.Td>{consultation._type}</Table.Td>
                <Table.Td>{statusBadge(consultation._status)}</Table.Td>
                <Table.Td>
                  <Menu shadow="md" width={200} position="bottom-end">
                    <Menu.Target>
                      <ActionIcon variant="subtle">
                        <IconDotsVertical size={16} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item 
                        leftSection={<IconEye style={{ width: rem(14), height: rem(14) }} />}
                        onClick={() => handleViewConsultation(consultation)}
                      >
                        Görüntüle
                      </Menu.Item>
                      <Menu.Item 
                        leftSection={<IconEdit style={{ width: rem(14), height: rem(14) }} />}
                        onClick={() => navigate(`/consultations/${consultation.id}/edit`)}
                      >
                        Düzenle
                      </Menu.Item>
                      <Menu.Divider />
                      <Menu.Item 
                        leftSection={<IconTrash style={{ width: rem(14), height: rem(14) }} />}
                        color="red"
                        onClick={() => handleDeleteConsultation(consultation)}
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
      </Paper>

      {/* Konsültasyon Silme Modal */}
      <Modal opened={deleteModalOpened} onClose={closeDeleteModal} title="Konsültasyonu Sil" centered>
        <Text mb="lg">
          "{selectedConsultation?._patientName}" hastasının "{selectedConsultation?._dateStr}" tarihli konsültasyonunu silmek istediğinizden emin misiniz?
        </Text>
        <Group justify="flex-end">
          <Button variant="outline" onClick={closeDeleteModal}>İptal</Button>
          <Button color="red" onClick={confirmDelete}>Sil</Button>
        </Group>
      </Modal>

      {/* Konsültasyon Detay Modal */}
      <Modal 
        opened={detailsModalOpened} 
        onClose={closeDetailsModal} 
        title="Konsültasyon Detayları" 
        size="lg"
        centered
      >
        {selectedConsultation && (
          <Stack gap="md">
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <div>
                <Text fw={500} size="sm">Hasta</Text>
                <Group>
                  <IconUser size={16} />
                  <Text>{selectedConsultation._patientName}</Text>
                </Group>
              </div>
              <div>
                <Text fw={500} size="sm">Doktor</Text>
                <Text>{selectedConsultation._doctorName}</Text>
              </div>
            </SimpleGrid>
            
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <div>
                <Text fw={500} size="sm">Tarih</Text>
                <Text>{selectedConsultation._dateStr}</Text>
              </div>
              <div>
                <Text fw={500} size="sm">Saat</Text>
                <Text>{selectedConsultation._timeStr}</Text>
              </div>
              <div>
                <Text fw={500} size="sm">Durum</Text>
                {statusBadge(selectedConsultation._status)}
              </div>
            </SimpleGrid>
            
            <div>
              <Text fw={500} size="sm">Konsültasyon Türü</Text>
              <Text>{selectedConsultation._type}</Text>
            </div>
            
            <div>
              <Text fw={500} size="sm" mb="xs">Notlar</Text>
              <Textarea
                value={selectedConsultation.notes || "Not eklenmemiş"}
                readOnly
                minRows={3}
              />
            </div>
            
            <Group justify="flex-end">
              <Button onClick={closeDetailsModal}>Kapat</Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Container>
  );
};

export default ConsultationList;