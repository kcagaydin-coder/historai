import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Paper,
  Title,
  TextInput,
  Button,
  Group,
  Select,
  Loader,
  Text,
  Divider,
  NumberInput
} from '@mantine/core';
import { DateInput, TimeInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import {
  IconArrowLeft,
  IconDeviceFloppy,
  IconCheck,
  IconX,
  IconStethoscope
} from '@tabler/icons-react';
import {
  Appointment,
  getAppointmentById,
  updateAppointment,
  treatmentTypeService
} from '../../services/appointmentService';
import { authService} from '../../services/authService';

interface AppointmentFormData {
  patient_full_name: string;
  doctorId:string;
  appointment_type: string;
  appointment_date: Date | null;
  appointment_time: string;
  toothNumber: string;
  toothCount: number;
  duration: number;
  status:
    | 'scheduled'
    | 'confirmed'
    | 'waiting'
    | 'completed'
    | 'cancelled'
    | 'no-show';
  notes: string;
  patient_condition: 'easy' | 'medium' | 'hard';
}

const EditAppointment = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [treatmentTypes, setTreatmentTypes] = useState<{ value: string; label: string; description?: string }[]>([]);
  const [doctors, setDoctors] = useState<{ value: string; label: string; specialty?: string; phone?: string; email?: string }[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);


  const form = useForm<AppointmentFormData>({
    initialValues: {
      patient_full_name: '',
      doctorId: '',
      appointment_type: '',
      appointment_date: null,
      appointment_time: '09:00',
      duration: 30,
      status: 'scheduled',
      notes: '',
      patient_condition: 'easy',
      toothNumber: '',
      toothCount: 0,
    },
  });

  useEffect(() => {
    if (id) {
      fetchAppointment();
      fetchTreatmentTypes();
      fetchDoctors();
    }
  }, [id]);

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
    try {
      const res = await treatmentTypeService.getAll();
      const data = res.map((t: any) => ({
        value: t.name,
        label: t.name,
        description: t.description,
      }));
      setTreatmentTypes(data);
    } catch (err) {
      console.error('Tedavi tipleri alınamadı', err);
    }
  };
  
  const fetchAppointment = async () => {
    if (!id) return;
    try {
      setFetchLoading(true);
      const data = await getAppointmentById(parseInt(id));
      setAppointment(data);
    
      let dateObj = null;
      let timeString = '09:00';
      
      if (data.appointment_date) {
        const date = new Date(data.appointment_date);
        dateObj = date;
        
        const hour = String(date.getHours()).padStart(2, '0');
        const minute = String(date.getMinutes()).padStart(2, '0');
        timeString = `${hour}:${minute}`;
      }
  
      form.setValues({
        patient_full_name: `${data.patient_first_name || ''} ${data.patient_last_name || ''}`.trim(),
        doctorId: data.doctor_id.toString(),
        appointment_type: data.appointment_type || '',
        appointment_date: dateObj,
        appointment_time: timeString,
        toothCount: data.tooth_count || 0,
        toothNumber: data.tooth_number || '',
        duration: data.duration || 30,
        status: (data.status as AppointmentFormData['status']) || 'scheduled',
        notes: data.notes || '',
        patient_condition: (data.patient_condition as 'easy' | 'medium' | 'hard') || 'easy',
      });
    } catch (error) {
      console.error('Randevu verisi getirme hatası:', error);
      notifications.show({
        title: 'Hata',
        message: 'Randevu bilgileri yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />,
      });
      navigate('/appointments');
    } finally {
      setFetchLoading(false);
    }
  };

  const handleSubmit = async (values: AppointmentFormData) => {
    if (!id) return;
    try {
      setLoading(true);
  
      const [patient_first_name, ...patient_last_name_arr] =
        values.patient_full_name.trim().split(' ');
      const patient_last_name = patient_last_name_arr.join(' ');
  
      let appointmentDateTime = '';
      if (values.appointment_date) {
        const [hours, minutes] = values.appointment_time.split(':');
        const combinedDate = new Date(values.appointment_date);
        combinedDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        appointmentDateTime = combinedDate.toISOString();
      }
  
      await updateAppointment(parseInt(id), {
        patient_first_name,
        patient_last_name,
        doctor_id: parseInt(values.doctorId),
        appointment_type: values.appointment_type,
        appointment_date: appointmentDateTime,
        duration: values.duration,
        status: values.status,
        notes: values.notes,
        patient_condition: values.patient_condition,
        tooth_count: values.toothCount,
        tooth_number: values.toothNumber
      });
  
      notifications.show({
        title: 'Başarılı',
        message: 'Randevu başarıyla güncellendi',
        color: 'green',
        icon: <IconCheck />,
      });
      navigate('/appointments');
    } catch (error) {
      console.error('Randevu güncelleme hatası:', error);
      notifications.show({
        title: 'Hata',
        message: 'Randevu güncellenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate('/appointments');
  };

  if (fetchLoading) {
    return (
      <Container size="md" px="xs">
        <Loader />
      </Container>
    );
  }

  if (!appointment) {
    return (
      <Container size="md" px="xs">
        <Text c="dimmed">Randevu bulunamadı</Text>
      </Container>
    );
  }

  return (
    <Container size="md" px="xs">
      <Paper p="md" withBorder>
        {/* @ts-ignore */}
        <Group position="apart" mb="md">
          <Button
            variant="subtle"
            leftSection={<IconArrowLeft size={16} />}
            onClick={handleBack}
          >
            Geri
          </Button>
          <Title order={2}>Randevu Düzenle</Title>
        </Group>

        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Divider mb="md" />

          <TextInput
            label="Hasta Adı ve Soyadı"
            placeholder="Ahmet Yılmaz"
            required
            mb="sm"
            {...form.getInputProps('patient_full_name')}
          />
          <Select
            label="Doktor Seçin"
            placeholder={loadingDoctors ? 'Yükleniyor...' : 'Doktor seçin'}
            data={doctors}
            withAsterisk
            leftSection={<IconStethoscope size={16} />}
            {...form.getInputProps('doctorId')}
            disabled={loadingDoctors}
          />
          <Select
            label="Randevu Tipi"
            placeholder="Randevu tipi seçiniz"
            data={treatmentTypes}
            searchable
            required
            mb="sm"
            {...form.getInputProps('appointment_type')}
          />

          <DateInput
            label="Randevu Tarihi"
            placeholder="Tarih seçiniz"
            required
            mb="sm"
            {...form.getInputProps('appointment_date')}
          />

          <TimeInput
            label="Randevu Saati"
            withSeconds={false}
            required
            mb="sm"
            {...form.getInputProps('appointment_time')}
          />
          
          <TextInput
            label="Tedavi Edilecek Diş(ler)"
            placeholder="Örnek: 11, 12, 21"
            {...form.getInputProps('toothNumber')}
          />

          <NumberInput
            label="Diş Sayısı"
            placeholder="1"
            min={1}
            {...form.getInputProps('toothCount')}
          />

          <TextInput
            label="Süre (dk)"
            type="number"
            placeholder="30"
            required
            mb="sm"
            {...form.getInputProps('duration')}
          />

          <Select
            label="Durum"
            placeholder="Durum seçiniz"
            required
            data={[
              { value: 'scheduled', label: 'Planlandı' },
              { value: 'confirmed', label: 'Onaylandı' },
              { value: 'waiting', label: 'Beklemede' },
              { value: 'completed', label: 'Tamamlandı' },
              { value: 'cancelled', label: 'İptal Edildi' },
              { value: 'no-show', label: 'Gelmedi' },
            ]}
            mb="sm"
            {...form.getInputProps('status')}
          />

          <Select
            label="Hasta Durumu"
            placeholder="Durumu seçin"
            required
            data={[
              { value: 'easy', label: 'Kolay' },
              { value: 'medium', label: 'Orta' },
              { value: 'hard', label: 'Zor' },
            ]}
            mb="sm"
            {...form.getInputProps('patient_condition')}
          />

          <TextInput
            label="Notlar"
            placeholder="Opsiyonel notlar"
            mb="sm"
            {...form.getInputProps('notes')}
          />

          {/* @ts-ignore */}
          <Group position="right" mt="md">
            <Button variant="outline" onClick={handleBack}>
              İptal
            </Button>
            <Button
              type="submit"
              leftSection={<IconDeviceFloppy size={16} />}
              loading={loading}
            >
              Güncelle
            </Button>
          </Group>
        </form>
      </Paper>
    </Container>
  );
};

export default EditAppointment;