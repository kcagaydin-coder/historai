import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  Paper,
  Grid,
  Select,
  Textarea,
  Button,
  Group,
  Stack,
  Loader,
  Alert,
} from '@mantine/core';
import { DateInput, TimeInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { 
  IconCheck, 
  IconCalendarTime, 
  IconClock, 
  IconAlertCircle,
  IconUser,
  IconStethoscope,
} from '@tabler/icons-react';
import api from '../../services/api';
import { authService} from '../../services/authService';


// Konsültasyon durumları - Backend ile uyumlu değerler
const consultationStatuses = [
  { value: 'planned', label: 'Planlandı' },
  { value: 'in-progress', label: 'Devam Ediyor' },
  { value: 'completed', label: 'Tamamlandı' },
  { value: 'cancelled', label: 'İptal Edildi' },
];

function toISOWithTime(date: Date, time: string | Date) {
  let timeDate: Date;

  if (typeof time === 'string') {
    const [hours, minutes] = time.split(':').map(Number);
    timeDate = new Date(date);
    timeDate.setHours(hours, minutes, 0, 0);
  } else {
    timeDate = new Date(date);
    timeDate.setHours(time.getHours(), time.getMinutes(), 0, 0);
  }

  // Türkiye saati (UTC+3) farkını ekle
  const tzOffset = -timeDate.getTimezoneOffset(); // dakikayı alır
  const localDate = new Date(timeDate.getTime() + tzOffset * 60000);

  return localDate.toISOString();
}

const NewConsultation = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchPatient, setSearchPatient] = useState('');
  const [patients, setPatients] = useState<{ value: string; label: string }[]>([]);
  const [doctors, setDoctors] = useState<{ value: string; label: string; specialty?: string; phone?: string; email?: string }[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [consultationTypes, setConsultationTypes] = useState<{ value: string; label: string }[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(false);

  // Form tanımı
  const form = useForm({
    initialValues: {
      patientId: '',
      doctorId: '',
      date: new Date(),
      time: new Date(),
      consultationType: '',
      status: 'planned', // Varsayılan değer
      notes: '',
    },
    validate: {
      patientId: (value: string) => value ? null : 'Hasta seçilmelidir',
      doctorId: (value: string) => value ? null : 'Doktor seçilmelidir',
      date: (value: Date) => value ? null : 'Tarih seçilmelidir',
      time: (value: Date) => value ? null : 'Saat seçilmelidir',
      consultationType: (value: string) => value ? null : 'Konsültasyon türü seçilmelidir',
      status: (value: string) => value ? null : 'Durum seçilmelidir',
    },
  });

  // Hasta listesini API'den çek
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingPatients(true);
        const res = await api.get('/patients');
        const data = (res.data?.data || []).map((p: any) => ({
          value: String(p.id),
          label: p.first_name && p.last_name ? `${p.first_name} ${p.last_name}` : p.name || `#${p.id}`,
        }));
        if (mounted && data.length) setPatients(data);
      } catch (e) {
        console.warn('Hasta listesi alınamadı.', e);
      } finally {
        setLoadingPatients(false);
      }
    })();
    return () => { mounted = false; };
  }, []);
  
  useEffect(() => {
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await authService.getAllDoctors();
        const data = res.map((d: any) => ({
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
          value: t.name,   // artık id değil name
          label: t.name,
        }))
        setConsultationTypes(data);
      } catch (err) {
        console.error('Consultation types fetch error:', err);
      } finally {
        setLoadingTypes(false);
      }
    };
    fetchConsultationTypes();
    fetchDoctors();
  }, []);
  const filteredPatients = useMemo(() => {
    if (!searchPatient) return patients;
    const q = searchPatient.toLowerCase();
    return patients.filter((p) => p.label.toLowerCase().includes(q));
  }, [patients, searchPatient]);

  // Form gönderme işlemi
  const handleSubmit = async (values: typeof form.values) => {
    setLoading(true);
    setError(null);

    try {
      const consultation_date = toISOWithTime(values.date, values.time);

      const payload = {
        patient_id: parseInt(values.patientId),
        user_id: parseInt(values.doctorId), // Backend'de user_id olarak bekliyor
        consultation_date,
        consultation_type: values.consultationType, // string olarak gönder
        status: values.status, // Status değerini açıkça gönder
        notes: values.notes || null,
      };

      await api.post('/consultations', payload);

      notifications.show({
        title: 'Başarılı',
        message: 'Konsültasyon başarıyla oluşturuldu',
        color: 'green',
        icon: <IconCheck size={16} />,
      });

      navigate('/consultations');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Konsültasyon oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container size="lg">
      <Title order={2} mb="lg">Yeni Konsültasyon</Title>

      {error && (
        <Alert icon={<IconAlertCircle size={16} />} title="Hata" color="red" mb="lg">
          {error}
        </Alert>
      )}

      <Paper p="md" withBorder>
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="lg">
            <Grid gutter="md">
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select
                  label="Hasta"
                  placeholder={loadingPatients ? 'Hastalar yükleniyor...' : 'Hasta seçin veya arayın'}
                  data={filteredPatients}
                  searchable
                  searchValue={searchPatient}
                  onSearchChange={setSearchPatient}
                  leftSection={<IconUser size={16} />}
                  required
                  {...form.getInputProps('patientId')}
                  disabled={loadingPatients}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select
                label="Doktor Seçin"
                placeholder={loadingDoctors ? 'Yükleniyor...' : 'Doktor seçin'}
                data={doctors}
                withAsterisk
                leftSection={<IconStethoscope size={16} />}
                {...form.getInputProps('doctorId')}
                disabled={loadingDoctors}
              />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <DateInput
                  label="Tarih"
                  placeholder="Konsültasyon tarihini seçin"
                  leftSection={<IconCalendarTime size={16} />}
                  required
                  {...form.getInputProps('date')}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TimeInput
                  label="Saat"
                  placeholder="Konsültasyon saatini seçin"
                  leftSection={<IconClock size={16} />}
                  required
                  {...form.getInputProps('time')}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Konsültasyon Türü"
                placeholder={loadingTypes ? 'Yükleniyor...' : 'Konsültasyon türünü seçin'}
                data={consultationTypes}
                required
                {...form.getInputProps('consultationType')}
                disabled={loadingTypes}
              />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select
                  label="Durum"
                  placeholder="Durum seçin"
                  data={consultationStatuses}
                  required
                  {...form.getInputProps('status')}
                />
              </Grid.Col>

              <Grid.Col span={12}>
                <Textarea
                  label="Notlar"
                  placeholder="Konsültasyon notları"
                  minRows={4}
                  {...form.getInputProps('notes')}
                />
              </Grid.Col>
            </Grid>

            <Group justify="flex-end">
              <Button variant="outline" onClick={() => navigate('/consultations')}>
                İptal
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? <Loader size="sm" /> : 'Kaydet'}
              </Button>
            </Group>
          </Stack>
        </form>
      </Paper>
    </Container>
  );
};

export default NewConsultation;
