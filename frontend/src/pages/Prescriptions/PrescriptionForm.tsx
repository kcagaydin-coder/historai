import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Title,
  Button,
  TextInput,
  Textarea,
  Select,
  Paper,
  Stack,
  Group,
  Grid,
  Box,
  ActionIcon,
  Divider,
  Loader,
  Center,
  Text,
  NumberInput,
  Modal,
  Table,
  Badge,
  Alert,
  Tooltip,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconPlus,
  IconTrash,
  IconDeviceFloppy,
  IconPrescription,
  IconCheck,
  IconX,
  IconCalculator,
  IconInfoCircle,
  IconAlertTriangle,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import {
  prescriptionService,
  PrescriptionCreate,
  Medication,
  Doctor,
  Patient,
  DosageTable,
  DosageCalculation,
} from '../../services/prescriptionService';

const PrescriptionForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [medicationOptions, setMedicationOptions] = useState<{ value: string; label: string }[]>([]);
  const [dosageTables, setDosageTables] = useState<DosageTable[]>([]);
  
  const [formData, setFormData] = useState<PrescriptionCreate>({
    patient_name: '',
    patient_id: undefined,
    doctor_name: '',
    doctor_id: undefined,
    diagnosis: '',
    medications: [],
    notes: '',
    prescription_date: new Date().toISOString().split('T')[0],
    status: 'active',
  });

  const [medications, setMedications] = useState<Medication[]>([
    { name: '', dosage: '', frequency: '', duration: '' },
  ]);
  const [customMedications, setCustomMedications] = useState<{ [key: number]: string }>({});

  // Hasta bilgileri
  const [patientWeight, setPatientWeight] = useState<number | undefined>();
  const [patientHeight, setPatientHeight] = useState<number | undefined>();
  const [patientAge, setPatientAge] = useState<number | undefined>();

  // Doz hesaplayıcı modal
  const [dosageModalOpen, setDosageModalOpen] = useState(false);
  const [selectedMedIndex, setSelectedMedIndex] = useState<number | null>(null);
  const [calculatedDosage, setCalculatedDosage] = useState<DosageCalculation | null>(null);
  const [calculatingDosage, setCalculatingDosage] = useState(false);

  // Load dropdown data
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        const [doctorsData, patientsData, medicationsData, dosageTablesData] = await Promise.all([
          prescriptionService.getDoctors(),
          prescriptionService.getPatients(),
          prescriptionService.getMedications(),
          prescriptionService.getDosageTables(),
        ]);

        setDoctors(doctorsData);
        setPatients(patientsData);
        setDosageTables(dosageTablesData);

        const options = Array.isArray(medicationsData)
          ? medicationsData.map((med: any) => ({
              value: med.label || med.name,
              label: med.label || med.name,
            }))
          : [];
        setMedicationOptions(options);

        if (isEditMode) {
          const data = await prescriptionService.getPrescriptionById(Number(id));

          setFormData({
            patient_name: data.patient_name,
            patient_id: data.patient_id || undefined,
            doctor_name: data.doctor_name,
            doctor_id: data.doctor_id || undefined,
            diagnosis: data.diagnosis || '',
            medications: data.medications,
            notes: data.notes || '',
            prescription_date: new Date(data.prescription_date).toISOString().split('T')[0],
            status: data.status,
          });

          const customMeds: { [key: number]: string } = {};
          const processedMeds = data.medications.map((med: Medication, index: number) => {
            const isPreDefined = options.some(opt => opt.value === med.name || opt.label === med.name);
            if (!isPreDefined && med.name) {
              customMeds[index] = med.name;
              return { ...med, name: 'Diğer' };
            }
            return med;
          });

          setMedications(processedMeds);
          setCustomMedications(customMeds);
        }
      } catch (error) {
        console.error(error);
        notifications.show({
          title: 'Hata',
          message: 'Veriler yüklenemedi',
          color: 'red',
          icon: <IconX size={16} />,
        });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, isEditMode]);

  const handlePatientChange = (value: string | null) => {
    if (!value) return;
    const patientId = Number(value);
    const patient = patients.find((p) => p.id === patientId);
    if (patient) {
      setFormData({
        ...formData,
        patient_id: patient.id,
        patient_name: patient.full_name,
      });

      // Hasta bilgilerinden kilo/boy/yaş al (varsa)
      if ((patient as any).weight) setPatientWeight((patient as any).weight);
      if ((patient as any).height) setPatientHeight((patient as any).height);
      if ((patient as any).age || (patient as any).birth_date) {
        if ((patient as any).age) {
          setPatientAge((patient as any).age);
        } else if ((patient as any).birth_date) {
          const birthDate = new Date((patient as any).birth_date);
          const age = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
          setPatientAge(age);
        }
      }
    }
  };

  const handleDoctorChange = (value: string | null) => {
    if (!value) return;
    const doctorId = Number(value);
    const doctor = doctors.find((d) => d.id === doctorId);
    if (doctor) {
      setFormData({
        ...formData,
        doctor_id: doctor.id,
        doctor_name: doctor.full_name,
      });
    }
  };

  const addMedication = () => {
    setMedications([...medications, { name: '', dosage: '', frequency: '', duration: '' }]);
  };

  const removeMedication = (index: number) => {
    setMedications(medications.filter((_, i) => i !== index));
    const newCustomMeds = { ...customMedications };
    delete newCustomMeds[index];
    setCustomMedications(newCustomMeds);
  };

  const updateMedication = (
    index: number, 
    field: keyof Medication, 
    value: string | number | undefined
  ) => {
    const updated = [...medications];

    (updated[index] as any)[field] = value;

    setMedications(updated);

    if (field === 'name' && value !== 'Diğer') {
      const newCustomMeds = { ...customMedications };
      delete newCustomMeds[index];
      setCustomMedications(newCustomMeds);
    }
  };

  // Doz hesaplayıcıyı aç
  const openDosageCalculator = async (index: number) => {
    const med = medications[index];
    
    if (!med.name || med.name === 'Diğer') {
      notifications.show({
        title: 'Uyarı',
        message: 'Önce bir ilaç seçiniz',
        color: 'yellow',
        icon: <IconInfoCircle size={16} />,
      });
      return;
    }

    if (!patientWeight) {
      notifications.show({
        title: 'Uyarı',
        message: 'Lütfen hasta kilosunu giriniz',
        color: 'yellow',
        icon: <IconInfoCircle size={16} />,
      });
      return;
    }

    // Bu ilaç için doz tablosu var mı kontrol et
    const hasDosageTable = dosageTables.some(dt => dt.medication_name === med.name);
    
    if (!hasDosageTable) {
      notifications.show({
        title: 'Bilgi',
        message: 'Bu ilaç için doz tablosu bulunamadı',
        color: 'blue',
        icon: <IconInfoCircle size={16} />,
      });
      return;
    }

    setSelectedMedIndex(index);
    setDosageModalOpen(true);
    setCalculatingDosage(true);

    try {
      const result = await prescriptionService.calculateDosage({
        medication_name: med.name,
        weight: patientWeight,
        age: patientAge,
        height: patientHeight,
      });

      setCalculatedDosage(result);
    } catch (error: any) {
      console.error('Doz hesaplama hatası:', error);
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Doz hesaplanamadı',
        color: 'red',
        icon: <IconX size={16} />,
      });
      setDosageModalOpen(false);
      setSelectedMedIndex(null);
    } finally {
      setCalculatingDosage(false);
    }
  };

