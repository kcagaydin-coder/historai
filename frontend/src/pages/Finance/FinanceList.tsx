import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  Table,
  Group,
  Button,
  TextInput,
  Paper,
  ActionIcon,
  Text,
  Badge,
  Tabs,
  Select,
  SimpleGrid,
  ThemeIcon,
  Progress,
  Modal,
  Stack,
  ScrollArea,
  Grid,
  Card,
  Tooltip as MantineTooltip,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { notifications } from '@mantine/notifications';
import {
  IconPlus,
  IconSearch,
  IconEdit,
  IconTrash,
  IconArrowUpRight,
  IconArrowDownRight,
  IconCalendar,
  IconFilter,
  IconCreditCard,
  IconAlertTriangle,
  IconCheck,
  IconClock,
  IconReceipt,
  IconTrendingUp,
  IconTrendingDown,
  IconInfoCircle,
} from '@tabler/icons-react';
import financeApiService, { Transaction, TransactionType } from '../../services/financeService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const FinanceList: React.FC = () => {
  const navigate = useNavigate();
  
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'income' | 'expense'>('all');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [categories, setCategories] = useState<string[]>([]);

  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await financeApiService.getAllTransactions({});
      if (res.success && res.data) {
        const converted = res.data.map((t: any) => ({
          ...t,
          amount: Number(t.amount),
          net_amount: Number(t.net_amount || t.amount),
          tax_rate: Number(t.tax_rate || 0),
          discount: Number(t.discount || 0),
          status:
            t.status === 'completed'
              ? 'tamamlandı'
              : t.status === 'pending'
              ? 'beklemede'
              : t.status === 'cancelled'
              ? 'iptaEdildi'
              : t.status,
        }));
        setAllTransactions(converted);

        const uniqueCategories = Array.from(new Set(converted.map((t: any) => t.category))).sort();
        setCategories(uniqueCategories);
      } else {
        setAllTransactions([]);
      }
    } catch (err) {
      console.error(err);
      notifications.show({ title: 'Hata', message: 'Finans verileri yüklenemedi', color: 'red' });
      setAllTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const filteredTransactions = useMemo(() => {
    let filtered = [...allTransactions];

    if (activeTab === 'income') {
      filtered = filtered.filter(t => t.type === 'gelir' || t.type === 'income');
    } else if (activeTab === 'expense') {
      filtered = filtered.filter(t => t.type === 'gider' || t.type === 'expense');
    }

    if (startDate) filtered = filtered.filter(t => new Date(t.date) >= startDate);
    if (endDate) filtered = filtered.filter(t => new Date(t.date) <= endDate);
    if (selectedCategory) filtered = filtered.filter(t => t.category === selectedCategory);
    if (search) filtered = filtered.filter(t => t.description.toLowerCase().includes(search.toLowerCase()));

    return filtered;
  }, [allTransactions, activeTab, startDate, endDate, selectedCategory, search]);

  const totals = allTransactions.reduce(
    (acc, t) => {
      const netAmount = t.net_amount || t.amount;
      if (t.type === 'gelir' || t.type === 'income') acc.income += netAmount;
      else acc.expense += netAmount;
      return acc;
    },
    { income: 0, expense: 0 }
  );
  const balance = totals.income - totals.expense;
  const isPositiveBalance = balance >= 0;

  const clearFilters = () => {
    setSearch('');
    setStartDate(null);
    setEndDate(null);
    setSelectedCategory(null);
  };

  const handleDeleteClick = (t: Transaction) => {
    setTransactionToDelete(t);
    setDeleteModalOpened(true);
  };

  const handleDeleteCancel = () => {
    setDeleteModalOpened(false);
    setTransactionToDelete(null);
  };

  const handleDeleteConfirm = async () => {
    if (!transactionToDelete) return;
    try {
      setDeleteLoading(true);
      const res = await financeApiService.deleteTransaction(transactionToDelete.id);
      if (res.success) {
        setAllTransactions(prev => prev.filter(t => t.id !== transactionToDelete.id));
        notifications.show({ title: 'Başarılı', message: 'İşlem silindi', color: 'green' });
        handleDeleteCancel();
      }
    } catch (err: any) {
      console.error(err);
      notifications.show({ title: 'Hata', message: err.message || 'Silme hatası', color: 'red' });
    } finally {
      setDeleteLoading(false);
    }
  };

  const getTransactionTypeStyle = (type: TransactionType) =>
    type === 'gelir' || type === 'income'
      ? { color: 'green', icon: <IconArrowUpRight size={16} /> }
      : { color: 'red', icon: <IconArrowDownRight size={16} /> };

  const renderStatusBadge = (status: string) =>
    status === 'tamamlandı' ? (
      <Badge color="green" leftSection={<IconCheck size={12} />}>Tamamlandı</Badge>
    ) : status === 'beklemede' ? (
      <Badge color="red" leftSection={<IconClock size={12} />}>Ödenmedi</Badge>
    ) : status === 'iptaEdildi' ? (
      <Badge color="gray">İptal Edildi</Badge>
    ) : (
      <Badge>{status}</Badge>
    );

  const chartData = categories.slice(0, 6).map(cat => {
    const catIncome = allTransactions
      .filter(t => t.category === cat && (t.type === 'gelir' || t.type === 'income'))
      .reduce((sum, t) => sum + (t.net_amount || t.amount), 0);
    const catExpense = allTransactions
      .filter(t => t.category === cat && (t.type === 'gider' || t.type === 'expense'))
      .reduce((sum, t) => sum + (t.net_amount || t.amount), 0);
    return { category: cat, income: catIncome, expense: catExpense };
  });

  const pieData = [
    { name: 'Gelir', value: totals.income, color: '#a3d9a5' }, 
    { name: 'Gider', value: totals.expense, color: '#f7a7a3' },
  ];

  const filteredTotals = useMemo(() => {
    return filteredTransactions.reduce(
      (acc, t) => {
        const netAmount = t.net_amount || t.amount;
        if (t.type === 'gelir' || t.type === 'income') {
          acc.income += netAmount;
        } else {
          acc.expense += netAmount;
        }
        return acc;
      },
      { income: 0, expense: 0 }
    );
  }, [filteredTransactions]);

  return (
    <Container size="xl" px="xs">
      <Modal opened={deleteModalOpened} onClose={handleDeleteCancel} title="İşlemi Sil" centered>
        <Stack>
          <Group>
            <ThemeIcon color="red" size="lg" radius="md">
              <IconAlertTriangle size={20} />
            </ThemeIcon>
            <div>
              <Text fw={500}>Bu işlemi silmek istediğinizden emin misiniz?</Text>
              <Text size="sm" c="dimmed">Bu işlem geri alınamaz.</Text>
            </div>
          </Group>
          {transactionToDelete && (
            <Paper withBorder p="md" bg="gray.0">
              <Text size="sm" fw={500}>{transactionToDelete.description}</Text>
              <Text size="xs" c="dimmed">
                {new Date(transactionToDelete.date).toLocaleDateString()} • ₺
                {(transactionToDelete.net_amount || transactionToDelete.amount).toLocaleString()} • {transactionToDelete.category}
              </Text>
            </Paper>
          )}
          <Group justify="flex-end" mt="md">
            <Button variant="outline" onClick={handleDeleteCancel} disabled={deleteLoading}>
              İptal
            </Button>
            <Button
              color="red"
              onClick={handleDeleteConfirm}
              loading={deleteLoading}
              leftSection={<IconTrash size={16} />}
            >
              Sil
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Group justify="space-between" mb="xl">
        <div>
          <Title order={2}>Finans Yönetimi</Title>
          <Text size="sm" c="dimmed">Gelir ve gider işlemlerinizi yönetin</Text>
        </div>
        <Group>
          <Button 
            leftSection={<IconPlus size={16} />} 
            onClick={() => navigate('/finance/new')}
            variant="filled"
          >
            Yeni İşlem
          </Button>
        </Group>
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} mb="xl">
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              Güncel Bakiye
            </Text>
            <ThemeIcon size="lg" radius="md" color={isPositiveBalance ? '#8cc6a7' : '#e6a8a1'} variant="light">
              {isPositiveBalance ? <IconTrendingUp size={20} /> : <IconTrendingDown size={20} />}
            </ThemeIcon>
          </Group>
          <Text size="xl" fw={700} mb="xs">
            ₺{balance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
          </Text>
          <Text size="xs" c={isPositiveBalance ? '#8cc6a7' : '#e6a8a1'}>
            {isPositiveBalance ? '↗ Pozitif' : '↘ Negatif'} Bakiye
          </Text>
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              Toplam Gelir
            </Text>
            <ThemeIcon size="lg" radius="md" color="green" variant="light">
              <IconArrowUpRight size={20} />
            </ThemeIcon>
          </Group>
          <Text size="xl" fw={700} c="green" mb="xs">
            ₺{totals.income.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
          </Text>
          <Progress
            value={(totals.income / (totals.income + totals.expense || 1)) * 100}
            color="#a3d9a5"
            size="sm"
            radius="xl"
          />
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              Toplam Gider
            </Text>
            <ThemeIcon size="lg" radius="md" color="red" variant="light">
              <IconArrowDownRight size={20} />
            </ThemeIcon>
          </Group>
          <Text size="xl" fw={700} c="red" mb="xs">
            ₺{totals.expense.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
          </Text>
          <Progress
            value={(totals.expense / (totals.income + totals.expense || 1)) * 100}
            color="#f7a7a3"
            size="sm"
            radius="xl"
          />
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              Toplam İşlem
            </Text>
            <ThemeIcon size="lg" radius="md" color="blue" variant="light">
              <IconReceipt size={20} />
            </ThemeIcon>
          </Group>
          <Text size="xl" fw={700} mb="xs">
            {allTransactions.length}
          </Text>
          <Group gap="xs">
            <Badge size="sm" color="green" variant="light">
              {allTransactions.filter(t => t.type === 'gelir' || t.type === 'income').length} Gelir
            </Badge>
            <Badge size="sm" color="red" variant="light">
              {allTransactions.filter(t => t.type === 'gider' || t.type === 'expense').length} Gider
            </Badge>
          </Group>
        </Card>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md" mb="xl">
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Title order={4} mb="md">Aylık Gelir/Gider</Title>
          <ScrollArea h={320}>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Ay</Table.Th>
                  <Table.Th>Gelir</Table.Th>
                  <Table.Th>Gider</Table.Th>
                  <Table.Th>Bakiye</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'].map((month, idx) => {
                  const monthlyIncome = allTransactions
                    .filter(t => (t.type === 'gelir' || t.type === 'income') && new Date(t.date).getMonth() === idx)
                    .reduce((sum, t) => sum + (t.net_amount || t.amount), 0);

                  const monthlyExpense = allTransactions
                    .filter(t => (t.type === 'gider' || t.type === 'expense') && new Date(t.date).getMonth() === idx)
                    .reduce((sum, t) => sum + (t.net_amount || t.amount), 0);

                  const balance = monthlyIncome - monthlyExpense;

                  return (
                    <Table.Tr key={month}>
                      <Table.Td>{month}</Table.Td>
                      <Table.Td style={{ color: '#2e7d32' }}>₺{monthlyIncome.toLocaleString('tr-TR')}</Table.Td>
                      <Table.Td style={{ color: '#c62828' }}>₺{monthlyExpense.toLocaleString('tr-TR')}</Table.Td>
                      <Table.Td style={{ color: balance >= 0 ? '#2e7d32' : '#c62828' }}>
                        ₺{balance.toLocaleString('tr-TR')}
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Text size="sm" fw={600} mb="md">Kategori Bazlı Gelir/Gider</Text>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <XAxis dataKey="category" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip 
                formatter={(value: any) => `₺${Number(value).toLocaleString('tr-TR')}`}
                contentStyle={{ borderRadius: 8 }}
              />
              <Bar dataKey="income" fill="#a3d9a5" name="Gelir" radius={[8, 8, 0, 0]} />
              <Bar dataKey="expense" fill="#f7a7a3" name="Gider" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Text size="sm" fw={600} mb="md">Gelir/Gider Dağılımı</Text>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: any) => `₺${Number(value).toLocaleString('tr-TR')}`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </SimpleGrid>

      <Card shadow="sm" padding="lg" radius="md" withBorder mb="xl">
        <Stack gap="md">
          <Group justify="space-between">
            <Text fw={600} size="sm">Filtreler</Text>
            <Button variant="subtle" size="xs" onClick={clearFilters}>
              Temizle
            </Button>
          </Group>

          <Grid>
            <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
              <TextInput
                placeholder="Ara..."
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                leftSection={<IconSearch size={16} />}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
              <DateInput
                placeholder="Başlangıç"
                value={startDate}
                onChange={setStartDate}
                clearable
                leftSection={<IconCalendar size={16} />}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
              <DateInput
                placeholder="Bitiş"
                value={endDate}
                onChange={setEndDate}
                clearable
                leftSection={<IconCalendar size={16} />}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
              <Select
                placeholder="Kategori"
                value={selectedCategory}
                onChange={setSelectedCategory}
                data={categories.map(c => ({ value: c, label: c }))}
                clearable
                leftSection={<IconFilter size={16} />}
              />
            </Grid.Col>
          </Grid>
        </Stack>
      </Card>

      <Tabs value={activeTab} onChange={(val) => setActiveTab(val as any)} mb="md">
        <Tabs.List>
          <Tabs.Tab value="all" leftSection={<IconReceipt size={16} />}>
            Tümü ({allTransactions.length})
          </Tabs.Tab>
          <Tabs.Tab value="income" leftSection={<IconArrowUpRight size={16} />} color="green">
            Gelirler ({allTransactions.filter(t => t.type === 'gelir' || t.type === 'income').length})
          </Tabs.Tab>
          <Tabs.Tab value="expense" leftSection={<IconArrowDownRight size={16} />} color="red">
            Giderler ({allTransactions.filter(t => t.type === 'gider' || t.type === 'expense').length})
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>

      {(activeTab === 'income' || activeTab === 'expense') && (
        <Card shadow="sm" padding="md" radius="md" withBorder mb="md" bg={activeTab === 'income' ? 'green.0' : 'red.0'}>
          <Group justify="space-between">
            <Text fw={600}>
              {activeTab === 'income' ? 'Toplam Gelir' : 'Toplam Gider'}
            </Text>
            <Text fw={700} size="xl" c={activeTab === 'income' ? 'green' : 'red'}>
              ₺{(activeTab === 'income' ? filteredTotals.income : filteredTotals.expense).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
            </Text>
          </Group>
        </Card>
      )}

      <Card shadow="sm" radius="md" withBorder>
        <ScrollArea>
          <Table striped highlightOnHover>
            <thead>
              <tr>
                <th>Tarih</th>
                <th>Açıklama</th>
                <th>Kategori</th>
                <th>
                  <Group gap={4}>
                    Net Tutar
                    <MantineTooltip label="KDV dahil, İndirim düşülmüş" position="top">
                      <IconInfoCircle size={14} style={{ cursor: 'help' }} />
                    </MantineTooltip>
                  </Group>
                </th>
                <th>Ödeme</th>
                <th>Durum</th>
                <th style={{ textAlign: 'right' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>
                    <Text c="dimmed">Yükleniyor...</Text>
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>
                    <Stack align="center" gap="xs">
                      <ThemeIcon size="xl" radius="md" variant="light" color="gray">
                        <IconReceipt size={24} />
                      </ThemeIcon>
                      <Text c="dimmed">Veri bulunamadı</Text>
                    </Stack>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map(t => {
                  const style = getTransactionTypeStyle(t.type);
                  const netAmount = t.net_amount || t.amount;
                  const hasCalculations = ((t.tax_rate || 0) > 0) || ((t.discount || 0) > 0);
                  
                  return (
                    <tr key={t.id}>
                      <td>{new Date(t.date).toLocaleDateString('tr-TR')}</td>
                      <td>
                        <Text size="sm" fw={500}>{t.description}</Text>
                        {t.related_id && <Text size="xs" c="dimmed">Ref: {t.related_id}</Text>}
                      </td>
                      <td><Badge variant="light" size="sm">{t.category}</Badge></td>
                      <td>
                        <MantineTooltip
                          label={
                            hasCalculations ? (
                              <div>
                                <div>Brüt: ₺{t.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</div>
                                {(t.tax_rate || 0) > 0 && <div>KDV (%{t.tax_rate}): +₺{(t.amount * (t.tax_rate || 0) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</div>}
                                {(t.discount || 0) > 0 && <div>İndirim (%{t.discount}): -₺{(t.amount * (t.discount || 0) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</div>}
                                <div style={{ borderTop: '1px solid #ccc', marginTop: '4px', paddingTop: '4px' }}>
                                  Net: ₺{netAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                                </div>
                              </div>
                            ) : 'Brüt tutar = Net tutar'
                          }
                          disabled={!hasCalculations}
                          position="top"
                          withArrow
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', cursor: hasCalculations ? 'help' : 'default' }}>
                            <Text fw={600} c={style.color}>
                              {(t.type === 'gelir' || t.type === 'income') ? '+' : '-'}₺{netAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                            </Text>
                            {hasCalculations && <IconInfoCircle size={14} style={{ marginLeft: 4 }} />}
                          </div>
                        </MantineTooltip>
                      </td>
                      <td>
                        <Group gap="xs">
                          <ThemeIcon size="sm" radius="xl" variant="light"><IconCreditCard size={12} /></ThemeIcon>
                          <Text size="xs">{t.payment_method}</Text>
                        </Group>
                      </td>
                      <td>{renderStatusBadge(t.status)}</td>
                      <td>
                        <Group justify="flex-end" gap="xs">
                          <ActionIcon variant="light" onClick={() => navigate(`/finance/edit/${t.id}`)}><IconEdit size={16} /></ActionIcon>
                          <ActionIcon variant="light" color="red" onClick={() => handleDeleteClick(t)}><IconTrash size={16} /></ActionIcon>
                        </Group>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </ScrollArea>
      </Card>
    </Container>
  );
};

export default FinanceList;