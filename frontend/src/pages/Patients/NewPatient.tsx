import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TextInput,
  Textarea,
  Button,
  Group,
  Box,
  Title,
  Select,
  Container,
  SimpleGrid,
  Divider,
  Paper,
  Text,
  Grid,
  FileInput,
  Stepper,
  Stack,
  Switch,
  Flex,
  MultiSelect,
  Radio,
  Alert
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconUpload, IconUserPlus, IconCheck, IconArrowLeft, IconArrowRight, IconX, IconSend, IconAlertCircle } from '@tabler/icons-react';
import { patientService , PatientCreate, Patient} from '../../services/patientService';
import { patientDocumentService, UploadDocumentDTO } from '../../services/patientDocumentService';

const NewPatient = () => {
  const navigate = useNavigate();
  const [active, setActive] = useState(0);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [dropdownOptions, setDropdownOptions] = useState<{ [key: string]: { value: string; label: string }[] }>({});
  const [allPatients, setAllPatients] = useState<{ value: string; label: string }[]>([]);
  const [sendAnamnesisLink, setSendAnamnesisLink] = useState('both');

  const form = useForm({
    initialValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: null as Date | null,
      gender: '',
      address: '',
      city: '',
      postalCode: '',
      country: 'Türkiye',
      bloodType: '',
      allergies: [] as string[],
      chronicDiseases: [] as string[],
      medications: [] as string[],
      hasDentalHistory: false,
      previousDentist: '',
      lastDentalVisit: null as string | null,
      emergencyContactName: '',
      emergencyContactPhone: '',
      insuranceProvider: '',
      insuranceNumber: '',
      notes: '',
      agreesToTerms: false,
      identityNumber: '',
      protocolNumber: '',
      doctorId: null,
      patientGroup: '',
      importantNote: '',
      profession: '',
      reference: '',
      faceShape: '',
      patientType: '',
      healthType: '',
      discountPercentage: 0,
      birthPlace: '',
      smsPermission: false,
      nationality: '',
      secondary_phone: '',
      work_phone:'',
      home_phone:'',
      fax:'',
      district:'',
      neighborhood:'',
      work_address:'',
      current_treatment:'',
      how_found:'',
      how_found_details:'',
      referred_by_patient_id:'',
      title:'',
      title_details:'',
      bad_habits: [] as string[],
      bad_habits_details: '',
      allergy_details: '',
      disease_details: '',
      medications_details: '',
      dental_complaint: '',
      height: '',
      weight: '',
      previoustreatments: ''
    },

    validate: {
      firstName: (value: string) => (value.length < 2 ? 'İsim en az 2 karakter olmalıdır' : null),
      lastName: (value: string) => (value.length < 2 ? 'Soyisim en az 2 karakter olmalıdır' : null),
      email: (value: string) => {
        if (!value) return null;
        return /^\S+@\S+$/.test(value) ? null : 'Geçerli bir e-posta adresi giriniz';
      },
      phone: (value: string) => (value.length < 10 ? 'Geçerli bir telefon numarası giriniz' : null),
      dateOfBirth: (value: Date | null) => (!value ? 'Doğum tarihi gereklidir' : null),
      gender: (value: string) => (!value ? 'Cinsiyet seçiniz' : null),
      emergencyContactName: (value: string) => (value.length < 2 ? 'Acil durum kişisi adı gereklidir' : null),
      emergencyContactPhone: (value: string) => (value.length < 10 ? 'Geçerli bir telefon numarası giriniz' : null),
      agreesToTerms: (value: boolean) => (value ? null : 'Devam etmek için şartları kabul etmelisiniz'),
      identityNumber: (value: string) => {
        if (!value || value.trim().length === 0) return 'TC Kimlik No gereklidir';
        if (!/^\d{11}$/.test(value)) return 'TC Kimlik No 11 haneli olmalıdır';
        return null;
      },
    },
  });

  useEffect(() => {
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

    fetchOptions();
    fetchAllPatients();
  }, []);

  const uploadPatientFiles = async (patientId: number) => {
    if (files.length === 0) return;
  
    try {
      setUploadLoading(true);
      const uploadPromises = files.map(file => {
        const uploadData: UploadDocumentDTO = {
          patient_id: patientId,
          name: file.name,
          description: 'Hasta kayıt formundan yüklendi',
          file: file
        };
        return patientDocumentService.upload(uploadData);
      });
  
      await Promise.all(uploadPromises);
      
      notifications.show({
        title: 'Başarılı',
        message: `${files.length} adet belge başarıyla yüklendi`,
        color: 'green',
        icon: <IconCheck />
      });
    } catch (error: any) {
      console.error('Dosyalar yüklenirken hata:', error);
      notifications.show({
        title: 'Hata',
        message: 'Belgelerden bazıları yüklenemedi.',
        color: 'red',
        icon: <IconX />
      });
    } finally {
      setUploadLoading(false);
    }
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

  const canSendAnamnesis = () => {
    if (sendAnamnesisLink === 'both') return form.values.phone && form.values.email;
    if (sendAnamnesisLink === 'sms') return form.values.phone;
    if (sendAnamnesisLink === 'email') return form.values.email;
    return false;
  };

  const nextStep = () => {
    if (active === 0) {
      const fieldsToCheck = ['firstName', 'lastName', 'email', 'phone', 'dateOfBirth', 'gender', 'identityNumber'] as const;
      let hasError = false;
      fieldsToCheck.forEach((field) => {
        if (form.validateField(field).error) hasError = true;
      });
      if (!hasError) setActive((current) => current + 1);
    } 
    else if (active === 1) {
      const fieldsToCheck = ['emergencyContactName', 'emergencyContactPhone'] as const;
      let hasError = false;
      fieldsToCheck.forEach((field) => {
        if (form.validateField(field).error) hasError = true;
      });
      if (!hasError) setActive((current) => current + 1);
    } 
    else if (active === 2) {
      setActive((current) => current + 1);
    } 
    else if (active === 3) {
      if (!form.values.agreesToTerms) {
        form.setFieldError('agreesToTerms', 'Devam etmek için şartları kabul etmelisiniz');
        notifications.show({
          title: 'Onay Gerekli',
          message: 'Lütfen kişisel verilerin işlenmesine izin verdiğinizi onaylayın.',
          color: 'orange',
        });
        return;
      }
      setActive((current) => current + 1);
    } 
    else if (active < 4) {
      setActive((current) => current + 1);
    }
  };

  const prevStep = () => setActive((current) => current - 1);  

  const handleSubmit = async () => {
    form.validate();
    if (!form.isValid()) return;

    if (!canSendAnamnesis()) {
      notifications.show({
        title: 'Uyarı',
        message: 'Seçilen anamnez gönderim yöntemi için gerekli iletişim bilgileri eksik',
        color: 'orange',
        icon: <IconAlertCircle />
      });
      return;
    }
  
    const formatDateOnly = (date: Date | null): string => {
      if (!date) return '';
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
  
    const patientData: PatientCreate = {
      first_name: form.values.firstName,
      last_name: form.values.lastName,
      phone_number: form.values.phone,
      identity_number: form.values.identityNumber,
      email: form.values.email || '',
      birth_date: formatDateOnly(form.values.dateOfBirth),
      birth_place: form.values.birthPlace || '',
      gender:
        form.values.gender === 'erkek'
          ? 'male'
          : form.values.gender === 'kadın'
          ? 'female'
          : 'other',
      protocol_number: form.values.protocolNumber || '',
      doctor_id: form.values.doctorId || null,
      patient_group: form.values.patientGroup || '',
      important_note: form.values.importantNote || '',
      profession: form.values.profession || '',
      reference: form.values.reference || '',
      face_shape: form.values.faceShape || '',
      patient_type: form.values.patientType || '',
      health_type: form.values.healthType || '',
      discount_percentage: Number(form.values.discountPercentage) || 0,
      sms_permission: form.values.smsPermission || true,
      nationality: form.values.nationality || '',
      blood_type: form.values.bloodType || '',
      how_found:
        form.values.how_found === 'diger'
          ? form.values.how_found_details || ''
          : form.values.how_found || '',
      referred_by_patient_id: form.values.referred_by_patient_id 
        ? parseInt(form.values.referred_by_patient_id) 
        : undefined,
      title:
        form.values.title === 'diger'
          ? form.values.title_details || ''
          : form.values.title || '',
  
      address: form.values.address || '',
      city: form.values.city || '',
      district: form.values.district || '',
      neighborhood: form.values.neighborhood || '',
      secondary_phone: form.values.secondary_phone || '',
      work_phone: form.values.work_phone || '',
      home_phone: form.values.home_phone || '',
      fax: form.values.fax || '',
      work_address: form.values.work_address || '',
  
      current_treatment: false,
      current_medication: form.values.medications?.includes('diger')
        ? form.values.medications_details || ''
        : convertValueToLabel(form.values.medications, 'medications'),
    
      has_disease: !!form.values.chronicDiseases,
      disease_details: form.values.chronicDiseases.includes('diger')
        ? form.values.disease_details || ''
        : convertValueToLabel(form.values.chronicDiseases, 'chronicDiseases'),
    
      allergy_details: form.values.allergies.includes('diger')
        ? form.values.allergy_details || ''
        : convertValueToLabel(form.values.allergies, 'allergies'),
    
      bad_habits: form.values.bad_habits.includes('diger')
        ? form.values.bad_habits_details || ''
        : convertValueToLabel(form.values.bad_habits, 'bad_habits'),
  
      dental_complaint: form.values.dental_complaint || '',
  
      radiotherapy: false,
      bleeding_problem: false,
      other_medical_issues: '',
      pregnancy_info: '',
      has_dental_history: form.values.hasDentalHistory || false,
      previous_dentist: form.values.previousDentist || '',
      last_dental_visit: form.values.lastDentalVisit 
        ? formatDateOnly(new Date(form.values.lastDentalVisit))
        : null,
  
      emergency_contact_name: form.values.emergencyContactName || '',
      emergency_contact_last_name: '',
      emergency_contact_phone: form.values.emergencyContactPhone || '',
      emergency_contact_relationship: '',
  
      insurance_provider: form.values.insuranceProvider || '',
      insurance_number: form.values.insuranceNumber || '',
      notes: form.values.notes || '',
      agrees_to_terms: form.values.agreesToTerms || false,
      height: form.values.height || '',
      weight: form.values.weight || '',
      previoustreatments: form.values.previoustreatments || '',
      send_anamnesis_link: sendAnamnesisLink
    };
  
    console.log('Gönderilecek hasta verisi:', patientData);
  
    try {
      setUploadLoading(true);
      const response = await patientService.createPatient(patientData);
      
      const newPatientId = response?.id || (response as any)?.data?.id;
  
      if (files.length > 0 && newPatientId) {
        console.log("Dosyalar yükleniyor, Hasta ID:", newPatientId);
        await uploadPatientFiles(newPatientId);
      }

      const successMessage = sendAnamnesisLink !== 'none' 
        ? 'Hasta kaydı tamamlandı ve anamnez formu gönderildi' 
        : 'Hasta kaydı başarıyla tamamlandı';
  
      notifications.show({
        title: 'Başarılı',
        message: successMessage,
        color: 'green',
        icon: <IconCheck />
      });
      
      navigate('/patients');
    } catch (error) {
      console.error('Kayıt hatası:', error);
      notifications.show({
        title: 'Hata',
        message: 'İşlem sırasında bir hata oluştu',
        color: 'red',
        icon: <IconX />
      });
    } finally {
      setUploadLoading(false);
    }
  };
  
  return (
    <Container size="xl" px="xs">
      <Paper p="md" radius="md" withBorder>
        <Title order={2} mb="md">Yeni Hasta Kaydı</Title>
        
        <Stepper active={active} onStepClick={setActive} allowNextStepsSelect={false}>
          <Stepper.Step label="Kişisel Bilgiler" description="Temel bilgiler">
            <Box mt="xl">
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                <TextInput
                  withAsterisk
                  label="İsim"
                  placeholder="İsim giriniz"
                  {...form.getInputProps('firstName')}
                />
                <TextInput
                  withAsterisk
                  label="Soyisim"
                  placeholder="Soyisim giriniz"
                  {...form.getInputProps('lastName')}
                />
                <TextInput
                  withAsterisk
                  label="TC Kimlik No"
                  placeholder="TC Kimlik No giriniz"
                  {...form.getInputProps('identityNumber')}
                />
                <DateInput
                  withAsterisk
                  label="Doğum Tarihi"
                  placeholder="Doğum tarihi seçiniz"
                  clearable
                  {...form.getInputProps('dateOfBirth')}
                />
                <Select
                  withAsterisk
                  label="Cinsiyet"
                  placeholder="Cinsiyet seçiniz"
                  data={[
                    { value: 'erkek', label: 'Erkek' },
                    { value: 'kadın', label: 'Kadın' },
                    { value: 'diğer', label: 'Diğer' },
                  ]}
                  {...form.getInputProps('gender')}
                />
                <TextInput
                  label="E-posta"
                  placeholder="ornek@email.com"
                  {...form.getInputProps('email')}
                  description="Anamnez formu göndermek için gereklidir"
                />
                <TextInput
                  withAsterisk
                  label="Telefon"
                  placeholder="5XX XXX XX XX"
                  {...form.getInputProps('phone')}
                  description="Anamnez formu göndermek için gereklidir"
                />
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
              </SimpleGrid>
            </Box>
          </Stepper.Step>
          
          <Stepper.Step label="İletişim Bilgileri" description="Adres ve acil durum">
            <Box mt="xl">
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                <TextInput
                  label="Adres"
                  placeholder="Adres giriniz"
                  {...form.getInputProps('address')}
                />
                <Grid>
                  <Grid.Col span={7}>
                    <TextInput
                      label="Şehir"
                      placeholder="Şehir giriniz"
                      {...form.getInputProps('city')}
                    />
                  </Grid.Col>
                  <Grid.Col span={5}>
                    <TextInput
                      label="Posta Kodu"
                      placeholder="Posta kodu"
                      {...form.getInputProps('postalCode')}
                    />
                  </Grid.Col>
                </Grid>
                <TextInput
                  label="Ülke"
                  placeholder="Ülke giriniz"
                  {...form.getInputProps('country')}
                />
                
                <Divider my="sm" variant="dashed" label="Acil Durum İletişim Bilgileri" labelPosition="center" />
                
                <TextInput
                  withAsterisk
                  label="Acil Durum Kişisi"
                  placeholder="İsim giriniz"
                  {...form.getInputProps('emergencyContactName')}
                />
                <TextInput
                  withAsterisk
                  label="Acil Durum Telefonu"
                  placeholder="5XX XXX XX XX"
                  {...form.getInputProps('emergencyContactPhone')}
                />
              </SimpleGrid>
            </Box>
          </Stepper.Step>
          
          <Stepper.Step label="Tıbbi Bilgiler" description="Sağlık bilgileri">
            <Box mt="xl">
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                <Box style={{ gridColumn: '1 / -1' }}>
                  <Textarea
                    label="Dental Şikayet"
                    placeholder="Hastanın dental şikayetlerini yazınız"
                    {...form.getInputProps('dental_complaint')}
                    minRows={3}
                  />
                </Box>

                <Select
                  label="Kan Grubu"
                  placeholder="Kan grubu seçiniz"
                  data={dropdownOptions['bloodType']?.filter(opt => opt.value !== 'diger') || []}
                  {...form.getInputProps('bloodType')}
                />

                <MultiSelect
                  label="Alerjiler"
                  placeholder="Alerji seçiniz"
                  data={dropdownOptions['allergies'] || []}
                  value={form.values.allergies || []}
                  onChange={(val) => form.setFieldValue('allergies', val)}
                  clearable
                />
                {form.values.allergies.includes('diger') && (
                  <TextInput
                    label="Diğer Alerjiler"
                    placeholder="Belirtiniz"
                    {...form.getInputProps('allergy_details')}
                  />
                )}

                <MultiSelect
                  label="Kronik Hastalıklar"
                  placeholder="Hastalık seçiniz"
                  data={dropdownOptions['chronicDiseases'] || []}
                  value={form.values.chronicDiseases || []}
                  onChange={(val) => form.setFieldValue('chronicDiseases', val)}
                  clearable
                />

                {form.values.chronicDiseases.includes('diger') && (
                  <TextInput
                    label="Diğer Kronik Hastalıklar"
                    placeholder="Belirtiniz"
                    {...form.getInputProps('disease_details')}
                  />
                )}

                <MultiSelect
                  label="Kötü Alışkanlıklar"
                  placeholder="Alışkanlıkları seçiniz"
                  data={dropdownOptions['bad_habits'] || []}
                  {...form.getInputProps('bad_habits')}
                  clearable
                />

                {form.values.bad_habits?.includes('diger') && (
                  <TextInput
                    label="Diğer Alışkanlık"
                    placeholder="Alışkanlığı belirtiniz"
                    {...form.getInputProps('bad_habits_details')}
                  />
                )}
                
                <MultiSelect
                  label="İlaç Kullanımı"
                  placeholder="Kullandığınız ilaçları seçiniz"
                  data={dropdownOptions['medications'] || []}
                  {...form.getInputProps('medications')}
                  clearable
                />

                {form.values.medications?.includes('diger') && (
                  <TextInput
                    label="Diğer İlacı Yazınız"
                    placeholder="Diğer ilacı belirtiniz"
                    {...form.getInputProps('medications_details')}
                  />
                )}

                <Divider my="sm" variant="dashed" label="Diş Sağlığı Geçmişi" labelPosition="center" />
                <Flex align="center" gap="md">
                  <Switch
                    label="Önceki diş tedavisi var mı?"
                    {...form.getInputProps('hasDentalHistory', { type: 'checkbox' })}
                  />
                </Flex>

                {form.values.hasDentalHistory && (
                  <>
                    <TextInput
                      label="Önceki Diş Hekimi"
                      placeholder="Önceki diş hekiminin adı"
                      {...form.getInputProps('previousDentist')}
                    />
                      <Textarea
                        label="Önceden yapılan işlemler"
                        placeholder="Örnek: Kanal tedavisi, diş taşı temizliği, dolgu..."
                        minRows={3}
                        {...form.getInputProps('previoustreatments')}
                      />
                    <DateInput
                      label="Son Diş Hekimi Ziyareti"
                      placeholder="Tarih seçiniz"
                      clearable
                      value={form.values.lastDentalVisit ? new Date(form.values.lastDentalVisit) : null}
                      onChange={(d) =>
                        form.setFieldValue('lastDentalVisit', d ? d.toISOString().slice(0, 10) : null)
                      }
                    />
                  </>
                )}
              </SimpleGrid>
            </Box>
          </Stepper.Step>

          <Stepper.Step label="Ekstra Bilgiler" description="Dökümanlar ve notlar">
            <Box mt="xl">
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              <Stack gap="xs">
                <FileInput
                  label="Hasta Dökümanları"
                  placeholder="Dosya seçiniz veya sürükleyip bırakınız"
                  leftSection={<IconUpload size={14} />}
                  multiple
                  accept="image/*, application/pdf"
                  value={files}
                  onChange={setFiles}
                />
                {files.length > 0 && (
                  <Text size="xs" c="blue">
                    {files.length} dosya seçildi.
                  </Text>
                )}
                <Text size="xs" c="dimmed">
                  Hasta ile ilgili dosyaları yükleyebilirsiniz (röntgen, raporlar, vb.).
                  Dosya boyutu maksimum 10MB olmalıdır.
                </Text>
              </Stack>

                <TextInput
                  label="Sigorta Sağlayıcısı"
                  placeholder="Sigorta şirketi adı"
                  {...form.getInputProps('insuranceProvider')}
                />
                <TextInput
                  label="Sigorta Numarası"
                  placeholder="Sigorta numarası"
                  {...form.getInputProps('insuranceNumber')}
                />

                <Select
                  key={`title-${form.values.chronicDiseases}-${form.values.bad_habits}`}
                  label="Hastaya Nasıl Hitap Edilmeli?"
                  placeholder="Seçiniz"
                  data={dropdownOptions['title'] || []}
                  {...form.getInputProps('title')}
                />
                {form.values.title === 'diger' && (
                  <TextInput
                    label="Diğer (Lütfen Belirtiniz)"
                    placeholder="Nasıl hitap edileceğini yazınız"
                    {...form.getInputProps('title_details')}
                  />
                )}

                <Select
                  key={`how_found-${form.values.chronicDiseases}-${form.values.bad_habits}`}
                  label="Bize Nasıl Ulaştınız?"
                  placeholder="Seçiniz"
                  clearable
                  data={dropdownOptions['how_found'] || []}
                  {...form.getInputProps('how_found')}
                />
                {form.values.how_found === 'diger' && (
                  <TextInput
                    label="Diğer (Lütfen Belirtiniz)"
                    placeholder="Nasıl ulaştığınızı yazınız"
                    {...form.getInputProps('how_found_details')}
                  />
                )}

                {form.values.how_found === 'gecenHasta' && (
                  <Select
                    label="Öneren Hasta"
                    placeholder="Hasta seçiniz"
                    data={allPatients}
                    {...form.getInputProps('referred_by_patient_id')}
                    searchable
                    clearable
                  />
                )}

                <Textarea
                  label="Ek Notlar"
                  placeholder="Hasta ile ilgili ek notlar"
                  minRows={4}
                  {...form.getInputProps('importantNote')}
                />

                <Divider my="md" label="Anamnez Formu Gönderimi" labelPosition="center" />

                <Box style={{ gridColumn: '1 / -1' }}>
                  <Alert 
                    icon={<IconSend size={16} />} 
                    title="Anamnez Formu" 
                    color="blue"
                    variant="light"
                    mb="md"
                  >
                    Hasta kaydı tamamlandıktan sonra anamnez formu otomatik olarak gönderilebilir.
                  </Alert>

                  <Radio.Group
                    value={sendAnamnesisLink}
                    onChange={setSendAnamnesisLink}
                    label="Anamnez formu nasıl gönderilsin?"
                    description="Hastanın dolduracağı anamnez formunun gönderim yöntemi"
                  >
                    <Stack mt="xs" gap="xs">
                      <Radio 
                        value="both" 
                        label="Hem SMS hem Email ile gönder (Önerilen)" 
                        disabled={!form.values.phone || !form.values.email}
                      />
                      <Radio 
                        value="sms" 
                        label="Sadece SMS ile gönder" 
                        disabled={!form.values.phone}
                      />
                      <Radio 
                        value="email" 
                        label="Sadece Email ile gönder" 
                        disabled={!form.values.email}
                      />
                    </Stack>
                  </Radio.Group>

                  {sendAnamnesisLink !== 'none' && !form.values.phone && !form.values.email && (
                    <Alert icon={<IconAlertCircle size={16} />} color="orange" mt="md">
                      Anamnez formu göndermek için telefon veya email girilmelidir.
                    </Alert>
                  )}
                </Box>

                <Divider my="sm" variant="dashed" labelPosition="center" />
                <Flex align="center">
                  <Switch
                    label="Kişisel verilerin işlenmesine izin veriyorum"
                    {...form.getInputProps('agreesToTerms', { type: 'checkbox' })}
                    error={!form.values.agreesToTerms && "Devam etmek için onaylamalısınız"}
                    required
                  />
                </Flex>
              </SimpleGrid>
            </Box>
          </Stepper.Step>
          
          <Stepper.Completed>
            <Box mt="xl">
              <Paper p="md" withBorder>
                <Title order={3} mb="md">Hasta Kaydı Özeti</Title>
                
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                  <div>
                    <Text size="sm" c="dimmed">İsim</Text>
                    <Text fw={500}>{form.values.firstName} {form.values.lastName}</Text>
                  </div>
                  
                  <div>
                    <Text size="sm" c="dimmed">Doğum Tarihi</Text>
                    <Text fw={500}>
                      {form.values.dateOfBirth
                        ? form.values.dateOfBirth.toLocaleDateString('tr-TR') 
                        : 'Belirtilmemiş'}
                    </Text>
                  </div>
                  
                  <div>
                    <Text size="sm" c="dimmed">Cinsiyet</Text>
                    <Text fw={500}>
                      {form.values.gender === 'erkek' 
                        ? 'Erkek' 
                        : form.values.gender === 'kadın' 
                          ? 'Kadın' 
                          : form.values.gender === 'diğer' 
                            ? 'Diğer' 
                            : 'Belirtilmemiş'}
                    </Text>
                  </div>
                  
                  <div>
                    <Text size="sm" c="dimmed">İletişim</Text>
                    <Text fw={500}>{form.values.email || 'Belirtilmemiş'}</Text>
                    <Text fw={500}>{form.values.phone}</Text>
                  </div>
                </SimpleGrid>
                
                <Divider my="sm" />
                
                <Text size="sm" c="dimmed">Adres</Text>
                <Text fw={500}>
                  {form.values.address || 'Belirtilmemiş'}
                  {form.values.city && `, ${form.values.city}`}
                  {form.values.postalCode && ` ${form.values.postalCode}`}
                  {form.values.country && `, ${form.values.country}`}
                </Text>
                
                <Divider my="sm" />
                
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                  <div>
                    <Text size="sm" c="dimmed">Acil Durum Kişisi</Text>
                    <Text fw={500}>{form.values.emergencyContactName}</Text>
                    <Text fw={500}>{form.values.emergencyContactPhone}</Text>
                  </div>
                  
                  <div>
                    <Text size="sm" c="dimmed">Kan Grubu</Text>
                    <Text fw={500}>{form.values.bloodType || 'Belirtilmemiş'}</Text>
                  </div>
                </SimpleGrid>

                <Divider my="sm" />

                <div>
                  <Text size="sm" c="dimmed">Anamnez Gönderim Durumu</Text>
                  <Text fw={500}>
                    {sendAnamnesisLink === 'both' && 'SMS ve Email ile gönderilecek'}
                    {sendAnamnesisLink === 'sms' && 'Sadece SMS ile gönderilecek'}
                    {sendAnamnesisLink === 'email' && 'Sadece Email ile gönderilecek'}
                    {sendAnamnesisLink === 'none' && 'Manuel olarak gönderilecek'}
                  </Text>
                </div>
                
                <Text mt="md" size="sm" fw={500}>
                  {files.length > 0 
                    ? `${files.length} adet dosya yüklendi.` 
                    : 'Dosya yüklenmedi.'}
                </Text>
              </Paper>
            </Box>
          </Stepper.Completed>
        </Stepper>

        <Group justify="apart" mt="xl">
          {active !== 0 && (
            <Button variant="default" onClick={prevStep} leftSection={<IconArrowLeft size={14} />}>
              Geri
            </Button>
          )}
          
          {active !== 4 ? (
            <Button onClick={nextStep} rightSection={<IconArrowRight size={14} />}>
              İleri
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit} 
              color="dental" 
              leftSection={<IconUserPlus size={14} />}
              loading={uploadLoading}
            >
              Kaydet ve {sendAnamnesisLink !== 'none' ? 'Anamnez Gönder' : 'Devam Et'}
            </Button>
          )}
        </Group>
      </Paper>
    </Container>
  );
};

export default NewPatient;