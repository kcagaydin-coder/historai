import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  TextInput,
  FileInput,
  Button,
  Group,
  Title,
  Paper,
  Select,
  Textarea,
  Loader,
  Flex,
  Divider,
  Text,
  Switch,
  MultiSelect,
  Stack
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { notifications } from '@mantine/notifications';
import { useForm } from '@mantine/form';
import { IconCheck, IconX, IconArrowLeft, IconDeviceFloppy, IconUpload } from '@tabler/icons-react';
import { patientService, Patient, PatientUpdate, EditPatientFormData } from '../../services/patientService';
import { patientDocumentService, UploadDocumentDTO } from '../../services/patientDocumentService';

const EditPatient = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [dropdownOptions, setDropdownOptions] = useState<{ [key: string]: { value: string; label: string }[] }>({});
  const [allPatients, setAllPatients] = useState<{ value: string; label: string }[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const form = useForm<EditPatientFormData>({
    initialValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone_number: '',
      identity_number: '',
      birth_date: null,
      gender: '',
      blood_type: '',
      important_note: '',
      insurance_provider: '',
      insurance_number: '',
      title: '',
      how_found: '',
      referred_by_patient_id: '',
      height: '',
      weight: '',

      home_address: '',
      city: '',

      emergency_contact_first_name: '',
      emergency_contact_phone: '',

      current_medication: [],
      disease_details: '',
      allergy_details: '',
      last_dental_visit: null,
      previous_dentist: '',
      dental_complaint: '',
      previoustreatments: '',

      allergies: [],
      chronicDiseases: [],
      bad_habits: [],
      bad_habits_details: '',
      hasDentalHistory: false,
      previousDentist: '',
    },
    validate: {
      first_name: (value) => (!value?.trim() ? 'Ad alanı zorunludur' : null),
      last_name: (value) => (!value?.trim() ? 'Soyad alanı zorunludur' : null),
      email: (value) => (value && !/^\S+@\S+\.\S+$/.test(value) ? 'Geçerli bir e-posta adresi giriniz' : null),
      phone_number: (value) => (!value?.trim() ? 'Telefon numarası zorunludur' : null),
      identity_number: (value) => (value && value.length !== 11 ? 'TC kimlik numarası 11 haneli olmalıdır' : null),
    },
  });

  useEffect(() => {
    fetchOptions();
    fetchAllPatients();
    if (id) fetchPatient(parseInt(id));
  }, [id]);

  const fetchOptions = async () => {
    try {
      const options = await patientService.getDropdownOptions();
      const grouped: { [key: string]: { value: string; label: string }[] } = {};
      options.forEach(opt => {
        if (!grouped[opt.category]) grouped[opt.category] = [];
        grouped[opt.category].push({ value: opt.value, label: opt.label });
      });
      setDropdownOptions(grouped);
    } catch (error) {
      console.error('Dropdown seçenekleri alınamadı', error);
    }
  };

  const fetchAllPatients = async () => {
    try {
      const patients = await patientService.getAllPatients();
      const patientOptions = patients.map((p: Patient) => ({
        value: p.id.toString(),
        label: `${p.first_name} ${p.last_name} (${p.identity_number})`
      }));
      setAllPatients(patientOptions);
    } catch (error) {
      console.error('Hasta listesi alınamadı', error);
    }
  };

  const convertLabelToValue = (labelText: string, category: string): string[] => {
    if (!labelText) return [];
    
    const categoryOptions = dropdownOptions[category] || [];
    const labels = labelText.split(',').map(s => s.trim());
    
    return labels.map(label => {
      const option = categoryOptions.find(opt => opt.label === label);
      return option ? option.value : label;
    });
  };

  const convertValueToLabel = (selectedValues: string[], category: string): string => {
    if (!selectedValues || selectedValues.length === 0) return '';
    
    const categoryOptions = dropdownOptions[category] || [];
    const labels = selectedValues.map(value => {
      if (value === 'diger') return value;
      const option = categoryOptions.find(opt => opt.value === value);
      return option ? option.label : value;
    });
    
    return labels.join(', ');
  };

  const uploadFilesManually = async (patientId: number) => {
    if (files.length === 0) return;

    try {
      setUploadingFiles(true);
      const uploadPromises = files.map(file => {
        const uploadData: UploadDocumentDTO = {
          patient_id: patientId,
          name: file.name,
          description: 'Hasta düzenleme sayfasından yüklendi',
          file: file
        };
        return patientDocumentService.upload(uploadData);
      });

      await Promise.all(uploadPromises);
      setFiles([]);
      
      notifications.show({
        title: 'Başarılı',
        message: 'Belgeler başarıyla eklendi',
        color: 'green',
        icon: <IconCheck />
      });
    } catch (error) {
      notifications.show({
        title: 'Hata',
        message: 'Bazı belgeler yüklenemedi',
        color: 'red',
        icon: <IconX />
      });
    } finally {
      setUploadingFiles(false);
    }
  };

  const fetchPatient = async (patientId: number) => {
    try {
      setLoading(true);
      const patientData = await patientService.getPatientById(patientId);
      setPatient(patientData);
  
      form.setValues({
        first_name: patientData.first_name || '',
        last_name: patientData.last_name || '',
        email: patientData.email || '',
        phone_number: patientData.phone_number || '',
        identity_number: patientData.identity_number || '',
        birth_date: patientData.birth_date ? new Date(patientData.birth_date) : null,
        gender: patientData.gender || '',
        blood_type: patientData.blood_type || '',
        important_note: patientData.important_note || '',
        insurance_provider: patientData.insurance_provider || '',
        insurance_number: patientData.insurance_number || '',
        title: patientData.title || '',
        how_found: patientData.how_found || '',
        referred_by_patient_id: patientData.referred_by_patient_id?.toString() || '',
        height: (patientData as any).height || '',
        weight: (patientData as any).weight || '',
  
        home_address: patientData.contact_info?.home_address || '',
        city: patientData.contact_info?.city || '',
  
        emergency_contact_first_name: patientData.emergency_contact?.first_name || '',
        emergency_contact_phone: patientData.emergency_contact?.phone_number || '',
  
        current_medication: convertLabelToValue(patientData.anamnesis?.current_medication || '', 'medications'),
        disease_details: patientData.anamnesis?.disease_details || '',
        allergy_details: patientData.anamnesis?.allergy_details || '',
        last_dental_visit: patientData.anamnesis?.last_dental_visit ? new Date(patientData.anamnesis.last_dental_visit) : null,
        previous_dentist: patientData.anamnesis?.previous_dentist || '',
        dental_complaint: (patientData.anamnesis as any)?.dental_complaint || '',
        previoustreatments: (patientData.anamnesis as any)?.previoustreatments || '',

  
        allergies: convertLabelToValue(patientData.anamnesis?.allergy_details || '', 'allergies'),
        chronicDiseases: convertLabelToValue(patientData.anamnesis?.disease_details || '', 'chronicDiseases'),
        bad_habits: convertLabelToValue(patientData.anamnesis?.bad_habits || '', 'bad_habits'),
        bad_habits_details: patientData.anamnesis?.bad_habits || '',
        hasDentalHistory: !!patientData.anamnesis?.previous_dentist,
        previousDentist: patientData.anamnesis?.previous_dentist || '',
      });
    } catch (error) {
      console.error('Hasta verisi getirme hatası:', error);
      notifications.show({
        title: 'Hata',
        message: 'Hasta bilgileri yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />,
      });
      navigate('/patients');
    } finally {
      setLoading(false);
    }
  };  

  const handleSubmit = async (values: EditPatientFormData) => {
    if (!id) return;
  
    // Tarih formatlama yardımcı fonksiyonu
    const formatDateOnly = (date: Date | null): string | null => {
      if (!date) return null;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
  
    const updatePayload: PatientUpdate = {
      patient: {
        first_name: values.first_name,
        last_name: values.last_name,
        phone_number: values.phone_number,
        email: values.email,
        birth_date: formatDateOnly(values.birth_date),
        gender: values.gender,
        important_note: values.important_note,
        blood_type: values.blood_type,
        identity_number: values.identity_number,
        insurance_provider: values.insurance_provider,
        insurance_number: values.insurance_number,
        title: values.title,
        how_found: values.how_found,
        referred_by_patient_id: values.referred_by_patient_id ? parseInt(values.referred_by_patient_id) : undefined,
        height: values.height || undefined,
        weight: values.weight || undefined,
      },
      contact_info: {
        home_address: values.home_address,
        city: values.city,
        email: values.email,
      },
      anamnesis: {
        current_medication: values.current_medication.length
          ? values.current_medication.includes('diger')
            ? ''
            : convertValueToLabel(values.current_medication, 'medications')
          : '',
        
        dental_complaint: values.dental_complaint || '',
        previoustreatments: values.previoustreatments || '',
  
        disease_details: values.chronicDiseases.length
          ? values.chronicDiseases.includes('diger')
            ? values.disease_details
            : convertValueToLabel(values.chronicDiseases, 'chronicDiseases')
          : values.disease_details || '',
        
        allergy_details: values.allergies.length
          ? values.allergies.includes('diger')
            ? values.allergy_details
            : convertValueToLabel(values.allergies, 'allergies')
          : values.allergy_details || '',
        
        bad_habits: values.bad_habits.length
          ? values.bad_habits.includes('diger')
            ? values.bad_habits_details
            : convertValueToLabel(values.bad_habits, 'bad_habits')
          : values.bad_habits_details || '',
        
        last_dental_visit: formatDateOnly(values.last_dental_visit),
        previous_dentist: values.hasDentalHistory ? values.previousDentist || '' : '',
      } as any,
      emergency_contact: {
        first_name: values.emergency_contact_first_name,
        phone_number: values.emergency_contact_phone,
      },
    };
  
    try {
      setSaving(true);
      await patientService.updatePatient(parseInt(id!), updatePayload);
  
      if (files.length > 0) {
        await uploadFilesManually(parseInt(id!));
      }
  
      notifications.show({
        title: 'Başarılı',
        message: 'Hasta bilgileri ve belgeler güncellendi',
        color: 'green',
        icon: <IconCheck />,
      });
  
      navigate('/patients');
    } catch (error) {
      console.error('Hasta güncelleme hatası:', error);
      notifications.show({
        title: 'Hata',
        message: 'Hasta güncellenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => navigate('/patients');

  if (loading) {
    return (
      <Container size="md" px="xs">
        <Flex justify="center" align="center" h={400}>
          <Loader />
        </Flex>
      </Container>
    );
  }

  if (!patient) {
    return (
      <Container size="md" px="xs">
        <Flex justify="center" align="center" h={400} direction="column">
          <Text size="lg" c="dimmed">Hasta bulunamadı</Text>
          <Button mt="md" leftSection={<IconArrowLeft size={16} />} onClick={handleCancel}>
            Hasta Listesine Dön
          </Button>
        </Flex>
      </Container>
    );
  }

  return (
    <Container size="lg" px="xs">
      <Paper p="md" withBorder>
        <Group justify="space-between" mb="md">
          <Title order={2}>Hasta Düzenle</Title>
          <Button
            variant="subtle"
            leftSection={<IconArrowLeft size={16} />}
            onClick={handleCancel}
          >
            Geri Dön
          </Button>
        </Group>

        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Divider mb="md" label="Temel Bilgiler" labelPosition="center" />

          <Group grow mb="md">
            <TextInput label="Ad" {...form.getInputProps('first_name')} required />
            <TextInput label="Soyad" {...form.getInputProps('last_name')} required />
          </Group>

          <Group grow mb="md">
            <TextInput label="TC Kimlik No" {...form.getInputProps('identity_number')} />
            <TextInput label="Telefon" {...form.getInputProps('phone_number')} required />
          </Group>

          <Group grow mb="md">
            <TextInput label="E-posta" {...form.getInputProps('email')} />
            <DateInput
              label="Doğum Tarihi"
              placeholder="Doğum tarihini seçiniz"
              locale="tr"
              maxDate={new Date()}
              {...form.getInputProps('birth_date')}
            />
          </Group>

          <Group grow mb="md">
            <Select
              label="Cinsiyet"
              placeholder="Cinsiyet seçiniz"
              data={[
                { value: 'male', label: 'Erkek' },
                { value: 'female', label: 'Kadın' },
                { value: 'other', label: 'Diğer' },
              ]}
              {...form.getInputProps('gender')}
            />
            <Select
              label="Kan Grubu"
              placeholder="Kan grubu seçiniz"
              data={dropdownOptions['bloodType']?.filter(opt => opt.value !== 'diger') || []}
              {...form.getInputProps('blood_type')}
            />
          </Group>

          <Group grow mb="md">
            <TextInput
              label="Boy (cm)"
              placeholder="Örn: 175"
              type="number"
              {...form.getInputProps('height')}
            />
            <TextInput
              label="Kilo (kg)"
              placeholder="Örn: 70"
              type="number"
              {...form.getInputProps('weight')}
            />
          </Group>

          <Group grow mb="md">
            <Select
              label="Unvan (Sayın, Dr., Avukat vs.)"
              placeholder="Seçiniz"
              data={dropdownOptions['title'] || []}
              {...form.getInputProps('title')}
            />
            <Select
              label="Bize Nasıl Ulaştı"
              placeholder="Seçiniz"
              data={dropdownOptions['how_found'] || []}
              {...form.getInputProps('how_found')}
            />
          </Group>

          {form.values.how_found === 'gecenHasta' && (
            <Select
              label="Öneren Hasta"
              placeholder="Hasta seçiniz"
              data={allPatients}
              {...form.getInputProps('referred_by_patient_id')}
              searchable
              clearable
              mb="md"
            />
          )}

          <Textarea label="Önemli Not" {...form.getInputProps('important_note')} mb="md" />

          <Divider my="md" label="İletişim Bilgileri" labelPosition="center" />
          <TextInput label="Ev Adresi" {...form.getInputProps('home_address')} mb="md" />
          <TextInput label="Şehir" {...form.getInputProps('city')} mb="md" />

          <Divider my="md" label="Acil Durum İletişim" labelPosition="center" />
          <Group grow mb="md">
            <TextInput
              label="Acil Durum Kişisi"
              {...form.getInputProps('emergency_contact_first_name')}
            />
            <TextInput
              label="Acil Durum Telefonu"
              {...form.getInputProps('emergency_contact_phone')}
            />
          </Group>

          <Divider my="md" label="Anamnez Bilgileri" labelPosition="center" />
          
          <Textarea
            label="Dental Şikayet"
            placeholder="Hastanın dental şikayetlerini yazınız"
            {...form.getInputProps('dental_complaint')}
            minRows={3}
            mb="md"
          />

          <MultiSelect
            label="Şu anki İlaç Kullanımı"
            placeholder="İlaçları seçiniz"
            data={dropdownOptions['medications'] || []}
            {...form.getInputProps('current_medication')}
            clearable
            searchable
            mb="md"
          />

          <MultiSelect
            label="Alerjiler"
            placeholder="Alerjileri seçiniz"
            data={dropdownOptions['allergies'] || []}
            {...form.getInputProps('allergies')}
            clearable
            searchable
            mb="md"
          />
          {form.values.allergies.includes('diger') && (
            <TextInput
              label="Diğer Alerji"
              placeholder="Alerjiyi belirtiniz"
              {...form.getInputProps('allergy_details')}
              mb="md"
            />
          )}

          <MultiSelect
            label="Kronik Hastalık"
            placeholder="Hastalıkları seçiniz"
            data={dropdownOptions['chronicDiseases'] || []}
            {...form.getInputProps('chronicDiseases')}
            clearable
            searchable
            mb="md"
          />
          {form.values.chronicDiseases.includes('diger') && (
            <TextInput
              label="Diğer Kronik Hastalık"
              placeholder="Hastalığı belirtiniz"
              {...form.getInputProps('disease_details')}
              mb="md"
            />
          )}

          <MultiSelect
            label="Kötü Alışkanlıklar"
            placeholder="Alışkanlıkları seçiniz"
            data={dropdownOptions['bad_habits'] || []}
            {...form.getInputProps('bad_habits')}
            clearable
            searchable
            mb="md"
          />
          {form.values.bad_habits.includes('diger') && (
            <TextInput
              label="Diğer Alışkanlık"
              placeholder="Alışkanlığı belirtiniz"
              {...form.getInputProps('bad_habits_details')}
              mb="md"
            />
          )}

          <Switch
            label="Önceki diş tedavisi var mı?"
            {...form.getInputProps('hasDentalHistory', { type: 'checkbox' })}
            mb="md"
          />

          {form.values.hasDentalHistory && (
            <>
              <TextInput
                label="Önceki Diş Hekimi"
                placeholder="Önceki diş hekiminin adı"
                {...form.getInputProps('previousDentist')}
                mb="md"
              />
              <Textarea
                label="Önceden yapılan işlemler"
                placeholder="Örnek: Kanal tedavisi, diş taşı temizliği, dolgu..."
                minRows={3}
                {...form.getInputProps('previoustreatments')}
                mb="md"
              />
              <DateInput
                label="Son Diş Muayenesi"
                placeholder="Tarih seçiniz"
                locale="tr"
                {...form.getInputProps('last_dental_visit')}
                mb="md"
              />
            </>
          )}

          <Divider my="md" label="Dosya ve Belgeler" labelPosition="center" />

          <Stack gap="xs" mb="md">
            <FileInput
              label="Yeni Belge Ekle"
              placeholder="Dosyaları seçiniz (Röntgen, Rapor vb.)"
              leftSection={<IconUpload size={14} />}
              multiple
              accept="image/*, application/pdf"
              value={files}
              onChange={setFiles}
            />
            {files.length > 0 && (
              <Text size="xs" c="blue" fw={500}>
                {files.length} yeni dosya güncellendiğinde yüklenecek.
              </Text>
            )}
          </Stack>

          <Divider my="md" label="Sigorta Bilgileri" labelPosition="center" />
          <Group grow mb="md">
            <TextInput label="Sigorta Sağlayıcısı" {...form.getInputProps('insurance_provider')} />
            <TextInput label="Sigorta Numarası" {...form.getInputProps('insurance_number')} />
          </Group>

          <Group justify="flex-end" mt="xl">
            <Button variant="outline" onClick={handleCancel} disabled={saving}>
              İptal
            </Button>
            <Button type="submit" loading={saving} leftSection={<IconDeviceFloppy size={16} />}>
              Güncelle
            </Button>
          </Group>
        </form>
      </Paper>
    </Container>
  );
};

export default EditPatient;