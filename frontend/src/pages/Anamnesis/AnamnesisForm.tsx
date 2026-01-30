import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Title,
  Text,
  Stepper,
  Button,
  Group,
  TextInput,
  Select,
  Textarea,
  Radio,
  Stack,
  Box,
  Progress,
  Alert
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconAlertCircle } from '@tabler/icons-react';
import api from '../../services/api';

const AnamnesisForm = () => {
  const { patient_id } = useParams();
  const navigate = useNavigate();
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);

  const form = useForm({
    initialValues: {
      name: '',
      age: '',
      gender: '',
      general_complaint: '',
      q1_pain: '',
      q2_sensitivity: '',
      q3_jaw_pain: '',
      q4_inflammation: '',
      q5_prosthesis_problem: '',
      q5_prosthesis_details: '',
      q6_medication: '',
      q6_medication_details: '',
      q7_chronic_disease: '',
      q7_disease_details: '',
      q8_allergies: '',
      q8_allergy_details: '',
      q9_gastrointestinal: '',
      q9_gastrointestinal_details: '',
      q10_smoking: '',
      q10_smoking_amount: '',
      q11_alcohol: '',
      q11_alcohol_details: '',
      q12_pregnancy_menopause: '',
      q12_pregnancy_details: '',
      q13_family_autoimmune: '',
      q13_autoimmune_details: '',
      q14_cardiovascular: '',
      q14_cardiovascular_details: '',
      q15_immune_system: '',
      q15_immune_details: ''
    },
    validate: {
      name: (value:any) => !value ? 'Ad-Soyad gereklidir' : null,
      age: (value:any) => !value ? 'Yaş gereklidir' : null,
      gender: (value:any) => !value ? 'Cinsiyet seçiniz' : null,
    }
  });

  const nextStep = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    if (active === 0) {
      const nameErrors = form.validateField('name');
      if (nameErrors.hasError) return;
      const ageErrors = form.validateField('age');
      if (ageErrors.hasError) return;
      const genderErrors = form.validateField('gender');
      if (genderErrors.hasError) return;
    }
    setActive((current) => (current < 3 ? current + 1 : current));
  };

  const prevStep = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setActive((current) => (current > 0 ? current - 1 : current));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Son adımda değilsek submit yapma
    if (active !== 3) {
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/anamnesis/create', {
        patient_id: parseInt(patient_id || '0'),
        ...form.values
      });

      notifications.show({
        title: 'Başarılı!',
        message: 'Anamnez formunuz başarıyla kaydedildi. Doktorunuz en kısa sürede inceleyecektir.',
        color: 'green',
        icon: <IconCheck />
      });

      setTimeout(() => {
        navigate('/success');
      }, 2000);

    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'Form gönderilirken bir hata oluştu',
        color: 'red',
        icon: <IconAlertCircle />
      });
    } finally {
      setLoading(false);
    }
  };

  const renderStep0 = () => (
    <Stack gap="md">
      <TextInput
        label="Adınız ve Soyadınız"
        placeholder="Ad Soyad"
        required
        {...form.getInputProps('name')}
      />
      
      <TextInput
        label="Yaşınız"
        placeholder="Örn: 35"
        type="number"
        required
        {...form.getInputProps('age')}
      />
      
      <Select
        label="Cinsiyet"
        placeholder="Seçiniz"
        required
        data={[
          { value: 'Erkek', label: 'Erkek' },
          { value: 'Kadın', label: 'Kadın' },
          { value: 'Diğer', label: 'Diğer' }
        ]}
        {...form.getInputProps('gender')}
      />
      
      <Textarea
        label="Genel Şikayetiniz Nedir?"
        placeholder="Lütfen şikayetinizi detaylı açıklayın..."
        minRows={3}
        {...form.getInputProps('general_complaint')}
      />
    </Stack>
  );

  const renderStep1 = () => (
    <Stack gap="lg">
      <Box>
        <Text fw={500} mb="xs">1. Ağzınızda veya dişlerinizde herhangi bir ağrı, hassasiyet, şişlik veya iltihaplanma var mı?</Text>
        <Radio.Group {...form.getInputProps('q1_pain')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
      </Box>

      <Box>
        <Text fw={500} mb="xs">2. Dişleriniz tatlı, ekşi veya sıcak-soğuk değişimlerine karşı hassasiyet gösteriyor mu?</Text>
        <Radio.Group {...form.getInputProps('q2_sensitivity')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
      </Box>

      <Box>
        <Text fw={500} mb="xs">3. Çene, yüz veya eklemlerinizde ağrı, çıtırtı sesleri ya da hareket kısıtlılığı yaşıyor musunuz?</Text>
        <Radio.Group {...form.getInputProps('q3_jaw_pain')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
      </Box>

      <Box>
        <Text fw={500} mb="xs">4. Ağzınızda veya vücudunuzun herhangi bir yerinde iltihaplanma belirtileri (kızarıklık, ateş) var mı?</Text>
        <Radio.Group {...form.getInputProps('q4_inflammation')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
      </Box>

      <Box>
        <Text fw={500} mb="xs">5. Eski protezlerinizde veya diş restorasyonlarınızda bir sorun var mı?</Text>
        <Radio.Group {...form.getInputProps('q5_prosthesis_problem')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q5_prosthesis_problem === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Lütfen detayları belirtiniz..."
            {...form.getInputProps('q5_prosthesis_details')}
          />
        )}
      </Box>
    </Stack>
  );

  const renderStep2 = () => (
    <Stack gap="lg">
      <Box>
        <Text fw={500} mb="xs">6. Herhangi bir ilaç veya bitkisel takviye kullanıyor musunuz?</Text>
        <Radio.Group {...form.getInputProps('q6_medication')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q6_medication === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Kullandığınız ilaçları belirtiniz..."
            {...form.getInputProps('q6_medication_details')}
          />
        )}
      </Box>

      <Box>
        <Text fw={500} mb="xs">7. Kronik bir hastalığınız veya ciddi bir sağlık durumunuz var mı?</Text>
        <Radio.Group {...form.getInputProps('q7_chronic_disease')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q7_chronic_disease === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Hastalıklarınızı belirtiniz (ör. diyabet, kalp hastalığı)..."
            {...form.getInputProps('q7_disease_details')}
          />
        )}
      </Box>

      <Box>
        <Text fw={500} mb="xs">8. Herhangi bir alerjiniz var mı?</Text>
        <Radio.Group {...form.getInputProps('q8_allergies')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q8_allergies === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Alerjilerinizi belirtiniz (ilaç, yiyecek, anestezi)..."
            {...form.getInputProps('q8_allergy_details')}
          />
        )}
      </Box>

      <Box>
        <Text fw={500} mb="xs">9. Gastrointestinal sorunlarınız var mı?</Text>
        <Radio.Group {...form.getInputProps('q9_gastrointestinal')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q9_gastrointestinal === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Sorunlarınızı belirtiniz..."
            {...form.getInputProps('q9_gastrointestinal_details')}
          />
        )}
      </Box>

      <Box>
        <Text fw={500} mb="xs">10. Sigara kullanıyor musunuz?</Text>
        <Radio.Group {...form.getInputProps('q10_smoking')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q10_smoking === 'true' && (
          <TextInput
            mt="sm"
            placeholder="Günde kaç adet?"
            {...form.getInputProps('q10_smoking_amount')}
          />
        )}
      </Box>

      <Box>
        <Text fw={500} mb="xs">11. Alkol tüketiyor musunuz?</Text>
        <Radio.Group {...form.getInputProps('q11_alcohol')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q11_alcohol === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Ne sıklıkla ve ne tür?"
            {...form.getInputProps('q11_alcohol_details')}
          />
        )}
      </Box>
    </Stack>
  );

  const renderStep3 = () => (
    <Stack gap="lg">
      <Box>
        <Text fw={500} mb="xs">12. Gebe misiniz veya menopozda mısınız?</Text>
        <Radio.Group {...form.getInputProps('q12_pregnancy_menopause')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q12_pregnancy_menopause === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Lütfen detay veriniz..."
            {...form.getInputProps('q12_pregnancy_details')}
          />
        )}
      </Box>

      <Box>
        <Text fw={500} mb="xs">13. Aile geçmişinizde otoimmün hastalıklar var mı?</Text>
        <Radio.Group {...form.getInputProps('q13_family_autoimmune')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q13_family_autoimmune === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Hastalıkları belirtiniz (tiroit, vitiligo vb.)..."
            {...form.getInputProps('q13_autoimmune_details')}
          />
        )}
      </Box>

      <Box>
        <Text fw={500} mb="xs">14. Kardiyovasküler sistemle ilgili sorunlar yaşıyor musunuz?</Text>
        <Radio.Group {...form.getInputProps('q14_cardiovascular')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q14_cardiovascular === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Sorunları belirtiniz (hipertansiyon, taşikardi vb.)..."
            {...form.getInputProps('q14_cardiovascular_details')}
          />
        )}
      </Box>

      <Box>
        <Text fw={500} mb="xs">15. Bağışıklık sistemi ile ilgili herhangi bir durumdan muzdarip misiniz?</Text>
        <Radio.Group {...form.getInputProps('q15_immune_system')}>
          <Group mt="xs">
            <Radio value="true" label="Evet" />
            <Radio value="false" label="Hayır" />
          </Group>
        </Radio.Group>
        {form.values.q15_immune_system === 'true' && (
          <Textarea
            mt="sm"
            placeholder="Durumunuzu belirtiniz (alerjiler, HIV/AIDS vb.)..."
            {...form.getInputProps('q15_immune_details')}
          />
        )}
      </Box>
    </Stack>
  );

  const progress = ((active + 1) / 4) * 100;

  return (
    <Container size="md" py="xl">
      <Paper withBorder shadow="md" p={30} radius="md">
        <Title order={2} ta="center" mb="md">
          Dental ve Tıbbi Anamnez Formu
        </Title>
        
        <Text c="dimmed" size="sm" ta="center" mb="xl">
          Lütfen en doğru sonuçları elde edebilmek için tüm soruları uygun şekilde yanıtlayınız.
        </Text>

        <Progress value={progress} mb="xl" size="lg" />

        <Stepper active={active} mb="xl">
          <Stepper.Step label="Adım 1" description="Kişisel Bilgiler" />
          <Stepper.Step label="Adım 2" description="Genel Sağlık (1-5)" />
          <Stepper.Step label="Adım 3" description="Yaşam Alışkanlıkları (6-11)" />
          <Stepper.Step label="Adım 4" description="Tıbbi Geçmiş (12-15)" />
        </Stepper>

        <form onSubmit={handleSubmit}>
          {active === 0 && renderStep0()}
          {active === 1 && renderStep1()}
          {active === 2 && renderStep2()}
          {active === 3 && renderStep3()}

          <Group justify="space-between" mt="xl">
            <Button 
              type="button"
              variant="default" 
              onClick={prevStep}
              disabled={active === 0}
            >
              Geri
            </Button>
            
            {active < 3 ? (
              <Button 
                type="button"
                onClick={nextStep}
              >
                İleri
              </Button>
            ) : (
              <Button 
                type="submit"
                loading={loading} 
                color="green"
              >
                Formu Gönder
              </Button>
            )}
          </Group>
        </form>
      </Paper>
    </Container>
  );
};

export default AnamnesisForm;