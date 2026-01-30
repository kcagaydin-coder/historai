import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Title,
  Paper,
  TextInput,
  NumberInput,
  Button,
  Group,
  Select,
  Stack,
  Textarea,
  Divider,
  Text,
  SimpleGrid,
  SegmentedControl,
  Box,
  rem,
  Loader,
  Center,
  Alert,
  Badge,
  Card,
  Checkbox,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { 
  IconCheck, 
  IconX, 
  IconDeviceFloppy, 
  IconArrowLeft,
  IconAlertCircle,
  IconDental
} from '@tabler/icons-react';
import api from '../../services/financeService';
import { patientService } from '../../services/patientService';
import treatmentApi from '../../services/api';

// Type definitions
interface TransactionFormValues {
  type: 'gelir' | 'gider';
  date: Date;
  description: string;
  category: string;
  amount: number;
  payment_method: string;
  status: 'tamamlandı' | 'beklemede' | 'iptaEdildi';
  related_id: string;
  notes: string;
  tax_rate: number;
  discount: number;
  treatment_ids?: string[];
}

interface Treatment {
  id: number;
  patient_id: number;
  treatment_type_name: string;
  description: string;
  tooth_number: string;
  price: string;
  status: string;
  treatment_date?: string;
  control_date?: string;
  patient_first_name: string;
  patient_last_name: string;
}

interface PaymentMethodOption {
  value: string;
  label: string;
}

interface Transaction {
  id: number;
  type: 'gelir' | 'gider';
  date: string;
  description: string;
  category: string;
  amount: number;
  payment_method: string;
  status: 'tamamlandı' | 'beklemede' | 'iptaEdildi';
  related_id?: string;
  notes?: string;
  tax_rate?: number;
  discount?: number;
  treatment_id?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}

const getStatusBadge = (status: string) => {
  const statusMap: Record<string, { color: string; label: string }> = {
    completed: { color: 'green', label: 'Tamamlandı' },
    active: { color: 'blue', label: 'Devam Ediyor' },
    planned: { color: 'yellow', label: 'Planlandı' },
    cancelled: { color: 'red', label: 'İptal Edildi' }
  };
  const statusInfo = statusMap[status] || { color: 'gray', label: status };
  return <Badge color={statusInfo.color} size="sm">{statusInfo.label}</Badge>;
};

