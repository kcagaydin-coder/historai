import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  Table,
  Group,
  Button,
  Paper,
  ActionIcon,
  Text,
  Badge,
  SimpleGrid,
  ThemeIcon,
  Modal,
  Stack,
  ScrollArea,
  Divider,
  NumberInput,
  Grid,
  Textarea,
  Stepper,
  Card,
  Select,
  Progress
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { notifications } from '@mantine/notifications';
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconCalendar,
  IconCreditCard,
  IconFileInvoice,
  IconPrinter,
  IconDownload,
  IconMail,
  IconCheck,
  IconClock,
  IconEye,
  IconReceipt,
  IconCash,
  IconUsers,
  IconClipboardList,
  IconPercentage,
  IconX,
  IconArrowLeft,
} from '@tabler/icons-react';
import financeApiService, { Invoice, Transaction } from '../../services/financeService';
import api from '../../services/api';

// MODERN INVOICE DETAIL MODAL
const ModernInvoiceDetailModal = ({ opened, onClose, invoice }: any) => {
  const handlePrint = () => {
    if (!invoice) return;

    const discount = Number(invoice.discount) || 0;
    const tax = Number(invoice.tax) || 0;

    const treatmentSubtotal = invoice.treatments?.reduce((sum: number, t: any) => {
      const qty = Number(t.quantity || 1);
      const unitPrice = Number(t.unit_price || t.price || 0); // unit_price öncelikli
      return sum + (qty * unitPrice);
    }, 0) || 0;

    const discountAmount = (treatmentSubtotal * discount) / 100;
    const afterDiscount = treatmentSubtotal - discountAmount;
    const taxAmount = (afterDiscount * tax) / 100;
    const total = afterDiscount + taxAmount;

    const paidAmount = Number(invoice.paid_amount) || 0;
    const remainingAmount = total - paidAmount;

    // 🔹 DÜZELTME: unit_price kullan
    const treatmentsHtml = invoice.treatments?.map((t: any, idx: number) => {
      const qty = t.quantity || 1;
      const unitPrice = Number(t.unit_price || t.price || 0); // unit_price öncelikli
      const totalLine = qty * unitPrice;
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${t.treatment_name || t.description}</td>
          <td>${qty}</td>
          <td>₺${unitPrice.toLocaleString('tr-TR',{minimumFractionDigits:2})}</td>
          <td>${t.treatment_date ? new Date(t.treatment_date).toLocaleDateString('tr-TR') : '-'}</td>
          <td>₺${totalLine.toLocaleString('tr-TR',{minimumFractionDigits:2})}</td>
        </tr>
      `;
    }).join('') || '';

    const paymentMethodMap: Record<string, string> = {
      'nakit': 'Nakit',
      'kredikartı': 'Kredi Kartı',
      'banka': 'Banka Transferi',
      'çek': 'Çek',
      'senet': 'Senet',
      'sigorta': 'Sigorta Ödemesi'
    };

    const paymentsHtml = (() => {
      if (invoice.payments && invoice.payments.length > 0) {
        return invoice.payments.map((p: any, idx: number) => {
          const amount = Number(p.amount) || 0;
          const methodKey = (p.payment_method || '').toLowerCase();
          const methodLabel = paymentMethodMap[methodKey] || p.payment_method || 'Nakit';
          return `
            <tr>
              <td>${idx + 1}</td>
              <td>${new Date(p.payment_date).toLocaleDateString('tr-TR')}</td>
              <td>${methodLabel}</td>
              <td>₺${amount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</td>
            </tr>
          `;
        }).join('');
      } else if (paidAmount > 0) {
        return `
          <tr>
            <td>1</td>
            <td>${new Date(invoice.invoice_date).toLocaleDateString('tr-TR')}</td>
            <td>Belirtilmemiş</td>
            <td>₺${paidAmount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</td>
          </tr>
        `;
      } else {
        return '<tr><td colspan="4">Henüz ödeme yapılmamıştır.</td></tr>';
      }
    })();

    const htmlContent = `
      <html>
        <head>
          <title>Fatura - ${invoice.id}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; color:#333; padding:30px; }
            h2, h3 { color:#228be6; margin:5px 0; }
            table { width:100%; border-collapse:collapse; margin-bottom:20px; }
            th, td { text-align:left; padding:5px; border-bottom:1px solid #ccc; }
            th { border-bottom:2px solid #228be6; }
            .totals { text-align:right; margin-top:15px; font-size:16px; }
          </style>
        </head>
        <body>
          <div style="text-align:center; margin-bottom:25px;">
            <h2>HistorAI Clinic</h2>
            <div>Sağlık Hizmetleri • Tel: 0212 123 45 67</div>
            <div>info@historaiclinic.com • www.historaiclinic.com</div>
          </div>

          <h3>Hasta Bilgileri</h3>
          <div>${invoice.patient_first_name} ${invoice.patient_last_name}</div>
          <div>Hasta ID: #${invoice.patient_id}</div>

          <h3>Fatura Bilgileri</h3>
          <div>Fatura No: #${invoice.id}</div>
          <div>Tarih: ${new Date(invoice.invoice_date).toLocaleDateString('tr-TR')}</div>
          ${invoice.due_date ? `<div>Vade: ${new Date(invoice.due_date).toLocaleDateString('tr-TR')}</div>` : ''}
          <div>Durum: ${invoice.status === 'paid' ? 'Ödendi' : invoice.status === 'partially_paid' ? 'Kısmi Ödendi' : invoice.status === 'cancelled' ? 'İptal' : 'Bekliyor'}</div>

          <h3>Tedavi Detayları</h3>
          <table>
            <thead>
              <tr><th>#</th><th>Tedavi</th><th>Adet</th><th>Birim Fiyat</th><th>Tarih</th><th>Toplam</th></tr>
            </thead>
            <tbody>${treatmentsHtml}</tbody>
          </table>

          <h3>Ödeme Detayları</h3>
          <table>
            <thead>
              <tr><th>#</th><th>Tarih</th><th>Yöntem</th><th>Tutar</th></tr>
            </thead>
            <tbody>${paymentsHtml}</tbody>
          </table>

          <div class="totals">
            <div>Ara Toplam: ₺${treatmentSubtotal.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>
            ${discount > 0 ? `<div>İndirim (${discount}%): -₺${discountAmount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>` : ''}
            ${tax > 0 ? `<div>KDV (${tax}%): ₺${taxAmount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>` : ''}
            <hr />
            <div style="font-weight:700;color:#228be6;font-size:18px;">Genel Toplam: ₺${total.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div> 
            <div style="color:#099718;">Ödenen Tutar: ₺${paidAmount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>
            <div style="font-weight:700;color:#d93535;font-size:18px;">Kalan Bakiye: ₺${remainingAmount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>
          </div>

          ${invoice.notes ? `<div><strong>Notlar:</strong> ${invoice.notes}</div>` : ''}

          <div style="text-align:center;font-size:12px;color:#868e96;margin-top:20px;">
            Bu fatura elektronik ortamda oluşturulmuştur. Yasal geçerliliği vardır.
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open("", "", "width=900,height=700");
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleDownloadPDF = () => {
    notifications.show({ title: "PDF Oluşturuluyor", message: "Fatura PDF olarak indiriliyor...", color: "blue" });
  };

  const handleSendEmail = () => {
    notifications.show({ title: "E-posta Gönderiliyor", message: "Fatura hastaya e-posta ile gönderiliyor...", color: "blue" });
  };

  if (!invoice) return null;

  const discount = Number(invoice.discount) || 0;
  const tax = Number(invoice.tax) || 0;

  // 🔹 DÜZELTME: unit_price kullan
  const treatmentSubtotal = invoice.treatments?.reduce((sum: number, t: any) => {
    const qty = Number(t.quantity || 1);
    const unitPrice = Number(t.unit_price || t.price || 0); // unit_price öncelikli
    return sum + (qty * unitPrice);
  }, 0) || 0;

  const discountAmount = (treatmentSubtotal * discount) / 100;
  const afterDiscount = treatmentSubtotal - discountAmount;
  const taxAmount = (afterDiscount * tax) / 100;
  const total = afterDiscount + taxAmount;

  const paidAmount = Number(invoice.paid_amount) || 0;
  const remainingAmount = total - paidAmount;

  return (
    <Modal opened={opened} onClose={onClose} size="xl" title={`Fatura #${invoice.id}`}>
      <Stack gap="md">
        <Group justify="flex-end">
          <Button leftSection={<IconPrinter size={16} />} variant="light" onClick={handlePrint} size="sm">Yazdır</Button>
          <Button leftSection={<IconDownload size={16} />} variant="light" onClick={handleDownloadPDF} size="sm">PDF İndir</Button>
          <Button leftSection={<IconMail size={16} />} variant="filled" onClick={handleSendEmail} size="sm">E-posta Gönder</Button>
        </Group>

        <div style={{ padding:'15px', background:'#f9f9f9', borderRadius:'8px' }}>
          <div style={{ background:'#e3f2fd', padding:'15px', borderRadius:'8px', textAlign:'right', marginBottom:'20px' }}>
            <div>Ara Toplam: <strong>₺{treatmentSubtotal.toLocaleString('tr-TR',{minimumFractionDigits:2})}</strong></div>
            {discount > 0 && <div>İndirim ({discount}%): -₺{discountAmount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>}
            {tax > 0 && <div>KDV ({tax}%): ₺{taxAmount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>}
            <div style={{ fontWeight:700, fontSize:'16px', marginTop:'5px' }}>Genel Toplam: ₺{total.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>
            <div>Ödenen Tutar: ₺{paidAmount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>
            <div>Kalan Tutar: ₺{remainingAmount.toLocaleString('tr-TR',{minimumFractionDigits:2})}</div>
          </div>

          <table style={{ width:'100%', borderCollapse:'collapse', marginBottom:'20px', background:'#fff' }}>
            <thead>
              <tr>
                <th>#</th>
                <th>Tedavi</th>
                <th>Adet</th>
                <th>Birim Fiyat</th>
                <th>Tarih</th>
                <th>Toplam</th>
              </tr>
            </thead>
            <tbody>
              {invoice.treatments?.map((treatment: any, idx: number) => {
                const qty = treatment.quantity || 1;
                const unitPrice = Number(treatment.unit_price || treatment.price || 0); // 🔹 unit_price öncelikli
                const totalLine = qty * unitPrice;

                return (
                  <tr key={treatment.id}>
                    <td>{idx + 1}</td>
                    <td>{treatment.treatment_name || treatment.description}</td>
                    <td>{qty}</td>
                    <td>₺{unitPrice.toLocaleString('tr-TR',{minimumFractionDigits:2})}</td>
                    <td>{treatment.treatment_date ? new Date(treatment.treatment_date).toLocaleDateString('tr-TR') : '-'}</td>
                    <td style={{ fontWeight: 600 }}>
                      ₺{totalLine.toLocaleString('tr-TR',{minimumFractionDigits:2})}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {invoice.notes && <div style={{ background:'#fff8e1', padding:'15px', borderRadius:'8px' }}><strong>Notlar:</strong> {invoice.notes}</div>}

          <div style={{ textAlign:'center', fontSize:'12px', color:'#868e96', marginTop:'20px' }}>
            Bu fatura elektronik ortamda oluşturulmuştur. Yasal geçerliliği vardır.
          </div>
        </div>
      </Stack>
    </Modal>
  );
};

// MODERN CREATE INVOICE MODAL
const ModernCreateInvoiceModal = ({ opened, onClose, transaction, onSuccess }: any) => {
  const [active, setActive] = useState(0);

  const emptyTreatment = () => ({ id: Date.now(), id_type: '', name: '', quantity: 1, price: 0 });

  const [formData, setFormData] = useState({
    patient_id: 0,
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: '',
    total_amount: transaction?.amount || 0,
    discount: 0,
    tax: 0,
    notes: transaction?.description || '',
    status: 'pending' as 'pending' | 'partially_paid' | 'paid' | 'cancelled',
    treatment_ids: [] as number[],
    payment_method: '',
    paid_amount: 0,
  });

  const [treatments, setTreatments] = useState<any[]>([emptyTreatment()]);
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState<{ value: string; label: string }[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [searchPatient, setSearchPatient] = useState('');
  const [treatmentTypes, setTreatmentTypes] = useState<{ value: string; label: string; price?: number }[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<{ value: string; label: string }[]>([]);
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingTypes(true);
        const res = await api.get('/treatments/types');
        const data = (res.data?.data || []).map((t: any) => ({
          value: String(t.id),
          label: t.name,
          price: t.price || 0,
        }));
        if (mounted) setTreatmentTypes(data);
      } catch (e) {
        console.warn('Tedavi tipleri alınamadı.', e);
      } finally {
        setLoadingTypes(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (opened) {
      const fetchPatients = async () => {
        setLoadingPatients(true);
        try {
          const res = await api.get('/patients');
          if (res.data?.data) {
            const patientOptions = res.data.data.map((p: any) => ({
              value: String(p.id),
              label: `${p.first_name || ''} ${p.last_name || ''}`.trim() || `#${p.id}`,
            }));
            setPatients(patientOptions);
          }
        } catch (err) {
          console.error('Hasta listesi alınamadı:', err);
          notifications.show({
            title: 'Uyarı',
            message: 'Hasta listesi yüklenemedi',
            color: 'yellow',
          });
        } finally {
          setLoadingPatients(false);
        }
      };
      fetchPatients();
    }
  }, [opened]);

  useEffect(() => {
    const fetchPaymentMethods = async () => {
      setLoadingPaymentMethods(true);
      try {
        const res = await financeApiService.getPaymentMethods();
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
  }, []);

  const filteredPatients = useMemo(() => {
    if (!searchPatient) return patients;
    const q = searchPatient.toLowerCase();
    return patients.filter((p) => p.label.toLowerCase().includes(q));
  }, [patients, searchPatient]);

  const calculateTotals = () => {
    const subtotal = treatments.reduce((sum, t) => sum + (t.quantity * t.price), 0);
    const discountAmount = (subtotal * formData.discount) / 100;
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = (afterDiscount * formData.tax) / 100;
    const total = afterDiscount + taxAmount;
    const remaining = total - formData.paid_amount;
    return { subtotal, discountAmount, afterDiscount, taxAmount, total, remaining };
  };

  const handleReset = () => {
    setActive(0);
    setTreatments([emptyTreatment()]);
    setFormData({
      patient_id: 0,
      invoice_date: new Date().toISOString().split('T')[0],
      due_date: '',
      total_amount: transaction?.amount || 0,
      discount: 0,
      tax: 0,
      notes: transaction?.description || '',
      status: 'pending',
      treatment_ids: [],
      payment_method: '',
      paid_amount: 0,
    });
  };

  const handleSubmit = async () => {
    const totals = calculateTotals();
    setLoading(true);
  
    try {
      const treatmentsData = treatments
        .filter(t => t.id_type)
        .map(t => ({
          id_type: Number(t.id_type),
          price: Number(t.price || 0),
          quantity: Number(t.quantity || 1)
        }));
  
      const invoiceData = {
        ...formData,
        total_amount: totals.total,
        treatments: treatmentsData
      };
  
      const res = await financeApiService.createInvoice(invoiceData);
  
      if (res.success) {
        notifications.show({ 
          title: 'Başarılı', 
          message: 'Fatura başarıyla oluşturuldu', 
          color: 'green', 
          icon: <IconCheck /> 
        });
  
        onSuccess();
        onClose();
        handleReset();
      }
  
    } catch (err: any) {
      console.error(err);
      notifications.show({ 
        title: 'Hata', 
        message: err.message || 'Fatura oluşturulamadı', 
        color: 'red' 
      });
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (active === 0 && (!formData.patient_id || formData.patient_id === 0)) {
      notifications.show({ title: 'Uyarı', message: 'Hasta seçimi zorunludur', color: 'yellow' });
      return;
    }
    if (active === 1 && treatments.some(t => !t.name || t.price <= 0)) {
      notifications.show({ title: 'Uyarı', message: 'Tüm tedavi bilgilerini doldurun', color: 'yellow' });
      return;
    }
    setActive((current) => (current < 3 ? current + 1 : current));
  };

  const prevStep = () => setActive((current) => (current > 0 ? current - 1 : current));

  const addTreatment = () => setTreatments([...treatments, emptyTreatment()]);

  const removeTreatment = (id: number) => {
    if (treatments.length > 1) setTreatments(treatments.filter(t => t.id !== id));
  };

  const updateTreatment = (id: number, field: string, value: any) => {
    setTreatments(treatments.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const totals = calculateTotals();

  return (
    <Modal opened={opened} onClose={() => { onClose(); handleReset(); }} size="xl" title={
      <Group>
        <ThemeIcon size="lg" radius="md" color="blue" variant="light"><IconFileInvoice size={20} /></ThemeIcon>
        <div>
          <Text fw={600} size="lg">Yeni Fatura Oluştur</Text>
          <Text size="xs" c="dimmed">Detaylı fatura bilgilerini girin</Text>
        </div>
      </Group>
    }>
      <Stack gap="lg">
        <Stepper active={active} onStepClick={setActive}>
          <Stepper.Step label="Hasta Bilgileri" description="Hasta seçimi" icon={<IconUsers size={18} />}>
            <Stack gap="md" mt="md">
              <Select
                label="Hasta Seçin"
                placeholder={loadingPatients ? 'Hastalar yükleniyor...' : 'Hasta seçin veya arayın'}
                data={filteredPatients}
                searchable
                searchValue={searchPatient}
                onSearchChange={setSearchPatient}
                value={formData.patient_id ? String(formData.patient_id) : null}
                onChange={(val) => setFormData({ ...formData, patient_id: Number(val) || 0 })}
                leftSection={<IconUsers size={16} />}
                required
                disabled={loadingPatients}
                size="md"
              />
              <DateInput
                label="Vade Tarihi"
                placeholder="Vade tarihi seçin"
                value={formData.due_date ? new Date(formData.due_date) : null}
                onChange={(date) => setFormData({ ...formData, due_date: date?.toISOString().split('T')[0] || '' })}
                required
                leftSection={<IconCalendar size={16} />}
                size="md"
              />
            </Stack>
          </Stepper.Step>

          <Stepper.Step label="Tedaviler" description="Tedavi ekle" icon={<IconClipboardList size={18} />}>
            <Stack gap="md" mt="md">
              {treatments.map((treatment, idx) => (
                <Paper key={treatment.id} withBorder p="md" radius="md">
                  <Group justify="space-between" mb="md">
                    <Text fw={500} size="sm">Tedavi #{idx + 1}</Text>
                    {treatments.length > 1 && (
                      <ActionIcon color="red" variant="subtle" onClick={() => removeTreatment(treatment.id)}>
                        <IconX size={16} />
                      </ActionIcon>
                    )}
                  </Group>

                  <Grid>
                    <Grid.Col span={12}>
                      <Select
                        placeholder="Tedavi seçin"
                        data={treatmentTypes}
                        value={treatment.id_type || null}
                        onChange={(val) => {
                          const selected = treatmentTypes.find(tt => tt.value === val);
                          if (selected) {
                            setTreatments(prev =>
                              prev.map(t =>
                                t.id === treatment.id
                                  ? { ...t, id_type: selected.value, name: selected.label, price: Number(selected.price || 0) }
                                  : t
                              )
                            );
                          }
                        }}
                        searchable
                        leftSection={<IconReceipt size={16} />}
                        size="md"
                      />
                    </Grid.Col>
                    <Grid.Col span={6}>
                      <NumberInput
                        placeholder="Miktar"
                        value={treatment.quantity}
                        onChange={(val) => updateTreatment(treatment.id, 'quantity', Number(val) || 1)}
                        min={1}
                        leftSection={<IconClipboardList size={16} />}
                      />
                    </Grid.Col>
                    <Grid.Col span={6}>
                      <NumberInput
                        placeholder="Birim fiyat"
                        value={treatment.price}
                        onChange={(val) => updateTreatment(treatment.id, 'price', Number(val) || 0)}
                        min={0}
                        prefix="₺"
                        leftSection={<IconCash size={16} />}
                      />
                    </Grid.Col>
                  </Grid>
                  <Divider my="xs" />
                  <Group justify="space-between">
                    <Text size="sm" c="dimmed">Toplam:</Text>
                    <Text fw={600} c="blue">
                      ₺{(treatment.quantity * treatment.price).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                    </Text>
                  </Group>
                </Paper>
              ))}
              <Button variant="light" leftSection={<IconPlus size={16} />} onClick={addTreatment} fullWidth>
                Yeni Tedavi Ekle
              </Button>
            </Stack>
          </Stepper.Step>

          <Stepper.Step label="Ücretlendirme" description="İndirim ve vergi" icon={<IconPercentage size={18} />}>
            <Stack gap="md" mt="md">
              <Paper bg="blue.0" p="md" radius="md">
                <Group justify="space-between">
                  <Text size="sm" fw={500}>Ara Toplam:</Text>
                  <Text size="lg" fw={600}>₺{totals.subtotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
              </Paper>

              <Grid gutter="md">
                <Grid.Col span={6}>
                  <NumberInput
                    label="İndirim Oranı ( % )"
                    placeholder="0"
                    value={formData.discount}
                    onChange={(val) => setFormData({ ...formData, discount: Number(val) || 0 })}
                    min={0}
                    max={100}
                    leftSection={<IconPercentage size={16} />}
                    size="md"
                  />
                </Grid.Col>
                <Grid.Col span={6}>
                  <NumberInput
                    label="KDV Oranı ( % )"
                    placeholder="0"
                    value={formData.tax}
                    onChange={(val) => setFormData({ ...formData, tax: Number(val) || 0 })}
                    min={0}
                    leftSection={<IconPercentage size={16} />}
                    size="md"
                  />
                </Grid.Col>
              </Grid>

              <Card withBorder p="md" radius="md" shadow="sm">
                <Text fw={600} size="md" mb="xs">Hesaplama Özeti</Text>
                <Divider />
                <Group justify="space-between" mt="xs">
                  <Text size="sm">İndirim Tutarı:</Text>
                  <Text size="sm" c="red">- ₺{totals.discountAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Group justify="space-between">
                  <Text size="sm">İndirim Sonrası Tutar:</Text>
                  <Text size="sm">₺{totals.afterDiscount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Group justify="space-between">
                  <Text size="sm">KDV Tutarı ({formData.tax}%):</Text>
                  <Text size="sm" c="green">+ ₺{totals.taxAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Divider my="xs" />
                <Group justify="space-between">
                  <Text size="lg" fw={700}>Fatura Genel Toplamı:</Text>
                  <Text size="xl" fw={700} c="blue">₺{totals.total.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Progress value={(totals.afterDiscount / totals.total) * 100} size="sm" color="blue" mt="xs" />
              </Card>
            </Stack>
          </Stepper.Step>

          <Stepper.Step label="Ödeme ve Notlar" description="Ödeme ve son durum" icon={<IconCreditCard size={18} />}>
            <Stack gap="md" mt="md">
              <Group grow>
                <NumberInput
                  label="Ödenen Tutar"
                  placeholder="0.00"
                  value={formData.paid_amount}
                  onChange={(val) => setFormData({ ...formData, paid_amount: Number(val) || 0 })}
                  min={0}
                  max={totals.total}
                  prefix="₺"
                  leftSection={<IconCash size={16} />}
                  size="md"
                  required
                />
                <Select
                  label="Ödeme Yöntemi"
                  placeholder="Seçiniz"
                  data={paymentMethods}
                  value={formData.payment_method}
                  onChange={(val) => setFormData({ ...formData, payment_method: val as any || '' })}
                  leftSection={<IconCreditCard size={16} />}
                  size="md"
                  required
                  disabled={loadingPaymentMethods}
                />
              </Group>

              <Textarea
                label="Fatura Notları"
                placeholder="Özel notlar veya açıklamalar"
                value={formData.notes}
                onChange={(event) => setFormData({ ...formData, notes: event.currentTarget.value })}
                rows={3}
                size="md"
              />

              <Card withBorder p="md" radius="md" bg="gray.0">
                <Group justify="space-between">
                  <Text size="sm" c="dimmed">Genel Toplam:</Text>
                  <Text size="md" fw={600}>₺{totals.total.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Group justify="space-between">
                  <Text size="sm" c="dimmed">Ödenen Tutar:</Text>
                  <Text size="md" fw={600} c="green">₺{formData.paid_amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Divider my="xs" />
                <Group justify="space-between">
                  <Text size="lg" fw={700}>Kalan Tutar:</Text>
                  <Text size="xl" fw={700} c={totals.remaining > 0 ? 'red' : 'blue'}>
                    ₺{Math.max(0, totals.remaining).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                  </Text>
                </Group>
                <Group justify="space-between" mt="md">
                  <Text size="sm" fw={500}>Fatura Durumu:</Text>
                  <Badge
                    size="lg"
                    color={
                      totals.remaining <= 0 ? 'green' :
                      formData.paid_amount > 0 ? 'blue' :
                      'orange'
                    }
                  >
                    {totals.remaining <= 0 ? 'Ödendi' : formData.paid_amount > 0 ? 'Kısmi Ödendi' : 'Bekliyor'}
                  </Badge>
                </Group>
              </Card>
            </Stack>
          </Stepper.Step>
        </Stepper>

        <Group justify="space-between" mt="xl">
          {active !== 0 && (
            <Button variant="default" onClick={prevStep} leftSection={<IconArrowLeft size={18} />}>
              Geri
            </Button>
          )}
          <div style={{ flex: active === 0 ? 1 : 0 }} />
          {active !== 3 ? (
            <Button onClick={nextStep}>
              İleri
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit} 
              loading={loading} 
              disabled={!formData.patient_id || totals.total <= 0}
              leftSection={<IconCheck size={18} />}
            >
              Faturayı Oluştur
            </Button>
          )}
        </Group>
      </Stack>
    </Modal>
  );
};

// MODERN EDIT INVOICE MODAL
const ModernEditInvoiceModal = ({ opened, onClose, invoice, onSuccess }: any) => {
  const [active, setActive] = useState(0);

  const emptyTreatment = () => ({ 
    id: Date.now() + Math.random(), 
    id_type: '', 
    name: '', 
    quantity: 1, 
    price: 0 
  });

  const [formData, setFormData] = useState({
    patient_id: 0,
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: '',
    total_amount: 0,
    discount: 0,
    tax: 0,
    notes: '',
    status: 'pending' as 'pending' | 'partially_paid' | 'paid' | 'cancelled',
    payment_method: '',
    paid_amount: 0,
  });

  const [treatments, setTreatments] = useState<any[]>([emptyTreatment()]);
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState<{ value: string; label: string }[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [searchPatient, setSearchPatient] = useState('');
  const [treatmentTypes, setTreatmentTypes] = useState<{ value: string; label: string; price?: number }[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<{ value: string; label: string }[]>([]);
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);

  // Fatura verilerini yükle
  useEffect(() => {
    if (opened && invoice) {
      console.log('Düzenleme için yüklenen fatura:', invoice);
      
      setFormData({
        patient_id: invoice.patient_id || 0,
        invoice_date: invoice.invoice_date ? new Date(invoice.invoice_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        due_date: invoice.due_date ? new Date(invoice.due_date).toISOString().split('T')[0] : '',
        total_amount: Number(invoice.total_amount) || 0,
        discount: Number(invoice.discount) || 0,
        tax: Number(invoice.tax) || 0,
        notes: invoice.notes || '',
        status: invoice.status || 'pending',
        payment_method: (invoice.payments && invoice.payments.length > 0) 
          ? invoice.payments[0].payment_method || '' 
          : '',
        paid_amount: Number(invoice.paid_amount) || 0,
      });

      // 🔹 DÜZELTME: unit_price kullan
      if (invoice.treatments && invoice.treatments.length > 0) {
        const loadedTreatments = invoice.treatments.map((t: any) => ({
          id: t.id || Date.now() + Math.random(),
          id_type: String(t.treatment_type_id || t.id_type || ''),
          name: t.treatment_name || t.name || '',
          quantity: Number(t.quantity || 1),
          price: Number(t.unit_price || t.price || 0), // 🔹 unit_price öncelikli
        }));
        console.log('Yüklenen tedaviler:', loadedTreatments);
        setTreatments(loadedTreatments);
      } else {
        setTreatments([emptyTreatment()]);
      }

      setActive(0);
    }
  }, [opened, invoice]);

  // Tedavi tiplerini yükle
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingTypes(true);
        const res = await api.get('/treatments/types');
        const data = (res.data?.data || []).map((t: any) => ({
          value: String(t.id),
          label: t.name,
          price: t.price || 0,
        }));
        if (mounted) setTreatmentTypes(data);
      } catch (e) {
        console.warn('Tedavi tipleri alınamadı.', e);
      } finally {
        if (mounted) setLoadingTypes(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Hastaları yükle
  useEffect(() => {
    if (opened) {
      const fetchPatients = async () => {
        setLoadingPatients(true);
        try {
          const res = await api.get('/patients');
          if (res.data?.data) {
            const patientOptions = res.data.data.map((p: any) => ({
              value: String(p.id),
              label: `${p.first_name || ''} ${p.last_name || ''}`.trim() || `#${p.id}`,
            }));
            setPatients(patientOptions);
          }
        } catch (err) {
          console.error('Hasta listesi alınamadı:', err);
        } finally {
          setLoadingPatients(false);
        }
      };
      fetchPatients();
    }
  }, [opened]);

  // Ödeme yöntemlerini yükle
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      setLoadingPaymentMethods(true);
      try {
        const res = await financeApiService.getPaymentMethods();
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
  }, []);

  const filteredPatients = useMemo(() => {
    if (!searchPatient) return patients;
    const q = searchPatient.toLowerCase();
    return patients.filter((p) => p.label.toLowerCase().includes(q));
  }, [patients, searchPatient]);

  const calculateTotals = () => {
    const subtotal = treatments.reduce((sum, t) => sum + (Number(t.quantity) * Number(t.price)), 0);
    const discountAmount = (subtotal * formData.discount) / 100;
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = (afterDiscount * formData.tax) / 100;
    const total = afterDiscount + taxAmount;
    const remaining = total - formData.paid_amount;
    return { subtotal, discountAmount, afterDiscount, taxAmount, total, remaining };
  };

  const handleReset = () => {
    setActive(0);
    setTreatments([emptyTreatment()]);
    setFormData({
      patient_id: 0,
      invoice_date: new Date().toISOString().split('T')[0],
      due_date: '',
      total_amount: 0,
      discount: 0,
      tax: 0,
      notes: '',
      status: 'pending',
      payment_method: '',
      paid_amount: 0,
    });
  };

  const handleSubmit = async () => {
    if (!invoice?.id) {
      notifications.show({ title: 'Hata', message: 'Fatura ID bulunamadı', color: 'red' });
      return;
    }
    
    const totals = calculateTotals();
    setLoading(true);
  
    try {
      const treatmentsData = treatments
        .filter(t => t.id_type && t.name)
        .map(t => ({
          id_type: Number(t.id_type),
          price: Number(t.price || 0),
          quantity: Number(t.quantity || 1)
        }));
  
      const invoiceData = {
        patient_id: formData.patient_id,
        invoice_date: formData.invoice_date,
        due_date: formData.due_date || undefined,
        total_amount: totals.total,
        discount: formData.discount,
        tax: formData.tax,
        notes: formData.notes,
        status: formData.status,
        paid_amount: formData.paid_amount,
        payment_method: formData.payment_method,
        treatments: treatmentsData
      };

      console.log('Güncelleme için gönderilen veri:', invoiceData);
  
      const res = await financeApiService.updateInvoice(invoice.id, invoiceData);
  
      if (res.success) {
        notifications.show({ 
          title: 'Başarılı', 
          message: 'Fatura başarıyla güncellendi', 
          color: 'green', 
          icon: <IconCheck /> 
        });
  
        onSuccess();
        onClose();
        handleReset();
      }
  
    } catch (err: any) {
      console.error('Fatura güncelleme hatası:', err);
      notifications.show({ 
        title: 'Hata', 
        message: err.message || 'Fatura güncellenemedi', 
        color: 'red' 
      });
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (active === 0 && (!formData.patient_id || formData.patient_id === 0)) {
      notifications.show({ title: 'Uyarı', message: 'Hasta seçimi zorunludur', color: 'yellow' });
      return;
    }
    if (active === 1 && treatments.some(t => !t.id_type || !t.name || t.price <= 0)) {
      notifications.show({ title: 'Uyarı', message: 'Tüm tedavi bilgilerini doldurun', color: 'yellow' });
      return;
    }
    setActive((current) => (current < 3 ? current + 1 : current));
  };

  const prevStep = () => setActive((current) => (current > 0 ? current - 1 : current));
  const addTreatment = () => setTreatments([...treatments, emptyTreatment()]);
  const removeTreatment = (id: number) => {
    if (treatments.length > 1) {
      setTreatments(treatments.filter(t => t.id !== id));
    }
  };
  const updateTreatment = (id: number, field: string, value: any) => {
    setTreatments(treatments.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const totals = calculateTotals();

  return (
    <Modal 
      opened={opened} 
      onClose={() => { onClose(); handleReset(); }} 
      size="xl" 
      title={
        <Group>
          <ThemeIcon size="lg" radius="md" color="teal" variant="light">
            <IconEdit size={20} />
          </ThemeIcon>
          <div>
            <Text fw={600} size="lg">Fatura Düzenle #{invoice?.id}</Text>
            <Text size="xs" c="dimmed">Fatura bilgilerini güncelleyin</Text>
          </div>
        </Group>
      }
    >
      <Stack gap="lg">
        <Stepper active={active} onStepClick={setActive}>
          <Stepper.Step label="Hasta Bilgileri" description="Hasta seçimi" icon={<IconUsers size={18} />}>
            <Stack gap="md" mt="md">
              <Select
                label="Hasta Seçin"
                placeholder={loadingPatients ? 'Hastalar yükleniyor...' : 'Hasta seçin veya arayın'}
                data={filteredPatients}
                searchable
                searchValue={searchPatient}
                onSearchChange={setSearchPatient}
                value={formData.patient_id ? String(formData.patient_id) : null}
                onChange={(val) => setFormData({ ...formData, patient_id: Number(val) || 0 })}
                leftSection={<IconUsers size={16} />}
                required
                disabled={loadingPatients}
                size="md"
              />
              <DateInput
                label="Vade Tarihi"
                placeholder="Vade tarihi seçin"
                value={formData.due_date ? new Date(formData.due_date) : null}
                onChange={(date) => setFormData({ ...formData, due_date: date?.toISOString().split('T')[0] || '' })}
                leftSection={<IconCalendar size={16} />}
                size="md"
              />
            </Stack>
          </Stepper.Step>

          <Stepper.Step label="Tedaviler" description="Tedavi düzenle" icon={<IconClipboardList size={18} />}>
            <Stack gap="md" mt="md">
              {treatments.map((treatment, idx) => {
                // 🔹 Her treatment için mevcut değerleri al
                const currentQuantity = Number(treatment.quantity) || 1;
                const currentPrice = Number(treatment.price) || 0;
                
                return (
                  <Paper key={treatment.id} withBorder p="md" radius="md">
                    <Group justify="space-between" mb="md">
                      <Text fw={500} size="sm">Tedavi #{idx + 1}</Text>
                      {treatments.length > 1 && (
                        <ActionIcon color="red" variant="subtle" onClick={() => removeTreatment(treatment.id)}>
                          <IconX size={16} />
                        </ActionIcon>
                      )}
                    </Group>

                    <Grid>
                      <Grid.Col span={12}>
                        <Select
                          placeholder="Tedavi seçin"
                          data={treatmentTypes}
                          value={treatment.id_type || null}
                          onChange={(val) => {
                            const selected = treatmentTypes.find(tt => tt.value === val);
                            if (selected) {
                              setTreatments(prev =>
                                prev.map(t =>
                                  t.id === treatment.id
                                    ? { 
                                        ...t, 
                                        id_type: selected.value, 
                                        name: selected.label, 
                                        price: Number(selected.price || 0) 
                                      }
                                    : t
                                )
                              );
                            }
                          }}
                          searchable
                          leftSection={<IconReceipt size={16} />}
                          size="md"
                        />
                      </Grid.Col>
                      <Grid.Col span={6}>
                        <NumberInput
                          label="Miktar"
                          placeholder="Miktar"
                          value={currentQuantity}
                          onChange={(val) => updateTreatment(treatment.id, 'quantity', Number(val) || 1)}
                          min={1}
                          leftSection={<IconClipboardList size={16} />}
                        />
                      </Grid.Col>
                      <Grid.Col span={6}>
                        <NumberInput
                          label="Birim Fiyat"
                          placeholder="Birim fiyat"
                          value={currentPrice}
                          onChange={(val) => updateTreatment(treatment.id, 'price', Number(val) || 0)}
                          min={0}
                          prefix="₺"
                          leftSection={<IconCash size={16} />}
                        />
                      </Grid.Col>
                    </Grid>
                    <Divider my="xs" />
                    <Group justify="space-between">
                      <Text size="sm" c="dimmed">Toplam:</Text>
                      <Text fw={600} c="teal">
                        ₺{(currentQuantity * currentPrice).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                      </Text>
                    </Group>
                  </Paper>
                );
              })}
              <Button variant="light" color="teal" leftSection={<IconPlus size={16} />} onClick={addTreatment} fullWidth>
                Yeni Tedavi Ekle
              </Button>
            </Stack>
          </Stepper.Step>

          <Stepper.Step label="Ücretlendirme" description="İndirim ve vergi" icon={<IconPercentage size={18} />}>
            <Stack gap="md" mt="md">
              <Paper bg="teal.0" p="md" radius="md">
                <Group justify="space-between">
                  <Text size="sm" fw={500}>Ara Toplam:</Text>
                  <Text size="lg" fw={600}>₺{totals.subtotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
              </Paper>

              <Grid gutter="md">
                <Grid.Col span={6}>
                  <NumberInput
                    label="İndirim Oranı ( % )"
                    placeholder="0"
                    value={formData.discount}
                    onChange={(val) => setFormData({ ...formData, discount: Number(val) || 0 })}
                    min={0}
                    max={100}
                    leftSection={<IconPercentage size={16} />}
                    size="md"
                  />
                </Grid.Col>
                <Grid.Col span={6}>
                  <NumberInput
                    label="KDV Oranı ( % )"
                    placeholder="0"
                    value={formData.tax}
                    onChange={(val) => setFormData({ ...formData, tax: Number(val) || 0 })}
                    min={0}
                    leftSection={<IconPercentage size={16} />}
                    size="md"
                  />
                </Grid.Col>
              </Grid>

              <Card withBorder p="md" radius="md" shadow="sm">
                <Text fw={600} size="md" mb="xs">Hesaplama Özeti</Text>
                <Divider />
                <Group justify="space-between" mt="xs">
                  <Text size="sm">İndirim Tutarı:</Text>
                  <Text size="sm" c="red">- ₺{totals.discountAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Group justify="space-between">
                  <Text size="sm">İndirim Sonrası Tutar:</Text>
                  <Text size="sm">₺{totals.afterDiscount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Group justify="space-between">
                  <Text size="sm">KDV Tutarı ({formData.tax}%):</Text>
                  <Text size="sm" c="green">+ ₺{totals.taxAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Divider my="xs" />
                <Group justify="space-between">
                  <Text size="lg" fw={700}>Fatura Genel Toplamı:</Text>
                  <Text size="xl" fw={700} c="teal">₺{totals.total.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Progress value={(totals.afterDiscount / (totals.total || 1)) * 100} size="sm" color="teal" mt="xs" />
              </Card>
            </Stack>
          </Stepper.Step>

          <Stepper.Step label="Ödeme ve Notlar" description="Ödeme ve son durum" icon={<IconCreditCard size={18} />}>
            <Stack gap="md" mt="md">
              <Group grow>
                <NumberInput
                  label="Ödenen Tutar"
                  placeholder="0.00"
                  value={formData.paid_amount}
                  onChange={(val) => setFormData({ ...formData, paid_amount: Number(val) || 0 })}
                  min={0}
                  max={totals.total}
                  prefix="₺"
                  leftSection={<IconCash size={16} />}
                  size="md"
                  required
                />
                <Select
                  label="Ödeme Yöntemi"
                  placeholder="Seçiniz"
                  data={paymentMethods}
                  value={formData.payment_method}
                  onChange={(val) => setFormData({ ...formData, payment_method: val as any || '' })}
                  leftSection={<IconCreditCard size={16} />}
                  size="md"
                  required
                  disabled={loadingPaymentMethods}
                />
              </Group>

              <Textarea
                label="Fatura Notları"
                placeholder="Özel notlar veya açıklamalar"
                value={formData.notes}
                onChange={(event) => setFormData({ ...formData, notes: event.currentTarget.value })}
                rows={3}
                size="md"
              />

              <Card withBorder p="md" radius="md" bg="gray.0">
                <Group justify="space-between">
                  <Text size="sm" c="dimmed">Genel Toplam:</Text>
                  <Text size="md" fw={600}>₺{totals.total.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Group justify="space-between">
                  <Text size="sm" c="dimmed">Ödenen Tutar:</Text>
                  <Text size="md" fw={600} c="green">₺{formData.paid_amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</Text>
                </Group>
                <Divider my="xs" />
                <Group justify="space-between">
                  <Text size="lg" fw={700}>Kalan Tutar:</Text>
                  <Text size="xl" fw={700} c={totals.remaining > 0 ? 'red' : 'teal'}>
                    ₺{Math.max(0, totals.remaining).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                  </Text>
                </Group>
                <Group justify="space-between" mt="md">
                  <Text size="sm" fw={500}>Fatura Durumu:</Text>
                  <Badge
                    size="lg"
                    color={
                      totals.remaining <= 0 ? 'green' :
                      formData.paid_amount > 0 ? 'blue' :
                      'orange'
                    }
                  >
                    {totals.remaining <= 0 ? 'Ödendi' : formData.paid_amount > 0 ? 'Kısmi Ödendi' : 'Bekliyor'}
                  </Badge>
                </Group>
              </Card>
            </Stack>
          </Stepper.Step>
        </Stepper>

        <Group justify="space-between" mt="xl">
          {active !== 0 && (
            <Button variant="default" onClick={prevStep} leftSection={<IconArrowLeft size={18} />}>
              Geri
            </Button>
          )}
          <div style={{ flex: active === 0 ? 1 : 0 }} />
          {active !== 3 ? (
            <Button color="teal" onClick={nextStep}>
              İleri
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit} 
              loading={loading} 
              disabled={!formData.patient_id || totals.total <= 0}
              leftSection={<IconCheck size={18} />}
              color="teal"
            >
              Faturayı Güncelle
            </Button>
          )}
        </Group>
      </Stack>
    </Modal>
  );
};


// MAIN INVOICE LIST COMPONENT
const InvoiceList: React.FC = () => {
  const navigate = useNavigate();
  
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceDetailOpened, setInvoiceDetailOpened] = useState(false);
  const [createInvoiceOpened, setCreateInvoiceOpened] = useState(false);
  const [editInvoiceOpened, setEditInvoiceOpened] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number | null>(null);


  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const res = await financeApiService.getAllInvoices();
      if (res.success && res.data) {
        setInvoices(res.data);
      }
    } catch (err) {
      console.error(err);
      notifications.show({ 
        title: 'Hata', 
        message: 'Faturalar yüklenemedi', 
        color: 'red' 
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const invoiceStats = {
    total: invoices.length,
    paid: invoices.filter(i => i.status === 'paid').length,
    unpaid: invoices.filter(i => i.status === 'pending').length,
    partiallyPaid: invoices.filter(i => i.status === 'partially_paid').length,
    totalAmount: invoices.reduce((sum, i) => sum + Number(i.total_amount), 0),
    paidAmount: invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + Number(i.total_amount), 0),
  };

  const handleViewInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setInvoiceDetailOpened(true);
  };

  const handleCreateInvoice = (transaction: Transaction | null = null) => {
    setSelectedTransaction(transaction);
    setCreateInvoiceOpened(true);
  };

  const handleEditInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setEditInvoiceOpened(true);
  };

  const handleInvoiceSuccess = () => {
    fetchInvoices();
  };

  const confirmDeleteInvoice = async () => {
    if (!selectedInvoiceId) return;
  
    try {
      const res = await financeApiService.deleteInvoice(selectedInvoiceId);
      if (res.success) {
        notifications.show({ title: 'Başarılı', message: 'Fatura silindi', color: 'green' });
        fetchInvoices();
      }
    } catch (err: any) {
      console.error(err);
      notifications.show({ title: 'Hata', message: err.message || 'Fatura silinemedi', color: 'red' });
    } finally {
      setDeleteModalOpened(false);
      setSelectedInvoiceId(null);
    }
  };  

  return (
    <Container size="xl" px="xs">
      <ModernInvoiceDetailModal
        opened={invoiceDetailOpened}
        onClose={() => setInvoiceDetailOpened(false)}
        invoice={selectedInvoice}
      />

      <ModernCreateInvoiceModal
        opened={createInvoiceOpened}
        onClose={() => setCreateInvoiceOpened(false)}
        transaction={selectedTransaction}
        onSuccess={handleInvoiceSuccess}
      />

      <ModernEditInvoiceModal
        opened={editInvoiceOpened}
        onClose={() => setEditInvoiceOpened(false)}
        invoice={selectedInvoice}
        onSuccess={handleInvoiceSuccess}
      />

      <Modal
        opened={deleteModalOpened}
        onClose={() => setDeleteModalOpened(false)}
        title="Faturayı Sil"
        centered
      >
        <Text mb="md">Bu faturayı silmek istediğinizden emin misiniz?</Text>
        <Group style={{ justifyContent: 'flex-end' }}>
          <Button variant="outline" onClick={() => setDeleteModalOpened(false)}>İptal</Button>
          <Button color="red" onClick={confirmDeleteInvoice}>Sil</Button>
        </Group>
      </Modal>

      <Group justify="space-between" mb="xl">
        <div>
          <Group gap="sm">
            <ActionIcon
              variant="subtle"
              size="lg"
              onClick={() => navigate('/finance')}
            >
              <IconArrowLeft size={20} />
            </ActionIcon>
            <div>
              <Title order={2}>Fatura Yönetimi</Title>
              <Text size="sm" c="dimmed">Hasta faturalarını oluşturun ve yönetin</Text>
            </div>
          </Group>
        </div>
        <Button
          leftSection={<IconPlus size={16} />}
          variant="gradient"
          gradient={{ from: 'blue', to: 'cyan' }}
          onClick={() => handleCreateInvoice(null)}
        >
          Yeni Fatura Oluştur
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} mb="xl">
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              Toplam Fatura
            </Text>
            <ThemeIcon size="lg" radius="md" color="blue" variant="light">
              <IconFileInvoice size={20} />
            </ThemeIcon>
          </Group>
          <Text size="xl" fw={700}>{invoiceStats.total}</Text>
          <Text size="xs" c="dimmed">Oluşturulan fatura sayısı</Text>
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              Ödenen
            </Text>
            <ThemeIcon size="lg" radius="md" color="green" variant="light">
              <IconCheck size={20} />
            </ThemeIcon>
          </Group>
          <Text size="xl" fw={700} c="green">{invoiceStats.paid}</Text>
          <Progress 
            value={(invoiceStats.paid / (invoiceStats.total || 1)) * 100} 
            color="green" 
            size="sm" 
            radius="xl"
          />
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              Bekleyen
            </Text>
            <ThemeIcon size="lg" radius="md" color="orange" variant="light">
              <IconClock size={20} />
            </ThemeIcon>
          </Group>
          <Text size="xl" fw={700} c="orange">{invoiceStats.unpaid}</Text>
          <Progress 
            value={(invoiceStats.unpaid / (invoiceStats.total || 1)) * 100} 
            color="orange" 
            size="sm" 
            radius="xl"
          />
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              Tahsil Edilen
            </Text>
            <ThemeIcon size="lg" radius="md" color="cyan" variant="light">
              <IconCash size={20} />
            </ThemeIcon>
          </Group>
          <Text size="xl" fw={700} c="cyan">
            ₺{invoiceStats.paidAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
          </Text>
          <Text size="xs" c="dimmed">
            Toplam tahsilat
          </Text>
        </Card>
      </SimpleGrid>

      <Card shadow="sm" padding="0" radius="md" withBorder>
        <ScrollArea style={{ padding: "8px" }}>
          <Table striped highlightOnHover>
            <thead>
              <tr>
                <th>Fatura</th>
                <th>Hasta</th>
                <th>Tarih</th>
                <th>Vade</th>
                <th>Tutar</th>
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
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>
                    <Stack align="center" gap="xs">
                      <ThemeIcon size="xl" radius="md" variant="light" color="gray">
                        <IconFileInvoice size={24} />
                      </ThemeIcon>
                      <Text c="dimmed">Henüz fatura bulunmuyor</Text>
                      <Button 
                        size="sm" 
                        variant="light"
                        leftSection={<IconPlus size={16} />}
                        onClick={() => handleCreateInvoice(null)}
                      >
                        İlk Faturayı Oluştur
                      </Button>
                    </Stack>
                  </td>
                </tr>
              ) : (
                invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <Group gap="xs">
                        <ThemeIcon size="sm" radius="md" variant="light" color="blue">
                          <IconFileInvoice size={14} />
                        </ThemeIcon>
                        <div>
                          <Text fw={600} size="sm">#{invoice.id}</Text>
                          <Text size="xs" c="dimmed">Fatura No</Text>
                        </div>
                      </Group>
                    </td>
                    <td>
                      <div>
                        <Text size="sm" fw={500}>
                          {invoice.patient_first_name} {invoice.patient_last_name}
                        </Text>
                        <Text size="xs" c="dimmed">ID: {invoice.patient_id}</Text>
                      </div>
                    </td>
                    <td>
                      <Group gap="xs">
                        <IconCalendar size={14} color="gray" />
                        <Text size="sm">
                          {new Date(invoice.invoice_date).toLocaleDateString('tr-TR')}
                        </Text>
                      </Group>
                    </td>
                    <td>
                      {invoice.due_date ? (
                        <Group gap="xs">
                          <IconClock size={14} color="orange" />
                          <Text size="sm">
                            {new Date(invoice.due_date).toLocaleDateString('tr-TR')}
                          </Text>
                        </Group>
                      ) : (
                        <Text size="sm" c="dimmed">-</Text>
                      )}
                    </td>
                    <td>
                      <Text fw={600} size="sm">
                        ₺{invoice.total_amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                      </Text>
                    </td>
                    <td>
                      {invoice.status === 'paid' ? (
                        <Badge color="green" leftSection={<IconCheck size={12} />} variant="light">
                          Ödendi
                        </Badge>
                      ) : invoice.status === 'partially_paid' ? (
                        <Badge color="blue" leftSection={<IconClock size={12} />} variant="light">
                          Kısmi Ödendi
                        </Badge>
                      ) : invoice.status === 'cancelled' ? (
                        <Badge color="gray" variant="light">İptal</Badge>
                      ) : (
                        <Badge color="orange" leftSection={<IconClock size={12} />} variant="light">
                          Bekliyor
                        </Badge>
                      )}
                    </td>
                    <td>
                      <Group justify="flex-end" gap="xs">
                        <ActionIcon 
                          variant="light" 
                          color="blue"
                          onClick={() => handleViewInvoice(invoice)}
                          title="Görüntüle"
                        >
                          <IconEye size={16} />
                        </ActionIcon>
                        <ActionIcon 
                          variant="light" 
                          color="teal"
                          onClick={() => handleEditInvoice(invoice)}
                          title="Düzenle"
                        >
                          <IconEdit size={16} />
                        </ActionIcon>
                        <ActionIcon 
                          variant="light" 
                          color="cyan"
                          onClick={() => {
                            setSelectedInvoice(invoice);
                            setInvoiceDetailOpened(true);
                          }}
                          title="Yazdır"
                        >
                          <IconPrinter size={16} />
                        </ActionIcon>
                        <ActionIcon 
                          variant="light" 
                          color="red"
                          onClick={() => {
                            setSelectedInvoiceId(invoice.id);
                            setDeleteModalOpened(true);
                          }}
                          title="Sil"
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Group>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </ScrollArea>
      </Card>
    </Container>
  );
};

export default InvoiceList;