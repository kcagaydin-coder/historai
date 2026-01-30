import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Title,
  Button,
  TextInput,
  Select,
  Table,
  Badge,
  ActionIcon,
  Group,
  Paper,
  Stack,
  Grid,
  Card,
  Text,
  Loader,
  Center,
  Box,
  Modal,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconTrash, IconPencil, IconPlus, IconDownload, IconPrescription, IconSearch, IconX } from '@tabler/icons-react';
import { prescriptionService, Prescription } from '../../services/prescriptionService';
import ModernPrescriptionDetailModal from './ModernPrescriptionDetailModal';
import { patientService, Patient } from '../../services/patientService';

const PrescriptionList: React.FC = () => {
  const navigate = useNavigate();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);

  // 🔴 Silme modal durumu
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // pdf Modal için
  const [detailModalOpened, setDetailModalOpened] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);


  useEffect(() => {
    fetchPrescriptions();
    fetchPatients();
  }, []);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const data = await prescriptionService.getAllPrescriptions();
      setPrescriptions(data);
    } catch (error) {
      console.error('Reçeteler yüklenirken hata:', error);
      notifications.show({
        title: 'Hata',
        message: 'Reçeteler yüklenemedi',
        color: 'red',
      });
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


  const handleDelete = async () => {
    if (!selectedId) return;
    try {
      await prescriptionService.deletePrescription(selectedId);
      notifications.show({
        title: 'Başarılı',
        message: 'Reçete başarıyla silindi',
        color: 'green',
      });
      setDeleteModalOpened(false);
      fetchPrescriptions();
    } catch (error) {
      console.error('Reçete silinirken hata:', error);
      notifications.show({
        title: 'Hata',
        message: 'Reçete silinemedi',
        color: 'red',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const config = {
      active: { color: 'green', label: 'Aktif' },
      completed: { color: 'blue', label: 'Tamamlandı' },
      cancelled: { color: 'red', label: 'İptal' },
    };
    const { color, label } = config[status as keyof typeof config] || config.active;
    return (
      <Badge color={color} variant="light" size="sm">
        {label}
      </Badge>
    );
  };

  const filteredPrescriptions = prescriptions.filter((prescription) => {
    const patient = patients.find(p => p.id === prescription.patient_id); // patients verisinden eşleştir
    const matchesSearch =
      (prescription.patient_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (prescription.doctor_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (prescription.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (patient?.identity_number?.includes(searchTerm)); // TCKN ile filtreleme
  
    const matchesStatus = statusFilter === 'all' || prescription.status === statusFilter;
  
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <Center style={{ height: '80vh' }}>
        <Stack align="center" gap="md">
          <Loader size="xl" color="blue" />
          <Text size="lg" c="dimmed">Reçeteler yükleniyor...</Text>
        </Stack>
      </Center>
    );
  }

  return (
    <Box p="md" maw={1400} mx="auto">
      <Stack gap="lg">
        {/* Silme Onay Modali */}
        <Modal
          opened={deleteModalOpened}
          onClose={() => setDeleteModalOpened(false)}
          title="Reçeteyi Sil"
          centered
        >
          <Text size="sm" mb="md">
            Bu reçeteyi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setDeleteModalOpened(false)}>
              İptal
            </Button>
            <Button color="red" onClick={handleDelete}>
              Sil
            </Button>
          </Group>
        </Modal>

        {/* Header */}
        <Group justify="space-between" align="center">
          <Group gap="xs">
            <IconPrescription size={32} stroke={1.5} color="#0072B0" />
            <Title order={2} c="#0072B0">Reçete Yönetimi</Title>
          </Group>
          <Button
            leftSection={<IconPlus size={18} />}
            onClick={() => navigate('/prescriptions/create')}
            size="md"
            color="blue"
            variant="filled"
          >
            Yeni Reçete
          </Button>
        </Group>

        {/* İstatistik Kartları */}
        <Grid>
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Card shadow="sm" padding="lg" radius="md" withBorder>
              <Stack gap="xs">
                <Text size="sm" c="dimmed" fw={500}>Toplam Reçete</Text>
                <Text size="xl" fw={700} c="dark">{prescriptions.length}</Text>
              </Stack>
            </Card>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Card shadow="sm" padding="lg" radius="md" withBorder style={{ borderColor: '#40c057' }}>
              <Stack gap="xs">
                <Text size="sm" c="dimmed" fw={500}>Aktif Reçete</Text>
                <Text size="xl" fw={700} c="green.7">
                  {prescriptions.filter((p) => p.status === 'active').length}
                </Text>
              </Stack>
            </Card>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Card shadow="sm" padding="lg" radius="md" withBorder style={{ borderColor: '#228be6' }}>
              <Stack gap="xs">
                <Text size="sm" c="dimmed" fw={500}>Tamamlanan</Text>
                <Text size="xl" fw={700} c="blue.7">
                  {prescriptions.filter((p) => p.status === 'completed').length}
                </Text>
              </Stack>
            </Card>
          </Grid.Col>
        </Grid>

        {/* Filtreleme ve Arama */}
        <Paper shadow="xs" p="md" radius="md" withBorder>
          <Grid>
            <Grid.Col span={{ base: 12, md: 6 }}>
              <TextInput
                leftSection={<IconSearch size={18} />}
                placeholder="Hasta adı, doktor adı veya tanıya göre ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.currentTarget.value)}
                size="md"
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 6 }}>
              <Select
                placeholder="Durum Seçiniz"
                value={statusFilter}
                onChange={(value) => setStatusFilter(value || 'all')}
                data={[
                  { value: 'all', label: 'Tüm Durumlar' },
                  { value: 'active', label: 'Aktif' },
                  { value: 'completed', label: 'Tamamlandı' },
                  { value: 'cancelled', label: 'İptal' },
                ]}
                size="md"
              />
            </Grid.Col>
          </Grid>
        </Paper>

        {/* Reçete Tablosu */}
        <Paper shadow="xs" radius="md" withBorder>
          <Box style={{ overflowX: 'auto' }}>
            <Table striped highlightOnHover withTableBorder withColumnBorders>
            <Table.Thead>
                <Table.Tr>
                    <Table.Th>Hasta Adı</Table.Th>
                    <Table.Th>TCKN</Table.Th>
                    <Table.Th>Doktor Adı</Table.Th>
                    <Table.Th>İlaç Özeti</Table.Th>
                    <Table.Th>Dozaj / Süre</Table.Th>
                    <Table.Th>Tarih</Table.Th>
                    <Table.Th>Durum</Table.Th>
                    <Table.Th>İşlemler</Table.Th>
                </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
    {/* ... sıfır sonuç kontrolü ... */}
    {filteredPrescriptions.map((prescription) => {
        const patient = patients.find(p => p.id === prescription.patient_id); 
        
        // --- İLAÇ VE DOZAJ ÖZETİ HESAPLAMA ---
        const meds = prescription.medications || []; // İlaç dizisini alın
        
        // İlk 2 ilacın adını al
        const medicationSummary = meds
            .slice(0, 2)
            .map(m => m.name)
            .join(' + ');

        // En sık kullanılan ilacın sıklık ve süresini al (basit bir örnek)
        let dosageSummary = '-';
        if (meds.length > 0) {
            const firstMed = meds[0];
            const frequencyCode = firstMed.usage_frequency_code || firstMed.frequency; 
            const duration = firstMed.duration ? `${firstMed.duration} Gün` : 'Belirtilmemiş';
            dosageSummary = `${frequencyCode} / ${duration}`;
        }
        // ------------------------------------

        return (
            <Table.Tr key={prescription.id}>
                <Table.Td>
                    <Text fw={500}>{prescription.patient_name}</Text>
                </Table.Td>
                <Table.Td>
                    <Text size="sm" c="dimmed">{patient?.identity_number || '-'}</Text> 
                </Table.Td>
                <Table.Td>
                    <Text>{prescription.doctor_name}</Text>
                </Table.Td>
                <Table.Td>
                    <Text lineClamp={1} title={medicationSummary}>
                        {medicationSummary || '-'}
                    </Text>
                </Table.Td>
                <Table.Td>
                    <Text size="sm" fw={500} c="teal.7">
                        {dosageSummary}
                    </Text>
                </Table.Td>
                <Table.Td>
                    <Text size="sm">
                        {new Date(prescription.prescription_date).toLocaleDateString('tr-TR')}
                    </Text>
                </Table.Td>
                <Table.Td>{getStatusBadge(prescription.status)}</Table.Td>
                <Table.Td>
                <Group gap="xs">
                          <ActionIcon
                            variant="light"
                            color="yellow"
                            size="md"
                            onClick={() => navigate(`/prescriptions/edit/${prescription.id}`)}
                            title="Düzenle"
                          >
                            <IconPencil size={18} />
                          </ActionIcon>
                          <ActionIcon
                            variant="light"
                            color="red"
                            size="md"
                            onClick={() => {
                              setSelectedId(prescription.id);
                              setDeleteModalOpened(true);
                            }}
                            title="Sil"
                          >
                            <IconTrash size={18} />
                          </ActionIcon>
                          <ActionIcon
                            variant="light"
                            color="blue"
                            size="md"
                            onClick={() => {
                              setSelectedPrescription(prescription);
                              setDetailModalOpened(true);
                            }}
                            title="Detay Görüntüle"
                          >
                            <IconDownload size={18} />
                          </ActionIcon>
                          <ModernPrescriptionDetailModal
                            opened={detailModalOpened}
                            onClose={() => setDetailModalOpened(false)}
                            prescription={selectedPrescription}
                          />
                        </Group>
                    </Table.Td>
                </Table.Tr>
            );
                  })}
              </Table.Tbody>
            </Table>
          </Box>
        </Paper>
      </Stack>
    </Box>
  );
};

export default PrescriptionList;