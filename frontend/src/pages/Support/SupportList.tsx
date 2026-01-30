import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Container, Title, Table, Group, Button, TextInput, Paper, ActionIcon, Menu, Text, Badge,
  Tabs, Select, SimpleGrid, Card, Grid, List, Accordion, Stack, ThemeIcon, rem, ScrollArea, Modal, Tooltip
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { 
  IconSettings, IconDashboard, IconNavigation, IconChecklist,
  IconCalendar, IconClock, IconInfoCircle, IconMessage,
  IconUserPlus, IconFileText, IconSearch, IconMail,
  IconClipboardList, IconTrendingUp, IconAlertCircle,
  IconPlus, IconDotsVertical, IconFilter, IconBrandWhatsapp, IconEdit, 
  IconTrash, IconHeadset, IconQuestionMark, IconPhone, IconBook, 
  IconExternalLink, IconChevronRight, IconCheck, IconX, IconExclamationCircle, 
  IconHourglassHigh, IconUser, IconCalendarStats, IconStethoscope, 
  IconCreditCard, IconChartBar, IconCurrencyDollar, IconPaperclip
} from '@tabler/icons-react';

import { supportService, DocumentationCategories} from '../../services/supportService';
import { supportDocumentService } from '../../services/supportDocumentService';
import { notifications } from '@mantine/notifications';

