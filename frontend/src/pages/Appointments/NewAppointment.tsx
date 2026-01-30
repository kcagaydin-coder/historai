import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Textarea,
  Button,
  Group,
  Box,
  Title,
  Select,
  Container,
  SimpleGrid,
  Paper,
  Text,
  Stack,
  SegmentedControl,
  Badge,
  Avatar,
  Grid,
  TextInput,
  NumberInput
} from '@mantine/core';
import { DatePickerInput, TimeInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { 
  IconCalendarPlus, 
  IconClock, 
  IconCheck, 
  IconUser, 
  IconUsersGroup, 
  IconStethoscope,
  IconNotes, 
  IconDeviceMobile
} from '@tabler/icons-react';
import { createAppointment } from '../../services/appointmentService';
import { patientService, PatientOption } from '../../services/patientService';
import { authService} from '../../services/authService';
import { treatmentTypeService} from '../../services/appointmentService';
import { useSearchParams } from 'react-router-dom';


const NewAppointment = () => {
  const navigate = useNavigate();

  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [doctors, setDoctors] = useState<{ value: string; label: string; specialty?: string; phone?: string; email?: string }[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [treatmentTypes, setTreatmentTypes] = useState<{ value: string; label: string; description?: string }[]>([]);
  const [loadingTreatmentTypes, setLoadingTreatmentTypes] = useState(false);
  const [searchParams] = useSearchParams();


  const form = useForm({
    initialValues: {
      patientId: '',
      doctorId: '',
      appointmentDate: null as Date | null,
      appointmentTime: '',
      duration: '30',
      treatmentType: '',
      status: 'scheduled',
      notes: '',
      sendReminder: true,
      patientCondition: 'easy',
      toothNumber: '',
      toothCount: 0,
    },
    validate: {
      patientId: (value: string) => (value ? null : 'Hasta seçimi zorunludur'),
      doctorId: (value: string) => (value ? null : 'Doktor seçimi zorunludur'),
      appointmentDate: (value: Date | null) => (value ? null : 'Randevu tarihi seçmelisiniz'),
      appointmentTime: (value: string) => (value ? null : 'Randevu saati seçmelisiniz'),
      treatmentType: (value: string) => (value ? null : 'Tedavi türü seçmelisiniz'),
      patientCondition: (value: string) => (value ? null : 'Hasta durumu seçilmelidir'),
    },
  });

  useEffect(() => {
    const fetchPatients = async () => {
      setLoadingPatients(true);
      try {
        const res = await patientService.getAllPatients();
        const data: PatientOption[] = res.map(p => ({
          ...p,
          value: p.id.toString(),
          label: `${p.first_name} ${p.last_name}`,
          search: `${p.first_name} ${p.last_name} ${p.identity_number ?? ''}`
        }));
        setPatients(data);
      } catch (error) {
        console.error(error);
      }finally {
        setLoadingPatients(false);
      }
    };
    
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await authService.getAllDoctors();
        const data = res.data.map((d: any) => ({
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
    
    const fetchTreatmentTypes = async () => {
      setLoadingTreatmentTypes(true);
      try {
        const res = await treatmentTypeService.getAll();
        const data = res.map((t: any) => ({
          value: t.name,
          label: t.name,
          description: t.description,
        }));
        setTreatmentTypes(data);
      } catch (error) {
        console.error('Tedavi türleri çekme hatası:', error);
      } finally {
        setLoadingTreatmentTypes(false);
      }
    };
  
    fetchTreatmentTypes();
    fetchDoctors();
    fetchPatients();
  }, []);

  useEffect(() => {
    const start = searchParams.get('start');
    const end = searchParams.get('end');
  
    if (start) {
      const startDate = new Date(start);
      form.setFieldValue('appointmentDate', startDate);
  
      const hour = String(startDate.getHours()).padStart(2, '0');
      const minute = String(startDate.getMinutes()).padStart(2, '0');
      form.setFieldValue('appointmentTime', `${hour}:${minute}`);
    }
  
    if (end) {
      const endDate = new Date(end);
      const duration = (endDate.getTime() - new Date(start!).getTime()) / 60000;
      form.setFieldValue('duration', duration.toString());
    }
  }, [searchParams]);
  
  const handleSubmit = async (values: typeof form.values) => {
    if (!form.isValid()) {
      form.validate();
      return;
    }
    try {
      // Tarih ve saati birleştir
      const [hours, minutes] = values.appointmentTime.split(':');
      const appointmentDateTime = new Date(values.appointmentDate!);
      appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      
      const appointmentData = {
        patient_id: parseInt(values.patientId),
        doctor_id: parseInt(values.doctorId),
        appointment_type: values.treatmentType,
        appointment_date: appointmentDateTime.toISOString(),
        duration: parseInt(values.duration),
        notes: values.notes || '',
        status: values.status,
        patient_condition: values.patientCondition,
        tooth_number: values.toothNumber,
        tooth_count: values.toothCount,
      };
  
      await createAppointment(appointmentData);
  
      notifications.show({
        title: 'Başarılı',
        message: 'Randevu başarıyla oluşturuldu',
        color: 'green',
        icon: <IconCheck size={16} />,
      });
  
      navigate('/appointments');
  
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Randevu oluşturulamadı',
        color: 'red',
      });
    }
  };

  const getDoctorAvailability = (doctorId: string, date: Date | null) => {
    return true;
  };

  return (
    <Container size="xl" px="xs">
      <Paper p="lg" radius="md" withBorder>
        <Title order={2} mb="md">Yeni Randevu Oluştur</Title>
        
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="lg">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <Box>
              <Select
                label="Hasta Seçin"
                placeholder={loadingPatients ? 'Yükleniyor...' : 'Hasta ismi veya TCKN arayın'}
                searchable
                nothingFoundMessage="Hasta bulunamadı"
                withAsterisk
                leftSection={<IconUser size={16} />}
                disabled={loadingPatients}
                {...form.getInputProps('patientId')}
                data={patients.map(p => ({
                  value: p.id.toString(),
                  label: `${p.first_name} ${p.last_name}`,
                  search: `${p.first_name} ${p.last_name} ${p.identity_number}`,
                }))}
                filter={(
                  { options, search }
                ) => options.filter((item: any) => item.search.toLowerCase().includes(search.toLowerCase()))}
              />
                {form.values.patientId && (
                  <Paper p="xs" mt="xs" withBorder>
                    <Group gap="sm">
                      <Avatar color="dental" radius="xl">
                        {patients.find(p => p.value === form.values.patientId)?.label.charAt(0)}
                      </Avatar>
                      <div>
                        <Text size="sm" fw={500}>{patients.find(p => p.value === form.values.patientId)?.label}</Text>
                        <Stack gap={2}>
                          <Text size="xs" c="dimmed">
                            TC: {patients.find(p => p.value === form.values.patientId)?.identity_number}
                          </Text>
                          <Group gap={4}>
                            <IconDeviceMobile size={14} />
                            <Text size="xs">{patients.find(p => p.value === form.values.patientId)?.phone_number}</Text>
                          </Group>
                        </Stack>
                      </div>
                    </Group>
                  </Paper>
                )}
              </Box>
              
              <Select
                label="Doktor Seçin"
                placeholder={loadingDoctors ? 'Yükleniyor...' : 'Doktor seçin'}
                data={doctors}
                withAsterisk
                leftSection={<IconStethoscope size={16} />}
                {...form.getInputProps('doctorId')}
                disabled={loadingDoctors}
              />
            </SimpleGrid>
            
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <DatePickerInput
                label="Randevu Tarihi"
                placeholder="Tarih seçin"
                withAsterisk
                minDate={new Date()}
                leftSection={<IconCalendarPlus size={16} />}
                {...form.getInputProps('appointmentDate')}
              />
              
              <TimeInput
                label="Randevu Saati"
                placeholder="Saat seçin"
                withAsterisk
                leftSection={<IconClock size={16} />}
                {...form.getInputProps('appointmentTime')}
              />
            </SimpleGrid>
            
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <Select
                label="Randevu Süresi"
                placeholder="Süre seçin"
                data={[
                  { value: '15', label: '15 dakika' },
                  { value: '30', label: '30 dakika' },
                  { value: '45', label: '45 dakika' },
                  { value: '60', label: '1 saat' },
                  { value: '90', label: '1.5 saat' },
                  { value: '120', label: '2 saat' },
                ]}
                defaultValue="30"
                {...form.getInputProps('duration')}
              />
              
              <Select
                label="Tedavi Türü"
                placeholder={loadingTreatmentTypes ? 'Yükleniyor...' : 'Tedavi türü seçin'}
                data={treatmentTypes}
                withAsterisk
                disabled={loadingTreatmentTypes}
                {...form.getInputProps('treatmentType')}
              />
            </SimpleGrid>

            <Grid>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput
                  label="Tedavi Edilecek Diş(ler)"
                  placeholder="Örnek: 11, 12, 21"
                  {...form.getInputProps('toothNumber')}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <NumberInput
                  label="Diş Sayısı"
                  placeholder="1"
                  min={1}
                  {...form.getInputProps('toothCount')}
                />
              </Grid.Col>
            </Grid>
            
            <Box>
              <Text fw={500} size="sm" mb="xs">Randevu Durumu</Text>
              <SegmentedControl
                fullWidth
                color="dental"
                data={[
                  { value: 'scheduled', label: 'Planlandı' },
                  { value: 'confirmed', label: 'Onaylandı' },
                  { value: 'waiting', label: 'Beklemede' },
                ]}
                {...form.getInputProps('status')}
              />
            </Box>

            <Box>
              <Text fw={500} size="sm" mb="xs">Hasta Durumu</Text>
              <SegmentedControl
                fullWidth
                color="dental"
                data={[
                  { value: 'easy', label: 'Kolay' },
                  { value: 'medium', label: 'Orta' },
                  { value: 'hard', label: 'Zor' },
                ]}
                {...form.getInputProps('patientCondition')}
              />
            </Box>

            <Textarea
              label="Notlar"
              placeholder="Randevu ile ilgili notlar (isteğe bağlı)"
              minRows={4}
              leftSection={<IconNotes size={16} />}
              {...form.getInputProps('notes')}
            />
            
            {form.values.doctorId && form.values.appointmentDate && (
              <Paper p="sm" withBorder>
                <Group gap="sm" wrap="nowrap">
                  <IconUsersGroup size={20} color="var(--mantine-color-dental-6)" />
                  <div>
                    <Text size="sm" fw={500}>
                      {doctors.find(d => d.value === form.values.doctorId)?.label}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {form.values.appointmentDate.toLocaleDateString('tr-TR')} tarihinde {' '}
                      {getDoctorAvailability(form.values.doctorId, form.values.appointmentDate) 
                        ? <Badge color="green">müsait</Badge> 
                        : <Badge color="red">müsait değil</Badge>}
                    </Text>
                  </div>
                </Group>
              </Paper>
            )}
            
            <Grid mt="md">
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/appointments')}
                  fullWidth
                >
                  İptal
                </Button>
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Button 
                  type="submit" 
                  color="dental"
                  leftSection={<IconCalendarPlus size={16} />}
                  fullWidth
                >
                  Randevu Oluştur
                </Button>
              </Grid.Col>
            </Grid>
          </Stack>
        </form>
      </Paper>
    </Container>
  );
};

export default NewAppointment;