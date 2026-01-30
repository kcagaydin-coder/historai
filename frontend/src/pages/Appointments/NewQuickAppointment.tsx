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
  Badge,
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
  IconStethoscope,
  IconNotes,
  IconBolt,
  IconUser
} from '@tabler/icons-react';
import { createQuickAppointment } from '../../services/appointmentService';
import { authService } from '../../services/authService';
import { treatmentTypeService } from '../../services/appointmentService';
import { useSearchParams } from 'react-router-dom';

const QuickAppointment = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<{ value: string; label: string }[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [treatmentTypes, setTreatmentTypes] = useState<{ value: string; label: string }[]>([]);
  const [loadingTreatmentTypes, setLoadingTreatmentTypes] = useState(false);
  const [searchParams] = useSearchParams();

  const form = useForm({
    initialValues: {
      firstName: '',
      lastName: '',
      identityNumber: '',
      phoneNumber: '',
      doctorId: '',
      appointmentDate: null as Date | null,
      appointmentTime: '',
      treatmentType: '',
    },
    validate: {
      firstName: (value: string) => {
        if (!value) return 'Ad zorunludur';
        if (value.trim().length < 2) return 'Ad en az 2 karakter olmalıdır';
        return null;
      },
      lastName: (value: string) => {
        if (!value) return 'Soyad zorunludur';
        if (value.trim().length < 2) return 'Soyad en az 2 karakter olmalıdır';
        return null;
      },
      identityNumber: (value: string) => {
        if (!value) return 'TC Kimlik No zorunludur';
        if (!/^[0-9]{11}$/.test(value)) {
          return 'TC Kimlik No 11 haneli olmalıdır';
        }
        return null;
      },
      phoneNumber: (value: string) => {
        if (!value) return 'Telefon numarası zorunludur';
        const phoneRegex = /^[0-9]{10}$/;
        if (!phoneRegex.test(value.replace(/\s/g, ''))) {
          return 'Geçerli bir telefon numarası giriniz (10 hane)';
        }
        return null;
      },
      doctorId: (value: string) => (value ? null : 'Doktor seçimi zorunludur'),
      appointmentDate: (value: Date | null) => (value ? null : 'Randevu tarihi seçmelisiniz'),
      appointmentTime: (value: string) => (value ? null : 'Randevu saati seçmelisiniz'),
      treatmentType: (value: string) => (value ? null : 'Tedavi türü seçmelisiniz'),
    },
  });

  useEffect(() => {
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await authService.getAllDoctors();
        const data = res.data.map((d: any) => ({
          value: d.id.toString(),
          label: `Dr. ${d.first_name} ${d.last_name}`,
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
      const [hours, minutes] = values.appointmentTime.split(':');
      const appointmentDateTime = new Date(values.appointmentDate!);
      appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      
      const quickAppointmentData = {
        first_name: values.firstName.trim(),
        last_name: values.lastName.trim(),
        identity_number: values.identityNumber,
        phone_number: values.phoneNumber.replace(/\s/g, ''),
        doctor_id: parseInt(values.doctorId),
        appointment_type: values.treatmentType,
        appointment_date: appointmentDateTime.toISOString(),
      };
  
      await createQuickAppointment(quickAppointmentData);
  
      notifications.show({
        title: 'Başarılı',
        message: 'Hızlı randevu ve hasta kaydı başarıyla oluşturuldu',
        color: 'green',
        icon: <IconCheck size={16} />,
      });
  
      navigate('/appointments');
  
    } catch (error: any) {
      console.error('Hızlı randevu hatası:', error);
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Randevu oluşturulamadı',
        color: 'red',
      });
    }
  };

  return (
    <Container size="lg" px="xs">
      <Paper p="lg" radius="md" withBorder>
        <Group justify="space-between" mb="md">
          <Group gap="xs">
            <IconBolt size={28} color="var(--mantine-color-orange-6)" />
            <Title order={2}>Hızlı Randevu Oluştur</Title>
          </Group>
          <Badge color="orange" size="lg" variant="light">
            Kayıtsız Hasta
          </Badge>
        </Group>

        <Text size="sm" c="dimmed" mb="lg">
          Sistemde kayıtlı olmayan hastalar için hızlı randevu oluşturun. Hasta bilgileri manuel girilecektir.
        </Text>
        
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="lg">
            {/* Hasta Bilgileri */}
            <Paper p="md" withBorder>
              <Text fw={600} size="sm" mb="md" c="dental">
                Hasta Bilgileri
              </Text>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  label="Ad"
                  placeholder="Örn: Ahmet"
                  withAsterisk
                  leftSection={<IconUser size={16} />}
                  {...form.getInputProps('firstName')}
                />
                
                <TextInput
                  label="Soyad"
                  placeholder="Örn: Yılmaz"
                  withAsterisk
                  {...form.getInputProps('lastName')}
                />

                <TextInput
                  label="TC Kimlik No"
                  placeholder="12345678901"
                  withAsterisk
                  maxLength={11}
                  {...form.getInputProps('identityNumber')}
                />
                
                <TextInput
                  label="Telefon Numarası"
                  placeholder="5XXXXXXXXX"
                  withAsterisk
                  maxLength={10}
                  {...form.getInputProps('phoneNumber')}
                />
              </SimpleGrid>
            </Paper>

            {/* Randevu Detayları */}
            <Paper p="md" withBorder>
              <Text fw={600} size="sm" mb="md" c="dental">
                Randevu Detayları
              </Text>
              
              <Stack gap="md">
                <Select
                  label="Doktor Seçin"
                  placeholder={loadingDoctors ? 'Yükleniyor...' : 'Doktor seçin'}
                  data={doctors}
                  withAsterisk
                  leftSection={<IconStethoscope size={16} />}
                  {...form.getInputProps('doctorId')}
                  disabled={loadingDoctors}
                />

                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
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
                  
                  <Select
                    label="Tedavi Türü"
                    placeholder={loadingTreatmentTypes ? 'Yükleniyor...' : 'Tedavi türü seçin'}
                    data={treatmentTypes}
                    withAsterisk
                    disabled={loadingTreatmentTypes}
                    {...form.getInputProps('treatmentType')}
                  />
                </SimpleGrid>
              </Stack>
            </Paper>

            {/* Bilgilendirme */}
            <Paper p="sm" withBorder bg="orange.0">
              <Text size="sm" c="orange.9">
                <strong>Not:</strong> Bu form ile hasta kaydı ve randevu tek seferde oluşturulacaktır. 
                Hasta sisteme kaydedilecek ve randevu atanacaktır.
              </Text>
            </Paper>
            
            {/* Butonlar */}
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
                  color="orange"
                  leftSection={<IconBolt size={16} />}
                  fullWidth
                >
                  Hızlı Randevu Oluştur
                </Button>
              </Grid.Col>
            </Grid>
          </Stack>
        </form>
      </Paper>
    </Container>
  );
};

export default QuickAppointment;