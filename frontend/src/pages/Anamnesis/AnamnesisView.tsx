import React, { useState, useEffect } from 'react';
import {
  Paper,
  Title,
  Text,
  Badge,
  Group,
  Stack,
  Button,
  Divider,
  Alert,
  Card,
  Grid,
  Box,
  Collapse,
  Loader,
  ActionIcon,
  Modal
} from '@mantine/core';
import { 
  IconAlertCircle, 
  IconChevronDown,
  IconChevronUp,
  IconStethoscope,
  IconDownload,
  IconFileText
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../services/api';

interface Anamnesis {
  id: number;
  patient_id: number;
  patient_first_name: string;
  patient_last_name: string;
  name: string;
  age: number;
  gender: string;
  general_complaint: string;
  ai_summary: string;
  ai_risk_level: string;
  ai_important_notes: string;
  ai_analysis: any;
  created_at: string;
  q1_pain: boolean;
  q2_sensitivity: boolean;
  q3_jaw_pain: boolean;
  q4_inflammation: boolean;
  q5_prosthesis_problem: boolean;
  q5_prosthesis_details: string;
  q6_medication: boolean;
  q6_medication_details: string;
  q7_chronic_disease: boolean;
  q7_disease_details: string;
  q8_allergies: boolean;
  q8_allergy_details: string;
  q9_gastrointestinal: boolean;
  q10_smoking: boolean;
  q10_smoking_amount: string;
  q11_alcohol: boolean;
  q12_pregnancy_menopause: boolean;
  q13_family_autoimmune: boolean;
  q14_cardiovascular: boolean;
  q14_cardiovascular_details: string;
  q15_immune_system: boolean;
  q15_immune_details: string;
}

interface AnamnesisViewProps {
  patientId: number;
}

const AnamnesisView: React.FC<AnamnesisViewProps> = ({ patientId }) => {
  const [anamnesisList, setAnamnesisList] = useState<Anamnesis[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedForms, setExpandedForms] = useState<number[]>([]);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [selectedAnamnesis, setSelectedAnamnesis] = useState<Anamnesis | null>(null);

  useEffect(() => {
    fetchAnamnesis();
  }, [patientId]);

  const fetchAnamnesis = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/anamnesis/patient/${patientId}`);
      setAnamnesisList(response.data.data || []);
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: 'Anamnez bilgileri yüklenemedi',
        color: 'red'
      });
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'high': return 'red';
      case 'medium': return 'yellow';
      case 'low': return 'green';
      default: return 'gray';
    }
  };

  const getRiskLabel = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'high': return 'Yüksek Risk';
      case 'medium': return 'Orta Risk';
      case 'low': return 'Düşük Risk';
      default: return 'Belirsiz';
    }
  };

  const toggleExpand = (formId: number) => {
    setExpandedForms(prev => 
      prev.includes(formId) 
        ? prev.filter(id => id !== formId)
        : [...prev, formId]
    );
  };

  const handleDownloadPDF = async (anamnesis: Anamnesis) => {
    try {
      const response = await api.get(`/anamnesis/${anamnesis.id}/pdf`, {
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `anamnez_${anamnesis.name}_${new Date(anamnesis.created_at).toLocaleDateString('tr-TR')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      notifications.show({
        title: 'Başarılı',
        message: 'Anamnez formu PDF olarak indirildi',
        color: 'green'
      });
    } catch (error: any) {
      notifications.show({
        title: 'Hata',
        message: error.response?.data?.message || 'PDF indirilemedi',
        color: 'red'
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Paper withBorder p="xl" style={{ textAlign: 'center' }}>
        <Loader size="lg" />
        <Text mt="md" c="dimmed">Anamnez bilgileri yükleniyor...</Text>
      </Paper>
    );
  }

  if (anamnesisList.length === 0) {
    return (
      <Alert icon={<IconAlertCircle />} title="Anamnez Formu Yok" color="blue">
        Bu hasta için henüz anamnez formu bulunmuyor.
      </Alert>
    );
  }

  return (
    <>
      <Paper withBorder p="lg" radius="md">
        <Group justify="space-between" mb="md">
          <Title order={3}>
            <Group gap="xs">
              <IconStethoscope size={24} />
              Anamnez Formları
            </Group>
          </Title>
          <Badge size="lg" color="blue">
            {anamnesisList.length} Form
          </Badge>
        </Group>

        <Stack gap="md">
          {anamnesisList.map((form) => {
            const isExpanded = expandedForms.includes(form.id);
            
            return (
              <Card key={form.id} withBorder shadow="sm" padding="lg">
                <Grid>
                  <Grid.Col span={10}>
                    <Group justify="space-between" mb="xs">
                      <div>
                        <Text fw={600} size="lg">
                          Anamnez Formu
                        </Text>
                        <Text size="sm" c="dimmed">
                          {formatDate(form.created_at)}
                        </Text>
                      </div>
                      <Badge color={getRiskColor(form.ai_risk_level)} size="lg">
                        {getRiskLabel(form.ai_risk_level)}
                      </Badge>
                    </Group>

                    <Text size="sm" c="dimmed" mb="xs">
                      <strong>Genel Şikayet:</strong> {form.general_complaint || 'Belirtilmemiş'}
                    </Text>

                    {form.ai_summary && (
                      <Box bg="blue.0" p="sm" style={{ borderRadius: 4 }} mb="xs">
                        <Text size="sm" fw={500} mb="xs">🤖 AI Analiz Özeti:</Text>
                        <Text size="sm">{form.ai_summary}</Text>
                      </Box>
                    )}

                    {form.ai_important_notes && (
                      <Alert icon={<IconAlertCircle size={16} />} color="orange" variant="light">
                        <Text size="xs">
                          <strong>Önemli:</strong> {form.ai_important_notes}
                        </Text>
                      </Alert>
                    )}
                  </Grid.Col>

                  <Grid.Col span={2}>
                    <Stack gap="xs">
                      <ActionIcon
                        variant="light"
                        color="blue"
                        size="lg"
                        onClick={() => handleDownloadPDF(form)}
                        title="PDF İndir"
                      >
                        <IconDownload size={20} />
                      </ActionIcon>
                      
                      <Button
                        fullWidth
                        variant="subtle"
                        onClick={() => toggleExpand(form.id)}
                        rightSection={isExpanded ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
                      >
                        {isExpanded ? 'Gizle' : 'Detaylar'}
                      </Button>
                    </Stack>
                  </Grid.Col>
                </Grid>

                <Collapse in={isExpanded}>
                  <Divider my="md" />
                  <Stack gap="xs">
                    <Text size="sm" fw={600}>Anamnez Detayları:</Text>
                    
                    <Grid>
                      <Grid.Col span={6}>
                        <Text size="sm" fw={500} mb="xs">Kişisel Bilgiler:</Text>
                        <Text size="sm">• Ad Soyad: {form.name}</Text>
                        <Text size="sm">• Yaş: {form.age}</Text>
                        <Text size="sm">• Cinsiyet: {form.gender}</Text>
                      </Grid.Col>

                      <Grid.Col span={6}>
                        <Text size="sm" fw={500} mb="xs">Sağlık Durumu:</Text>
                        {form.q1_pain && <Text size="sm">✓ Ağrı/hassasiyet/şişlik var</Text>}
                        {form.q2_sensitivity && <Text size="sm">✓ Tatlı/ekşi/sıcak-soğuk hassasiyeti</Text>}
                        {form.q3_jaw_pain && <Text size="sm">✓ Çene/eklem problemi</Text>}
                        {form.q4_inflammation && <Text size="sm">✓ İltihaplanma belirtisi</Text>}
                      </Grid.Col>
                    </Grid>

                    <Divider my="xs" />

                    <Text size="sm" fw={500} mb="xs">Medikal Bilgiler:</Text>
                    
                    {form.q5_prosthesis_problem && (
                      <Text size="sm">• Protez sorunu: {form.q5_prosthesis_details}</Text>
                    )}
                    {form.q6_medication && (
                      <Text size="sm">• İlaç kullanımı: {form.q6_medication_details}</Text>
                    )}
                    {form.q7_chronic_disease && (
                      <Text size="sm">• Kronik hastalık: {form.q7_disease_details}</Text>
                    )}
                    {form.q8_allergies && (
                      <Text size="sm" c="red">⚠️ Alerji: {form.q8_allergy_details}</Text>
                    )}
                    {form.q9_gastrointestinal && <Text size="sm">• Mide-bağırsak problemi</Text>}
                    {form.q10_smoking && (
                      <Text size="sm">🚬 Sigara: {form.q10_smoking_amount} adet/gün</Text>
                    )}
                    {form.q11_alcohol && <Text size="sm">🍷 Alkol kullanımı var</Text>}
                    {form.q12_pregnancy_menopause && <Text size="sm">• Hamilelik/Menopoz durumu</Text>}
                    {form.q13_family_autoimmune && <Text size="sm">• Ailede otoimmün hastalık</Text>}
                    {form.q14_cardiovascular && (
                      <Text size="sm" c="orange">⚠️ Kardiyovasküler: {form.q14_cardiovascular_details}</Text>
                    )}
                    {form.q15_immune_system && (
                      <Text size="sm" c="orange">⚠️ Bağışıklık: {form.q15_immune_details}</Text>
                    )}
                  </Stack>
                </Collapse>
              </Card>
            );
          })}
        </Stack>
      </Paper>
    </>
  );
};

export default AnamnesisView;