import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Title, Paper, Button, Group, Stack, Text, Divider, Grid, Badge, Box, Flex,
  Card, List, ThemeIcon, LoadingOverlay, rem, Modal
} from '@mantine/core';
import {
  IconArrowLeft, IconPencil, IconTrash, IconPrinter, IconCheck, IconClock,
  IconAlertCircle, IconCoin, IconCalendar, IconCategory, IconCreditCard, IconUser,
  IconNote, IconFileText, IconAlertTriangle
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import financeApiService, { Transaction } from '../../services/financeService';
import { patientService, Patient } from '../../services/patientService';

const TransactionDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [categories, setCategories] = useState<{ value: string; label: string; type: string }[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<{ value: string; label: string }[]>([]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [relatedPatient, setRelatedPatient] = useState<Patient | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [tRes, cRes, pRes] = await Promise.all([
          financeApiService.getTransactionById(Number(id)),
          financeApiService.getAllCategories(),
          financeApiService.getPaymentMethods(),
        ]);

        if (cRes.success && cRes.data) setCategories(cRes.data.map((c: any) => ({ value: c.value, label: c.name, type: c.type })));
        if (pRes.success && pRes.data) setPaymentMethods(pRes.data.map((m: any) => ({ value: m.value, label: m.name })));

        if (tRes.success && tRes.data) {
          const t = tRes.data as any;
          setTransaction({
            ...t,
            amount: Number(t.amount),
            tax_rate: t.tax_rate ?? 0,
            discount: t.discount ?? 0,
          });

          // Related patient çek
          if (t.related_id) {
            try {
              const patientData = await patientService.getPatientById(Number(t.related_id));
              if (patientData) setRelatedPatient(patientData);
            } catch (err) {
              console.error('İlişkili hasta çekilemedi', err);
              setRelatedPatient(null);
            }
          }

        } else {
          notifications.show({ title: 'Hata', message: 'İşlem bulunamadı', color: 'red' });
          navigate('/finance');
        }
      } catch (error: any) {
        notifications.show({ title: 'Hata', message: error.message || 'İşlem yüklenemedi', color: 'red' });
        navigate('/finance');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, navigate]);

  const handleEdit = () => transaction && navigate(`/finance/edit/${transaction.id}`);
  const handlePrint = () => window.print();
  const handleDeleteClick = () => setDeleteModalOpened(true);
  const handleDeleteCancel = () => setDeleteModalOpened(false);

  const handleDeleteConfirm = async () => {
    if (!transaction) return;
    try {
      setDeleteLoading(true);
      const res = await financeApiService.deleteTransaction(transaction.id);
      if (res.success) {
        notifications.show({ title: 'Başarılı', message: 'İşlem başarıyla silindi.', color: 'green' });
        navigate('/finance');
      } else {
        notifications.show({ title: 'Hata', message: res.message || 'İşlem silinemedi.', color: 'red' });
      }
    } catch (error: any) {
      notifications.show({ title: 'Hata', message: error.message || 'Silme işlemi sırasında hata oluştu.', color: 'red' });
    } finally {
      setDeleteLoading(false);
      setDeleteModalOpened(false);
    }
  };

  const formatDate = (date?: string | number) =>
    date ? new Date(date).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

  const categoryLabel = transaction ? categories.find(c => c.value === transaction.category)?.label || transaction.category : '-';
  const paymentMethodLabel = transaction ? paymentMethods.find(m => m.value === transaction.payment_method)?.label || transaction.payment_method : '-';

  const calculateNetAmount = () => {
    if (!transaction) return 0;
    const { amount, tax_rate = 0, discount = 0 } = transaction;
    return amount + (amount * tax_rate) / 100 - (amount * discount) / 100;
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'tamamlandı': return <Badge color="green" leftSection={<IconCheck size={12} />}>Tamamlandı</Badge>;
      case 'beklemede': return <Badge color="yellow" leftSection={<IconClock size={12} />}>Beklemede</Badge>;
      case 'iptalEdildi': return <Badge color="red" leftSection={<IconAlertCircle size={12} />}>İptal Edildi</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  if (loading) return <Container mt={20}><LoadingOverlay visible /><Text>Yükleniyor...</Text></Container>;
  if (!transaction) return <Container mt={20}><Text>İşlem bulunamadı.</Text></Container>;

  return (
    <Container size="lg" mt={20}>
      <Modal opened={deleteModalOpened} onClose={handleDeleteCancel} title="İşlemi Sil" centered>
        <Stack>
          <Group>
            <ThemeIcon color="red" size="lg" radius="md"><IconAlertTriangle size={20} /></ThemeIcon>
            <div>
              <Text fw={500}>Bu işlemi silmek istediğinizden emin misiniz?</Text>
              <Text size="sm" c="dimmed">Bu işlem geri alınamaz.</Text>
            </div>
          </Group>

          {transaction && (
            <Paper withBorder p="md" bg="gray.0">
              <Text size="sm" fw={500}>{transaction.description}</Text>
              <Text size="xs" c="dimmed">
                {formatDate(transaction.date)} • ₺{transaction.amount.toLocaleString()} • {categoryLabel}
              </Text>
            </Paper>
          )}

          <Group justify="flex-end" mt="md">
            <Button variant="outline" onClick={handleDeleteCancel} disabled={deleteLoading}>İptal</Button>
            <Button color="red" onClick={handleDeleteConfirm} loading={deleteLoading} leftSection={<IconTrash size={16} />}>Sil</Button>
          </Group>
        </Stack>
      </Modal>

      <Group justify="space-between" mb="lg">
        <Group>
          <Button leftSection={<IconArrowLeft size={rem(16)} />} variant="subtle" onClick={() => navigate('/finance')}>Listeye Dön</Button>
          <Title order={2}>İşlem Detayı: {transaction.id}</Title>
        </Group>
        <Group>
          <Button leftSection={<IconPrinter size={rem(16)} />} variant="outline" onClick={handlePrint}>Yazdır</Button>
          <Button leftSection={<IconPencil size={rem(16)} />} onClick={handleEdit}>Düzenle</Button>
          <Button leftSection={<IconTrash size={rem(16)} />} color="red" variant="outline" onClick={handleDeleteClick}>Sil</Button>
        </Group>
      </Group>

      <Paper shadow="xs" p="md" withBorder>
        <Box mb="md">
          <Flex align="center" gap="sm">
            <ThemeIcon size="xl" radius="xl" color={transaction.type === 'gelir' ? 'green' : 'red'}>
              <IconCoin size={24} />
            </ThemeIcon>
            <div>
              <Text fz="lg" fw={700}>{transaction.type === 'gelir' ? 'Gelir' : 'Gider'}: {transaction.description}</Text>
              <Group mt={4}>
                {renderStatusBadge(transaction.status)}
                <Badge color="blue">{categoryLabel}</Badge>
              </Group>
            </div>
          </Flex>
        </Box>

        <Divider my="md" />

        <Grid>
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Card shadow="sm" padding="md" radius="md" withBorder>
              <Text fw={700} mb="xs">Temel Bilgiler</Text>
              <List spacing="xs">
                <List.Item icon={<ThemeIcon color="blue" size={24} radius="xl"><IconCalendar size={16} /></ThemeIcon>}>
                  <Text fw={500}>İşlem Tarihi:</Text> {formatDate(transaction.date)}
                </List.Item>
                <List.Item icon={<ThemeIcon color="grape" size={24} radius="xl"><IconCategory size={16} /></ThemeIcon>}>
                  <Text fw={500}>Kategori:</Text> {categoryLabel}
                </List.Item>
                <List.Item icon={<ThemeIcon color="cyan" size={24} radius="xl"><IconCreditCard size={16} /></ThemeIcon>}>
                  <Text fw={500}>Ödeme Yöntemi:</Text> {paymentMethodLabel}
                </List.Item>
                <List.Item icon={<ThemeIcon color="indigo" size={24} radius="xl"><IconUser size={16} /></ThemeIcon>}>
                  <Text fw={500}>İlişkili Kayıt:</Text> 
                  {transaction.related_id 
                    ? `${relatedPatient ? `${relatedPatient.first_name} ${relatedPatient.last_name}` : '-'} (ID: ${transaction.related_id})` 
                    : '-'}
                </List.Item>
                <List.Item icon={<ThemeIcon color="yellow" size={24} radius="xl"><IconNote size={16} /></ThemeIcon>}>
                  <Text fw={500}>Notlar:</Text> {transaction.notes || '-'}
                </List.Item>
              </List>
            </Card>

            <Card shadow="sm" padding="md" radius="md" withBorder mt="md">
              <Text fw={700} mb="xs">Sistem Bilgileri</Text>
              <List spacing="xs" size="sm">
                <List.Item><Text fw={500}>İşlem ID:</Text> {transaction.id}</List.Item>
                <List.Item><Text fw={500}>Oluşturulma Tarihi:</Text> {formatDate(transaction.created_at)}</List.Item>
              </List>
            </Card>

            <Card shadow="sm" padding="md" radius="md" withBorder mt="md">
              <Text fw={700} mb="xs">Ekler</Text>
              <List spacing="xs">
                <List.Item icon={<ThemeIcon color="teal" size={24} radius="xl"><IconFileText size={16} /></ThemeIcon>}>
                  <Text style={{ color: 'red', fontSize: 15 }} fw={500}>Bu kısım henüz yapılmadı</Text>
                </List.Item>
              </List>
            </Card>
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 5 }}>
            <Card shadow="sm" padding="md" radius="md" withBorder>
              <Text fw={700} mb="xs">Finansal Detaylar</Text>
              <Stack gap="md">
                <Group justify="space-between"><Text>Tutar:</Text><Text>{transaction.amount.toLocaleString('tr-TR')} ₺</Text></Group>
                {(transaction.tax_rate ?? 0) > 0 && (
                  <Group justify="space-between">
                    <Text>KDV (%{transaction.tax_rate}):</Text>
                    <Text>{(transaction.amount * ((transaction.tax_rate ?? 0) / 100)).toLocaleString('tr-TR')} ₺</Text>
                  </Group>
                )}
                {(transaction.discount ?? 0) > 0 && (
                  <Group justify="space-between">
                    <Text>İndirim (%{transaction.discount}):</Text>
                    <Text>-{(transaction.amount * ((transaction.discount ?? 0) / 100)).toLocaleString('tr-TR')} ₺</Text>
                  </Group>
                )}
                <Divider />
                <Group justify="space-between">
                  <Text fw={700}>Net Tutar:</Text>
                  <Text size="xl" fw={700} c={transaction.type === 'gelir' ? 'green' : 'red'}>
                    {calculateNetAmount().toLocaleString('tr-TR')} ₺
                  </Text>
                </Group>
              </Stack>
            </Card>

            <Card shadow="sm" padding="md" radius="md" withBorder mt="md">
              <Text fw={700} mb="xs">İşlem Geçmişi</Text>
              <List spacing="xs" size="sm">
                <List.Item>{formatDate(transaction.created_at)} - İşlem oluşturuldu</List.Item>
                {transaction.updated_at && <List.Item>{formatDate(transaction.updated_at)} - İşlem güncellendi</List.Item>}
              </List>
            </Card>
          </Grid.Col>
        </Grid>
      </Paper>
    </Container>
  );
};

export default TransactionDetails;