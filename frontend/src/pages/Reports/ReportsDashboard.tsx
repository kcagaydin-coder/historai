import React, { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts';
import {
  Container,
  Title,
  Paper,
  SimpleGrid,
  Select,
  Group,
  Button,
  Text,
  Stack,
  Table,
  RingProgress,
  Center,
  SegmentedControl,
  Card,
  Grid,
  ThemeIcon,
  Badge,
  LoadingOverlay,
  Tabs
} from '@mantine/core';
import {
  IconArrowDownRight,
  IconArrowUpRight,
  IconCoin,
  IconFileExport,
  IconUsers,
  IconHeartPlus,
  IconCalendarEvent,
  IconFileAnalytics,
  IconChartBar,
  IconReceipt,
  IconTrendingUp,
  IconUserCheck,
  IconStethoscope
} from '@tabler/icons-react';
import { DatePickerInput } from '@mantine/dates';
import { notifications } from '@mantine/notifications';
import api from '../../services/api';
import financeApiService from '../../services/financeService';
import { patientService, Patient } from '../../services/patientService';
import { getAllAppointments, treatmentTypeService } from '../../services/appointmentService';

const printStyles = `
  @media print {
    .no-print, .mantine-Modal-root, .mantine-Overlay-root {
      display: none !important;
    }
    body { 
      print-color-adjust: exact; 
      -webkit-print-color-adjust: exact; 
      margin: 0;
      padding: 0;
    }
    .avoid-break {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    thead { 
      display: table-header-group; 
    }
    @page {
      margin: 15mm;
    }
  }
`;

interface StatCardProps {
  title: string;
  value: string;
  change?: number;
  isPositive?: boolean;
  subtitle?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, change, isPositive, subtitle }) => {
  return (
    <div style={{ 
      padding: '12px 16px', 
      borderBottom: '1px solid #fffff0',
      backgroundColor: '#f8f9fa'
    }}>
      <Text size="xs" c="dimmed" fw={600} tt="uppercase" mb={4}>{title}</Text>
      <Group align="baseline" gap="xs">
        <Text fw={700} size="xl" style={{ lineHeight: 1 }}>{value}</Text>
        {change !== undefined && (
          <Text size="sm" c={isPositive ? '#008080' : '#e35353'} fw={500}>
            ({isPositive ? '+' : ''}{change.toFixed(1)}%)
          </Text>
        )}
      </Group>
      {subtitle && <Text size="xs" c="dimmed" mt={4}>{subtitle}</Text>}
    </div>
  );
};

