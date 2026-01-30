import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Container, 
  Title, 
  Button, 
  Group, 
  Paper, 
  TextInput, 
  Table, 
  ActionIcon, 
  Text,
  Badge,
  ScrollArea,
  Drawer,
  Divider,
  Loader,
  Alert,
  Menu,
  Center,
  Modal,
  Select,
  Stack
} from '@mantine/core';
import { 
  IconSearch, 
  IconPlus, 
  IconAdjustments, 
  IconDots, 
  IconEdit, 
  IconTrash, 
  IconEye,
  IconUserPlus,
  IconCheck,
  IconX,
  IconClock,
  IconAlertCircle,
  IconDental,
  IconCalendar
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import api from '../../services/api';
import { DatePickerInput} from '@mantine/dates';

interface Treatment {
  id: number;
  patient_id: number;
  doctor_id: number;
  treatment_type_id: number;
  description: string;
  price: number;
  notes?: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  treatment_date?:string;
  startDate?: string;
  start_date?: string;
  controlDate?: string;
  control_date?: string;
  created_at: string;
  updated_at: string;
  patient?: { first_name: string; last_name: string };
  doctor?: { name: string };
  treatment_type?: { name: string };
  toothNumber?:string;
  treatment_name?: string;
  treatment_type_name?:string;
}

// Diş ikonu içinde numara göstermek için komponent
const ToothIcon = ({ number }: { number: string }) => (
  <Center 
    w={35} 
    h={35} 
    style={{ 
      borderRadius: 8, 
      border: '1px solid var(--mantine-color-gray-4)',
      backgroundColor: 'var(--mantine-color-blue-light)',
      position: 'relative'
    }}
  >
    <IconDental size={40} stroke={1} />
    <Text 
      size="xs" 
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        fontWeight: 700,
        color: 'black'
      }}
    >
      {number}
    </Text>
  </Center>
);

const getStatusBadge = (status: string) => {
  const statusMap: Record<string, { color: string; label: string; icon: React.ReactNode }> = {
    completed: { color: 'green', label: 'Tamamlandı', icon: <IconCheck size={14} /> },
    active: { color: 'blue', label: 'Devam Ediyor', icon: <IconClock size={14} /> },
    planned: { color: 'yellow', label: 'Planlandı', icon: <IconAdjustments size={14} /> },
    cancelled: { color: 'red', label: 'İptal Edildi', icon: <IconX size={14} /> }
  };
  const statusInfo = statusMap[status] || { color: 'gray', label: status, icon: null };
  return <Badge color={statusInfo.color} leftSection={statusInfo.icon}>{statusInfo.label}</Badge>;
};