// mapFrequencyToCode yardımcı fonksiyonu - GÜNCELLENMİŞ VERSİYON

const mapFrequencyToCode = (frequencyText: string | undefined): string => {
  if (!frequencyText) return '';
  
  // Metni küçük harfe çevir ve trim yap, parantez içindekileri dikkate alma
  const text = frequencyText.toLowerCase().trim().replace(/\([^)]*\)/g, '').trim(); 

  // --- ÖZEL / STANDART OLMAYAN DURUMLAR ---
  if (text.includes('özel')) return 'SPECIAL'; // Tansiyon İlacı/Antidepresan gibi
  if (text.includes('gerektiğinde') || text.includes('prn')) return 'PRN';
  if (text.includes('hemen') || text.includes('derhal') || text.includes('stat')) return 'STAT';

  // --- GÜNLÜK SIKLIKLAR (Sayı ile Eşleştirme) ---
  if (text.includes('günde 4 kez') || text.includes('qid')) return 'QID';
  if (text.includes('günde 3 kez') || text.includes('tid')) return 'TID';
  if (text.includes('günde 2 kez') || text.includes('bid')) return 'BID';
  if (text.includes('günde 1 kez') || text.includes('qd')) return 'QD';

  // "Günde 2-3 kez" gibi durumlar için özel kontrol
  if (text.includes('günde 2-3 kez')) return 'BID_TID'; 
  if (text.includes('günde 3-4 kez')) return 'TID_QID'; 

  // --- SAAT BAZLI SIKLIKLAR ---
  if (text.includes('4 saatte bir') || text.includes('q4h')) return 'Q4H';
  if (text.includes('6 saatte bir') || text.includes('q6h')) return 'Q6H';
  if (text.includes('8 saatte bir') || text.includes('q8h') || text.includes('her 8 saatte bir')) return 'Q8H';
  if (text.includes('12 saatte bir') || text.includes('q12h')) return 'Q12H';
  if (text.includes('4-6 saatte bir')) return 'Q4_6H'; // Parol, Minoset için

  // --- ZAMANLAMAYA ÖZEL SIKLIKLAR ---
  if (text.includes('yatmadan önce') || text.includes('hs')) return 'HS'; 
  if (text.includes('yemekten önce') || text.includes('ac')) return 'AC'; 
  if (text.includes('yemekten sonra') || text.includes('pc')) return 'PC'; 
  if (text.includes('sabah')) return 'AM'; // Genellikle QD ile birleşir (Dekort, Prednol)

  // --- DAHA AZ SIK SIKLIKLAR ---
  if (text.includes('gün aşırı') || text.includes('qod')) return 'QOD';
  if (text.includes('haftada bir') || text.includes('qw')) return 'QW'; 
  if (text.includes('ayda bir') || text.includes('qm')) return 'QM'; 

  return ''; // Eşleşme yoksa boş döner
};
  // Hesaplanan dozu uygula
  const applyCalculatedDosage = () => {
    if (selectedMedIndex === null || !calculatedDosage) return;

    const updated = [...medications];
    const calc = calculatedDosage.calculation;

    const frequencyCode = mapFrequencyToCode(calc.frequency || '');

    updated[selectedMedIndex] = {
      ...updated[selectedMedIndex],
      dosage: calc.recommended_dose || calc.dose || '',
      frequency: calc.frequency || '',
      duration: calc.duration || '',
      usage_frequency_code: frequencyCode,
    };

    setMedications(updated);
    setDosageModalOpen(false);
    setCalculatedDosage(null);
    setSelectedMedIndex(null);

    notifications.show({
      title: 'Başarılı',
      message: 'Hesaplanan doz uygulandı',
      color: 'green',
      icon: <IconCheck size={16} />,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.patient_name || !formData.doctor_name) {
      notifications.show({
        title: 'Eksik Bilgi',
        message: 'Lütfen hasta ve doktor seçiniz',
        color: 'red',
        icon: <IconX size={16} />,
      });
      return;
    }

    const filteredMedications = medications
      .filter(med => med.name.trim() !== '' || med.dosage.trim() !== '')
      .map((med, index) => {
        if (med.name === 'Diğer' && customMedications[index]) {
          return { ...med, name: customMedications[index] };
        }
        return med;
      });

    try {
      setLoading(true);
      const submitData = { ...formData, medications: filteredMedications };

      if (isEditMode) {
        await prescriptionService.updatePrescription(Number(id), submitData);
        notifications.show({ 
          title: 'Başarılı', 
          message: 'Reçete başarıyla güncellendi', 
          color: 'green', 
          icon: <IconCheck size={16} /> 
        });
      } else {
        await prescriptionService.createPrescription(submitData);
        notifications.show({ 
          title: 'Başarılı', 
          message: 'Reçete başarıyla oluşturuldu', 
          color: 'green', 
          icon: <IconCheck size={16} /> 
        });
      }

      navigate('/prescriptions');
    } catch (error) {
      console.error(error);
      notifications.show({ 
        title: 'Hata', 
        message: 'Reçete kaydedilemedi', 
        color: 'red', 
        icon: <IconX size={16} /> 
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading && isEditMode) {
    return (
      <Center style={{ height: '80vh' }}>
        <Stack align="center" gap="md">
          <Loader size="xl" color="blue" />
          <Text size="lg" c="dimmed">Reçete yükleniyor...</Text>
        </Stack>
      </Center>
    );
  }

  return (
    <Box p="md" maw={1200} mx="auto">
      <Stack gap="lg">
        <Group gap="md" justify="space-between">
          <Group gap="md">
            <ActionIcon variant="subtle" size="lg" onClick={() => navigate('/prescriptions')}>
              <IconArrowLeft size={24} />
            </ActionIcon>
            <Group gap="xs">
              <IconPrescription size={32} stroke={1.5} color="#0072B0" />
              <Title order={2} c="#0072B0">{isEditMode ? 'Reçete Düzenle' : 'Yeni Reçete Oluştur'}</Title>
            </Group>
          </Group>
        </Group>

        <Paper shadow="sm" p="xl" radius="md" withBorder>
          <form onSubmit={handleSubmit}>
            <Stack gap="lg">
              {/* Hasta ve Doktor */}
              <Grid>
                <Grid.Col span={{ base: 12, md: 6 }}>
                  <Select
                    label="Hasta"
                    placeholder="Hasta Seçiniz"
                    data={patients.map((p) => ({
                      value: String(p.id),
                      label: `${p.full_name} ${p.protocol_number ? `(${p.protocol_number})` : ''}`,
                    }))}
                    value={formData.patient_id ? String(formData.patient_id) : null}
                    onChange={handlePatientChange}
                    searchable
                    required
                    size="md"
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, md: 6 }}>
                  <Select
                    label="Doktor"
                    placeholder="Doktor Seçiniz"
                    data={doctors.map((d) => ({ value: String(d.id), label: d.full_name }))}
                    value={formData.doctor_id ? String(formData.doctor_id) : null}
                    onChange={handleDoctorChange}
                    searchable
                    required
                    size="md"
                  />
                </Grid.Col>
              </Grid>

              {/* Hasta Bilgileri (Kilo/Boy/Yaş) */}
              <Paper shadow="xs" p="md" radius="md" withBorder style={{ backgroundColor: '#f0f7ff' }}>
                <Stack gap="sm">
                  <Group gap="xs">
                    <IconInfoCircle size={18} color="#0072B0" />
                    <Text fw={500} size="sm" c="#0072B0">Hasta Bilgileri (Doz Hesaplama İçin)</Text>
                  </Group>
                  <Grid>
                    <Grid.Col span={{ base: 12, sm: 4 }}>
                      <NumberInput
                        label="Kilo (kg)"
                        placeholder="Örn: 25"
                        value={patientWeight}
                        onChange={(val) => setPatientWeight(val as number)}
                        min={0}
                        max={200}
                        decimalScale={1}
                        size="sm"
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 4 }}>
                      <NumberInput
                        label="Boy (cm)"
                        placeholder="Örn: 120"
                        value={patientHeight}
                        onChange={(val) => setPatientHeight(val as number)}
                        min={0}
                        max={250}
                        size="sm"
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 4 }}>
                      <NumberInput
                        label="Yaş"
                        placeholder="Örn: 8"
                        value={patientAge}
                        onChange={(val) => setPatientAge(val as number)}
                        min={0}
                        max={120}
                        size="sm"
                      />
                    </Grid.Col>
                  </Grid>
                  {!patientWeight && (
                    <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light">
                      Doz hesaplayıcıyı kullanmak için hasta kilosunu giriniz
                    </Alert>
                  )}
                </Stack>
              </Paper>

              {/* Tarih ve Durum */}
              <Grid>
                <Grid.Col span={{ base: 12, md: 6 }}>
                  <TextInput
                    label="Reçete Tarihi"
                    type="date"
                    value={formData.prescription_date}
                    onChange={(e) => setFormData({ ...formData, prescription_date: e.currentTarget.value })}
                    size="md"
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, md: 6 }}>
                  <Select
                    label="Durum"
                    data={[
                      { value: 'active', label: 'Aktif' },
                      { value: 'completed', label: 'Tamamlandı' },
                      { value: 'cancelled', label: 'İptal' },
                    ]}
                    value={formData.status}
                    onChange={(value) => setFormData({ ...formData, status: value as any })}
                    size="md"
                  />
                </Grid.Col>
              </Grid>

              {/* Tanı */}
              <Textarea
                label="Tanı"
                placeholder="Hasta tanısını giriniz..."
                value={formData.diagnosis}
                onChange={(e) => setFormData({ ...formData, diagnosis: e.currentTarget.value })}
                minRows={3}
                size="md"
              />

              <Divider my="sm" />

              {/* İlaçlar */}
              <Box>
                <Group justify="space-between" mb="md">
                  <Text fw={500} size="lg">İlaçlar</Text>
                  <Button 
                    leftSection={<IconPlus size={16} />} 
                    onClick={addMedication} 
                    variant="light" 
                    color="green" 
                    size="sm"
                  >
                    İlaç Ekle
                  </Button>
                </Group>

                <Stack gap="md">
                  {medications.map((med, index) => {
                    const hasDosageTable = dosageTables.some(dt => dt.medication_name === med.name);
                    
                    return (
                      <Paper key={index} shadow="xs" p="md" radius="md" withBorder>
                        <Stack gap="sm">
                          <Group justify="space-between">
                            <Group gap="xs">
                              <Text size="sm" fw={500} c="dimmed">İlaç #{index + 1}</Text>
                              {hasDosageTable && (
                                <Badge size="xs" color="blue" variant="light">
                                  Doz tablosu mevcut
                                </Badge>
                              )}
                            </Group>
                            <Group gap="xs">
                              {med.name && hasDosageTable && patientWeight && (
                                <Tooltip label="Doz Hesapla">
                                  <ActionIcon
                                    color="blue"
                                    variant="light"
                                    onClick={() => openDosageCalculator(index)}
                                  >
                                    <IconCalculator size={18} />
                                  </ActionIcon>
                                </Tooltip>
                              )}
                              {medications.length > 1 && (
                                <ActionIcon 
                                  color="red" 
                                  variant="light" 
                                  onClick={() => removeMedication(index)}
                                >
                                  <IconTrash size={18} />
                                </ActionIcon>
                              )}
                            </Group>
                          </Group>

                          <Grid>
                            <Grid.Col span={{ base: 12, md: 6 }}>
                              <Select
                                label="İlaç Adı"
                                placeholder="İlaç seçiniz"
                                data={medicationOptions}
                                value={med.name}
                                onChange={(value) => updateMedication(index, 'name', value || '')}
                                searchable
                                size="sm"
                              />
                            </Grid.Col>

                            {med.name === 'Diğer' && (
                              <Grid.Col span={{ base: 12, md: 6 }}>
                                <TextInput
                                  label="İlaç Adı (Manuel)"
                                  placeholder="İlaç adını yazınız"
                                  value={customMedications[index] || ''}
                                  onChange={(e) => setCustomMedications({ 
                                    ...customMedications, 
                                    [index]: e.currentTarget.value 
                                  })}
                                  size="sm"
                                  required
                                />
                              </Grid.Col>
                            )}

                            <Grid.Col span={{ base: 12, md: 3 }}>
                                <NumberInput
                                    label="Kutu Adedi (D)"
                                    placeholder="Kutu sayısı"
                                    value={(med as any).box_count || undefined}
                                    onChange={(val) => updateMedication(index, 'box_count', val as any)}
                                    min={1}
                                    size="sm"
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base: 12, md: 6 }}>
                              <TextInput 
                                label="Doz" 
                                placeholder="Örn: 250 mg" 
                                value={med.dosage} 
                                onChange={(e) => updateMedication(index, 'dosage', e.currentTarget.value)} 
                                size="sm" 
                              />
                            </Grid.Col>
                            <Grid.Col span={{ base: 12, md: 3 }}>
                                <Select
                                    label="Sıklık Kodu (S)"
                                    placeholder="Örn: BID, QD"
                                    data={[
                                      // ÖZEL KODLAR
                                      { value: 'SPECIAL', label: 'ÖZEL (Hekim Tarafından Belirlenmeli)' },
                                      { value: 'PRN', label: 'PRN (Gerektiğinde)' },
                                      { value: 'STAT', label: 'STAT (Hemen, Derhal)' },

                                      // GÜNLÜK SIKLIKLAR
                                      { value: 'QD', label: 'QD (Günde Bir Kez)' },
                                      { value: 'BID', label: 'BID (Günde İki Kez)' },
                                      { value: 'TID', label: 'TID (Günde Üç Kez)' },
                                      { value: 'QID', label: 'QID (Günde Dört Kez)' },
                                      // AÇIK ARALIKLAR
                                      { value: 'BID_TID', label: 'Günde 2-3 Kez' },
                                      { value: 'TID_QID', label: 'Günde 3-4 Kez' },

                                      // SAAT BAZLI SIKLIKLAR
                                      { value: 'Q4H', label: 'Q4H (4 Saatte Bir)' },
                                      { value: 'Q6H', label: 'Q6H (6 Saatte Bir)' },
                                      { value: 'Q8H', label: 'Q8H (8 Saatte Bir)' },
                                      { value: 'Q12H', label: 'Q12H (12 Saatte Bir)' },
                                      { value: 'Q4_6H', label: '4-6 Saatte Bir' },

                                      // ZAMANA BAĞLI SIKLIKLAR
                                      { value: 'HS', label: 'HS (Yatmadan Önce)' },
                                      { value: 'AC', label: 'AC (Yemekten Önce)' },
                                      { value: 'PC', label: 'PC (Yemekten Sonra)' },
                                      { value: 'AM', label: 'AM (Günde Bir Kez, Sabah)' }, // Sabah alınan QD için

                                      // DAHA AZ SIK
                                      { value: 'QOD', label: 'QOD (Gün Aşırı)' },
                                      { value: 'QW', label: 'QW (Haftada Bir)' },
                                      { value: 'QM', label: 'QM (Ayda Bir)' },
                                    ]}
                                    value={(med as any).usage_frequency_code || ''}
                                    onChange={(value) => updateMedication(index, 'usage_frequency_code', value || '')}
                                    size="sm"
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base:12, md:6 }}>
                              <TextInput 
                                label="Süre" 
                                placeholder="Örn: 7 gün" 
                                value={med.duration} 
                                onChange={(e) => updateMedication(index, 'duration', e.currentTarget.value)} 
                                size="sm" 
                              />
                            </Grid.Col>
                            <Grid.Col span={{ base: 12, md: 6 }}>
                              <Select
                                  label="Form/Uygulama Yolu"
                                  placeholder="Örn: Tablet, Süspansiyon, I.V."
                                  data={[
                                      { value: 'Tablet', label: 'Tablet' },
                                      { value: 'Süspansiyon', label: 'Süspansiyon' },
                                      { value: 'Kapsül', label: 'Kapsül' },
                                      { value: 'IM', label: 'I.M. (Kas İçi)' },
                                      { value: 'IV', label: 'I.V. (Damar İçi)' },
                                      { value: 'Topikal Krem', label: 'Topikal Krem' },
                                  ]}
                                  value={med.form || ''}
                                  onChange={(value) => updateMedication(index, 'form', value || '')}
                                  searchable
                                  size="sm"
                              />
                          </Grid.Col>
                          </Grid>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Stack>
              </Box>

              <Divider my="sm" />

              {/* Notlar */}
              <Textarea
                label="Notlar"
                placeholder="Ek notlar veya talimatlar..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.currentTarget.value })}
                minRows={4}
                size="md"
              />

              {/* Butonlar */}
              <Group justify="flex-end" mt="xl">
                <Button variant="default" onClick={() => navigate('/prescriptions')} size="md">
                  İptal
                </Button>
                <Button 
                  type="submit" 
                  loading={loading} 
                  leftSection={<IconDeviceFloppy size={18} />} 
                  size="md" 
                  color="blue"
                >
                  {isEditMode ? 'Güncelle' : 'Kaydet'}
                </Button>
              </Group>
            </Stack>
          </form>
        </Paper>
      </Stack>

      {/* Doz Hesaplama Modal */}
      <Modal
        opened={dosageModalOpen}
        onClose={() => {
          setDosageModalOpen(false);
          setCalculatedDosage(null);
          setSelectedMedIndex(null);
        }}
        title={
          <Group gap="xs">
            <IconCalculator size={24} color="#0072B0" />
            <Text fw={600} size="lg">Doz Hesaplayıcı</Text>
          </Group>
        }
        size="lg"
      >
        <Stack gap="md">
          {calculatingDosage ? (
            <Center p="xl">
              <Stack align="center" gap="md">
                <Loader size="lg" color="blue" />
                <Text size="sm" c="dimmed">Doz hesaplanıyor...</Text>
              </Stack>
            </Center>
          ) : calculatedDosage ? (
            <>
              <Paper p="md" withBorder style={{ backgroundColor: '#f0f7ff' }}>
                <Stack gap="xs">
                  <Group justify="space-between">
                    <Text fw={500}>İlaç:</Text>
                    <Text fw={600} c="blue">{calculatedDosage.medication}</Text>
                  </Group>
                  <Group justify="space-between">
                    <Text fw={500}>Hasta Kilosu:</Text>
                    <Text>{calculatedDosage.patient_info.weight} kg</Text>
                  </Group>
                  {calculatedDosage.patient_info.age && (
                    <Group justify="space-between">
                      <Text fw={500}>Hasta Yaşı:</Text>
                      <Text>{calculatedDosage.patient_info.age} yaş</Text>
                    </Group>
                  )}
                </Stack>
              </Paper>

              <Divider />

              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Parametre</Table.Th>
                    <Table.Th>Değer</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {calculatedDosage.calculation.min_dose && (
                    <Table.Tr>
                      <Table.Td fw={500}>Minimum Doz</Table.Td>
                      <Table.Td>{calculatedDosage.calculation.min_dose}</Table.Td>
                    </Table.Tr>
                  )}
                  {calculatedDosage.calculation.recommended_dose && (
                    <Table.Tr style={{ backgroundColor: '#e7f5ff' }}>
                      <Table.Td fw={600}>Önerilen Doz</Table.Td>
                      <Table.Td fw={600} c="blue">
                        {calculatedDosage.calculation.recommended_dose}
                      </Table.Td>
                    </Table.Tr>
                  )}
                  {calculatedDosage.calculation.dose && !calculatedDosage.calculation.recommended_dose && (
                    <Table.Tr style={{ backgroundColor: '#e7f5ff' }}>
                      <Table.Td fw={600}>Doz</Table.Td>
                      <Table.Td fw={600} c="blue">
                        {calculatedDosage.calculation.dose}
                      </Table.Td>
                    </Table.Tr>
                  )}
                  {calculatedDosage.calculation.max_dose && (
                    <Table.Tr>
                      <Table.Td fw={500}>Maksimum Doz</Table.Td>
                      <Table.Td>{calculatedDosage.calculation.max_dose}</Table.Td>
                    </Table.Tr>
                  )}
                  {calculatedDosage.calculation.max_daily_dose && (
                    <Table.Tr>
                      <Table.Td fw={500}>Maksimum Günlük Doz</Table.Td>
                      <Table.Td>{calculatedDosage.calculation.max_daily_dose}</Table.Td>
                    </Table.Tr>
                  )}
                  <Table.Tr>
                    <Table.Td fw={500}>Sıklık</Table.Td>
                    <Table.Td>{calculatedDosage.calculation.frequency}</Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td fw={500}>Süre</Table.Td>
                    <Table.Td>{calculatedDosage.calculation.duration}</Table.Td>
                  </Table.Tr>
                  {calculatedDosage.calculation.age_range && (
                    <Table.Tr>
                      <Table.Td fw={500}>Yaş Aralığı</Table.Td>
                      <Table.Td>{calculatedDosage.calculation.age_range}</Table.Td>
                    </Table.Tr>
                  )}
                  {calculatedDosage.calculation.calculation_base && (
                    <Table.Tr>
                      <Table.Td fw={500}>Hesaplama</Table.Td>
                      <Table.Td>
                        <Text size="xs" c="dimmed">
                          {calculatedDosage.calculation.calculation_base}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  )}
                </Table.Tbody>
              </Table>

              {calculatedDosage.calculation.notes && (
                <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light">
                  <Text size="sm" fw={500} mb={4}>Notlar:</Text>
                  <Text size="sm">{calculatedDosage.calculation.notes}</Text>
                </Alert>
              )}

              {calculatedDosage.contraindications && (
                <Alert icon={<IconAlertTriangle size={16} />} color="red" variant="light">
                  <Text size="sm" fw={500} mb={4}>Kontrendikasyonlar:</Text>
                  <Text size="sm">{calculatedDosage.contraindications}</Text>
                </Alert>
              )}

              {calculatedDosage.warnings && (
                <Alert icon={<IconAlertTriangle size={16} />} color="orange" variant="light">
                  <Text size="sm" fw={500} mb={4}>Uyarılar:</Text>
                  <Text size="sm">{calculatedDosage.warnings}</Text>
                </Alert>
              )}

              <Group justify="flex-end" mt="md">
                <Button 
                  variant="default" 
                  onClick={() => {
                    setDosageModalOpen(false);
                    setCalculatedDosage(null);
                    setSelectedMedIndex(null);
                  }}
                >
                  İptal
                </Button>
                <Button 
                  onClick={applyCalculatedDosage} 
                  leftSection={<IconCheck size={16} />} 
                  color="green"
                >
                  Dozu Uygula
                </Button>
              </Group>
            </>
          ) : null}
        </Stack>
      </Modal>
    </Box>
  );
};

export default PrescriptionForm;