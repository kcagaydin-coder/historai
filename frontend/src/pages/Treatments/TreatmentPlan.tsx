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
  Loader,
  Alert,
  Center,
  Modal,
  Stack,
  Grid,
  Card,
  Tooltip,
} from '@mantine/core';
import { DatePickerInput} from '@mantine/dates';
import { 
  IconSearch, 
  IconPlus, 
  IconEdit, 
  IconTrash, 
  IconEye,
  IconCheck,
  IconX,
  IconClock,
  IconAlertCircle,
  IconDental,
  IconCalendar,
  IconCurrencyLira,
  IconUser,
  IconRefresh,
  IconChevronDown,
  IconChevronRight,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../services/api';
import TreatmentPlanForm from './TreatmentPlanForm';

// Type definitions
export type TreatmentStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled';

export interface Patient {
  id: number;
  first_name: string;
  last_name: string;
  phone_number: string;
  email?: string;
  identity_number?: string;
  doctor_id?: number | null;
}

export interface TreatmentType {
  id: number;
  name: string;
  model_key?: string;
  description: string;
  price: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  value: string;
}

export interface TreatmentPlan {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_phone: string;
  treatment_type_id: number;
  treatment_name: string;
  treatment_date: string;
  tooth_number: string | null; // "48" veya "31,32,33" formatında olabilir
  status: TreatmentStatus;
  original_price: number;
  discount_percentage: number;
  final_price: number;
  payment_method_id: number | null;
  payment_method_name: string | null;
  notes: string | null;
}

export interface TreatmentItem {
  id?: string;
  treatment_type_id: string;
  tooth_number: string;
  notes: string;
  price: number;
  discount: number;
  appointment_date?: string;
  appointment_time?: string;
}

export interface FormData {
  patient_id: string;
  treatment_date: string;
  status: TreatmentStatus;
  payment_method_id: string;
  treatments: TreatmentItem[];
  create_appointment: boolean;
}

// 🦷 Diş numaralarını parse eden yardımcı fonksiyon
const parseToothNumbers = (toothNumber: string | null): string[] => {
  if (!toothNumber) return [];
  return toothNumber.split(',').map(t => t.trim()).filter(Boolean);
};

const TreatmentPlan: React.FC = () => {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [treatmentTypes, setTreatmentTypes] = useState<TreatmentType[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [treatments, setTreatments] = useState<TreatmentPlan[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | TreatmentStatus>('all');
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<number | null>(null);
  const [viewModal, setViewModal] = useState<TreatmentPlan | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedPatients, setExpandedPatients] = useState<Set<number>>(new Set());
  const [filterDateRange, setFilterDateRange] = useState<[Date | null, Date | null]>([null, null]);
  
  const [formData, setFormData] = useState<FormData>({
    patient_id: '',
    treatment_date: new Date().toISOString().split('T')[0],
    status: 'planned',
    payment_method_id: '',
    treatments: [{
      id: crypto.randomUUID(),
      treatment_type_id: '',
      tooth_number: '',
      notes: '',
      price: 0,
      discount: 0,
      appointment_date: new Date().toISOString().split('T')[0],
      appointment_time: '09:00'
    }],
    create_appointment: false,
  });

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const getPatientName = (patientId: number) => {
    const patient = patients.find(p => p.id === patientId);
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Bilinmiyor';
  };

  const getPatientPhone = (patientId: number) => {
    const patient = patients.find(p => p.id === patientId);
    return patient?.phone_number || '-';
  };

  const getTreatmentName = (treatmentTypeId: number) => {
    const treatment = treatmentTypes.find(t => t.id === treatmentTypeId);
    return treatment?.name || 'Bilinmiyor';
  };

  const getPaymentMethodName = (paymentMethodId: number | null) => {
    if (!paymentMethodId) return '-';
    const paymentMethod = paymentMethods.find(p => p.id === paymentMethodId);
    return paymentMethod?.name || '-';
  };

  const togglePatientExpand = (patientId: number) => {
    setExpandedPatients(prev => {
      const newSet = new Set(prev);
      if (newSet.has(patientId)) {
        newSet.delete(patientId);
      } else {
        newSet.add(patientId);
      }
      return newSet;
    });
  };

  const fetchData = async () => {
    if (!user) return;
  
    try {
      setLoading(true);
      setError(null);
  
      const patientsUrl = '/patients';
  
      console.log('🔍 Fetching patients from:', patientsUrl);
  
      const [patientsRes, treatmentTypesRes, paymentMethodsRes, treatmentPlansRes] = await Promise.all([
        api.get(patientsUrl),
        api.get('/treatments/types'),
        api.get('/finance/transactions/payment-methods'),
        api.get('/treatment-plans')
      ]);
  
      const allPatients = patientsRes.data?.data || [];
      setPatients(allPatients);
  
      if (treatmentTypesRes.data?.success) setTreatmentTypes(treatmentTypesRes.data.data);
  
      if (paymentMethodsRes.data?.success) setPaymentMethods(paymentMethodsRes.data.data);
  
      let allTreatments = treatmentPlansRes.data?.data || [];
  
      setTreatments(allTreatments);
  
    } catch (err: any) {
      console.error('❌ Veri yükleme hatası:', err);
      setError(err?.response?.data?.message || 'Veriler yüklenirken bir hata oluştu');
      notifications.show({
        title: 'Hata',
        message: 'Veriler yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconAlertCircle size={16} />
      });
    } finally {
      setLoading(false);
    }
  };
  
  const filteredTreatments = useMemo(() => {
    if (!Array.isArray(treatments)) return [];
  
    return treatments.filter(t => {
      const patient = patients.find(p => p.id === t.patient_id);
      const patientName = t.patient_name || (patient ? `${patient.first_name} ${patient.last_name}` : '');
      const treatmentName = t.treatment_name || getTreatmentName(t.treatment_type_id);
      const treatmentDate = t.treatment_date || '';
      const patientTCKN = patient?.identity_number || '';
    
      const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    
      const matchesSearch =
        searchTerm === '' ||
        patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        treatmentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        treatmentDate.includes(searchTerm) ||
        patientTCKN.includes(searchTerm);
    
      let matchesDate = true;
      if (filterDateRange[0] && filterDateRange[1]) {
        const treatmentDateObj = new Date(treatmentDate);
        const start = new Date(filterDateRange[0]);
        const end = new Date(filterDateRange[1]);
        
        // Sadece tarihleri karşılaştır (saat bilgisini görmezden gel)
        treatmentDateObj.setHours(0, 0, 0, 0);
        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);
        
        matchesDate = treatmentDateObj >= start && treatmentDateObj <= end;
      }
      
      return matchesStatus && matchesSearch && matchesDate;
    });
  }, [treatments, patients, filterStatus, searchTerm, filterDateRange]);
  

  const groupedTreatments = useMemo(() => {
    const grouped = new Map<number, TreatmentPlan[]>();
    filteredTreatments.forEach(treatment => {
      const patientId = treatment.patient_id;
      if (!grouped.has(patientId)) {
        grouped.set(patientId, []);
      }
      grouped.get(patientId)!.push(treatment);
    });
    return Array.from(grouped.values());
  }, [filteredTreatments]);

  const handleEdit = (treatment: TreatmentPlan) => {
    setEditMode(true);
    setEditingId(treatment.id);
    setFormData({
      patient_id: treatment.patient_id?.toString() || '',
      treatment_date: treatment.treatment_date?.split('T')[0] || '',
      status: treatment.status || 'planned',
      payment_method_id: treatment.payment_method_id?.toString() || '',
      treatments: [{
        id: crypto.randomUUID(),
        treatment_type_id: treatment.treatment_type_id?.toString() || '',
        tooth_number: treatment.tooth_number || '',
        notes: treatment.notes || '',
        price: Number(treatment.original_price) || 0,
        discount: Number(treatment.discount_percentage) || 0,
        appointment_date: treatment.treatment_date?.split('T')[0] || '',
        appointment_time: '09:00'
      }],
      create_appointment: false,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    try {
      setLoading(true);
      const response = await api.delete(`/treatment-plans/${id}`);

      if (response.data?.success) {
        await fetchData();
        setDeleteModal(null);
        notifications.show({
          title: 'Başarılı',
          message: 'Tedavi planı silindi',
          color: 'green',
          icon: <IconCheck size={16} />
        });
      }
    } catch (err: any) {
      console.error('Silme hatası:', err);
      notifications.show({
        title: 'Hata',
        message: err?.response?.data?.message || 'Silme işlemi başarısız',
        color: 'red',
        icon: <IconX size={16} />
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      treatment_date: new Date().toISOString().split('T')[0],
      status: 'planned',
      payment_method_id: '',
      treatments: [{
        id: crypto.randomUUID(),
        treatment_type_id: '',
        tooth_number: '',
        notes: '',
        price: 0,
        discount: 0,
        appointment_date: new Date().toISOString().split('T')[0],
        appointment_time: '09:00'
      }],
      create_appointment: false,
    });
    setEditMode(false);
    setEditingId(null);
  };

  const getStatusColor = (status: TreatmentStatus): string => {
    const colors: Record<TreatmentStatus, string> = {
      planned: 'blue',
      in_progress: 'yellow',
      completed: 'green',
      cancelled: 'red'
    };
    return colors[status];
  };

  const getStatusLabel = (status: TreatmentStatus): string => {
    const labels: Record<TreatmentStatus, string> = {
      planned: 'Planlandı',
      in_progress: 'Devam Ediyor',
      completed: 'Tamamlandı',
      cancelled: 'İptal Edildi'
    };
    return labels[status];
  };

  const getStatusIcon = (status: TreatmentStatus): React.ReactNode => {
    const icons: Record<TreatmentStatus, React.ReactNode> = {
      planned: <IconCalendar size={14} />,
      in_progress: <IconClock size={14} />,
      completed: <IconCheck size={14} />,
      cancelled: <IconX size={14} />
    };
    return icons[status];
  };

  if (loading && treatments.length === 0) {
    return (
      <Center style={{ height: '100vh' }}>
        <Stack align="center">
          <Loader size="xl" variant="bars" />
          <Text size="lg" c="dimmed">Yükleniyor...</Text>
        </Stack>
      </Center>
    );
  }

  return (
    <Container size="xl" py="xl" style={{ width: '100%' }}>
      <Stack gap="lg" style={{ width: '100%' }}>
        {/* Header */}
        <Group justify="space-between">
          <div>
            <Group gap="xs">
              <IconDental size={32} stroke={1.5} />
              <Title order={1}>Tedavi Planlama</Title>
            </Group>
            <Text c="dimmed" size="sm" mt={5}>
              Hasta tedavilerini planlayın ve takip edin
            </Text>
          </div>
          <Group>
            <Button
              leftSection={<IconRefresh size={18} />}
              variant="light"
              onClick={fetchData}
              loading={loading}
            >
              Yenile
            </Button>
            <Button
              leftSection={<IconPlus size={18} />}
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
            >
              Yeni Tedavi Ekle
            </Button>
          </Group>
        </Group>

        {error && (
          <Alert icon={<IconAlertCircle size={16} />} color="red" onClose={() => setError(null)} withCloseButton>
            {error}
          </Alert>
        )}

        {/* Form Section */}
        {showForm && (
          <TreatmentPlanForm
            formData={formData}
            setFormData={setFormData}
            patients={patients}
            treatmentTypes={treatmentTypes}
            paymentMethods={paymentMethods}
            editMode={editMode}
            editingId={editingId}
            loading={loading}
            user={user}
            onClose={() => {
              setShowForm(false);
              resetForm();
            }}
            onSuccess={fetchData}
          />
        )}

        {/* Stats Cards */}
        {!showForm && (
          <Grid>
            <Grid.Col span={{ base: 12, xs: 6, md: 3 }}>
              <Card shadow="sm" padding="lg" radius="md" withBorder>
                <Group justify="space-between">
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Planlanan</Text>
                    <Text size="xl" fw={700} mt={5}>
                      {treatments.filter(t => t.status === 'planned').length}
                    </Text>
                  </div>
                  <IconCalendar size={40} stroke={1.5} style={{ opacity: 0.5 }} />
                </Group>
              </Card>
            </Grid.Col>

            <Grid.Col span={{ base: 12, xs: 6, md: 3 }}>
              <Card shadow="sm" padding="lg" radius="md" withBorder>
                <Group justify="space-between">
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Devam Eden</Text>
                    <Text size="xl" fw={700} mt={5}>
                      {treatments.filter(t => t.status === 'in_progress').length}
                    </Text>
                  </div>
                  <IconClock size={40} stroke={1.5} style={{ opacity: 0.5 }} />
                </Group>
              </Card>
            </Grid.Col>

            <Grid.Col span={{ base: 12, xs: 6, md: 3 }}>
              <Card shadow="sm" padding="lg" radius="md" withBorder>
                <Group justify="space-between">
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Tamamlanan</Text>
                    <Text size="xl" fw={700} mt={5}>
                      {treatments.filter(t => t.status === 'completed').length}
                    </Text>
                  </div>
                  <IconCheck size={40} stroke={1.5} style={{ opacity: 0.5 }} />
                </Group>
              </Card>
            </Grid.Col>

            <Grid.Col span={{ base: 12, xs: 6, md: 3 }}>
              <Card shadow="sm" padding="lg" radius="md" withBorder>
                <Group justify="space-between">
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Toplam Gelir</Text>
                    <Text size="xl" fw={700} mt={5}>
                      ₺{treatments
                        .filter(t => t.status === 'completed')
                        .reduce((sum, t) => sum + parseFloat(String(t.final_price || 0)), 0)
                        .toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                    </Text>
                  </div>
                  <IconCurrencyLira size={40} stroke={1.5} style={{ opacity: 0.5 }} />
                </Group>
              </Card>
            </Grid.Col>
          </Grid>
        )}

        {/* Filters */}
        {!showForm && (
          <Paper shadow="xs" p="md" withBorder>
            <Group justify="space-between">
              <Group>
                <Button
                  variant={filterStatus === 'all' ? 'filled' : 'light'}
                  onClick={() => setFilterStatus('all')}
                  size="sm"
                >
                  Tümü ({treatments.length})
                </Button>
                <Button
                  variant={filterStatus === 'planned' ? 'filled' : 'light'}
                  color="blue"
                  onClick={() => setFilterStatus('planned')}
                  size="sm"
                  leftSection={<IconCalendar size={16} />}
                >
                  Planlanan ({treatments.filter(t => t.status === 'planned').length})
                </Button>
                <Button
                  variant={filterStatus === 'in_progress' ? 'filled' : 'light'}
                  color="yellow"
                  onClick={() => setFilterStatus('in_progress')}
                  size="sm"
                  leftSection={<IconClock size={16} />}
                >
                  Devam Eden ({treatments.filter(t => t.status === 'in_progress').length})
                </Button>
                <Button
                  variant={filterStatus === 'completed' ? 'filled' : 'light'}
                  color="green"
                  onClick={() => setFilterStatus('completed')}
                  size="sm"
                  leftSection={<IconCheck size={16} />}
                >
                  Tamamlanan ({treatments.filter(t => t.status === 'completed').length})
                </Button>
              </Group>

              <TextInput
                placeholder="Hasta Adı, TCKN veya tedavi ile ara..."
                leftSection={<IconSearch size={16} />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.currentTarget.value)}
                style={{ width: 250 }}
              />
              <DatePickerInput
              type="range"
              value={filterDateRange}
              onChange={setFilterDateRange}
              leftSection={<IconCalendar size={16} />}
              clearable
              placeholder="Tarih aralığı seç"
              maw={250}
              styles={{
                input: { backgroundColor: "white" }
              }}
            />
            </Group>
          </Paper>
        )}

        {/* Treatments Table */}
        {!showForm && (
          <Paper shadow="sm" withBorder p="md" style={{ width: '100%', overflow: 'visible' }}>
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <Table striped highlightOnHover verticalSpacing="md" style={{ minWidth: '100%' }}>
                <Table.Tbody>
                {groupedTreatments.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={8}>
                      <Center py={60}>
                        <Stack align="center" gap="md">
                          <IconDental size={60} stroke={1} style={{ opacity: 0.3 }} />
                          <div style={{ textAlign: 'center' }}>
                            <Text size="lg" fw={500}>
                              {searchTerm ? 'Arama sonucu bulunamadı' : 'Henüz tedavi planı eklenmemiş'}
                            </Text>
                            <Text size="sm" c="dimmed" mt={5}>
                              {searchTerm ? 'Farklı bir arama terimi deneyin' : 'Yeni tedavi eklemek için yukarıdaki butonu kullanın'}
                            </Text>
                          </div>
                        </Stack>
                      </Center>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  groupedTreatments.map((patientTreatments, groupIndex) => {
                    const firstTreatment = patientTreatments[0];
                    const patientName = firstTreatment.patient_name || getPatientName(firstTreatment.patient_id);
                    const patientPhone = firstTreatment.patient_phone || getPatientPhone(firstTreatment.patient_id);
                    const totalPrice = patientTreatments.reduce((sum, t) => sum + parseFloat(String(t.final_price || 0)), 0);
                    const isExpanded = expandedPatients.has(firstTreatment.patient_id);
                    
                    return (
                      <React.Fragment key={`patient-${firstTreatment.patient_id}-${groupIndex}`}>
                        <Table.Tr 
                          style={{ 
                            backgroundColor: '#e3fafc',
                            cursor: 'pointer',
                            transition: 'background-color 0.2s'
                          }}
                          onClick={() => togglePatientExpand(firstTreatment.patient_id)}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e7f5ff'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#e3fafc'}
                        >
                          <Table.Td colSpan={8}>
                            <Group justify="space-between">
                              <Group gap="md">
                                {isExpanded ? (
                                  <IconChevronDown size={20} style={{ opacity: 0.6 }} />
                                ) : (
                                  <IconChevronRight size={20} style={{ opacity: 0.6 }} />
                                )}
                                <IconUser size={20} style={{ opacity: 0.7 }} />
                                <div>
                                  <Text fw={600} size="md">{patientName}</Text>
                                  <Text size="xs" c="dimmed">{patientTreatments.length} tedavi planı</Text>
                                </div>
                              </Group>
                              <Group gap="lg">
                                <div>
                                  <Text size="xs" c="dimmed">Toplam Tutar</Text>
                                  <Text fw={700} c="green" size="lg">
                                    ₺{totalPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                                  </Text>
                                </div>
                              </Group>
                            </Group>
                          </Table.Td>
                        </Table.Tr>
                        {isExpanded && (
                          <>
                            <Table.Tr style={{ backgroundColor: '#e7f5ff' }}>
                              <Table.Th style={{ paddingLeft: 50, fontWeight: 600 }}>Tedavi</Table.Th>
                              <Table.Th style={{ fontWeight: 600 }}>Tarih</Table.Th>
                              <Table.Th style={{ fontWeight: 600 }}>Diş</Table.Th>
                              <Table.Th style={{ fontWeight: 600 }}>Durum</Table.Th>
                              <Table.Th style={{ fontWeight: 600 }}>Fiyat</Table.Th>
                              <Table.Th style={{ fontWeight: 600 }}>İşlemler</Table.Th>
                            </Table.Tr>
                            {patientTreatments.map((treatment) => {
                              const treatmentName = treatment.treatment_name || getTreatmentName(treatment.treatment_type_id);
                              const teeth = parseToothNumbers(treatment.tooth_number);

                              return (
                                <Table.Tr key={treatment.id} style={{ backgroundColor: '#e3fafc' }}>
                                  <Table.Td style={{ paddingLeft: 50 }}>
                                    <Group gap="xs">
                                      <IconDental size={18} style={{ opacity: 0.5 }} />
                                      <Text fw={500}>{treatmentName}</Text>
                                    </Group>
                                  </Table.Td>
                                  <Table.Td>
                                    <Text size="sm">
                                      {new Date(treatment.treatment_date).toLocaleDateString('tr-TR')}
                                    </Text>
                                  </Table.Td>
                                  <Table.Td>
                                    {/* 🦷 Çoklu diş gösterimi */}
                                    {teeth.length === 0 ? (
                                      <Badge variant="light" color="gray">-</Badge>
                                    ) : teeth.length === 1 ? (
                                      <Badge variant="light" color="#0c8599">
                                        {teeth[0]}
                                      </Badge>
                                    ) : teeth.length <= 5 ? (
                                      <Group gap={4}>
                                        {teeth.map((tooth, idx) => (
                                          <Badge key={idx} variant="light" color="#0c8599" size="sm">
                                            {tooth}
                                          </Badge>
                                        ))}
                                      </Group>
                                    ) : (
                                      <Tooltip label={teeth.join(', ')}>
                                        <Badge variant="light" color="#0c8599">
                                          {teeth.length} diş
                                        </Badge>
                                      </Tooltip>
                                    )}
                                  </Table.Td>
                                  <Table.Td>
                                    <Badge
                                      variant="light"
                                      color={getStatusColor(treatment.status)}
                                      leftSection={getStatusIcon(treatment.status)}
                                    >
                                      {getStatusLabel(treatment.status)}
                                    </Badge>
                                  </Table.Td>
                                  <Table.Td>
                                    <div>
                                      {treatment.discount_percentage > 0 && (
                                        <Text size="xs" c="dimmed" td="line-through">
                                          ₺{parseFloat(String(treatment.original_price)).toLocaleString('tr-TR')}
                                        </Text>
                                      )}
                                      <Text fw={600} c="green">
                                        ₺{parseFloat(String(treatment.final_price)).toLocaleString('tr-TR')}
                                      </Text>
                                    </div>
                                  </Table.Td>
                                  <Table.Td>
                                    <Group gap={5}>
                                      <Tooltip label="Görüntüle">
                                        <ActionIcon
                                          variant="light"
                                          color="blue"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setViewModal({
                                              ...treatment,
                                              patient_name: patientName,
                                              patient_phone: patientPhone,
                                              treatment_name: treatmentName
                                            });
                                          }}
                                        >
                                          <IconEye size={18} />
                                        </ActionIcon>
                                      </Tooltip>
                                      <Tooltip label="Düzenle">
                                        <ActionIcon
                                          variant="light"
                                          color="yellow"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleEdit(treatment);
                                          }}
                                        >
                                          <IconEdit size={18} />
                                        </ActionIcon>
                                      </Tooltip>
                                      <Tooltip label="Sil">
                                        <ActionIcon
                                          variant="light"
                                          color="red"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setDeleteModal(treatment.id);
                                          }}
                                        >
                                          <IconTrash size={18} />
                                        </ActionIcon>
                                      </Tooltip>
                                    </Group>
                                  </Table.Td>
                                </Table.Tr>
                              );
                            })}
                          </>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </Table.Tbody>
            </Table>
            </div>
          </Paper>
        )}
      </Stack>

      {/* View Treatment Modal */}
      <Modal
        opened={viewModal !== null}
        onClose={() => setViewModal(null)}
        title="Tedavi Detayları"
        size="lg"
        centered
      >
        {viewModal && (
          <Stack gap="md">
            <Grid>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Hasta Adı</Text>
                <Text fw={500}>{viewModal.patient_name}</Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Telefon</Text>
                <Text fw={500}>{viewModal.patient_phone}</Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Tedavi</Text>
                <Text fw={500}>{viewModal.treatment_name}</Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Tarih</Text>
                <Text fw={500}>
                  {new Date(viewModal.treatment_date).toLocaleDateString('tr-TR')}
                </Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Diş Numarası</Text>
                {/* 🦷 Modal'da çoklu diş gösterimi */}
                {(() => {
                  const teeth = parseToothNumbers(viewModal.tooth_number);
                  if (teeth.length === 0) {
                    return <Badge variant="light" color="gray" size="lg">-</Badge>;
                  } else if (teeth.length === 1) {
                    return (
                      <Badge variant="light" color="#0c8599" size="lg">
                        {teeth[0]}
                      </Badge>
                    );
                  } else {
                    return (
                      <Group gap={5} mt={4}>
                        {teeth.map((tooth, idx) => (
                          <Badge key={idx} variant="light" color="#0c8599" size="sm">
                            {tooth}
                          </Badge>
                        ))}
                      </Group>
                    );
                  }
                })()}
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Durum</Text>
                <Badge
                  variant="light"
                  color={getStatusColor(viewModal.status)}
                  size="lg"
                  leftSection={getStatusIcon(viewModal.status)}
                >
                  {getStatusLabel(viewModal.status)}
                </Badge>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="sm" c="dimmed">Fiyat</Text>
                <div>
                  {viewModal.discount_percentage > 0 && (
                    <>
                      <Text size="xs" c="dimmed" td="line-through">
                        ₺{parseFloat(String(viewModal.original_price)).toLocaleString('tr-TR')}
                      </Text>
                      <Badge color="red" size="sm" variant="light">
                        %{viewModal.discount_percentage} İndirim
                      </Badge>
                    </>
                  )}
                  <Text fw={700} c="green" size="lg">
                    ₺{parseFloat(String(viewModal.final_price)).toLocaleString('tr-TR')}
                  </Text>
                </div>
              </Grid.Col>
              {viewModal.notes && (
                <Grid.Col span={12}>
                  <Text size="sm" c="dimmed">Notlar</Text>
                  <Paper p="sm" withBorder>
                    <Text size="sm">{viewModal.notes}</Text>
                  </Paper>
                </Grid.Col>
              )}
            </Grid>
            <Group justify="flex-end" mt="md">
              <Button variant="light" onClick={() => setViewModal(null)}>
                Kapat
              </Button>
              <Button
                leftSection={<IconEdit size={16} />}
                onClick={() => {
                  if (viewModal) {
                    handleEdit(viewModal);
                    setViewModal(null);
                  }
                }}
              >
                Düzenle
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal
        opened={deleteModal !== null}
        onClose={() => setDeleteModal(null)}
        title="Tedavi Sil"
        centered
      >
        <Stack>
          <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light">
            Bu tedaviyi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
          </Alert>
          <Group justify="flex-end" mt="md">
            <Button variant="light" onClick={() => setDeleteModal(null)}>
              İptal
            </Button>
            <Button
              color="red"
              onClick={() => deleteModal && handleDelete(deleteModal)}
              leftSection={<IconTrash size={18} />}
              loading={loading}
            >
              Sil
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
};

export default TreatmentPlan;