const SupportList = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string | null>('tickets');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [selectedPriority, setSelectedPriority] = useState<string | null>(null);

  const [tickets, setTickets] = useState<any[]>([]);
  const [faqData, setFaqData] = useState<any[]>([]);
  const [searchFaq, setSearchFaq] = useState('');
  const [selectedFaqCategory, setSelectedFaqCategory] = useState<string | null>(null);
  const [documentCounts, setDocumentCounts] = useState<Record<number, number>>({});
  
  // Silme modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [supportToDelete, setSupportToDelete] = useState<number | null>(null);
 
  // Dokümantasyon state'leri
  const [selectedDocCategory, setSelectedDocCategory] = useState<string | null>('getting-started');

  // Filtre verileri
  const categories = [
    { value: 'randevu-sistemi', label: 'Randevu Sistemi' },
    { value: 'hasta-yonetimi', label: 'Hasta Yönetimi' },
    { value: 'tedavi-yonetimi', label: 'Tedavi Yönetimi' },
    { value: 'finans', label: 'Finans' },
    { value: 'sms-email', label: 'SMS ve Email' },
    { value: 'raporlar', label: 'Raporlar' },
    { value: 'ayarlar', label: 'Ayarlar' },
  ];

  const priorities = [
    { value: 'low', label: 'Düşük' },
    { value: 'medium', label: 'Orta' },
    { value: 'high', label: 'Yüksek' },
  ];

  const statuses = [
    { value: 'open', label: 'Açık' },
    { value: 'inprogress', label: 'İşlemde' },
    { value: 'resolved', label: 'Çözüldü' },
    { value: 'closed', label: 'Kapatıldı' },
  ];

  // Dokümantasyon kategorileri
  const documentationCategories = [
    { value: 'getting-started', label: 'Başlangıç Rehberi', icon: IconBook },
    { value: 'appointment-management', label: 'Randevu Yönetimi', icon: IconCalendarStats },
    { value: 'patient-management', label: 'Hasta Kaydı', icon: IconUser },
    { value: 'treatment-planning', label: 'Tedavi Planlaması', icon: IconStethoscope },
    { value: 'billing', label: 'Faturalandırma', icon: IconCreditCard },
    { value: 'reporting', label: 'Raporlama', icon: IconChartBar },
  ];
  
  const documentationContent: DocumentationCategories = {
    'getting-started': {
      title: 'Başlangıç Rehberi',
      description: 'Sistemi kullanmaya başlama adımları',
      sections: [
        {
          title: 'İlk Kurulum',
          content: 'Sisteme ilk giriş yaptıktan sonra temel ayarları yapılandırın. Klinik bilgilerinizi, çalışma saatlerinizi ve kullanıcı profilinizi güncelleyin.',
          icon: <IconSettings size={20} />
        },
        {
          title: 'Dashboard Tanıtımı',
          content: 'Ana ekranda genel bakış istatistiklerini, randevu listenizi, haftalık takviminizi ve hasta demografik dağılımını görüntüleyebilirsiniz.',
          icon: <IconDashboard size={20} />
        },
        {
          title: 'Temel Navigasyon',
          content: 'Sol menü üzerinden hastalar, randevular, tedaviler, finans ve diğer tüm modüllere erişebilirsiniz.',
          icon: <IconNavigation size={20} />
        },
        {
          title: 'İlk Adımlar Kontrol Listesi',
          content: 'Klinik bilgilerini güncelle\nÇalışma saatlerini ayarla\nİlk hastayı kaydet\nİlk randevuyu oluştur\nTedavi fiyatlarını belirle',
          icon: <IconChecklist size={20} />
        }
      ]
    },
    'appointment-management': {
      title: 'Randevu Yönetimi',
      description: 'Randevu oluşturma ve yönetme',
      sections: [
        {
          title: 'Yeni Randevu Oluşturma',
          content: 'Randevular > Yeni Randevu menüsünden hasta seçerek, tarih ve saat belirleyerek randevu oluşturabilirsiniz.',
          icon: <IconUserPlus size={20} />
        },
        {
          title: 'Randevu Takvimi',
          content: 'Takvim görünümünde randevularınızı haftalık olarak görüntüleyebilirsiniz.',
          icon: <IconCalendar size={20} />
        },
        {
          title: 'Randevu Durumları',
          content: 'Randevular: Onaylandı, Bekleniyor, İptal Edildi, Tamamlandı durumlarında olabilir.',
          icon: <IconClock size={20} />
        },
        {
          title: 'SMS Bildirimleri',
          content: 'Hastalara otomatik SMS bildirimleri gönderilebilir. Ayarlar > SMS menüsünden yapılandırabilirsiniz.',
          icon: <IconMessage size={20} />
        }
      ]
    },
    'patient-management': {
      title: 'Hasta Kaydı',
      description: 'Hasta bilgilerinin yönetimi',
      sections: [
        {
          title: 'Yeni Hasta Kaydı',
          content: 'Hastalar > Yeni Hasta menüsünden hasta bilgilerini ekleyebilirsiniz. Zorunlu alanları doldurmayı unutmayın.',
          icon: <IconUserPlus size={20} />
        },
        {
          title: 'Hasta Dosyası',
          content: 'Her hastanın detaylı dosyası vardır. Anamnez, muayene notları, tedavi geçmişi ve fotoğraflar burada saklanır.',
          icon: <IconFileText size={20} />
        },
        {
          title: 'Hasta Arama',
          content: 'Hastaları ad, soyad, telefon veya e-posta ile arayabilirsiniz.',
          icon: <IconSearch size={20} />
        },
        {
          title: 'Hasta İletişim',
          content: 'Hastalarla SMS ve email üzerinden iletişim kurabilir, randevu hatırlatmaları gönderebilirsiniz.',
          icon: <IconMail size={20} />
        }
      ]
    },
    'treatment-planning': {
      title: 'Tedavi Planlaması',
      description: 'Tedavi planları oluşturma rehberi',
      sections: [
        {
          title: 'Tedavi Planı Oluşturma',
          content: 'Tedaviler > Yeni Tedavi butonuna tıklayarak tedavi oluşturabilirsiniz.',
          icon: <IconClipboardList size={20} />
        },
        {
          title: 'Fiyatlandırma',
          content: 'Her tedavi için fiyat belirleyebilir, ödeme planı oluşturabilirsiniz.',
          icon: <IconCurrencyDollar size={20} />
        },
        {
          title: 'Tedavi Takibi',
          content: 'Tedavilerinizi planlandı, devam ediyor, tamamlandı veya iptal edildi olarak takip edebilir, her aşamayı kolayca işaretleyebilirsiniz.',
          icon: <IconTrendingUp size={20} />
        }
      ]
    },
    'billing': {
      title: 'Faturalandırma',
      description: 'Fatura ve ödeme işlemleri',
      sections: [
        {
          title: 'Fatura Oluşturma',
          content: 'Tamamlanan tedaviler için otomatik fatura oluşturulur veya manuel fatura ekleyebilirsiniz.',
          icon: <IconFileText size={20} />
        },
        {
          title: 'Ödeme Alma',
          content: 'Nakit, kredi kartı veya havale ile ödeme alabilirsiniz. Taksitli ödeme seçenekleri mevcuttur.',
          icon: <IconCurrencyDollar size={20} />
        },
        {
          title: 'Finans Raporları',
          content: 'Günlük, haftalık ve aylık gelir raporlarınızı görüntüleyebilirsiniz.',
          icon: <IconTrendingUp size={20} />
        },
        {
          title: 'Borçlu Hastalar',
          content: 'Ödemesi geciken hastaları takip edebilir, hatırlatma mesajları gönderebilirsiniz.',
          icon: <IconAlertCircle size={20} />
        }
      ]
    },
    'reporting': {
      title: 'Raporlama',
      description: 'Rapor oluşturma ve analiz',
      sections: [
        {
          title: 'Randevu Raporları',
          content: 'Randevu sayıları, no-show oranları ve randevu türleri hakkında detaylı raporlar alabilirsiniz.',
          icon: <IconClipboardList size={20} />
        },
        {
          title: 'Gelir Raporları',
          content: 'Günlük, haftalık, aylık gelir analizleri ve karşılaştırmalı raporlar görüntüleyebilirsiniz.',
          icon: <IconTrendingUp size={20} />
        },
        {
          title: 'Hasta İstatistikleri',
          content: 'Yeni hasta sayıları, hasta demografik bilgileri ve tedavi tercihlerini analiz edebilirsiniz.',
          icon: <IconChartBar size={20} />
        },
        {
          title: 'Performans Raporları',
          content: 'Klinik performans metrikleri ve verimliliği ölçmek için çeşitli raporlar mevcuttur.',
          icon: <IconClipboardList size={20} />
        }
      ]
    }
  };

  // API'den verileri çek
  useEffect(() => {
    const fetchSupports = async () => {
      try {
        const data = await supportService.getAllSupports();
        setTickets(data);
        
        // Her destek talebi için belge sayısını al
        const counts: Record<number, number> = {};
        for (const ticket of data) {
          try {
            const docs = await supportDocumentService.getBySupportId(ticket.id);
            counts[ticket.id] = docs.length;
          } catch {
            counts[ticket.id] = 0;
          }
        }
        setDocumentCounts(counts);
      } catch (error) {
        console.error('Destek verileri alınamadı', error);
      }
    };
  
    const fetchFaqs = async () => {
      try {
        const data = await supportService.getAllFaqs();
        setFaqData(data);
      } catch (error) {
        console.error('FAQ verileri alınamadı', error);
      }
    };
  
    fetchSupports();
    fetchFaqs();
  }, []);  

  // Filtreleme fonksiyonları
  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch = search === '' || 
      ticket.title?.toLowerCase().includes(search.toLowerCase()) ||
      ticket.content?.toLowerCase().includes(search.toLowerCase()) ||
      ticket.created_by?.toLowerCase().includes(search.toLowerCase());

    const ticketDate = new Date(ticket.created_at);
    const matchesStartDate = !startDate || ticketDate >= startDate;
    const matchesEndDate = !endDate || ticketDate <= endDate;

    const matchesCategory = !selectedCategory || ticket.category?.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchesStatus = !selectedStatus || ticket.status === selectedStatus;
    const matchesPriority = !selectedPriority || ticket.priority === selectedPriority;

    return matchesSearch && matchesStartDate && matchesEndDate && matchesCategory && matchesStatus && matchesPriority;
  });

  const filteredFaq = faqData.filter((faq) => {
    const matchesSearch = searchFaq === '' || faq.question.toLowerCase().includes(searchFaq.toLowerCase()) || faq.answer.toLowerCase().includes(searchFaq.toLowerCase());
    const matchesCategory = !selectedFaqCategory || faq.category?.toLowerCase().includes(selectedFaqCategory.toLowerCase());
    return matchesSearch && matchesCategory;
  });

  const clearFilters = () => {
    setSearch('');
    setStartDate(null);
    setEndDate(null);
    setSelectedCategory(null);
    setSelectedStatus(null);
    setSelectedPriority(null);
  };

  const handleNewTicket = () => navigate('/support/new');

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'open': return <Badge color="blue">Açık</Badge>;
      case 'inprogress': return <Badge color="yellow">İşlemde</Badge>;
      case 'resolved': return <Badge color="green">Çözüldü</Badge>;
      default: return <Badge color="gray">Kapatıldı</Badge>;
    }
  };

  const renderPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high': return <Badge color="red">Yüksek</Badge>;
      case 'medium': return <Badge color="orange">Orta</Badge>;
      default: return <Badge color="gray">Düşük</Badge>;
    }
  };

  const openDeleteModal = (id: number) => {
    setSupportToDelete(id);
    setDeleteModalOpen(true);
  };

  const confirmDeleteSupport = async () => {
    if (!supportToDelete) return;
    try {
      await supportService.deleteSupport(supportToDelete);
      setTickets(prev => prev.filter(t => t.id !== supportToDelete));
      notifications.show({
        title: "Başarılı",
        message: "Destek talebi silindi.",
        color: "green",
      });
    } catch (error) {
      notifications.show({
        title: "Hata",
        message: "Destek talebi silinirken bir hata oluştu.",
        color: "red",
      });
    } finally {
      setDeleteModalOpen(false);
      setSupportToDelete(null);
    }
  };

  const handleDeleteFaq = async (id: number) => {
    if (!window.confirm("Bu SSS kaydını silmek istediğinize emin misiniz?")) return;
  
    try {
      await supportService.deleteFaq(id);
      setFaqData((prev) => prev.filter((faq) => faq.id !== id));
      notifications.show({
        title: "Başarılı",
        message: "SSS kaydı silindi.",
        color: "green",
      });
    } catch (error) {
      console.error(error);
      notifications.show({
        title: "Hata",
        message: "SSS kaydı silinirken bir hata oluştu.",
        color: "red",
      });
    }
  };

  // Dokümantasyon kart click handler
  const handleDocumentationClick = (category: string) => {
    setSelectedDocCategory(category);
    const content = documentationContent[category];
    if (content) {
      notifications.show({
        title: content.title,
        message: `${content.title} dokümantasyonu açıldı.`,
        color: "blue",
      });
    }
  };

  // Video eğitim click handler
  const handleVideoTrainingClick = () => {
    notifications.show({
      title: "Video Eğitimler",
      message: "Video eğitim platformuna yönlendiriliyorsunuz...",
      color: "blue",
    });
  };

  // Tüm dokümanları görüntüle click handler
  const handleViewAllDocs = () => {
    notifications.show({
      title: "Tüm Dokümanlar",
      message: "Dokümantasyon arşivine yönlendiriliyorsunuz...",
      color: "blue",
    });
  };
  
  return (
    <Container size="xl" px="xs">
      <Group justify="space-between" mb="md">
        <Title order={2}>Destek Merkezi</Title>
        <Button 
          leftSection={<IconPlus size={16} />} 
          onClick={handleNewTicket}
        >
          Yeni Destek Talebi
        </Button>
      </Group>

      <Tabs value={activeTab} onChange={setActiveTab} mb="md">
        <Tabs.List>
          <Tabs.Tab 
            value="tickets" 
            leftSection={<IconHeadset size={16} />}
          >
            Destek Talepleri
          </Tabs.Tab>
          <Tabs.Tab 
            value="faq" 
            leftSection={<IconQuestionMark size={16} />}
          >
            Sık Sorulan Sorular
          </Tabs.Tab>
          <Tabs.Tab 
            value="contact" 
            leftSection={<IconPhone size={16} />}
          >
            İletişim
          </Tabs.Tab>
          <Tabs.Tab 
            value="documentation" 
            leftSection={<IconBook size={16} />}
          >
            Dokümantasyon
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>

      {activeTab === 'tickets' && (
        <>
          <Paper withBorder p="md" mb="lg">
            <Group justify="space-between">
              <TextInput
                placeholder="Destek talebi ara"
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                leftSection={<IconSearch size={16} />}
              />
              
              <SimpleGrid cols={{ base: 1, sm: 5 }} spacing="md">
                <DateInput
                  placeholder="Başlangıç"
                  value={startDate}
                  onChange={setStartDate}
                  clearable
                  leftSection={<IconCalendar size={16} />}
                />
                
                <DateInput
                  placeholder="Bitiş"
                  value={endDate}
                  onChange={setEndDate}
                  clearable
                  leftSection={<IconCalendar size={16} />}
                />
                
                <Select
                  placeholder="Kategori"
                  value={selectedCategory}
                  onChange={setSelectedCategory}
                  data={categories}
                  clearable
                  leftSection={<IconFilter size={16} />}
                />
                
                <Select
                  placeholder="Durum"
                  value={selectedStatus}
                  onChange={setSelectedStatus}
                  data={statuses}
                  clearable
                  leftSection={<IconFilter size={16} />}
                />
                
                <Select
                  placeholder="Öncelik"
                  value={selectedPriority}
                  onChange={setSelectedPriority}
                  data={priorities}
                  clearable
                  leftSection={<IconFilter size={16} />}
                />
              </SimpleGrid>
              
              <Button variant="outline" onClick={clearFilters}>
                Filtreleri Temizle
              </Button>
            </Group>
          </Paper>

          <Grid mb="lg">
            <Grid.Col span={{ base: 12, md: 3 }}>
              <Paper withBorder p="md">
                <Title order={5} mb="md">Durum Özeti</Title>
                <List spacing="sm">
                  <List.Item 
                    icon={
                      <ThemeIcon color="blue" size={24} radius="xl">
                        <IconExclamationCircle size={16} />
                      </ThemeIcon>
                    }
                  >
                    <Group justify="space-between">
                      <Text>Açık Talepler</Text>
                      <Text fw={700}>{tickets.filter(t => t.status === 'open').length}</Text>
                    </Group>
                  </List.Item>
                  <List.Item 
                    icon={
                      <ThemeIcon color="yellow" size={24} radius="xl">
                        <IconHourglassHigh size={16} />
                      </ThemeIcon>
                    }
                  >
                    <Group justify="space-between">
                      <Text>İşlemdeki Talepler</Text>
                      <Text fw={700}>{tickets.filter(t => t.status === 'inprogress').length}</Text>
                    </Group>
                  </List.Item>
                  <List.Item 
                    icon={
                      <ThemeIcon color="green" size={24} radius="xl">
                        <IconCheck size={16} />
                      </ThemeIcon>
                    }
                  >
                    <Group justify="space-between">
                      <Text>Çözülen Talepler</Text>
                      <Text fw={700}>{tickets.filter(t => t.status === 'resolved').length}</Text>
                    </Group>
                  </List.Item>
                  <List.Item 
                    icon={
                      <ThemeIcon color="gray" size={24} radius="xl">
                        <IconX size={16} />
                      </ThemeIcon>
                    }
                  >
                    <Group justify="space-between">
                      <Text>Kapatılan Talepler</Text>
                      <Text fw={700}>{tickets.filter(t => t.status === 'closed').length}</Text>
                    </Group>
                  </List.Item>
                </List>
              </Paper>
            </Grid.Col>
          <Grid.Col span={{ base: 12, md: 9 }}>
            <Paper withBorder>
              <ScrollArea>
                <Table striped highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Tarih</Table.Th>
                      <Table.Th>Konu</Table.Th>
                      <Table.Th>Kategori</Table.Th>
                      <Table.Th>Oluşturan</Table.Th>
                      <Table.Th>Atanan</Table.Th>
                      <Table.Th>Öncelik</Table.Th>
                      <Table.Th>Durum</Table.Th>
                      <Table.Th>Belgeler</Table.Th>
                      <Table.Th>İşlemler</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {filteredTickets.map((ticket) => (
                      <Table.Tr key={ticket.id}>
                        <Table.Td>
                          {ticket.created_at 
                            ? new Date(ticket.created_at).toLocaleString('tr-TR', { 
                                day: '2-digit', month: '2-digit', year: 'numeric', 
                                hour: '2-digit', minute: '2-digit' 
                              }) 
                            : '-'}
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" fw={500}>
                            {ticket.title || '-'}
                          </Text>
                          <Text size="xs" c="dimmed" lineClamp={1}>
                            {ticket.content || '-'}
                          </Text>
                        </Table.Td>
                        <Table.Td>{ticket.category || '-'}</Table.Td>
                        <Table.Td>{ticket.created_by || '-'}</Table.Td>
                        <Table.Td>{ticket.assigned_to || '-'}</Table.Td>
                        <Table.Td>{renderPriorityBadge(ticket.priority || 'low')}</Table.Td>
                        <Table.Td>{renderStatusBadge(ticket.status || 'open')}</Table.Td>
                        <Table.Td>
                          {documentCounts[ticket.id] > 0 ? (
                            <Tooltip label={`${documentCounts[ticket.id]} belge`}>
                              <Badge 
                                variant="light" 
                                color="blue" 
                                leftSection={<IconPaperclip size={12} />}
                              >
                                {documentCounts[ticket.id]}
                              </Badge>
                            </Tooltip>
                          ) : (
                            <Text size="xs" c="dimmed">-</Text>
                          )}
                        </Table.Td>
                        <Table.Td>
                          <Menu shadow="md" width={200} position="bottom-end">
                            <Menu.Target>
                              <ActionIcon variant="subtle">
                                <IconDotsVertical size={16} />
                              </ActionIcon>
                            </Menu.Target>
                            <Menu.Dropdown>
                              <Menu.Item 
                                leftSection={<IconMessage style={{ width: rem(14), height: rem(14) }} />}
                                onClick={() => navigate(`/support/${ticket.id}`)}
                              >
                                Detayları Görüntüle
                              </Menu.Item>
                              <Menu.Item 
                                leftSection={<IconEdit style={{ width: rem(14), height: rem(14) }} />}
                                onClick={() => navigate(`/support/edit/${ticket.id}`)}
                              >
                                Düzenle
                              </Menu.Item>
                              <Menu.Divider />
                              <Menu.Item 
                                color="red" 
                                leftSection={<IconTrash style={{ width: rem(14), height: rem(14) }} />}
                                onClick={() => openDeleteModal(ticket.id)}
                              >
                                Sil
                              </Menu.Item>
                            </Menu.Dropdown>
                          </Menu>
                        </Table.Td>
                      </Table.Tr>
                    ))}

                    {filteredTickets.length === 0 && (
                      <Table.Tr>
                        <Table.Td colSpan={9} align="center">
                          <Text py="md">Aramanızla eşleşen destek talebi bulunamadı</Text>
                        </Table.Td>
                      </Table.Tr>
                    )}
                  </Table.Tbody>
                </Table>
              </ScrollArea>
            </Paper>
          </Grid.Col>
          </Grid>
        </>
      )}

      {activeTab === 'faq' && (
        <>
          <Paper withBorder p="md" mb="lg">
            <Group>
              <TextInput
                placeholder="Soru veya cevap ara"
                value={searchFaq}
                onChange={(e) => setSearchFaq(e.currentTarget.value)}
                leftSection={<IconSearch size={16} />}
                style={{ flex: 1 }}
              />
              
              <Select
                placeholder="Kategori"
                value={selectedFaqCategory}
                onChange={setSelectedFaqCategory}
                data={categories}
                clearable
                leftSection={<IconFilter size={16} />}
                style={{ width: '200px' }}
              />
              
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchFaq('');
                  setSelectedFaqCategory(null);
                }}
              >
                Temizle
              </Button>
            </Group>
          </Paper>

          <Paper withBorder p="xl">
            <Title order={4} mb="lg">Sık Sorulan Sorular</Title>
            
            <Accordion>
              {filteredFaq.map((faq, index) => (
                <Accordion.Item key={index} value={`item-${index}`}>
                  <Accordion.Control>
                    <Group gap="xs">
                      <IconQuestionMark size={20} color="var(--mantine-color-blue-6)" />
                      <Text fw={500}>{faq.question}</Text>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Group gap="xs" mb="xs">
                      <Badge>{faq.category}</Badge>
                    </Group>
                    <Text>{faq.answer}</Text>
                  </Accordion.Panel>
                </Accordion.Item>
              ))}
              
              {filteredFaq.length === 0 && (
                <Text py="md" ta="center">Aramanızla eşleşen soru bulunamadı</Text>
              )}
            </Accordion>
          </Paper>
        </>
      )}

      {activeTab === 'contact' && (
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
          <Card withBorder p="xl" radius="md">
            <Card.Section bg="blue.6" p="md">
              <Group justify="center">
                <ThemeIcon size={48} radius="md" color="white" variant="outline">
                  <IconPhone size={24} />
                </ThemeIcon>
              </Group>
            </Card.Section>
            
            <Stack align="center" mt="lg" gap="xs">
              <Title order={3}>Telefon Desteği</Title>
              <Text c="dimmed" size="sm" ta="center">
                Acil durumlarda bize telefonla ulaşabilirsiniz.
              </Text>
              <Button variant="light" fullWidth leftSection={<IconPhone size={16} />}>
                0212 123 45 67
              </Button>
              <Text size="xs" c="dimmed">
                Çalışma saatleri: 09:00 - 18:00
              </Text>
            </Stack>
          </Card>

          <Card withBorder p="xl" radius="md">
            <Card.Section bg="green.6" p="md">
              <Group justify="center">
                <ThemeIcon size={48} radius="md" color="white" variant="outline">
                  <IconBrandWhatsapp size={24} />
                </ThemeIcon>
              </Group>
            </Card.Section>
            
            <Stack align="center" mt="lg" gap="xs">
              <Title order={3}>WhatsApp Desteği</Title>
              <Text c="dimmed" size="sm" ta="center">
                Hızlı yanıt için WhatsApp destek hattımız.
              </Text>
              <Button color="green" variant="light" fullWidth leftSection={<IconBrandWhatsapp size={16} />}>
                0555 123 45 67
              </Button>
              <Text size="xs" c="dimmed">
                7/24 destek
              </Text>
            </Stack>
          </Card>

          <Card withBorder p="xl" radius="md">
            <Card.Section bg="grape.6" p="md">
              <Group justify="center">
                <ThemeIcon size={48} radius="md" color="white" variant="outline">
                  <IconMail size={24} />
                </ThemeIcon>
              </Group>
            </Card.Section>
            
            <Stack align="center" mt="lg" gap="xs">
              <Title order={3}>E-posta Desteği</Title>
              <Text c="dimmed" size="sm" ta="center">
                Detaylı talepleriniz için e-posta gönderebilirsiniz.
              </Text>
              <Button color="grape" variant="light" fullWidth leftSection={<IconMail size={16} />}>
                destek@dentalsistem.com
              </Button>
              <Text size="xs" c="dimmed">
                24 saat içinde yanıt
              </Text>
            </Stack>
          </Card>
        </SimpleGrid>
      )}

      {activeTab === 'documentation' && (
        <Grid>
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Paper withBorder p="md">
              <Text fw={700} mb="md">Kategori Seçin</Text>
              <Stack gap="xs">
                {documentationCategories.map((category) => {
                  const IconComponent = category.icon;
                  return (
                    <Button 
                      key={category.value}
                      variant={selectedDocCategory === category.value ? "filled" : "subtle"}
                      fullWidth 
                      justify="start"
                      leftSection={<IconComponent size={16} />}
                      rightSection={<IconChevronRight size={16} />}
                      onClick={() => setSelectedDocCategory(category.value)}
                    >
                      {category.label}
                    </Button>
                  );
                })}
              </Stack>
            </Paper>
          </Grid.Col>
          
          <Grid.Col span={{ base: 12, md: 8 }}>
            <Paper withBorder p="md" mb="md">
              <Group justify="space-between" mb="md">
                <Title order={3}>
                  {selectedDocCategory && documentationContent[selectedDocCategory]?.title}
                </Title>
              </Group>
              
              {selectedDocCategory && documentationContent[selectedDocCategory] && (
                <>
                  <Text mb="lg" c="dimmed">
                    {documentationContent[selectedDocCategory].description}
                  </Text>
                  
                  <Stack gap="md">
                  {documentationContent[selectedDocCategory].sections.map((section, index) => (
                    <Paper
                      key={index}
                      withBorder
                      p="md"
                      radius="md"
                      shadow="sm"
                      style={{
                        background: index % 2 === 0 ? '#f4f4f4' : '#e0e0e0',
                        transition: 'transform 0.1s',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.01)')}
                      onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
                    >
                <Group align="center">  {/* burada align="center" */}
                    <ThemeIcon
                      size="lg"
                      color={index % 2 === 0 ? '#607d8b' : '#8d6e63'}
                      variant="light"
                    >
                      {section.icon}
                    </ThemeIcon>
                    <Text fw={500} fz="lg">{section.title}</Text>  {/* başlık yanına geldi */}
                  </Group>
                  <Text style={{ whiteSpace: 'pre-line', lineHeight: 1.3, marginTop: 4 }} c="dimmed">
                    {section.content.split('\n').map((line, i) => (
                      <div key={i}>
                        <span style={{ color: '#455a64', marginRight: 6 }}>✓</span> {line}
                      </div>
                    ))}
                  </Text>
                    </Paper>
                  ))}
                </Stack>
                </>
              )}
              
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" mt="xl">
                <Card 
                  withBorder 
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleDocumentationClick('getting-started')}
                >
                  <Group wrap="nowrap">
                    <ThemeIcon size="lg" color="blue" variant="light">
                      <IconFileText size={20} />
                    </ThemeIcon>
                    <div>
                      <Text fw={500}>Başlangıç Rehberi</Text>
                      <Text size="sm" c="dimmed">
                        Sistemi kullanmaya başlama adımları
                      </Text>
                    </div>
                    <IconExternalLink size={16} style={{ marginLeft: 'auto' }} />
                  </Group>
                </Card>
                
                <Card 
                  withBorder 
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleDocumentationClick('appointment-management')}
                >
                  <Group wrap="nowrap">
                    <ThemeIcon size="lg" color="violet" variant="light">
                      <IconCalendarStats size={20} />
                    </ThemeIcon>
                    <div>
                      <Text fw={500}>Randevu Yönetimi</Text>
                      <Text size="sm" c="dimmed">
                        Randevu oluşturma ve yönetme
                      </Text>
                    </div>
                    <IconExternalLink size={16} style={{ marginLeft: 'auto' }} />
                  </Group>
                </Card>
                
                <Card 
                  withBorder 
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleDocumentationClick('patient-management')}
                >
                  <Group wrap="nowrap">
                    <ThemeIcon size="lg" color="green" variant="light">
                      <IconUser size={20} />
                    </ThemeIcon>
                    <div>
                      <Text fw={500}>Hasta Kaydı</Text>
                      <Text size="sm" c="dimmed">
                        Hasta bilgilerinin yönetimi
                      </Text>
                    </div>
                    <IconExternalLink size={16} style={{ marginLeft: 'auto' }} />
                  </Group>
                </Card>
                
                <Card 
                  withBorder 
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleDocumentationClick('treatment-planning')}
                >
                  <Group wrap="nowrap">
                    <ThemeIcon size="lg" color="orange" variant="light">
                      <IconStethoscope size={20} />
                    </ThemeIcon>
                    <div>
                      <Text fw={500}>Tedavi Planlaması</Text>
                      <Text size="sm" c="dimmed">
                        Tedavi planları oluşturma rehberi
                      </Text>
                    </div>
                    <IconExternalLink size={16} style={{ marginLeft: 'auto' }} />
                  </Group>
                </Card>
                
                <Card 
                  withBorder 
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleDocumentationClick('billing')}
                >
                  <Group wrap="nowrap">
                    <ThemeIcon size="lg" color="red" variant="light">
                      <IconCreditCard size={20} />
                    </ThemeIcon>
                    <div>
                      <Text fw={500}>Faturalandırma</Text>
                      <Text size="sm" c="dimmed">
                        Fatura ve ödeme işlemleri
                      </Text>
                    </div>
                    <IconExternalLink size={16} style={{ marginLeft: 'auto' }} />
                  </Group>
                </Card>
                
                <Card 
                  withBorder 
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleDocumentationClick('reporting')}
                >
                  <Group wrap="nowrap">
                    <ThemeIcon size="lg" color="teal" variant="light">
                      <IconChartBar size={20} />
                    </ThemeIcon>
                    <div>
                      <Text fw={500}>Raporlama</Text>
                      <Text size="sm" c="dimmed">
                        Rapor oluşturma ve analiz
                      </Text>
                    </div>
                    <IconExternalLink size={16} style={{ marginLeft: 'auto' }} />
                  </Group>
                </Card>
              </SimpleGrid>
              
              <Button 
                variant="light" 
                leftSection={<IconBook size={16} />} 
                mt="lg" 
                fullWidth
                onClick={handleViewAllDocs}
              >
                Tüm Dokümanları Görüntüle
              </Button>
            </Paper>
            
            <Paper withBorder p="md">
              <Group mb="md">
                <ThemeIcon size="lg" radius="xl" color="blue">
                  <IconInfoCircle size={24} />
                </ThemeIcon>
                <Title order={4}>Video Eğitimler</Title>
              </Group>
              
              <Text mb="lg">
                Sistemimizi daha etkin kullanmak için video eğitimlerimize göz atın.
              </Text>
              
              <Button 
                variant="outline" 
                leftSection={<IconExternalLink size={16} />} 
                fullWidth
                onClick={handleVideoTrainingClick}
              >
                Video Eğitim Platformuna Git
              </Button>
            </Paper>
          </Grid.Col>
        </Grid>
      )}
  
      {/* Silme Modal */}
      <Modal
        opened={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Destek Talebi Silme"
        centered
      >
        <Text>Bu destek talebini silmek istediğinize emin misiniz?</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>İptal</Button>
          <Button color="red" onClick={confirmDeleteSupport}>Sil</Button>
        </Group>
      </Modal>
    </Container>
  );
};

export default SupportList;