const TreatmentList: React.FC = () => {
  const { user } = useAuth();
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [treatmentTypes, setTreatmentTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null);
  const [opened, { open, close }] = useDisclosure(false);
  const [filterDateRange, setFilterDateRange] = useState<[Date | null, Date | null]>([null, null]);


  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [treatmentToDelete, setTreatmentToDelete] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const navigate = useNavigate();

  const fetchRelatedData = async () => {
    try {
      const patientsUrl = user?.role === 'doctor' 
      ? `/patients/doctor/${user.id}` 
      : '/patients';
  
      const [patientsRes, treatmentTypesRes] = await Promise.all([
        api.get(patientsUrl),
        api.get('/treatments/types')
      ]);
  
      setPatients(patientsRes.data?.data || []);
      setTreatmentTypes(treatmentTypesRes.data?.data || []);
    } catch (err) {
      console.error('İlişkili veriler yüklenirken hata:', err);
    }
  };

  const fetchTreatments = async () => {
    if (!user) return;
  
    try {
      setLoading(true);
      setError(null);
  
      await fetchRelatedData();
  
      const treatmentsUrl = user.role === 'doctor'
        ? `/treatments/doctor/${user.id}`
        : '/treatments';
  
      const response = await api.get(treatmentsUrl);
      const treatmentsData = response.data?.data || [];
  
      // SADECE 'billed' OLMAYAN tedavileri filtrele
      const nonBilledTreatments = treatmentsData.filter((t: any) => t.status !== 'billed');
  
      const enrichedTreatments = nonBilledTreatments.map((treatment: any) => ({
        ...treatment,
        startDate: treatment.startDate || treatment.start_date || treatment.created_at,
        controlDate: treatment.controlDate || treatment.control_date,
        treatmentDate: treatment.treatmentDate || treatment.treatment_date,
        patient: treatment.patient_first_name ? { first_name: treatment.patient_first_name, last_name: treatment.patient_last_name } : undefined,
        doctor: treatment.doctor_first_name ? { name: `${treatment.doctor_first_name} ${treatment.doctor_last_name}` } : undefined,
        treatment_type: treatment.treatment_type_name ? { name: treatment.treatment_type_name } : undefined,
        price: parseFloat(treatment.price),
        toothNumber: treatment.tooth_number,
      }));
  
      setTreatments(enrichedTreatments);
  
    } catch (err: any) {
      console.error('Tedaviler yüklenirken hata:', err);
      setError(err?.response?.data?.message || 'Tedaviler yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };  

  useEffect(() => {
    if (user) fetchTreatments();
  }, [user]);  

  const filteredTreatments = useMemo(() => {
    return treatments.filter(treatment => {
      const patient = patients.find(p => p.id === treatment.patient_id);
  
      const patientName = treatment.patient 
        ? `${treatment.patient.first_name} ${treatment.patient.last_name}`.toLowerCase() 
        : '';
      const doctorName = treatment.doctor?.name?.toLowerCase() || '';
      const treatmentName = treatment.treatment_type?.name?.toLowerCase() || '';
      const description = treatment.description?.toLowerCase() || '';
      const toothNumber = treatment.toothNumber?.toLowerCase() || '';
      const identityNumber = patient?.identity_number || '';
  
      const matchesSearch =
        search === '' ||
        patientName.includes(search.toLowerCase()) ||
        doctorName.includes(search.toLowerCase()) ||
        treatmentName.includes(search.toLowerCase()) ||
        description.includes(search.toLowerCase()) ||
        toothNumber.includes(search.toLowerCase()) ||
        identityNumber.includes(search);
  
      const matchesStatus = !filterStatus || treatment.status === filterStatus;
  
      // 📅 Tarih aralığı filtresi
      let matchesDate = true;
      
      if (filterDateRange[0] && filterDateRange[1]) {
        const treatmentDateStr = treatment.startDate;
        
        if (treatmentDateStr) {
          const treatmentDateObj = new Date(treatmentDateStr);
          
          const treatmentDateOnly = new Date(
            treatmentDateObj.getFullYear(),
            treatmentDateObj.getMonth(),
            treatmentDateObj.getDate()
          );
          
          const startDate = new Date(filterDateRange[0]);
          const start = new Date(
            startDate.getFullYear(),
            startDate.getMonth(),
            startDate.getDate()
          );
          
          const endDate = new Date(filterDateRange[1]);
          const end = new Date(
            endDate.getFullYear(),
            endDate.getMonth(),
            endDate.getDate()
          );
          
          matchesDate = treatmentDateOnly >= start && treatmentDateOnly <= end;
        } else {
          matchesDate = false;
        }
      }
  
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [treatments, patients, search, filterStatus, filterDateRange]);
  

  const handleViewDetails = (treatment: Treatment) => { setSelectedTreatment(treatment); open(); };

  const handleDeleteTreatment = (id: number) => {
    setTreatmentToDelete(id);
    setDeleteModalOpen(true);
  };

  const confirmDeleteTreatment = async () => {
    if (!treatmentToDelete) return;
    try {
      setDeleteLoading(true);
      await api.delete(`/treatments/${treatmentToDelete}`);
      setTreatments(prev => prev.filter(t => t.id !== treatmentToDelete));
      setDeleteModalOpen(false);
      setTreatmentToDelete(null);
      notifications.show({ title: 'Başarılı', message: 'Tedavi başarıyla silindi', color: 'green', icon: <IconCheck size={16} /> });
    } catch (err: any) {
      console.error('Silme hatası:', err);
      notifications.show({ title: 'Hata', message: err?.response?.data?.message || 'Tedavi silinirken bir hata oluştu.', color: 'red', icon: <IconX size={16} /> });
    } finally { setDeleteLoading(false); }
  };
  
  // *** E-NABIZ GÖNDERME FONKSİYONU ***
  const sendToEnabiz = async (treatment: Treatment, type: 'exam' | 'document') => {
    const patientId = treatment.patient_id;
    const actionLabel = type === 'exam' ? 'Muayene (Tedavi)' : 'Rapor (Doküman)';
    
    const endpoint = type === 'exam' ? '/enabiz/send-exam' : '/enabiz/send-document';
    const mainId = treatment.id;
    const idKey = type === 'exam' ? 'examinationId' : 'documentId';
    const dataKey = type === 'exam' ? 'examData' : 'documentData';
    
    const payload = {
        [idKey]: mainId,
        patientId: patientId,
        [dataKey]: {
            description: treatment.description,
            price: treatment.price,
            toothNumber: treatment.toothNumber,
        },
    };

    notifications.show({
        id: `enabiz-send-${mainId}-${type}`,
        loading: true,
        title: `${actionLabel} E-Nabız'a Gönderiliyor`,
        message: 'İşlem başlatıldı...',
        autoClose: false,
        withCloseButton: false,
    });

    try {
        const response = await api.post(endpoint, payload);
        
        if (response.data.success) {
            notifications.update({
                id: `enabiz-send-${mainId}-${type}`,
                color: 'green',
                title: 'Başarılı',
                message: `${actionLabel} E-Nabız'a başarıyla kaydedildi! Transaction ID: ${response.data.transactionId}`,
                icon: <IconCheck size={16} />,
                loading: false,
                autoClose: 7000,
            });
        } else {
            throw new Error(response.data.message || 'Gönderim başarısız oldu.');
        }
    } catch (err: any) {
        console.error('E-Nabız gönderim hatası:', err);
        const errorMessage = err?.response?.data?.message || err.message || 'Bilinmeyen bir hata oluştu.';
        notifications.update({
            id: `enabiz-send-${mainId}-${type}`,
            color: 'red',
            title: 'Hata',
            message: `${actionLabel} E-Nabız'a gönderilemedi. Hata: ${errorMessage}`,
            icon: <IconX size={16} />,
            loading: false,
            autoClose: 10000,
        });
    }
  };

  const formatPrice = (price: number) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(price);
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return new Date().toLocaleDateString('tr-TR');
    const date = new Date(dateString);
    return isNaN(date.getTime()) 
      ? new Date().toLocaleDateString('tr-TR') 
      : date.toLocaleDateString('tr-TR');
  };

  if (loading && treatments.length === 0) {
    return (
      <Container size="xl" px="xs">
        <Center h={400}><Loader size="lg" /><Text>Tedaviler yükleniyor...</Text></Center>
      </Container>
    );
  }

  return (
    <Container size="xl" px="xs">
      <Group justify="space-between" mb="md">
        <Title order={2}>Tedaviler</Title>
        <Button leftSection={<IconPlus size={16} />} onClick={() => navigate('/treatments/new')}>Yeni Tedavi</Button>
      </Group>

      {error && (
        <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" mb="lg">
          {error}
          <Button size="xs" variant="outline" mt="sm" onClick={fetchTreatments}>Tekrar Dene</Button>
        </Alert>
      )}

      <Paper shadow="xs" p="md" withBorder mb="xl">
        <Group mb="md">
          <TextInput placeholder="Tedavi veya hasta ara..." value={search} onChange={(e) => setSearch(e.target.value)} leftSection={<IconSearch size={16} />} style={{ flex: 1 }} />
          <Select placeholder="Durum" value={filterStatus} onChange={setFilterStatus} data={[
            { value: '', label: 'Tüm Durumlar' },
            { value: 'completed', label: 'Tamamlandı' },
            { value: 'active', label: 'Devam Ediyor' },
            { value: 'planned', label: 'Planlandı' },
            { value: 'cancelled', label: 'İptal Edildi' }
          ]} style={{ width: 150 }} clearable />
        <DatePickerInput
          type="range"
          placeholder="Tarih aralığı seç"
          value={filterDateRange}
          onChange={setFilterDateRange}
          leftSection={<IconCalendar size={16} />}
          style={{ width: 280 }}
          clearable
          valueFormat="DD.MM.YYYY"
          locale="tr"
          styles={{
            input: { 
              backgroundColor: "white"
            }
          }}
        />
        </Group>
        <Text size="sm" c="dimmed">Toplam {filteredTreatments.length} tedavi gösteriliyor</Text>
      </Paper>

      <Paper shadow="xs" withBorder p="md">
        <Table highlightOnHover verticalSpacing="md">
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Tedavi</th>
              <th style={{ textAlign: 'left' }}>Hasta</th>
              <th style={{ textAlign: 'left' }}>Doktor</th>
              <th style={{ textAlign: 'left' }}>Başlangıç</th>
              <th style={{ textAlign: 'left' }}>Durum</th>
              <th style={{ textAlign: 'left' }}>Ücret</th>
              <th style={{ textAlign: 'right' }}>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {filteredTreatments.length === 0 ? (
              <tr><td colSpan={7}><Center py="xl"><Text size="lg" c="dimmed">Tedavi bulunamadı</Text></Center></td></tr>
            ) : filteredTreatments.map(treatment => (
              <tr key={treatment.id}>
                <td>
                  <Text fw={500}>{treatment.treatment_name ||treatment.treatment_type_name || 'Tedavi Bilgisi Eksik'}</Text>
                  {<Text size="sm" c="dimmed">{treatment.description}</Text>}
                </td>
                <td>{treatment.patient ? `${treatment.patient.first_name || ''} ${treatment.patient.last_name || ''}`.trim() || `Hasta #${treatment.patient_id}` : `Hasta #${treatment.patient_id}`}</td>
                <td>{treatment.doctor?.name || `Doktor #${treatment.doctor_id}`}</td>
                <td>{formatDate(treatment.treatment_date)}</td>
                <td>{getStatusBadge(treatment.status)}</td>
                <td>{formatPrice(treatment.price)}</td>
                <td style={{ textAlign: 'right' }}>
                  <Menu position="bottom-end" shadow="md">
                    <Menu.Target><ActionIcon><IconDots size={16} /></ActionIcon></Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item leftSection={<IconEye size={14} />} onClick={() => handleViewDetails(treatment)}>Detayları Görüntüle</Menu.Item>
                      <Menu.Item leftSection={<IconEdit size={14} />} onClick={() => navigate(`/treatments/${treatment.id}/edit`)}>Düzenle</Menu.Item>
                      <Menu.Item leftSection={<IconUserPlus size={14} />} onClick={() => {
                        if (treatment.patient_id) {
                          const patientName = treatment.patient ? `${treatment.patient.first_name || ''} ${treatment.patient.last_name || ''}`.trim() : `Hasta #${treatment.patient_id}`;
                          navigate(`/appointments/new?patientId=${treatment.patient_id}&patientName=${encodeURIComponent(patientName)}`);
                        }
                      }}>Randevu Oluştur</Menu.Item>
                      <Menu.Divider />
                      <Menu.Item color="red" leftSection={deleteLoading ? <Loader size={14} /> : <IconTrash size={14} />} onClick={() => handleDeleteTreatment(treatment.id)} disabled={deleteLoading}>Sil</Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Paper>

      {/* Silme Modal */}
      <Modal opened={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Tedaviyi Sil" centered>
        <Text size="sm">Bu tedaviyi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>İptal</Button>
          <Button color="red" onClick={confirmDeleteTreatment} loading={deleteLoading}>Sil</Button>
        </Group>
      </Modal>

      <Drawer opened={opened} onClose={close} title="Tedavi Detayları" position="right" size="lg">
        {selectedTreatment && (
          <Container size="sm" style={{ padding: '0 16px' }}>
            <Group justify="space-between" mb="lg" align="center">
              <Title order={3} style={{ fontWeight: 700 }}>{selectedTreatment.treatment_type?.name || 'Tedavi Detayı'}</Title>
              {selectedTreatment.status !== 'completed' && getStatusBadge(selectedTreatment.status)}
            </Group>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 32px', marginBottom: '20px' }}>
              <div>
                <Text size="sm" c="dimmed">Hasta</Text>
                <Text size="lg" fw={700}>
                  {selectedTreatment.patient ? `${selectedTreatment.patient.first_name || ''} ${selectedTreatment.patient.last_name || ''}`.trim() : `Hasta #${selectedTreatment.patient_id}`}
                </Text>
              </div>

              <div>
                <Text size="sm" c="dimmed">Doktor</Text>
                <Text size="lg" fw={700}>{selectedTreatment.doctor?.name || `Doktor #${selectedTreatment.doctor_id}`}</Text>
              </div>

              <div>
                <Text size="sm" c="dimmed">Başlangıç Tarihi</Text>
                <Text size="lg" fw={700}>{formatDate(selectedTreatment.treatment_date)}</Text>
              </div>

              <div>
                <Text size="sm" c="dimmed">Son Kontrol Tarihi</Text>
                <Text size="lg" fw={700}>{selectedTreatment.control_date || selectedTreatment.control_date ? formatDate(selectedTreatment.control_date || selectedTreatment.control_date) : '-'}</Text>
              </div>

              {/* Diş ikonları */}
              {selectedTreatment.toothNumber && (
                <div style={{ gridColumn: 'span 1' }}>
                  <Text size="sm" c="dimmed">Tedavi Edilen Dişler</Text>
                  <Group mt={4}>
                    {selectedTreatment.toothNumber.split(',').map(t => (
                      <ToothIcon key={t.trim()} number={t.trim()} />
                    ))}
                  </Group>
                </div>
              )}

              {/* Ücret */}
              <div style={{ gridColumn: selectedTreatment.toothNumber ? 'span 1' : 'span 2' }}>
                <Text size="sm" c="dimmed">Ücret</Text>
                <Text size="xl" mt={4} c="green" fw={700}>{formatPrice(selectedTreatment.price)}</Text>
              </div>
            </div>

            <Divider my="md" />

            {/* Tedavi Açıklaması */}
            {selectedTreatment.description && (
              <div style={{ marginBottom: '20px' }}>
                <Text size="sm" c="dimmed">Tedavi Açıklaması</Text>
                <Text fw={700}>{selectedTreatment.description}</Text>
              </div>
            )}
            
            <Divider my="md" />

            {/* E-Nabız İşlemleri Alanı */}
            <Stack style={{ padding: '0 0' }}>
                <Text size="sm" c="dimmed" fw={700}>E-Nabız İşlemleri</Text>
                
                {/* Muayene Gönder */}
                <Button 
                    fullWidth 
                    variant="filled" 
                    color="teal"
                    leftSection={<IconDental size={16} />}
                    onClick={() => sendToEnabiz(selectedTreatment, 'exam')}
                    disabled={selectedTreatment.status !== 'completed'}
                >
                    Bu muayeneyi E-Nabız’a gönder
                </Button>
                
                {/* Rapor Gönder */}
                <Button 
                    fullWidth 
                    variant="filled" 
                    color="teal" 
                    leftSection={<IconAlertCircle size={16} />} 
                    onClick={() => sendToEnabiz(selectedTreatment, 'document')}
                    disabled={selectedTreatment.status !== 'completed'}
                >
                    Bu raporu E-Nabız’a gönder
                </Button>
            </Stack>
            {/* /E-Nabız İşlemleri Alanı */}
            
            <Divider my="xl" />

            {/* Sabit Aksiyon Butonları (En altta) */}
            <Stack style={{ padding: '0 0 16px 0' }}> 
                <Button fullWidth variant="outline" onClick={close}>Kapat</Button>
                <Button fullWidth leftSection={<IconEdit size={16} />} onClick={() => { 
                    close(); 
                    navigate(`/treatments/${selectedTreatment.id}/edit`); 
                }}>
                    Düzenle
                </Button>
            </Stack>

          </Container>
        )}
      </Drawer>
    </Container>
  );
};

export default TreatmentList;