const ReportsDashboard: React.FC = () => {
  const [period, setPeriod] = useState('monthly');
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([null, null]);
  const [reportType, setReportType] = useState('summary');
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [treatmentTypes, setTreatmentTypes] = useState<any[]>([]);
  const [treatments, setTreatments] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [consultations, setConsultations] = useState<any[]>([]);
  const [debtorList, setDebtorList] = useState<any[]>([]);
  const [loadingDebtors, setLoadingDebtors] = useState(false);
  const [doctors, setDoctors] = useState<any[]>([]);

  useEffect(() => {
    const styleTag = document.createElement('style');
    styleTag.setAttribute('data-generated-by', 'reports-print-styles');
    styleTag.innerHTML = printStyles;
    document.head.appendChild(styleTag);
    
    fetchData();
    fetchDebtors();
    return () => {
      const existing = document.head.querySelector('style[data-generated-by="reports-print-styles"]');
      if (existing) existing.remove();
    };
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [
        invoicesRes, 
        transactionsRes, 
        patientsData, 
        treatmentTypesData, 
        treatmentsRes, 
        appointmentsData,
        consultationsRes
      ] = await Promise.all([
        financeApiService.getAllInvoices(),
        financeApiService.getAllTransactions({}),
        patientService.getAllPatients(),
        treatmentTypeService.getAll(),
        api.get('/treatments'),
        getAllAppointments(),
        api.get('/consultations')
      ]);

      if (invoicesRes.success && invoicesRes.data) setInvoices(invoicesRes.data);
      if (transactionsRes.success && transactionsRes.data) setTransactions(transactionsRes.data);
      
      if (patientsData && Array.isArray(patientsData)) {
        setPatients(patientsData);
      }
      
      if (treatmentTypesData && Array.isArray(treatmentTypesData)) {
        setTreatmentTypes(treatmentTypesData);
      }
      
      if (treatmentsRes.data?.data && Array.isArray(treatmentsRes.data.data)) {
        setTreatments(treatmentsRes.data.data);
      }
      
      if (appointmentsData && Array.isArray(appointmentsData)) {
        setAppointments(appointmentsData);
      }

      if (consultationsRes.data?.data && Array.isArray(consultationsRes.data.data)) {
        setConsultations(consultationsRes.data.data);
      }
    } catch (error) {
      console.error('Veri yükleme hatası:', error);
      notifications.show({
        title: 'Hata',
        message: 'Veriler yüklenirken bir hata oluştu',
        color: '#e35353'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchDebtors = async () => {
    try {
      setLoadingDebtors(true);
      const response = await financeApiService.getAllTransactions();
      const allTransactions: any[] = response.data || [];
  
      const patientsRes: Patient[] = await patientService.getAllPatients();
      const patientMap: Record<string, string> = {};
      patientsRes.forEach((p: any) => {
        patientMap[p.id] = `${p.first_name} ${p.last_name}`;
      });
  
      const debtors = allTransactions
        .filter(t => t.status !== "tamamlandı")
        .map(t => ({
          id: t.id,
          patient: t.related_id ? (patientMap[t.related_id] || "Bilinmeyen Hasta") : "Bilinmeyen Hasta",
          patientId: t.related_id,
          amount: parseFloat(t.amount),
          date: t.date,
          status: "Borçlu"
        }));
  
      setDebtorList(debtors);
    } catch (error) {
      console.error("Borçlular alınamadı:", error);
    } finally {
      setLoadingDebtors(false);
    }
  };

  // Finansal Özet Hesaplamaları
  const financialSummary = useMemo(() => {
    const totalRevenue = transactions
      .filter(t => t.type === 'gelir' || t.type === 'income')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalExpenses = transactions
      .filter(t => t.type === 'gider' || t.type === 'expense')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const netIncome = totalRevenue - totalExpenses;

    const totalDiscounts = treatments.reduce((sum, t: any) => sum + Number(t.discount || 0), 0);
    const revenueBeforeDiscount = totalRevenue + totalDiscounts;
    const discountRate = revenueBeforeDiscount > 0 ? (totalDiscounts / revenueBeforeDiscount) * 100 : 0;

    const collectedAmount = transactions
      .filter(t => (t.type === 'gelir' || t.type === 'income') && t.status === 'tamamlandı')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    const uncollectedAmount = totalRevenue - collectedAmount;
    const collectionRate = totalRevenue > 0 ? (collectedAmount / totalRevenue) * 100 : 0;

    return {
      totalRevenue,
      totalExpenses,
      netIncome,
      totalDiscounts,
      discountRate,
      revenueBeforeDiscount,
      collectedAmount,
      uncollectedAmount,
      collectionRate
    };
  }, [transactions, treatments]);

  // Doktor Bazlı Analizler
  const doctorAnalysis = useMemo(() => {
    const doctorStats: Record<string, any> = {};

    treatments.forEach((t: any) => {
      const doctorId = t.doctor_id;
      const doctorName = `Dr. ${t.doctor_first_name || ''} ${t.doctor_last_name || ''}`.trim() || `Doktor #${doctorId}`;
      
      if (!doctorStats[doctorId]) {
        doctorStats[doctorId] = {
          name: doctorName,
          treatmentCount: 0,
          totalRevenue: 0,
          totalDiscounts: 0,
          appointmentCount: 0,
          completedAppointments: 0,
          payments: 0
        };
      }

      doctorStats[doctorId].treatmentCount++;
      doctorStats[doctorId].totalRevenue += Number(t.price || 0);
      doctorStats[doctorId].totalDiscounts += Number(t.discount || 0);
    });

    appointments.forEach(a => {
      const doctorId = a.doctor_id;
      if (doctorStats[doctorId]) {
        doctorStats[doctorId].appointmentCount++;
        if (a.status === 'completed') {
          doctorStats[doctorId].completedAppointments++;
        }
      }
    });

    transactions
      .filter(t => t.type === 'gider' && t.category === 'Personel Ödemesi')
      .forEach(t => {
        const doctorId = t.related_id;
        if (doctorStats[doctorId]) {
          doctorStats[doctorId].payments += Number(t.amount || 0);
        }
      });

    return Object.values(doctorStats).map((d: any) => ({
      ...d,
      revenuePerAppointment: d.appointmentCount > 0 ? d.totalRevenue / d.appointmentCount : 0,
      paymentPerAppointment: d.appointmentCount > 0 ? d.payments / d.appointmentCount : 0,
      efficiency: d.totalRevenue > 0 ? ((d.totalRevenue - d.payments) / d.totalRevenue) * 100 : 0
    }));
  }, [treatments, appointments, transactions]);

  // Hasta Bazlı Ödemeler
  const patientPayments = useMemo(() => {
    const patientStats: Record<string, any> = {};

    treatments.forEach((t: any) => {
      const patientId = t.patient_id;
      const patientName = `${t.patient_first_name || ''} ${t.patient_last_name || ''}`.trim() || `Hasta #${patientId}`;
      
      if (!patientStats[patientId]) {
        patientStats[patientId] = {
          name: patientName,
          totalTreatments: 0,
          totalAmount: 0,
          paidAmount: 0,
          discounts: 0,
          debt: 0
        };
      }

      patientStats[patientId].totalTreatments++;
      patientStats[patientId].totalAmount += Number(t.price || 0);
      patientStats[patientId].discounts += Number(t.discount || 0);
    });

    transactions
      .filter(t => t.type === 'gelir' || t.type === 'income')
      .forEach(t => {
        const patientId = t.related_id;
        if (patientStats[patientId]) {
          patientStats[patientId].paidAmount += Number(t.amount || 0);
        }
      });

    return Object.values(patientStats).map((p: any) => ({
      ...p,
      debt: p.totalAmount - p.paidAmount,
      paymentRate: p.totalAmount > 0 ? (p.paidAmount / p.totalAmount) * 100 : 0
    }));
  }, [treatments, transactions]);

  // Günlük Harcama/Tahsilat
  const dailyFinancials = useMemo(() => {
    const dailyStats: Record<string, any> = {};

    transactions.forEach(t => {
      const date = new Date(t.date).toLocaleDateString('tr-TR');
      
      if (!dailyStats[date]) {
        dailyStats[date] = {
          date,
          income: 0,
          expense: 0,
          net: 0
        };
      }

      if (t.type === 'gelir' || t.type === 'income') {
        dailyStats[date].income += Number(t.amount);
      } else {
        dailyStats[date].expense += Number(t.amount);
      }
      dailyStats[date].net = dailyStats[date].income - dailyStats[date].expense;
    });

    return Object.values(dailyStats).sort((a: any, b: any) => 
      new Date(b.date.split('.').reverse().join('-')).getTime() - 
      new Date(a.date.split('.').reverse().join('-')).getTime()
    );
  }, [transactions]);

  // KDV Hesaplamaları
  const vatReport = useMemo(() => {
    const vatRate = 0.20; // %20 KDV
    const totalRevenue = financialSummary.totalRevenue;
    const revenueWithoutVAT = totalRevenue / (1 + vatRate);
    const vatAmount = totalRevenue - revenueWithoutVAT;

    const expenseVAT = financialSummary.totalExpenses * vatRate / (1 + vatRate);
    const netVAT = vatAmount - expenseVAT;

    return {
      totalRevenue,
      revenueWithoutVAT,
      vatAmount,
      expenseVAT,
      netVAT,
      vatRate: vatRate * 100
    };
  }, [financialSummary]);

  const avgRevenuePerAppointment = useMemo(() => {
    if (!doctorAnalysis || doctorAnalysis.length === 0) return 0;
    const total = doctorAnalysis.reduce((sum, d) => sum + d.revenuePerAppointment, 0);
    return total / doctorAnalysis.length;
  }, [doctorAnalysis]);

  // Hasta Kayıt Analizleri
  const patientRegistrationAnalysis = useMemo(() => {
    const byDay: Record<string, number> = {
      'Pazartesi': 0, 'Salı': 0, 'Çarşamba': 0, 'Perşembe': 0, 
      'Cuma': 0, 'Cumartesi': 0, 'Pazar': 0
    };
    const byMonth: Record<string, number> = {};
    const byWeek: Record<string, number> = {};

    const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 
                   'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

    patients.forEach(p => {
      const date = new Date(p.created_at);
      const dayName = days[date.getDay()];
      const monthName = months[date.getMonth()];
      const week = `Hafta ${Math.ceil(date.getDate() / 7)}`;

      byDay[dayName]++;
      byMonth[monthName] = (byMonth[monthName] || 0) + 1;
      byWeek[week] = (byWeek[week] || 0) + 1;
    });

    return { byDay, byMonth, byWeek };
  }, [patients]);

  // Randevu İstatistikleri
  const appointmentStats = useMemo(() => {
    const byDoctor: Record<string, number> = {};
    const byDay: Record<string, number> = {};
    const byMonth: Record<string, number> = {};
    const noShowCount = appointments.filter(a => a.status === 'no-show' || a.status === 'no_show').length;
    const noShowRate = appointments.length > 0 ? (noShowCount / appointments.length) * 100 : 0;

    const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 
                   'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

    appointments.forEach(a => {
      const doctorName = `Dr. ${a.doctor_first_name || ''} ${a.doctor_last_name || ''}`.trim();
      byDoctor[doctorName] = (byDoctor[doctorName] || 0) + 1;

      const date = new Date(a.appointment_date);
      const dayName = days[date.getDay()];
      const monthName = months[date.getMonth()];

      byDay[dayName] = (byDay[dayName] || 0) + 1;
      byMonth[monthName] = (byMonth[monthName] || 0) + 1;
    });

    return { byDoctor, byDay, byMonth, noShowCount, noShowRate };
  }, [appointments]);

  const handleExportPDF = () => {
    window.print();
  };

  if (loading) {
    return (
      <Container size="xl" px="xs">
        <LoadingOverlay visible />
      </Container>
    );
  }

  return (
    <Container size="xl" px="xs" data-print="true">
      <Group justify="space-between" mb="xl" className="no-print">
        <div>
          <Title order={2}>Gelişmiş Raporlar Dashboard</Title>
          <Text size="sm" c="dimmed" mt="xs">
            Oluşturulma Tarihi: {new Date().toLocaleDateString('tr-TR')}
          </Text>
        </div>
        <Button
          leftSection={<IconFileExport size={16} />}
          variant="outline"
          onClick={handleExportPDF}
        >
          PDF Olarak İndir
        </Button>
      </Group>

      <Paper withBorder p="md" mb="xl" className="no-print">
        <Group align="flex-end">
          <Select
            label="Rapor Türü"
            value={reportType}
            onChange={(value) => setReportType(value || 'summary')}
            data={[
              { value: 'summary', label: 'Genel Özet' },
              { value: 'financial', label: 'Finansal Raporlar' },
              { value: 'debtors', label: 'Borçlu Listesi' },
              { value: 'patient-payments', label: 'Hasta Ödemeleri' },
              { value: 'doctor-performance', label: 'Doktor Performansı' },
              { value: 'daily-financials', label: 'Günlük Finansal' },
              { value: 'vat-report', label: 'KDV Raporu' },
              { value: 'patient-info', label: 'Hasta Bilgileri' },
              { value: 'patient-registration', label: 'Hasta Kayıt Analizi' },
              { value: 'appointment-analysis', label: 'Randevu Analizleri' },
              { value: 'efficiency', label: 'Verimlilik Raporları' }
            ]}
            style={{ minWidth: 220 }}
          />

          <SegmentedControl
            value={period}
            onChange={setPeriod}
            data={[
              { value: 'weekly', label: 'Haftalık' },
              { value: 'monthly', label: 'Aylık' },
              { value: 'quarterly', label: 'Üç Aylık' },
              { value: 'yearly', label: 'Yıllık' }
            ]}
          />

          <Button variant="light" onClick={fetchData}>Yenile</Button>
        </Group>
      </Paper>

      {reportType === 'summary' && (
        <>
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
              <Group gap="xs">
                <IconChartBar size={24} />
                Genel Özet Dashboard
              </Group>
            </Title>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 0 }}>
              <StatCard
                title="Toplam Ciro"
                value={`₺${financialSummary.revenueBeforeDiscount.toLocaleString('tr-TR')}`}
                subtitle="İndirim öncesi"
              />
              <StatCard
                title="Net Gelir"
                value={`₺${financialSummary.totalRevenue.toLocaleString('tr-TR')}`}
                subtitle="İndirim sonrası"
              />
              <StatCard
                title="Tahsil Edilebilirlik"
                value={`%${financialSummary.collectionRate.toFixed(1)}`}
                subtitle={`₺${financialSummary.collectedAmount.toLocaleString('tr-TR')} tahsil edildi`}
              />
              <StatCard
                title="Toplam İndirim"
                value={`₺${financialSummary.totalDiscounts.toLocaleString('tr-TR')}`}
                subtitle={`Cironun %${financialSummary.discountRate.toFixed(1)}'i`}
              />
            </div>
          </Paper>

          <SimpleGrid cols={{ base: 1, md: 2 }} mb="lg">
            <Paper withBorder p="md" className="avoid-break">
              <Title order={4} mb="md">
                <Group gap="xs">
                  <IconStethoscope size={20} />
                  En Çok Gelir Getiren Doktorlar
                </Group>
              </Title>
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Doktor</Table.Th>
                    <Table.Th>Ciro</Table.Th>
                    <Table.Th>İşlem</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {doctorAnalysis
                    .sort((a, b) => b.totalRevenue - a.totalRevenue)
                    .slice(0, 5)
                    .map((doc, idx) => (
                      <Table.Tr key={idx}>
                        <Table.Td>{doc.name}</Table.Td>
                        <Table.Td>₺{doc.totalRevenue.toLocaleString('tr-TR')}</Table.Td>
                        <Table.Td>{doc.treatmentCount}</Table.Td>
                      </Table.Tr>
                    ))}
            </Table.Tbody>
          </Table>
        </Paper>
        </SimpleGrid> 
        </> 
      )}
      {/* DOKTOR PERFORMANSI */}
      {reportType === 'doctor-performance' && (
        <>
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
              <Group gap="xs">
                <IconStethoscope size={24} />
                Doktor Performans Raporu
              </Group>
            </Title>

            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Doktor</Table.Th>
                  <Table.Th>İşlem Sayısı</Table.Th>
                  <Table.Th>Toplam Ciro</Table.Th>
                  <Table.Th>Verilen İndirim</Table.Th>
                  <Table.Th>Randevu</Table.Th>
                  <Table.Th>Ödemeler</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {doctorAnalysis.map((doc, idx) => (
                  <Table.Tr key={idx}>
                    <Table.Td>{doc.name}</Table.Td>
                    <Table.Td>{doc.treatmentCount}</Table.Td>
                    <Table.Td><Text fw={600} c="#008080">₺{doc.totalRevenue.toLocaleString('tr-TR')}</Text></Table.Td>
                    <Table.Td><Text c="#8b7355">₺{doc.totalDiscounts.toLocaleString('tr-TR')}</Text></Table.Td>
                    <Table.Td>{doc.appointmentCount}</Table.Td>
                    <Table.Td><Text c="#e35353">₺{doc.payments.toLocaleString('tr-TR')}</Text></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>

          <SimpleGrid cols={{ base: 1, md: 2 }} mb="lg">
            <Paper withBorder p="md" mb="lg" className="avoid-break">
              <Title order={4} mb="md">Yapılan İşlemlerin Doktorlara Dağılımı</Title>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={(() => {
                    const map: Record<number, { name: string; treatmentCount: number }> = {};

                    treatments.forEach(t => {
                      const id = t.doctor_id;
                      if (!map[id]) {
                        map[id] = { 
                          name: `Dr. ${t.doctor_first_name} ${t.doctor_last_name}`, 
                          treatmentCount: 0 
                        };
                      }
                      map[id].treatmentCount += 1;
                    });

                    return Object.values(map).sort((a, b) => b.treatmentCount - a.treatmentCount);
                  })()}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="treatmentCount" fill="#008080" name="İşlem Sayısı" />
                </BarChart>
              </ResponsiveContainer>

            </Paper>
            <Paper withBorder p="md" mb="lg" className="avoid-break">
              <Title order={4} mb="md">Hekimlerin Yaptığı İşlemler ve Ödemeler</Title>
              <ResponsiveContainer width="100%" height={400}>
                <ComposedChart
                  data={(() => {
                    const map: Record<number, { 
                      name: string; 
                      treatmentCount: number; 
                      totalPayments: number 
                    }> = {};

                    treatments.forEach(t => {
                      const id = t.doctor_id;
                      if (!map[id]) {
                        map[id] = {
                          name: `Dr. ${t.doctor_first_name} ${t.doctor_last_name}`,
                          treatmentCount: 0,
                          totalPayments: 0
                        };
                      }
                      map[id].treatmentCount += 1;
                      map[id].totalPayments += Number(t.price || 0);
                    });

                    return Object.values(map).sort((a, b) => b.totalPayments - a.totalPayments);
                  })()}
                  margin={{ top: 20, right: 50, left: 20, bottom: 120 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={120} />
                  <YAxis yAxisId="left" label={{ value: 'İşlem Sayısı', angle: -90, position: 'insideLeft', dy: 0, style: { textAnchor: 'middle' }}} />
                  <YAxis yAxisId="right" orientation="right" label={{ value: 'Toplam Ödeme (₺)', angle: -90, position: 'insideRight', dy: 0, dx:15, style: { textAnchor: 'middle' }}} />
                  <Tooltip formatter={(value: any) => typeof value === 'number' ? `₺${value.toLocaleString('tr-TR')}` : value} />
                  <Legend />
                  <Bar yAxisId="left" dataKey="treatmentCount" fill="#008080" name="İşlem Sayısı" />
                  <Line yAxisId="right" dataKey="totalPayments" stroke="#b0e0e6" strokeWidth={3} name="Toplam Ödeme (₺)" />
                </ComposedChart>
              </ResponsiveContainer>
            </Paper>

            {/* 4. İndirimlerin Doktorlara Dağılımı - Grafik */}
            <Paper withBorder p="md" className="avoid-break">
              <Title order={4} mb="md">İndirimlerin Doktorlara Dağılımı</Title>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={doctorAnalysis.sort((a, b) => b.totalDiscounts - a.totalDiscounts)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip formatter={(value) => `₺${Number(value).toLocaleString('tr-TR')}`} />
                  <Legend />
                  <Bar dataKey="totalDiscounts" fill="#e35353" name="Toplam İndirim" />
                </BarChart>
              </ResponsiveContainer>
            </Paper>

          {/* 8. Ödemelerin Doktorlara Dağılımı - Grafik */}
          <Paper withBorder p="md" className="avoid-break">
              <Title order={4} mb="md">Ödemelerin Doktorlara Dağılımı</Title>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={doctorAnalysis.sort((a, b) => b.payments - a.payments)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip formatter={(value) => `₺${Number(value).toLocaleString('tr-TR')}`} />
                  <Legend />
                  <Bar dataKey="payments" fill="#698b69" name="Yapılan Ödeme" />
                </BarChart>
              </ResponsiveContainer>
            </Paper>
          </SimpleGrid>
        </>
      )}

      {reportType === 'daily-financials' && (
        <Paper withBorder p="md" mb="lg" className="avoid-break">
          <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
            <Group gap="xs">
              <IconCoin size={24} />
              Günlük Harcama ve Tahsilat Raporu
            </Group>
          </Title>

          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Tarih</Table.Th>
                <Table.Th>Tahsilat</Table.Th>
                <Table.Th>Harcama</Table.Th>
                <Table.Th>Net</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {dailyFinancials.slice(0, 30).map((day, idx) => (
                <Table.Tr key={idx}>
                  <Table.Td>{day.date}</Table.Td>
                  <Table.Td><Text c="#008080" fw={600}>₺{day.income.toLocaleString('tr-TR')}</Text></Table.Td>
                  <Table.Td><Text c="#e35353" fw={600}>₺{day.expense.toLocaleString('tr-TR')}</Text></Table.Td>
                  <Table.Td>
                    <Text fw={700} c={day.net >= 0 ? '#008080' : '#e35353'}>
                      ₺{day.net.toLocaleString('tr-TR')}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Paper>
      )}

      {/* KDV RAPORU */}
      {reportType === 'vat-report' && (
        <Paper withBorder p="md" mb="lg" className="avoid-break">
          <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
            <Group gap="xs">
              <IconFileAnalytics size={24} />
              KDV (Katma Değer Vergisi) Raporu
            </Group>
          </Title>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 0, marginBottom: '20px' }}>
            <StatCard
              title="KDV Oranı"
              value={`%${vatReport.vatRate}`}
            />
            <StatCard
              title="Toplam Gelir (KDV Dahil)"
              value={`₺${vatReport.totalRevenue.toLocaleString('tr-TR')}`}
            />
            <StatCard
              title="Gelir (KDV Hariç)"
              value={`₺${vatReport.revenueWithoutVAT.toLocaleString('tr-TR')}`}
            />
            <StatCard
              title="Hesaplanan KDV"
              value={`₺${vatReport.vatAmount.toLocaleString('tr-TR')}`}
            />
          </div>

          <Table>
            <Table.Tbody>
              <Table.Tr style={{ backgroundColor: '#f8f9fa' }}>
                <Table.Td colSpan={2}><Text fw={700} size="lg">Gelir KDV Hesabı</Text></Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Td><Text fw={500}>Toplam Gelir (KDV Dahil)</Text></Table.Td>
                <Table.Td><Text fw={600}>₺{vatReport.totalRevenue.toLocaleString('tr-TR')}</Text></Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Td><Text fw={500}>Gelir (KDV Hariç)</Text></Table.Td>
                <Table.Td><Text fw={600}>₺{vatReport.revenueWithoutVAT.toLocaleString('tr-TR')}</Text></Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Td><Text fw={500}>Gelir Üzerinden KDV</Text></Table.Td>
                <Table.Td><Text fw={700} c="#008080">₺{vatReport.vatAmount.toLocaleString('tr-TR')}</Text></Table.Td>
              </Table.Tr>
              
              <Table.Tr style={{ backgroundColor: '#f8f9fa' }}>
                <Table.Td colSpan={2}><Text fw={700} size="lg">Gider KDV Hesabı</Text></Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Td><Text fw={500}>Giderler Üzerinden İndirilecek KDV</Text></Table.Td>
                <Table.Td><Text fw={700}>₺{vatReport.expenseVAT.toLocaleString('tr-TR')}</Text></Table.Td>
              </Table.Tr>
              
              <Table.Tr style={{ backgroundColor: '#e3f2fd' }}>
                <Table.Td><Text fw={700} size="lg">Ödenecek Net KDV</Text></Table.Td>
                <Table.Td>
                  <Text fw={900} size="xl" c={vatReport.netVAT > 0 ? '#008080' : '#008080'}>
                    ₺{vatReport.netVAT.toLocaleString('tr-TR')}
                  </Text>
                </Table.Td>
              </Table.Tr>
            </Table.Tbody>
          </Table>
        </Paper>
      )}

      {/* HASTA BİLGİLERİ */}
      {reportType === 'patient-info' && (
        <>
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
              <Group gap="xs">
                <IconUserCheck size={24} />
                Hasta Kimlik Bilgileri ve Listesi
              </Group>
            </Title>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 0, marginBottom: '20px' }}>
              <StatCard
                title="Toplam Hasta"
                value={patients.length.toString()}
              />
              <StatCard
                title="Erkek"
                value={patients.filter(p => p.gender === 'male' || p.gender === 'erkek').length.toString()}
              />
              <StatCard
                title="Kadın"
                value={patients.filter(p => p.gender === 'female' || p.gender === 'kadın').length.toString()}
              />
              <StatCard
                  title="Diğer"
                  value={patients.filter(p => 
                    p.gender !== 'male' && 
                    p.gender !== 'erkek' && 
                    p.gender !== 'female' && 
                    p.gender !== 'kadın' && 
                    p.gender 
                  ).length.toString()}
                />
              <StatCard
                title="Bu Ay Yeni"
                value={patients.filter(p => {
                  const date = new Date(p.created_at);
                  const now = new Date();
                  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
                }).length.toString()}
              />
            </div>

            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Ad Soyad</Table.Th>
                  <Table.Th>Telefon</Table.Th>
                  <Table.Th>E-posta</Table.Th>
                  <Table.Th>Cinsiyet</Table.Th>
                  <Table.Th>Doğum Tarihi</Table.Th>
                  <Table.Th>Kayıt Tarihi</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {patients.map((patient, idx) => (
                  <Table.Tr key={idx}>
                    <Table.Td>{patient.first_name} {patient.last_name}</Table.Td>
                    <Table.Td>{patient.phone_number || '-'}</Table.Td>
                    <Table.Td>{patient.email || '-'}</Table.Td>
                    <Table.Td>
                    <Badge 
                      color={
                        (patient.gender === 'male' || patient.gender === 'erkek') ? 'blue' : 
                        (patient.gender === 'female' || patient.gender === 'kadın') ? 'pink' : 'gray'
                      }
                    >
                      {
                        (patient.gender === 'male' || patient.gender === 'erkek') ? 'Erkek' : 
                        (patient.gender === 'female' || patient.gender === 'kadın') ? 'Kadın' : 'Diğer'
                      }
                    </Badge>
                    </Table.Td>
                    <Table.Td>{patient.birth_date ? new Date(patient.birth_date).toLocaleDateString('tr-TR') : '-'}</Table.Td>
                    <Table.Td>{new Date(patient.created_at).toLocaleDateString('tr-TR')}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>
        </>
      )}

      {/* HASTA KAYIT ANALİZİ */}
      {reportType === 'patient-registration' && (
        <>
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
              <Group gap="xs">
                <IconHeartPlus size={24} />
                Hasta Kayıt Analizi
              </Group>
            </Title>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 0, marginBottom: '20px' }}>
              <StatCard
                title="İlk Kez Kayıt Olan"
                value={patients.length.toString()}
                subtitle="Toplam hasta sayısı"
              />
              <StatCard
                title="Bu Ay Yeni"
                value={patients.filter(p => {
                  const date = new Date(p.created_at);
                  const now = new Date();
                  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
                }).length.toString()}
              />
              <StatCard
                title="Bu Hafta Yeni"
                value={patients.filter(p => {
                  const date = new Date(p.created_at);
                  const now = new Date();
                  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                  return date >= weekAgo;
                }).length.toString()}
              />
              <StatCard
                title="Ortalama/Ay"
                value={(patients.length / 12).toFixed(0)}
              />
            </div>
          </Paper>

          <SimpleGrid cols={{ base: 1, md: 3 }} mb="lg">
            <Paper withBorder p="md" className="avoid-break">
              <Title order={4} mb="md">Günlere Göre Kayıtlar</Title>
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Gün</Table.Th>
                    <Table.Th>Kayıt Sayısı</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {Object.entries(patientRegistrationAnalysis.byDay)
                    .sort((a, b) => b[1] - a[1])
                    .map(([day, count]) => (
                      <Table.Tr key={day}>
                        <Table.Td>{day}</Table.Td>
                        <Table.Td><Text fw={600}>{count as number}</Text></Table.Td>
                      </Table.Tr>
                    ))}
                </Table.Tbody>
              </Table>
            </Paper>

            <Paper withBorder p="md" className="avoid-break">
              <Title order={4} mb="md">Aylara Göre Kayıtlar</Title>
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Ay</Table.Th>
                    <Table.Th>Kayıt Sayısı</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {Object.entries(patientRegistrationAnalysis.byMonth)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 6)
                    .map(([month, count]) => (
                      <Table.Tr key={month}>
                        <Table.Td>{month}</Table.Td>
                        <Table.Td><Text fw={600}>{count as number}</Text></Table.Td>
                      </Table.Tr>
                    ))}
                </Table.Tbody>
              </Table>
            </Paper>

            <Paper withBorder p="md" className="avoid-break">
              <Title order={4} mb="md">Haftalara Göre Kayıtlar</Title>
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Hafta</Table.Th>
                    <Table.Th>Kayıt Sayısı</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {Object.entries(patientRegistrationAnalysis.byWeek)
                    .sort((a, b) => b[1] - a[1])
                    .map(([week, count]) => (
                      <Table.Tr key={week}>
                        <Table.Td>{week}</Table.Td>
                        <Table.Td><Text fw={600}>{count as number}</Text></Table.Td>
                      </Table.Tr>
                    ))}
                </Table.Tbody>
              </Table>
            </Paper>
          </SimpleGrid>
        </>
      )}

      {/* RANDEVU ANALİZLERİ */}
      {reportType === 'appointment-analysis' && (
        <>
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
              <Group gap="xs">
                <IconCalendarEvent size={24} />
                Randevu Analizleri
              </Group>
            </Title>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 0, marginBottom: '20px' }}>
              <StatCard
                title="Toplam Randevu"
                value={appointments.length.toString()}
              />
              <StatCard
                title="Gelmeme Oranı"
                value={`%${appointmentStats.noShowRate.toFixed(1)}`}
                subtitle={`${appointmentStats.noShowCount} randevu`}
              />
              <StatCard
                title="Tamamlanan"
                value={appointments.filter(a => a.status === 'completed').length.toString()}
              />
              <StatCard
                title="İptal Edilen"
                value={appointments.filter(a => a.status === 'cancelled').length.toString()}
              />
            </div>
          </Paper>

          <SimpleGrid cols={{ base: 1, md: 3 }} mb="lg">
            <Paper withBorder p="md" className="avoid-break" mb="lg">
              <Title order={4} mb="md">Randevuların Doktorlara Göre Dağılımı</Title>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={Object.entries(appointmentStats.byDoctor)
                  .map(([name, count]) => ({ name, count }))
                  .sort((a, b) => b.count - a.count)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="#15aabf" name="Randevu Sayısı" />
                </BarChart>
              </ResponsiveContainer>
            </Paper>

              {/* Günlere göre */}
              <Paper withBorder p="md" className="avoid-break">
                <Title order={4} mb="md">Randevuların Günlere Göre Dağılımı</Title>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={Object.entries(appointmentStats.byDay)
                    .map(([day, count]) => ({ day, count }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" fill="#cdba96" name="Randevu Sayısı" />
                  </BarChart>
                </ResponsiveContainer>
              </Paper>

              {/* Aylara göre */}
              <Paper withBorder p="md" className="avoid-break">
                <Title order={4} mb="md">Randevuların Aylara Göre Dağılımı</Title>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={Object.entries(appointmentStats.byMonth)
                    .map(([month, count]) => ({ month, count }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" angle={-45} textAnchor="end" height={80} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="count" stroke="#008080" strokeWidth={2} name="Randevu Sayısı" />
                  </LineChart>
                </ResponsiveContainer>
              </Paper>
            </SimpleGrid>

            <Paper withBorder p="md" mb="lg" className="avoid-break">
              <Title order={4} mb="md">Randevuya Gelme Oranları</Title>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Gelen', value: appointments.length - appointmentStats.noShowCount },
                      { name: 'Gelmeyen', value: appointmentStats.noShowCount }
                    ]}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} %${(percent * 100).toFixed(0)}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    <Cell fill="#008080" />
                    <Cell fill="#e35353" />
                  </Pie>
                  <Tooltip formatter={(value) => value} />
                </PieChart>
              </ResponsiveContainer>
            </Paper>
          </>
      )}

      {/* VERİMLİLİK RAPORLARI */}
      {reportType === 'efficiency' && (
        <>
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
              <Group gap="xs">
                <IconTrendingUp size={24} />
                Verimlilik Raporları
              </Group>
            </Title>
          </Paper>

          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={4} mb="md">Doktorların Ciro/Randevu Oranı</Title>
            <Text size="sm" c="dimmed" mb="md">
              Her randevu başına ortalama ciro
            </Text>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Doktor</Table.Th>
                  <Table.Th>Toplam Ciro</Table.Th>
                  <Table.Th>Randevu Sayısı</Table.Th>
                  <Table.Th>Randevu Başına Ciro</Table.Th>
                  <Table.Th>Verimlilik</Table.Th>
                </Table.Tr>
              </Table.Thead>

<Table.Tbody>
  {doctorAnalysis
    .sort((a, b) => b.revenuePerAppointment - a.revenuePerAppointment)
    .map((doc, idx) => {
      let badgeColor = '#e35353';
      let badgeLabel = 'Düşük';

      const diff = doc.revenuePerAppointment - avgRevenuePerAppointment;

      if (Math.abs(diff) / avgRevenuePerAppointment <= 0.1) { // ±%10 civarı → Orta
        badgeColor = 'yellow';
        badgeLabel = 'Orta';
      } else if (diff > 0) { // Ortalamanın üstü
        badgeColor = '#008080';
        badgeLabel = 'Yüksek';
      } else { // Ortalamanın altı
        badgeColor = '#e35353';
        badgeLabel = 'Düşük';
      }

      return (
        <Table.Tr key={idx}>
          <Table.Td>{doc.name}</Table.Td>
          <Table.Td>₺{doc.totalRevenue.toLocaleString('tr-TR')}</Table.Td>
          <Table.Td>{doc.appointmentCount}</Table.Td>
          <Table.Td>
            <Text fw={700} c="#008080">
              ₺{doc.revenuePerAppointment.toLocaleString('tr-TR')}
            </Text>
          </Table.Td>
          <Table.Td>
            <Badge color={badgeColor}>{badgeLabel}</Badge>
          </Table.Td>
        </Table.Tr>
      );
    })}
</Table.Tbody>

            </Table>
          </Paper>

          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={4} mb="md">Ödemelerin Randevulara Oranı</Title>
            <Text size="sm" c="dimmed" mb="md">
              Doktorlara yapılan ödemelerin randevu sayısına oranı
            </Text>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Doktor</Table.Th>
                  <Table.Th>Yapılan Ödeme</Table.Th>
                  <Table.Th>Randevu Sayısı</Table.Th>
                  <Table.Th>Randevu Başına Maliyet</Table.Th>
                  <Table.Th>Kar Marjı</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {doctorAnalysis
                  .sort((a, b) => b.efficiency - a.efficiency)
                  .map((doc, idx) => (
                    <Table.Tr key={idx}>
                      <Table.Td>{doc.name}</Table.Td>
                      <Table.Td>₺{doc.payments.toLocaleString('tr-TR')}</Table.Td>
                      <Table.Td>{doc.appointmentCount}</Table.Td>
                      <Table.Td>
                        <Text fw={700}>
                          ₺{doc.paymentPerAppointment.toLocaleString('tr-TR')}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Badge color={doc.efficiency > 70 ? '#008080' : doc.efficiency > 50 ? 'yellow' : '#e35353'}>
                          %{doc.efficiency.toFixed(1)}
                        </Badge>
                      </Table.Td>
                    </Table.Tr>
                  ))}
              </Table.Tbody>
            </Table>
          </Paper>

          <SimpleGrid cols={{ base: 1, md: 3 }} mb="lg">
            <Paper withBorder p="md" className="avoid-break">
              <Title order={4} mb="md">
                <Group gap="xs">
                  <IconReceipt size={20} />
                  Borç Durumu Özeti
                </Group>
              </Title>
              <Table>
                <Table.Tbody>
                  <Table.Tr>
                    <Table.Td><Text fw={500}>Toplam Alacak</Text></Table.Td>
                    <Table.Td><Text fw={700} c="#e35353">₺{financialSummary.uncollectedAmount.toLocaleString('tr-TR')}</Text></Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td><Text fw={500}>Borçlu Hasta Sayısı</Text></Table.Td>
                    <Table.Td><Text fw={700}>{debtorList.length}</Text></Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td><Text fw={500}>Ortalama Borç</Text></Table.Td>
                    <Table.Td>
                      <Text fw={700}>
                        ₺{debtorList.length > 0 
                          ? (debtorList.reduce((sum, d) => sum + d.amount, 0) / debtorList.length).toLocaleString('tr-TR') 
                          : '0'}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                </Table.Tbody>
              </Table>
            </Paper>
            </SimpleGrid>
        </>
      )}
      
      {/* BORÇLU LİSTESİ */}
      {reportType === 'debtors' && (
        <Paper withBorder p="md" mb="lg" className="avoid-break">
          <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
            <Group gap="xs">
              <IconReceipt size={24} />
              Borçlu Hasta Listesi
            </Group>
          </Title>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 0, marginBottom: '20px' }}>
            <StatCard
              title="Toplam Borçlu"
              value={debtorList.length.toString()}
            />
            <StatCard
              title="Toplam Borç"
              value={`₺${debtorList.reduce((sum, d) => sum + d.amount, 0).toLocaleString('tr-TR')}`}
            />
            <StatCard
              title="Ortalama Borç"
              value={`₺${debtorList.length > 0 ? (debtorList.reduce((sum, d) => sum + d.amount, 0) / debtorList.length).toLocaleString('tr-TR') : '0'}`}
            />
            <StatCard
              title="En Yüksek Borç"
              value={`₺${debtorList.length > 0 ? Math.max(...debtorList.map(d => d.amount)).toLocaleString('tr-TR') : '0'}`}
            />
          </div>

          {loadingDebtors ? (
            <Text>Yükleniyor...</Text>
          ) : debtorList.length > 0 ? (
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Hasta Adı</Table.Th>
                  <Table.Th>Borç Tutarı</Table.Th>
                  <Table.Th>Tarih</Table.Th>
                  <Table.Th>Durum</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {debtorList
                  .sort((a, b) => b.amount - a.amount)
                  .map((debtor, idx) => (
                    <Table.Tr key={idx}>
                      <Table.Td>{debtor.patient}</Table.Td>
                      <Table.Td><Text fw={600} c="#e35353">₺{debtor.amount.toLocaleString('tr-TR')}</Text></Table.Td>
                      <Table.Td>{new Date(debtor.date).toLocaleDateString('tr-TR')}</Table.Td>
                      <Table.Td><Badge color="#e35353">Ödenmedi</Badge></Table.Td>
                    </Table.Tr>
                  ))}
              </Table.Tbody>
            </Table>
          ) : (
            <Text c="dimmed" ta="center" py="xl">Borçlu hasta bulunamadı</Text>
          )}
        </Paper>
      )}

      {/* Hasta Ödemeleri */}
      {reportType === 'patient-payments' && (
      <Paper withBorder p="md" mb="lg" className="avoid-break">
        <Title
          order={4}
          mb="md"
          style={{ borderBottom: "1px solid #dee2e6", paddingBottom: "8px" }}
        >
          Hastaların Ödemeleri
        </Title>
        <Table className="avoid-break">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Hasta Adı</Table.Th>
              <Table.Th>Toplam Tutar</Table.Th>
              <Table.Th>Ödenen</Table.Th>
              <Table.Th>Kalan Borç</Table.Th>
              <Table.Th>Durum</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {(() => {
              const patientPayments: Record<
                string,
                { name: string; total: number; paid: number; remaining: number; status: string }
              > = {};

              invoices.forEach((inv: any) => {
                const pid = inv.patient_id;
                if (!patientPayments[pid]) {
                  patientPayments[pid] = {
                    name:
                      `${inv.patient_first_name || ""} ${inv.patient_last_name || ""}`.trim() ||
                      `Hasta #${pid}`,
                    total: 0,
                    paid: 0,
                    remaining: 0,
                    status: "",
                  };
                }

                patientPayments[pid].total += Number(inv.total_amount || 0);
                patientPayments[pid].paid += Number(inv.paid_amount || 0);
                patientPayments[pid].remaining += Number(inv.remaining_amount || 0);

                // 🔹 Hasta genel durumu: en kötü statü öncelikli olacak
                const currentStatus = patientPayments[pid].status;
                if (inv.status === "unpaid") {
                  patientPayments[pid].status = "unpaid";
                } else if (inv.status === "partially_paid" && currentStatus !== "unpaid") {
                  patientPayments[pid].status = "partially_paid";
                } else if (!currentStatus) {
                  patientPayments[pid].status = inv.status;
                }
              });

              return Object.values(patientPayments)
                .sort((a, b) => b.total - a.total)
                .map((data, idx) => {
                  let statusText = "Ödenmedi";
                  let statusColor: string = "#e35353";

                  if (data.status === "paid") {
                    statusText = "Ödendi";
                    statusColor = "#008080";
                  } else if (data.status === "partially_paid") {
                    statusText = "Kısmi Ödendi";
                    statusColor = "yellow";
                  }

                  return (
                    <Table.Tr key={idx}>
                      <Table.Td>{data.name}</Table.Td>
                      <Table.Td>₺{Number(data.total).toLocaleString("tr-TR")}</Table.Td>
                      <Table.Td>₺{Number(data.paid).toLocaleString("tr-TR")}</Table.Td>
                      <Table.Td>
                        <Text fw={600} c={data.remaining > 0 ? "#e35353" : "#008080"}>
                          ₺{Number(data.remaining).toLocaleString("tr-TR")}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Badge color={statusColor}>{statusText}</Badge>
                      </Table.Td>
                    </Table.Tr>
                  );
                });
            })()}
          </Table.Tbody>
        </Table>
      </Paper>
      )}


      {/* KDV RAPORU */}
      {reportType === 'kdv-report' && (
        <>
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
              KDV Raporu
            </Title>
          </Paper>

          {/* Günlük Harcamalar ve Tahsilatlar */}
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={4} mb="md" style={{ borderBottom: '1px solid #dee2e6', paddingBottom: '8px' }}>
              Günlük Harcamalar ve Tahsilatlar
            </Title>
            <Table className="avoid-break">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Tarih</Table.Th>
                  <Table.Th>Gelir</Table.Th>
                  <Table.Th>Gider</Table.Th>
                  <Table.Th>Net</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {(() => {
                  const dailyData: Record<string, { income: number; expense: number }> = {};
                  
                  transactions.forEach(t => {
                    const date = new Date(t.date).toLocaleDateString('tr-TR');
                    if (!dailyData[date]) {
                      dailyData[date] = { income: 0, expense: 0 };
                    }
                    
                    if (t.type === 'gelir' || t.type === 'income') {
                      dailyData[date].income += Number(t.amount);
                    } else {
                      dailyData[date].expense += Number(t.amount);
                    }
                  });
                  
                  return Object.entries(dailyData)
                    .sort((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime())
                    .slice(0, 30)
                    .map(([date, data]) => {
                      const net = data.income - data.expense;
                      return (
                        <Table.Tr key={date}>
                          <Table.Td>{date}</Table.Td>
                          <Table.Td style={{ color: '#2e7d32' }}>₺{data.income.toLocaleString('tr-TR')}</Table.Td>
                          <Table.Td style={{ color: '#c62828' }}>₺{data.expense.toLocaleString('tr-TR')}</Table.Td>
                          <Table.Td>
                            <Text fw={600} c={net >= 0 ? '#008080' : '#e35353'}>₺{net.toLocaleString('tr-TR')}</Text>
                          </Table.Td>
                        </Table.Tr>
                      );
                    });
                })()}
              </Table.Tbody>
            </Table>
          </Paper>

          {/* KDV Hesaplaması */}
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={4} mb="md" style={{ borderBottom: '1px solid #dee2e6', paddingBottom: '8px' }}>
              KDV Hesaplama Raporu
            </Title>
            <Table className="avoid-break">
              <Table.Tbody>
                {(() => {
                  const totalIncome = transactions
                    .filter(t => t.type === 'gelir' || t.type === 'income')
                    .reduce((sum, t) => sum + Number(t.amount), 0);
                  
                  const totalExpense = transactions
                    .filter(t => t.type === 'gider' || t.type === 'expense')
                    .reduce((sum, t) => sum + Number(t.amount), 0);
                  
                  const kdvRate = 0.20; // %20 KDV
                  const incomeKDV = totalIncome * kdvRate;
                  const expenseKDV = totalExpense * kdvRate;
                  const netKDV = incomeKDV - expenseKDV;

                  return (
                    <>
                      <Table.Tr style={{ backgroundColor: '#f8f9fa' }}>
                        <Table.Td colSpan={3}><Text fw={700} size="lg">GELİRLER</Text></Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td><Text fw={500}>Toplam Gelir (KDV Hariç)</Text></Table.Td>
                        <Table.Td colSpan={2}><Text fw={700}>₺{(totalIncome / 1.20).toLocaleString('tr-TR')}</Text></Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td><Text fw={500}>Gelir KDV (%20)</Text></Table.Td>
                        <Table.Td colSpan={2}><Text fw={700} c="#008080">₺{incomeKDV.toLocaleString('tr-TR')}</Text></Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td><Text fw={500}>Toplam Gelir (KDV Dahil)</Text></Table.Td>
                        <Table.Td colSpan={2}><Text fw={700}>₺{totalIncome.toLocaleString('tr-TR')}</Text></Table.Td>
                      </Table.Tr>
                      
                      <Table.Tr style={{ backgroundColor: '#f8f9fa' }}>
                        <Table.Td colSpan={3}><Text fw={700} size="lg">GİDERLER</Text></Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td><Text fw={500}>Toplam Gider (KDV Hariç)</Text></Table.Td>
                        <Table.Td colSpan={2}><Text fw={700}>₺{(totalExpense / 1.20).toLocaleString('tr-TR')}</Text></Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td><Text fw={500}>Gider KDV (%20)</Text></Table.Td>
                        <Table.Td colSpan={2}><Text fw={700}>₺{expenseKDV.toLocaleString('tr-TR')}</Text></Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td><Text fw={500}>Toplam Gider (KDV Dahil)</Text></Table.Td>
                        <Table.Td colSpan={2}><Text fw={700}>₺{totalExpense.toLocaleString('tr-TR')}</Text></Table.Td>
                      </Table.Tr>
                      
                      <Table.Tr style={{ backgroundColor: '#e3f2fd' }}>
                        <Table.Td><Text fw={700} size="lg">Ödenecek/İade Alınacak KDV</Text></Table.Td>
                        <Table.Td colSpan={2}>
                          <Text fw={700} size="xl" c={netKDV >= 0 ? '#e35353' : '#008080'}>
                            ₺{Math.abs(netKDV).toLocaleString('tr-TR')}
                          </Text>
                        </Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td colSpan={3}>
                          <Text size="sm" c="dimmed">
                            {netKDV >= 0 
                              ? '* Devlete ödenecek KDV tutarı' 
                              : '* Devletten iade alınacak KDV tutarı'}
                          </Text>
                        </Table.Td>
                      </Table.Tr>
                    </>
                  );
                })()}
              </Table.Tbody>
            </Table>
          </Paper>

          {/* Aylık KDV Dökümü */}
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={4} mb="md" style={{ borderBottom: '1px solid #dee2e6', paddingBottom: '8px' }}>
              Aylık KDV Dökümü
            </Title>
            <Table className="avoid-break">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Ay</Table.Th>
                  <Table.Th>Gelir KDV</Table.Th>
                  <Table.Th>Gider KDV</Table.Th>
                  <Table.Th>Net KDV</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {(() => {
                  const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 
                                 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
                  
                  const monthlyKDV = months.map((month, index) => {
                    const income = transactions
                      .filter(t => {
                        const date = new Date(t.date);
                        return (t.type === 'gelir' || t.type === 'income') && date.getMonth() === index;
                      })
                      .reduce((sum, t) => sum + Number(t.amount), 0);
                    
                    const expense = transactions
                      .filter(t => {
                        const date = new Date(t.date);
                        return (t.type === 'gider' || t.type === 'expense') && date.getMonth() === index;
                      })
                      .reduce((sum, t) => sum + Number(t.amount), 0);
                    
                    const incomeKDV = income * 0.20;
                    const expenseKDV = expense * 0.20;
                    const netKDV = incomeKDV - expenseKDV;
                    
                    return { month, incomeKDV, expenseKDV, netKDV };
                  });
                  
                  return monthlyKDV
                    .filter(m => m.incomeKDV > 0 || m.expenseKDV > 0)
                    .map((data) => (
                      <Table.Tr key={data.month}>
                        <Table.Td>{data.month}</Table.Td>
                        <Table.Td style={{ color: '#2e7d32' }}>₺{data.incomeKDV.toLocaleString('tr-TR')}</Table.Td>
                        <Table.Td style={{ color: '#c62828' }}>₺{data.expenseKDV.toLocaleString('tr-TR')}</Table.Td>
                        <Table.Td>
                          <Text fw={600} c={data.netKDV >= 0 ? '#e35353' : '#008080'}>
                            ₺{Math.abs(data.netKDV).toLocaleString('tr-TR')}
                          </Text>
                        </Table.Td>
                      </Table.Tr>
                    ));
                })()}
              </Table.Tbody>
            </Table>
          </Paper>
        </>
      )}

      {/* FİNANSAL RAPOR GÜNCELLEMESİ - Borçların Doktorlara Dağılımı Eklendi */}
      {reportType === 'financial' && (
        <>
          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={3} mb="md" style={{ borderBottom: '2px solid #008080', paddingBottom: '8px' }}>
              Finansal Rapor
            </Title>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 0 }}>
              <StatCard
                title="Toplam Gelir"
                value={`₺${financialSummary.totalRevenue.toLocaleString('tr-TR')}`}
              />
              <StatCard
                title="Toplam Gider"
                value={`₺${financialSummary.totalExpenses.toLocaleString('tr-TR')}`}
              />
              <StatCard
                title="Net Kar/Zarar"
                value={`₺${financialSummary.netIncome.toLocaleString('tr-TR')}`}
              />
              <StatCard
                title="Ödenen Faturalar"
                value={invoices.filter(i => i.status === 'paid').length.toString()}
              />
            </div>
          </Paper>

          <Grid gutter="md" mb="lg">
            <Grid.Col span={{ base: 12, md: 6 }}>
              <Paper withBorder p="md" className="avoid-break">
                <Title order={4} mb="md" style={{ borderBottom: '1px solid #fffff0', paddingBottom: '8px' }}>
                  Ödeme Yöntemlerine Göre Gelir
                </Title>
                <Table className="avoid-break">
                <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Ödeme Yöntemi</Table.Th>
                      <Table.Th>Toplam</Table.Th>
                      <Table.Th>Oran</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {(() => {
                      const paymentMethods: Record<string, number> = {};
                      transactions
                        .filter(t => t.type === 'gelir' || t.type === 'income')
                        .forEach(t => {
                          const method = t.payment_method || 'Nakit';
                          paymentMethods[method] = (paymentMethods[method] || 0) + Number(t.amount);
                        });
                      
                      const total = Object.values(paymentMethods).reduce((sum, val) => sum + val, 0);
                      
                      return Object.entries(paymentMethods).map(([method, amount]) => (
                        <Table.Tr key={method}>
                          <Table.Td>{method}</Table.Td>
                          <Table.Td>₺{amount.toLocaleString('tr-TR')}</Table.Td>
                          <Table.Td>{total > 0 ? Math.round((amount / total) * 100) : 0}%</Table.Td>
                        </Table.Tr>
                      ));
                    })()}
                  </Table.Tbody>
                </Table>
              </Paper>
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 6 }}>
              <Paper withBorder p="md" className="avoid-break">
                <Title order={4} mb="md" style={{ borderBottom: '1px solid #f1f3f5', paddingBottom: 8 }}>
                  Fatura Durumları
                </Title>

                <Table className="avoid-break">
                  <Table.Tbody>
                    {(() => {
                      const statuses = {
                        pending: { label: 'Beklemede', color: '#FFF4CC' },       // soft sarı
                        partially_paid: { label: 'Kısmi Ödendi', color: '#DDEBF7' }, // açık mavi-gri
                        paid: { label: 'Ödendi', color: '#DFF0D8' },              // açık yeşil
                        cancelled: { label: 'İptal', color: '#F8D7DA' }           // açık pembe
                      };


                      return Object.entries(statuses).map(([status, info]) => {
                        const filtered = invoices.filter(i => i.status === status);
                        const count = filtered.length;
                        const total = filtered.reduce((sum, i) => sum + Number(i.total_amount || 0), 0);

                        return (
                          <Table.Tr key={status} style={{ borderLeft: `6px solid ${info.color}` }}>
                            <Table.Td>
                              <Text fw={600}>{info.label}</Text>
                            </Table.Td>
                            <Table.Td><Text>{count} Fatura</Text></Table.Td>
                            <Table.Td><Text>₺{total.toLocaleString('tr-TR')}</Text></Table.Td>
                          </Table.Tr>
                        );
                      });
                    })()}
                  </Table.Tbody>
                </Table>
              </Paper>

            </Grid.Col>
          </Grid>

          <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={4} mb="md" style={{ borderBottom: '1px solid #fffff0', paddingBottom: '8px' }}>
              Tedavi Kategorisine Göre Gelir Dağılımı
            </Title>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart
                data={(() => {
                  const treatmentRevenue: Record<string, { count: number; total: number }> = {};
                  treatments.forEach((t: any) => {
                    const name = t.treatment_name || t.treatment_type_name || 'Diğer';
                    if (!treatmentRevenue[name]) treatmentRevenue[name] = { count: 0, total: 0 };
                    treatmentRevenue[name].count++;
                    treatmentRevenue[name].total += Number(t.price || 0);
                  });
                  return Object.entries(treatmentRevenue)
                    .map(([name, data]) => ({ name, count: data.count, total: data.total }))
                    .sort((a, b) => b.total - a.total);
                })()}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip formatter={(value) => `₺${Number(value).toLocaleString('tr-TR')}`} />
                <Legend />
                <Bar dataKey="total" fill="#008080" name="Toplam Gelir" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>

                    {/* Borçların Doktorlara Dağılımı */}
                    <Paper withBorder p="md" mb="lg" className="avoid-break">
            <Title order={4} mb="md" style={{ borderBottom: '1px solid #dee2e6', paddingBottom: '8px' }}>
              Borçların Hekimlere Göre Dağılımları
            </Title>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={(() => {
                const doctorDebts: Record<string, { name: string; patientCount: number; totalDebt: number }> = {};
                
                doctors.forEach((doc: any) => {
                  doctorDebts[doc.id] = { 
                    name: `Dr. ${doc.first_name} ${doc.last_name}`, 
                    patientCount: 0, 
                    totalDebt: 0 
                  };
                });

                const patientDebts: Record<string, { doctorId: string; debt: number }> = {};

                treatments.forEach((t: any) => {
                  const pid = t.patient_id;
                  if (!patientDebts[pid]) patientDebts[pid] = { doctorId: t.doctor_id, debt: 0 };
                  patientDebts[pid].debt += Number(t.price || 0);
                });

                transactions
                  .filter(t => t.type === 'gelir' && t.status === 'tamamlandı')
                  .forEach(t => {
                    const pid = t.related_id;
                    if (patientDebts[pid]) patientDebts[pid].debt -= Number(t.amount || 0);
                  });

                Object.values(patientDebts).forEach(pd => {
                  if (pd.debt > 0 && doctorDebts[pd.doctorId]) {
                    doctorDebts[pd.doctorId].patientCount++;
                    doctorDebts[pd.doctorId].totalDebt += pd.debt;
                  }
                });

                return Object.values(doctorDebts)
                  .filter(d => d.totalDebt > 0)
                  .sort((a, b) => b.totalDebt - a.totalDebt);
              })()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip formatter={(value) => `₺${Number(value).toLocaleString('tr-TR')}`} />
                <Legend />
                <Bar dataKey="totalDebt" fill="#ff6347" name="Toplam Borç" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>

        </>
      )} 
     </Container>
  );
};

export default ReportsDashboard;