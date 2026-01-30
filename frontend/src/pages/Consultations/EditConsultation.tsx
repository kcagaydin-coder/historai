import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Title,
  TextInput,
  Textarea,
  Button,
  Group,
  Select,
  Divider,
  Loader,
  Text,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconArrowLeft, IconDeviceFloppy, IconCheck, IconX } from '@tabler/icons-react';
import api from '../../services/api';
import { authService } from '../../services/authService';

const consultationStatuses = [
  { value: 'planned', label: 'Planlandı' },
  { value: 'completed', label: 'Tamamlandı' },
  { value: 'in-progress', label: 'Devam Ediyor' },
  { value: 'cancelled', label: 'İptal Edildi' },
];

interface ConsultationFormData {
  patient_id: string;
  patient_full_name: string;
  doctor_id: string;
  doctor_full_name: string;
  consultation_type: string;
  consultation_date: Date | null;
  notes: string;
  status: string;
}

const EditConsultation = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [consultationTypes, setConsultationTypes] = useState<{ value: string; label: string }[]>([]);

  const form = useForm<ConsultationFormData>({
    initialValues: {
      patient_id: '',
      patient_full_name: '',
      doctor_id: '',
      doctor_full_name: '',
      consultation_type: '',
      consultation_date: null,
      notes: '',
      status: 'planned',
    },
  });

  useEffect(() => {
    if (!id) return;

    const fetchPatients = async () => {
      try {
        const res = await api.get('/patients');
        setPatients(res.data.data);
      } catch (err) {
        console.error('Patients fetch error:', err);
      }
    };

    const fetchDoctors = async () => {
      try {
        const res = await authService.getAllDoctors();
        setDoctors(res.map((d: any) => ({
          value: d.id.toString(),
          label: `Dr. ${d.first_name} ${d.last_name}`,
        })));
      } catch (err) {
        console.error('Doctors fetch error:', err);
      }
    };

    const fetchConsultationTypes = async () => {
      try {
        const res = await api.get('/consultations/types');
        setConsultationTypes(res.data.data.map((t: any) => ({ value: t.name, label: t.name })));
      } catch (err) {
        console.error('Consultation types fetch error:', err);
      }
    };

    const fetchConsultation = async () => {
      try {
        const res = await api.get(`/consultations/${id}`);
        const data = res.data.data;

        form.setValues({
          patient_id: data.patient_id.toString(),
          patient_full_name: `${data.patient_first_name} ${data.patient_last_name}`,
          doctor_id: data.user_id.toString(),
          doctor_full_name: `${data.user_first_name} ${data.user_last_name}`,
          consultation_type: data.consultation_type,
          consultation_date: data.consultation_date ? new Date(data.consultation_date) : null,
          notes: data.notes || '',
          status: data.status,
        });
      } catch (err) {
        console.error(err);
        notifications.show({ title: 'Hata', message: 'Konsültasyon yüklenemedi', color: 'red' });
        navigate('/consultations');
      } finally {
        setFetchLoading(false);
      }
    };

    fetchPatients();
    fetchDoctors();
    fetchConsultation();
    fetchConsultationTypes();
  }, [id]);

  const handleSubmit = async (values: ConsultationFormData) => {
    try {
      setLoading(true);
      await api.put(`/consultations/${id}`, {
        patient_id: parseInt(values.patient_id),
        user_id: parseInt(values.doctor_id),
        consultation_type: values.consultation_type,
        consultation_date: values.consultation_date?.toISOString() || null,
        notes: values.notes,
        status: values.status,
      });

      notifications.show({ title: 'Başarılı', message: 'Konsültasyon güncellendi', color: 'green', icon: <IconCheck /> });
      navigate('/consultations');
    } catch (err) {
      console.error(err);
      notifications.show({ title: 'Hata', message: 'Konsültasyon güncellenirken hata oluştu', color: 'red', icon: <IconX /> });
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) return <Container size="md" px="xs"><Loader /></Container>;

  return (
    <Container size="md" px="xs">
      <Paper p="md" withBorder>
        <Group mb="md">
          <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate('/consultations')}>
            Geri
          </Button>
          <Title order={2}>Konsültasyon Düzenle</Title>
        </Group>

        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Divider mb="md" />

          <Select
            label="Hasta"
            placeholder="Hasta seçin"
            required
            mb="sm"
            data={patients.map(p => ({ value: p.id.toString(), label: `${p.first_name} ${p.last_name}` }))}
            {...form.getInputProps('patient_id')}
            onChange={(val) => {
              const patient = patients.find(p => p.id.toString() === val);
              if (patient) form.setFieldValue('patient_full_name', `${patient.first_name} ${patient.last_name}`);
            }}
          />

          <Select
            label="Doktor"
            placeholder="Doktor seçin"
            required
            mb="sm"
            data={doctors} // [{ value: "13", label: "Dr. Ela Açıkgöz" }, ...]
            value={form.values.doctor_id} // value mutlaka doctor_id olmalı
            onChange={(val) => {
              form.setFieldValue('doctor_id', val || ''); // ID'yi güncelliyoruz
              const doctor = doctors.find(d => d.value === val);
              if (doctor) form.setFieldValue('doctor_full_name', doctor.label);
            }}
          />

          <Select
            label="Konsültasyon Türü"
            placeholder="Seçin"
            required
            mb="sm"
            data={consultationTypes}
            {...form.getInputProps('consultation_type')}
          />

          <DateInput
            label="Tarih"
            required
            mb="sm"
            {...form.getInputProps('consultation_date')}
          />

          <Select
            label="Durum"
            placeholder="Seçin"
            required
            mb="sm"
            data={consultationStatuses}
            {...form.getInputProps('status')}
          />

          <Textarea label="Notlar" mb="sm" {...form.getInputProps('notes')} />

          <Group mt="md">
            <Button variant="outline" onClick={() => navigate('/consultations')}>İptal</Button>
            <Button type="submit" leftSection={<IconDeviceFloppy size={16} />} loading={loading}>Güncelle</Button>
          </Group>
        </form>
      </Paper>
    </Container>
  );
};

export default EditConsultation;