const NewTransaction: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const isEditMode = !!id;
  const [patients, setPatients] = useState<{value: string; label: string; phone?: string; email?: string;}[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [categories, setCategories] = useState<{ value: string; label: string; type: string }[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);
  
  const [patientTreatments, setPatientTreatments] = useState<Treatment[]>([]);
  const [loadingTreatments, setLoadingTreatments] = useState(false);
  const [selectedTreatments, setSelectedTreatments] = useState<Treatment[]>([]);

  const form = useForm<TransactionFormValues>({
    initialValues: {
      type: 'gelir',
      date: new Date(),
      description: '',
      category: '',
      amount: 0,
      payment_method: '',
      status: 'tamamlandı',
      related_id: '',
      notes: '',
      tax_rate: 0,
      discount: 0,
      treatment_ids: [],
    },
    validate: {
      description: (value: string) => value.trim().length < 3 ? 'Açıklama en az 3 karakter olmalıdır' : null,
      category: (value: string) => !value ? 'Kategori seçilmelidir' : null,
      amount: (value: number) => value <= 0 ? 'Tutar 0\'dan büyük olmalıdır' : null,
      payment_method: (value: string) => !value ? 'Ödeme yöntemi seçilmelidir' : null,
      date: (value: Date) => !value ? 'Tarih seçilmelidir' : null,
    },
  });

  const loadPatientTreatments = async (patientId: string) => {
    if (!patientId) {
      setPatientTreatments([]);
      setSelectedTreatments([]);
      return;
    }

    try {
      setLoadingTreatments(true);
      const response = await treatmentApi.get('/treatments');
      const allTreatments = response.data?.data || [];
      
      const filteredTreatments = allTreatments.filter(
        (t: any) => t.patient_id.toString() === patientId
      );

      setPatientTreatments(filteredTreatments);
    } catch (err) {
      console.error('Tedaviler yüklenirken hata:', err);
      notifications.show({
        title: 'Hata',
        message: 'Hasta tedavileri yüklenirken bir hata oluştu',
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setLoadingTreatments(false);
    }
  };

  useEffect(() => {
    if (form.values.related_id && form.values.category === 'tedavi') {
      loadPatientTreatments(form.values.related_id);
    } else {
      setPatientTreatments([]);
      setSelectedTreatments([]);
    }
  }, [form.values.related_id, form.values.category]);

  useEffect(() => {
    if (!isEditMode || patientTreatments.length === 0) return;

    console.log('Tedavi eşleştirme başlıyor...', {
      treatmentIds: form.values.treatment_ids,
      description: form.values.description,
      notes: form.values.notes,
      amount: form.values.amount,
      patientTreatments: patientTreatments.length
    });

    if (form.values.treatment_ids && form.values.treatment_ids.length > 0) {
      const selectedTreatmentsData = patientTreatments.filter(t => 
        form.values.treatment_ids?.includes(t.id.toString())
      );
      if (selectedTreatmentsData.length > 0) {
        console.log('Treatment IDs ile eşleşti:', selectedTreatmentsData);
        setSelectedTreatments(selectedTreatmentsData);
        return;
      }
    }

    if (form.values.description || form.values.notes) {
      const descriptionLower = (form.values.description || '').toLowerCase();
      const notesLower = (form.values.notes || '').toLowerCase();
      const currentAmount = form.values.amount;
      
      const matchedTreatments = patientTreatments.filter(t => {
        const treatmentNameLower = t.treatment_type_name.toLowerCase();
        const treatmentPrice = parseFloat(t.price);
        
        const inDescription = descriptionLower.includes(treatmentNameLower) || 
                             descriptionLower.includes(`tedavi: ${treatmentNameLower}`);
        
        const treatmentIdMatch = notesLower.match(/tedavi id:\s*(\d+)/);
        const matchesId = treatmentIdMatch && treatmentIdMatch[1] === t.id.toString();
        const inNotes = notesLower.includes(treatmentNameLower);
        
        const priceMatch = Math.abs(treatmentPrice - currentAmount) < 0.01;
        
        const toothMatch = t.tooth_number && (
          descriptionLower.includes(t.tooth_number) || 
          notesLower.includes(t.tooth_number)
        );
        
        console.log(`Tedavi ${t.id} kontrolü:`, {
          name: t.treatment_type_name,
          inDescription,
          matchesId,
          inNotes,
          priceMatch,
          toothMatch
        });
        
        return matchesId || inDescription || (inNotes && priceMatch) || (toothMatch && priceMatch);
      });
      
      if (matchedTreatments.length > 0) {
        console.log('Açıklama/notlardan eşleşti:', matchedTreatments);
        setSelectedTreatments(matchedTreatments);
        form.setFieldValue('treatment_ids', matchedTreatments.map(t => t.id.toString()));
      } else {
        console.log('Hiçbir tedavi eşleşmedi');
      }
    }
  }, [patientTreatments, isEditMode]);

  const handleTreatmentToggle = (treatment: Treatment) => {
    const isSelected = selectedTreatments.some(t => t.id === treatment.id);
    
    let newSelectedTreatments: Treatment[];
    if (isSelected) {
      newSelectedTreatments = selectedTreatments.filter(t => t.id !== treatment.id);
    } else {
      newSelectedTreatments = [...selectedTreatments, treatment];
    }
    
    setSelectedTreatments(newSelectedTreatments);
    
    if (newSelectedTreatments.length > 0) {
      const totalAmount = newSelectedTreatments.reduce(
        (sum, t) => sum + parseFloat(t.price), 
        0
      );
      
      const descriptions = newSelectedTreatments.map(t => t.treatment_type_name).join(', ');
      const patientName = newSelectedTreatments[0] 
        ? `${newSelectedTreatments[0].patient_first_name} ${newSelectedTreatments[0].patient_last_name}` 
        : '';
      
      const notesArray = newSelectedTreatments.map(t => {
        const toothInfo = t.tooth_number ? `Diş: ${t.tooth_number}` : '';
        return `• ${t.treatment_type_name} ${toothInfo ? `(${toothInfo})` : ''}\n  ${t.description}`;
      });
      
      form.setFieldValue('treatment_ids', newSelectedTreatments.map(t => t.id.toString()));
      form.setFieldValue('amount', totalAmount);
      form.setFieldValue('description', `${descriptions} - ${patientName}`);
      form.setFieldValue('notes', notesArray.join('\n\n'));
    } else {
      form.setFieldValue('treatment_ids', []);
      form.setFieldValue('amount', 0);
      form.setFieldValue('description', '');
      form.setFieldValue('notes', '');
    }
  };

  useEffect(() => {
    if (isEditMode && id) {
      loadTransaction(id);
    }
  
    const fetchPatients = async () => {
      setLoadingPatients(true);
      try {
        const res = await patientService.getAllPatients();
        const data = res.map(p => ({
          value: p.id.toString(),
          label: `${p.first_name} ${p.last_name}`,
          phone: p.phone_number,
          email: p.email,
        }));
        setPatients(data);
      } catch (error) {
        console.error('Hasta çekme hatası:', error);
      } finally {
        setLoadingPatients(false);
      }
    };
  
    const fetchCategories = async () => {
      setLoadingCategories(true);
      try {
        const res = await api.getAllCategories();
        if (res.success && res.data) {
          const mapped = res.data.map((c: any) => ({
            value: c.value,
            label: c.name,
            type: c.type
          }));
          setCategories(mapped);
        }
      } catch (err) {
        console.error('Kategori çekme hatası:', err);
      } finally {
        setLoadingCategories(false);
      }
    };

    const fetchPaymentMethods = async () => {
      setLoadingPaymentMethods(true);
      try {
        const res = await api.getPaymentMethods();
        if (res.success && res.data) {
          setPaymentMethods(res.data.map((m: any) => ({ value: m.value, label: m.name })));
        }
      } catch (err) {
        console.error('Ödeme yöntemleri çekme hatası:', err);
      } finally {
        setLoadingPaymentMethods(false);
      }
    };
  
    fetchPaymentMethods();
    fetchPatients();
    fetchCategories();
  }, [id, isEditMode]);

  const loadTransaction = async (transactionId: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.getAllTransactions({ 
        search: transactionId 
      }) as ApiResponse<Transaction[]>;
      
      if (response.success && response.data && response.data.length > 0) {
        const transaction = response.data.find(t => t.id.toString() === transactionId);
        
        if (transaction) {
          console.log('Yüklenen transaction:', transaction);
          
          let treatmentIds: string[] = [];
          if (transaction.treatment_id) {
            const treatmentIdStr = transaction.treatment_id.toString();
            if (treatmentIdStr.includes(',')) {
              treatmentIds = treatmentIdStr.split(',').map(id => id.trim()).filter(id => id);
            } else {
              treatmentIds = [treatmentIdStr];
            }
            console.log('Treatment IDs parsed:', treatmentIds);
          }
          
          form.setValues({
            type: transaction.type || 'gelir',
            date: new Date(transaction.date),
            description: transaction.description || '',
            category: transaction.category || '',
            amount: Number(transaction.amount) || 0,
            payment_method: transaction.payment_method || '',
            status: transaction.status || 'tamamlandı',
            related_id: transaction.related_id || '',
            notes: transaction.notes || '',
            tax_rate: Number(transaction.tax_rate) || 0,
            discount: Number(transaction.discount) || 0,
            treatment_ids: treatmentIds,
          });
          
          console.log('Form values set:', form.values);
        } else {
          throw new Error('İşlem bulunamadı');
        }
      } else {
        throw new Error(response.message || 'İşlem bulunamadı');
      }
    } catch (error: unknown) {
      console.error('Transaction loading error:', error);
      const errorMessage = error instanceof Error ? error.message : 'İşlem yüklenirken bir hata oluştu';
      setError(errorMessage);
      
      notifications.show({
        title: 'Hata',
        message: errorMessage,
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTypeChange = (value: string | null): void => {
    if (value === 'gelir' || value === 'gider') {
      form.setFieldValue('type', value);
      form.setFieldValue('category', '');
    }
  };

  const handleSubmit = async (values: TransactionFormValues): Promise<void> => {
    setSubmitting(true);
    setError(null);
    
    try {
      const netAmount = calculateNetAmount();
      
      const localDate = new Date(values.date);
      const year = localDate.getFullYear();
      const month = String(localDate.getMonth() + 1).padStart(2, '0');
      const day = String(localDate.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}T00:00:00+03:00`;
      
      const transactionData = {
        type: values.type,
        amount: Number(values.amount),
        net_amount: netAmount,
        date: dateString,
        description: values.description,
        category: values.category,
        payment_method: values.payment_method,
        status: values.status,
        related_id: values.related_id || null,
        notes: values.notes || null,
        tax_rate: Number(values.tax_rate),
        discount: Number(values.discount),
        treatment_ids: values.treatment_ids && values.treatment_ids.length > 0 ? values.treatment_ids.join(',') : null,
      };

      let response: ApiResponse<Transaction>;
      if (isEditMode && id) {
        response = await api.updateTransaction(parseInt(id), transactionData) as ApiResponse<Transaction>;
      } else {
        response = await api.createTransaction(transactionData) as ApiResponse<Transaction>;
      }

      if (response.success) {
        notifications.show({
          title: 'İşlem Başarılı',
          message: isEditMode 
            ? 'Finansal işlem başarıyla güncellendi' 
            : 'Finansal işlem başarıyla kaydedildi',
          color: 'green',
          icon: <IconCheck />,
        });
        
        navigate('/finance');
      } else {
        throw new Error(response.message || 'İşlem kaydedilemedi');
      }
    } catch (error: unknown) {
      console.error('Transaction save error:', error);
      
      const errorMessage = error instanceof Error ? error.message : 'İşlem kaydedilirken bir hata oluştu';
      setError(errorMessage);
      
      notifications.show({
        title: 'Hata',
        message: errorMessage,
        color: 'red',
        icon: <IconX />,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = (): void => {
    navigate('/finance');
  };

  const calculateNetAmount = (): number => {
    const { amount, tax_rate, discount } = form.values;
    const taxAmount = amount * (tax_rate / 100);
    const discountAmount = amount * (discount / 100);
    return amount + taxAmount - discountAmount;
  };

  if (loading) {
    return (
      <Container size="lg" mt={20}>
        <Center style={{ minHeight: '400px' }}>
          <div style={{ textAlign: 'center' }}>
            <Loader size="xl" />
            <Text mt="md">İşlem yükleniyor...</Text>
          </div>
        </Center>
      </Container>
    );
  }

  const showTreatmentSelection = form.values.related_id && form.values.category === 'tedavi';

  return (
    <Container size="lg" mt={20}>
      <Group justify="space-between" mb="lg">
        <Title order={2}>
          {isEditMode ? 'Finansal İşlemi Düzenle' : 'Yeni Finansal İşlem'}
        </Title>
        <Button 
          leftSection={<IconArrowLeft size={rem(16)} />}
          color="blue"
          variant="filled"
          radius="md"
          size="md"
          px="xl"
          onClick={handleCancel}
        >
          Listeye Dön
        </Button>
      </Group>

      {error && (
        <Alert 
          icon={<IconAlertCircle size={16} />} 
          title="Hata" 
          color="red" 
          mb="md"
          withCloseButton
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      )}

      <Paper shadow="xs" p="md" withBorder>
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="lg">
            <SegmentedControl
              value={form.values.type}
              onChange={handleTypeChange}
              data={[
                { label: 'Gelir', value: 'gelir' },
                { label: 'Gider', value: 'gider' },
              ]}
              fullWidth
              size="md"
              color={form.values.type === 'gelir' ? 'green' : 'red'}
            />

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              <DateInput
                label="İşlem Tarihi"
                placeholder="Tarih seçin"
                value={form.values.date}
                onChange={(value) => form.setFieldValue('date', value ? new Date(value) : new Date())}
                error={form.errors.date}
                required
                clearable={false}
              />
              <Select
                label="Kategori"
                placeholder="Kategori seçin"
                data={categories
                  .filter(c => c.type === form.values.type)
                  .map(c => ({ value: c.value, label: c.label }))
                }
                value={form.values.category}
                onChange={(value) => {
                  form.setFieldValue('category', value || '');
                  if (value !== 'tedavi') {
                    setPatientTreatments([]);
                    setSelectedTreatments([]);
                    form.setFieldValue('treatment_ids', []);
                  }
                }}
                error={form.errors.category}
                required
                searchable
                rightSection={loadingCategories ? <Loader size="xs" /> : null}
              />
            </SimpleGrid>

            <Select
              label="Hasta"
              placeholder="Hasta seçin"
              data={patients}
              value={form.values.related_id}
              onChange={(value) => {
                form.setFieldValue('related_id', value || '');
                setSelectedTreatments([]);
                form.setFieldValue('treatment_ids', []);
              }}
              searchable
              clearable
              rightSection={loadingPatients ? <Loader size="xs" /> : null}
              description="İşlemin ilişkili olduğu hasta"
            />

            {showTreatmentSelection && (
              <Box>
                <Group justify="space-between" mb="xs">
                  <Text size="sm" fw={500}>Tedavi Seçimi</Text>
                  {selectedTreatments.length > 0 && (
                    <Badge color="blue" variant="filled">
                      {selectedTreatments.length} tedavi seçildi
                    </Badge>
                  )}
                </Group>
                {loadingTreatments ? (
                  <Center p="xl">
                    <Loader size="md" />
                    <Text ml="md">Tedaviler yükleniyor...</Text>
                  </Center>
                ) : patientTreatments.length === 0 ? (
                  <Alert color="blue" icon={<IconAlertCircle size={16} />}>
                    Bu hastanın kayıtlı tedavisi bulunmuyor.
                  </Alert>
                ) : (
                  <Stack gap="sm">
                    {patientTreatments.map((treatment) => {
                      const isSelected = selectedTreatments.some(t => t.id === treatment.id) || 
                                        form.values.treatment_ids?.includes(treatment.id.toString());
                      return (
                        <Card
                          key={treatment.id}
                          padding="md"
                          withBorder
                          style={{
                            cursor: 'pointer',
                            border: isSelected 
                              ? '2px solid var(--mantine-color-blue-6)' 
                              : undefined,
                            backgroundColor: isSelected 
                              ? 'var(--mantine-color-blue-light)' 
                              : undefined
                          }}
                          onClick={() => handleTreatmentToggle(treatment)}
                        >
                          <Group justify="space-between" wrap="nowrap">
                            <Box style={{ flex: 1 }}>
                              <Group gap="xs" mb="xs">
                                <Checkbox
                                  checked={isSelected}
                                  onChange={() => handleTreatmentToggle(treatment)}
                                  onClick={(e) => e.stopPropagation()}
                                  styles={{ input: { cursor: 'pointer' } }}
                                />
                                <Text fw={600}>{treatment.treatment_type_name}</Text>
                                {getStatusBadge(treatment.status)}
                              </Group>
                              <Text size="sm" c="dimmed">{treatment.description}</Text>
                              {treatment.tooth_number && (
                                <Group gap="xs" mt="xs">
                                  <IconDental size={16} />
                                  <Text size="sm">Diş No: {treatment.tooth_number}</Text>
                                </Group>
                              )}
                            </Box>
                            <Box style={{ textAlign: 'right' }}>
                              <Text size="xl" fw={700} c="green">
                                {parseFloat(treatment.price).toLocaleString('tr-TR', {
                                  style: 'currency',
                                  currency: 'TRY'
                                })}
                              </Text>
                            </Box>
                          </Group>
                        </Card>
                      );
                    })}
                    
                    {selectedTreatments.length > 0 && (
                      <Card padding="md" withBorder style={{ backgroundColor: 'var(--mantine-color-green-light)' }}>
                        <Group justify="space-between">
                          <Text fw={600}>Toplam Tutar:</Text>
                          <Text size="xl" fw={700} c="green">
                            {selectedTreatments.reduce((sum, t) => sum + parseFloat(t.price), 0).toLocaleString('tr-TR', {
                              style: 'currency',
                              currency: 'TRY'
                            })}
                          </Text>
                        </Group>
                      </Card>
                    )}
                  </Stack>
                )}
              </Box>
            )}

            <TextInput
              label="Açıklama"
              placeholder="İşlem açıklaması"
              value={form.values.description}
              onChange={(event) => form.setFieldValue('description', event.currentTarget.value)}
              error={form.errors.description}
              required
            />

            <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
              <NumberInput
                label="Tutar (₺)"
                placeholder="0.00"
                value={form.values.amount}
                onChange={(value) => form.setFieldValue('amount', typeof value === 'number' ? value : 0)}
                error={form.errors.amount}
                required
                decimalScale={2}
                fixedDecimalScale
                min={0}
              />

              <NumberInput
                label="KDV Oranı (%)"
                placeholder="0"
                value={form.values.tax_rate}
                onChange={(value) => form.setFieldValue('tax_rate', typeof value === 'number' ? value : 0)}
                min={0}
                max={100}
              />

              <NumberInput
                label="İndirim Oranı (%)"
                placeholder="0"
                value={form.values.discount}
                onChange={(value) => form.setFieldValue('discount', typeof value === 'number' ? value : 0)}
                min={0}
                max={100}
              />
            </SimpleGrid>

            <Box>
              <Text fw={500}>Net Tutar: <Text component="span" size="lg" fw={700} c={form.values.type === 'gelir' ? 'green' : 'red'}>
                {calculateNetAmount().toFixed(2)} ₺
              </Text></Text>
            </Box>

            <Divider />

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              <Select
                label="Ödeme Yöntemi"
                placeholder="Ödeme yöntemi seçin"
                data={paymentMethods}
                value={form.values.payment_method}
                onChange={(value) => form.setFieldValue('payment_method', value || '')}
                error={form.errors.payment_method}
                required
                rightSection={loadingPaymentMethods ? <Loader size="xs" /> : null}
              />

              <Select
                label="Durum"
                placeholder="İşlem durumu"
                data={[
                  { value: 'tamamlandı', label: 'Tamamlandı' },
                  { value: 'beklemede', label: 'Ödenmedi' },
                  { value: 'iptaEdildi', label: 'İptal Edildi' },
                ]}
                value={form.values.status}
                onChange={(value) => {
                  if (value === 'tamamlandı' || value === 'beklemede' || value === 'iptaEdildi') {
                    form.setFieldValue('status', value);
                  }
                }}
              />
            </SimpleGrid>

            <Textarea
              label="Notlar"
              placeholder="Ek notlar..."
              value={form.values.notes}
              onChange={(event) => form.setFieldValue('notes', event.currentTarget.value)}
              minRows={3}
            />

            <Group justify="flex-end" mt="md">
              <Button 
                type="submit" 
                loading={submitting}
                color="blue"
                variant="filled"
                radius="md"
                size="md"
                leftSection={<IconDeviceFloppy size={rem(16)} />}
              >
                {isEditMode ? 'Güncelle' : 'Kaydet'}
              </Button>
            </Group>
          </Stack>
        </form>
      </Paper>
    </Container>
  );
};

export default NewTransaction;