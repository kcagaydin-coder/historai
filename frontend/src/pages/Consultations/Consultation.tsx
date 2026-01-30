import React, { useState, useEffect } from 'react';
import { 
  Container, Paper, Title, Button, Group, Stack, Text, Badge, 
  Select, Modal, Card, Grid, ActionIcon, TextInput, Alert, LoadingOverlay
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { 
  IconPlus, IconEdit, IconTrash, IconEye, IconSearch,
  IconUser, IconClock, IconCheck, IconX, IconSend
} from '@tabler/icons-react';
import { authService } from '../../services/authService';
import { patientService } from '../../services/patientService';
import { 
  consultationService, 
  ConsultationRequest,
  ExternalDoctor, Doctor, Patient
} from '../../services/consultationService';
import ConsultationModals from './ConsultationModals';


export default function ConsultationList() {
  // State Management
  const [consultations, setConsultations] = useState<ConsultationRequest[]>([]);
  const [modalType, setModalType] = useState<'create' | 'view' | 'edit' | 'delete' | 'response' | null>(null);
  const [selectedConsultation, setSelectedConsultation] = useState<ConsultationRequest | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date-desc');

  // Data states
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [externalDoctors, setExternalDoctors] = useState<ExternalDoctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [loadingConsultations, setLoadingConsultations] = useState(false);
  const [currentDentist, setCurrentDentist] = useState('Dr. Kullanıcı');

  // Fetch current user
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const user = await authService.getCurrentUser();
        if (user) {
          setCurrentDentist(`Dr. ${user.first_name} ${user.last_name}`);
        }
      } catch (error) {
        console.error('Current user fetch error:', error);
      }
    };
    fetchCurrentUser();
  }, []);

  // Fetch consultations
  const fetchConsultations = async () => {
    setLoadingConsultations(true);
    try {
      const response = await consultationService.getMyConsultations();
      const allConsultations = [
        ...response.sent.map(c => ({ ...c, direction: 'sent' as const })),
        ...response.received.map(c => ({ ...c, direction: 'received' as const }))
      ];
      allConsultations.sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setConsultations(allConsultations);
    } catch (error) {
      console.error('Fetch consultations error:', error);
      notifications.show({
        title: 'Hata',
        message: 'Konsültasyonlar yüklenirken hata oluştu',
        color: 'red',
        icon: <IconX size={16} />
      });
    } finally {
      setLoadingConsultations(false);
    }
  };

  // Fetch doctors
  useEffect(() => {
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const response = await authService.getAllDoctors();
        const mappedDoctors: Doctor[] = response.data?.map((d: any) => ({
          id: d.id,
          first_name: d.first_name,
          last_name: d.last_name,
          specialty: d.role || 'Genel Diş Hekimi',
          role: d.role || 'doctor',
          type: 'internal' as const
        }));
        setDoctors(mappedDoctors);
      } catch (error) {
        console.error('Doctors fetch error:', error);
      } finally {
        setLoadingDoctors(false);
      }
    };
    fetchDoctors();
  }, []);

  // Fetch external doctors
  useEffect(() => {
    const fetchExternalDoctors = async () => {
      try {
        const response = await consultationService.getAllExternalDoctors();
        setExternalDoctors(response);
      } catch (error) {
        console.error('External doctors fetch error:', error);
      }
    };
    fetchExternalDoctors();
  }, []);

  // Fetch patients
  useEffect(() => {
    const fetchPatients = async () => {
      setLoadingPatients(true);
      try {
        const response = await patientService.getAllPatients();
        const normalizedPatients: Patient[] = response.map(p => ({
          ...p,
          identity_number: p.identity_number ?? ''
        }));
        setPatients(normalizedPatients);
      } catch (error) {
        console.error('Patients fetch error:', error);
      } finally {
        setLoadingPatients(false);
      }
    };
    fetchPatients();
  }, []);

  useEffect(() => {
    fetchConsultations();
  }, []);

  // Action handlers
  const handleCancel = async (consultation: ConsultationRequest) => {
    try {
      await consultationService.updateConsultation(consultation.id, { status: 'cancelled' });
      await fetchConsultations();
      notifications.show({
        title: 'Başarılı',
        message: 'Konsültasyon iptal edildi',
        color: 'green',
        icon: <IconCheck size={16} />
      });
    } catch (error) {
      console.error('Cancel error:', error);
      notifications.show({
        title: 'Hata',
        message: 'Konsültasyon iptal edilirken hata oluştu',
        color: 'red',
        icon: <IconX size={16} />
      });
    }
  };

  const handleComplete = async (consultation: ConsultationRequest) => {
    try {
      await consultationService.updateConsultation(consultation.id, { status: 'completed' });
      await fetchConsultations();
      notifications.show({
        title: 'Başarılı',
        message: 'Konsültasyon tamamlandı',
        color: 'green',
        icon: <IconCheck size={16} />
      });
    } catch (error) {
      console.error('Complete error:', error);
      notifications.show({
        title: 'Hata',
        message: 'Konsültasyon tamamlanırken hata oluştu',
        color: 'red',
        icon: <IconX size={16} />
      });
    }
  };

  // Badge helpers
  const getStatusBadge = (status: ConsultationRequest['status']) => {
    const config: Record<ConsultationRequest['status'], { color: string; label: string }> = {
      pending: { color: 'blue', label: 'Bekliyor' },
      responded: { color: 'green', label: 'Yanıtlandı' },
      cancelled: { color: 'red', label: 'İptal' },
      completed: { color: 'teal', label: 'Tamamlandı' }
    };
    return <Badge color={config[status].color}>{config[status].label}</Badge>;
  };

  const getDirectionBadge = (direction: 'sent' | 'received') => {
    return direction === 'sent' ? (
      <Badge color="indigo" variant="light">Gönderilen</Badge>
    ) : (
      <Badge color="orange" variant="light">Alınan</Badge>
    );
  };

  const getPriorityBadge = (priority: ConsultationRequest['priority']) => {
    const config = {
      urgent: { color: 'red', label: 'Acil' },
      high: { color: 'orange', label: 'Yüksek' },
      normal: { color: 'blue', label: 'Normal' },
      low: { color: 'gray', label: 'Düşük' }
    };
    return <Badge color={config[priority].color} size="sm">{config[priority].label}</Badge>;
  };

  // Filtering and sorting
  const filteredConsultations = consultations
    .filter(c => {
      const searchLower = searchTerm.toLowerCase();
      const patientName = `${c.patient_first_name} ${c.patient_last_name}`.toLowerCase();
      const toDoctor = `${c.to_doctor_first_name} ${c.to_doctor_last_name}`.toLowerCase();
      const fromDoctor = `${c.from_doctor_first_name} ${c.from_doctor_last_name}`.toLowerCase();
      
      const matchesSearch = patientName.includes(searchLower) ||
             toDoctor.includes(searchLower) ||
             fromDoctor.includes(searchLower) ||
             c.template_name.toLowerCase().includes(searchLower);
      
      const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
      const matchesType = filterType === 'all' || c.consultation_type === filterType;
      
      return matchesSearch && matchesStatus && matchesType;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'date-desc':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'date-asc':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'patient':
          return `${a.patient_first_name} ${a.patient_last_name}`.localeCompare(
            `${b.patient_first_name} ${b.patient_last_name}`
          );
        case 'priority':
          const priorityOrder = { urgent: 0, high: 1, normal: 2, low: 3 };
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        default:
          return 0;
      }
    });

  // Statistics
  const totalConsultations = consultations.length;
  const pendingConsultations = consultations.filter(c => c.status === 'pending').length;
  const sentConsultations = consultations.filter(c => 'direction' in c && c.direction === 'sent').length;
  const receivedConsultations = consultations.filter(c => 'direction' in c && c.direction === 'received').length;

  return (
    <Container size="xl" py="xl">
      <LoadingOverlay visible={loadingConsultations} />
      
      <Stack gap="lg">
        {/* Header */}
        <Group justify="space-between">
          <Title order={2}>Konsültasyon Yönetimi</Title>
          <Button 
            leftSection={<IconPlus size={16} />} 
            onClick={() => setModalType('create')}
          >
            Yeni Konsültasyon
          </Button>
        </Group>

        {/* Statistics */}
        <Grid>
          <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
            <Card withBorder>
              <Text size="sm" c="dimmed">Toplam Konsültasyon</Text>
              <Text size="xl" fw={700}>{totalConsultations}</Text>
            </Card>
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
            <Card withBorder>
              <Text size="sm" c="dimmed">Bekleyen</Text>
              <Text size="xl" fw={700} c="blue">{pendingConsultations}</Text>
            </Card>
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
            <Card withBorder>
              <Text size="sm" c="dimmed">Gönderilen</Text>
              <Text size="xl" fw={700} c="indigo">{sentConsultations}</Text>
            </Card>
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
            <Card withBorder>
              <Text size="sm" c="dimmed">Alınan</Text>
              <Text size="xl" fw={700} c="orange">{receivedConsultations}</Text>
            </Card>
          </Grid.Col>
        </Grid>

        {/* Filters */}
        <Grid>
          <Grid.Col span={{ base: 12, md: 6 }}>
            <TextInput
              placeholder="Hasta, doktor veya şablon ara..."
              leftSection={<IconSearch size={16} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 6, md: 2 }}>
            <Select
              placeholder="Durum"
              data={[
                { value: 'all', label: 'Tümü' },
                { value: 'pending', label: 'Bekliyor' },
                { value: 'responded', label: 'Yanıtlandı' },
                { value: 'completed', label: 'Tamamlandı' },
                { value: 'cancelled', label: 'İptal' }
              ]}
              value={filterStatus}
              onChange={(val) => setFilterStatus(val || 'all')}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 6, md: 2 }}>
            <Select
              placeholder="Tip"
              data={[
                { value: 'all', label: 'Tümü' },
                { value: 'internal', label: 'İç' },
                { value: 'external', label: 'Dış' }
              ]}
              value={filterType}
              onChange={(val) => setFilterType(val || 'all')}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 2 }}>
            <Select
              placeholder="Sırala"
              data={[
                { value: 'date-desc', label: 'En Yeni' },
                { value: 'date-asc', label: 'En Eski' },
                { value: 'patient', label: 'Hasta Adı' },
                { value: 'priority', label: 'Öncelik' }
              ]}
              value={sortBy}
              onChange={(val) => setSortBy(val || 'date-desc')}
            />
          </Grid.Col>
        </Grid>

        {/* Consultations List */}
        <Paper withBorder>
          <Stack gap="xs" p="md">
            {filteredConsultations.length === 0 ? (
              <Alert color="gray">
                {loadingConsultations 
                  ? 'Konsültasyonlar yükleniyor...' 
                  : 'Henüz konsültasyon bulunmuyor.'}
              </Alert>
            ) : (
              filteredConsultations.map(consultation => (
                <Card key={consultation.id} withBorder padding="md">
                  <Group justify="space-between" wrap="nowrap">
                    <Stack gap={4} style={{ flex: 1 }}>
                      <Group gap="xs">
                        <IconUser size={16} />
                        <Text fw={600}>
                          {consultation.patient_first_name} {consultation.patient_last_name}
                        </Text>
                        {'direction' in consultation && getDirectionBadge(consultation.direction)}
                        <Badge size="sm" variant="light" color="cyan">{consultation.template_name}</Badge>
                        {getPriorityBadge(consultation.priority)}
                      </Group>
                      <Text size="sm" c="dimmed">
                        Dr. {consultation.from_doctor_first_name} {consultation.from_doctor_last_name} → 
                        Dr. {consultation.to_doctor_first_name} {consultation.to_doctor_last_name}
                      </Text>
                      <Group gap="xs">
                        <IconClock size={14} />
                        <Text size="xs" c="dimmed">
                          {new Date(consultation.created_at).toLocaleString('tr-TR')}
                        </Text>
                        {getStatusBadge(consultation.status)}
                      </Group>
                    </Stack>
                    <Group gap="xs">
                      <ActionIcon variant="light" color="blue" onClick={() => {
                        setSelectedConsultation(consultation);
                        setModalType('view');
                      }} title="Detay">
                        <IconEye size={16} />
                      </ActionIcon>
                      {'direction' in consultation && 
                       consultation.direction === 'received' && 
                       consultation.status === 'pending' && (
                        <ActionIcon variant="light" color="green" onClick={() => {
                          setSelectedConsultation(consultation);
                          setModalType('response');
                        }} title="Yanıtla">
                          <IconSend size={16} />
                        </ActionIcon>
                      )}
                      {'direction' in consultation && 
                       consultation.direction === 'sent' && 
                       consultation.status === 'pending' && (
                        <>
                          <ActionIcon variant="light" color="orange" onClick={() => {
                            setSelectedConsultation(consultation);
                            setModalType('edit');
                          }} title="Düzenle">
                            <IconEdit size={16} />
                          </ActionIcon>
                          <ActionIcon variant="light" color="red" onClick={() => {
                            setSelectedConsultation(consultation);
                            setModalType('delete');
                          }} title="Sil">
                            <IconTrash size={16} />
                          </ActionIcon>
                        </>
                      )}
                      {consultation.status === 'responded' && (
                        <ActionIcon variant="light" color="teal" 
                          onClick={() => handleComplete(consultation)} title="Tamamla">
                          <IconCheck size={16} />
                        </ActionIcon>
                      )}
                      {consultation.status === 'pending' && (
                        <ActionIcon variant="light" color="gray" 
                          onClick={() => handleCancel(consultation)} title="İptal Et">
                          <IconX size={16} />
                        </ActionIcon>
                      )}
                    </Group>
                  </Group>
                </Card>
              ))
            )}
          </Stack>
        </Paper>
      </Stack>

      {/* Modals Component */}
      <ConsultationModals
        modalType={modalType}
        setModalType={setModalType}
        selectedConsultation={selectedConsultation}
        doctors={doctors}
        externalDoctors={externalDoctors}
        patients={patients}
        loadingDoctors={loadingDoctors}
        loadingPatients={loadingPatients}
        currentDentist={currentDentist}
        onRefresh={fetchConsultations}
        getStatusBadge={getStatusBadge}
        getPriorityBadge={getPriorityBadge}
      />
    </Container>
  );
}