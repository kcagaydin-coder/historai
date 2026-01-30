import React from 'react';
import {
  Container,
  Title,
  Paper,
  Text,
  Timeline,
  Button,
  Group,
  Card,
  Progress,
  Badge,
  ThemeIcon,
  Accordion,
  List,
  SimpleGrid,
  Stack,
} from '@mantine/core';
import {
  IconCircleCheck,
  IconCircleDashed,
  IconHeartPlus,
} from '@tabler/icons-react';

const DevelopmentRoadmap = () => {
  // İlerleme takibi
  const progress = {
    total: 15,  // Toplam modül sayısı
    completed: 11,  // Tamamlanan modül sayısı
    percentage: 73  // Tamamlanma yüzdesi (completed/total * 100)
  };
  
  // Tamamlanmış modüller
  const completedModules = [
    {
      title: "Giriş ve Kayıt",
      description: "Kullanıcı hesapları ve kimlik doğrulama sistemi.",
      status: "completed",
      features: [
        "Kullanıcı kaydı ve girişi",
        "Şifre sıfırlama",
        "Oturum yönetimi",
        "Rol tabanlı yetkilendirme"
      ]
    },
    {
      title: "Hasta Yönetimi",
      description: "Hasta bilgilerinin kaydedilmesi ve yönetilmesi.",
      status: "completed",
      features: [
        "Hasta kayıtları oluşturma",
        "Sağlık ve tıbbi geçmiş takibi",
        "Dosya ve doküman yönetimi",
        "Hasta arama ve filtreleme"
      ]
    },
    {
      title: "Randevu Sistemi",
      description: "Randevu oluşturma ve takip etme.",
      status: "completed",
      features: [
        "Randevu oluşturma",
        "Randevu takvimi görünümü",
        "Doktor bazlı randevu filtreleme",
        "Randevu hatırlatıcıları"
      ]
    },
    {
      title: "Dashboard",
      description: "Ana kontrol paneli ve özet bilgiler.",
      status: "completed",
      features: [
        "Günlük randevu özeti",
        "Hasta istatistikleri",
        "Yaklaşan randevular",
        "Klinik performans metrikleri"
      ]
    },
    {
      title: "Profil ve Ayarlar",
      description: "Kullanıcı profili ve sistem ayarları yönetimi.",
      status: "completed",
      features: [
        "Profil bilgilerini düzenleme",
        "Şifre değiştirme",
        "Tema ve arayüz ayarları",
        "Bildirim tercihleri"
      ]
    },
    {
      title: "Tedavi Yönetimi",
      description: "Tedavi planları ve takibi.",
      status: "completed",
      features: [
        "Tedavi planı oluşturma",
        "Tedavi ilerlemesi takibi",
        "Tedavi geçmişi görüntüleme",
        "Tedavi maliyeti hesaplama"
      ]
    },
    {
      title: "SMS ve Email Sistemi",
      description: "Otomatik bildirimler ve hatırlatıcılar.",
      status: "completed",
      features: [
        "SMS gönderimi yapılandırması",
        "Email yapılandırması",
        "Otomatik randevu hatırlatıcıları",
        "Toplu bildirim gönderimi",
        "Şablon oluşturma ve düzenleme"
      ]
    },
    {
      title: "Görüşme/Konsültasyon",
      description: "Hasta konsültasyonlarının yönetimi.",
      status: "completed",
      features: [
        "Konsültasyon kaydı oluşturma",
        "Konsültasyon notları tutma",
        "Hasta geçmişi görüntüleme",
        "Konsültasyon listesi ve filtreleme"
      ]
    },
    {
      title: "Stok Yönetimi",
      description: "Klinik envanter ve stok takibi.",
      status: "completed",
      features: [
        "Ürün ve malzeme takibi",
        "Stok seviyeleri izleme",
        "Düşük stok uyarıları",
        "Tedarikçi bilgileri yönetimi",
        "Son kullanma tarihi takibi"
      ]
    },
    {
      title: "Finans",
      description: "Mali işlemler ve faturalandırma.",
      status: "completed",
      features: [
        "Fatura oluşturma",
        "Ödeme takibi",
        "Finansal raporlar",
        "Gelir-gider analizi",
        "Sigorta işlemleri"
      ]
    },
    {
      title: "Destek",
      description: "Kullanıcı desteği ve yardım kaynakları.",
      status: "completed",
      features: [
        "Destek talepleri oluşturma",
        "Sorun takibi",
        "Bilgi tabanı ve SSS",
        "Yardım dokümanları",
        "Video eğitimler"
      ]
    },
    {
      title: "3D Diş Tasarımı / Modelleme",
      description: "Dişlerin 3D tasarım ve modelleme sistemi geliştirme.",
      status: "completed",
      features: [
        "3D modelleme aracı entegrasyonu",
        "Hasta bazlı model tasarımı",
        "Dijital prototip oluşturma"
      ]
    },
    {
      title: "Yapay Zeka Entegrasyonu",
      description: "AI destekli klinik ve hasta yönetimi sistemi.",
      status: "completed",
      features: [
        "Randevu ve tedavi önerileri AI ile desteklenecek",
        "Hasta verisi analizi",
        "Otomatik rapor oluşturma"
      ]
    },
  ];
  
  // Yapılacak modüller
  const pendingModules = [
    {
      title: "E-Nabız Entegrasyonu",
      description: "E-Nabız sistemi ile veri alışverişi.",
      status: "in-progress",
      features: [
        "Hasta kayıtlarının senkronizasyonu",
        "Tıbbi geçmiş verilerinin entegrasyonu",
        "Raporların paylaşımı"
      ]
    },
    {
      title: "Ek Özellik Geliştirmeleri",
      description: "Sisteme eklenmesi planlanan yeni modüller ve özellikler.",
      status: "in-progress",
      features: [
        "Yeni klinik yönetim modülleri",
        "Gelişmiş raporlama araçları",
        "Kullanıcı geri bildirimleri doğrultusunda iyileştirmeler"
      ]
    }
  ];
  
  return (
    <Container size="lg">
      <Title order={2} mb="lg">Geliştirme Yol Haritası</Title>
      
      <SimpleGrid cols={{ base: 1, md: 3 }} mb="xl">
        <Card withBorder p="md" radius="md">
          <Group justify="space-between" mb="xs">
            <Text fw={500}>Toplam İlerleme</Text>
            <Badge variant="light" color="dental">{progress.percentage}%</Badge>
          </Group>
          <Progress value={progress.percentage} color="dental" size="lg" radius="xs" />
          <Text c="dimmed" size="sm" mt="md">
            Tüm modüllerin geliştirilme durumu
          </Text>
        </Card>
        
        <Card withBorder p="md" radius="md">
          <Text fw={500} mb="xs">Tamamlanan Modüller</Text>
          <Text size="2rem" fw={700} c="dental">{progress.completed}</Text>
          <Text c="dimmed" size="sm">
            Toplam {progress.total} modülden
          </Text>
        </Card>
        
        <Card withBorder p="md" radius="md">
        <Text fw={500} mb="xs">Sonraki Hedefler</Text>
        <List spacing="xs" size="sm" mb="xs">
          <List.Item>Yapay Zeka Entegrasyonu</List.Item>
          <List.Item>E-Nabız Entegrasyonu</List.Item>
          <List.Item>Ek Özellik Geliştirmeleri</List.Item>
        </List>
          <Button size="xs" mt="sm">Önerilerinizi Gönderin</Button>
        </Card>
      </SimpleGrid>
      
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl">
        <Paper withBorder p="lg" radius="md">
          <Title order={3} mb="md">Geliştirme Takvimi</Title>
          
          <Timeline bulletSize={24} lineWidth={2}>
            {completedModules.map((module, index) => (
              <Timeline.Item 
                key={index} 
                bullet={<ThemeIcon color="green" size={20} radius="xl"><IconCircleCheck size={16} /></ThemeIcon>} 
                title={module.title}
              >
                <Text size="sm" c="dimmed">{module.description}</Text>
              </Timeline.Item>
            ))}
            
            {pendingModules.map((module, index) => (
              <Timeline.Item 
                key={index} 
                bullet={<ThemeIcon color="gray" size={20} radius="xl"><IconCircleDashed size={16} /></ThemeIcon>} 
                title={module.title}
              >
                <Text size="sm" c="dimmed">{module.description}</Text>
              </Timeline.Item>
            ))}
          </Timeline>
        </Paper>
        
        <Paper withBorder p="lg" radius="md">
          <Title order={3} mb="md">Özellik Listesi</Title>
          
          <Accordion>
            {pendingModules.map((module, index) => (
              <Accordion.Item key={index} value={module.title}>
                <Accordion.Control 
                  icon={
                    <ThemeIcon color="blue" variant="light" size={30} radius="xl">
                      <IconHeartPlus size={18} />
                    </ThemeIcon>
                  }
                >
                  <Group gap="xs">
                    {module.title}
                    <Badge color="grape" variant="light">{module.status === 'planning' ? 'Planlama' : 'Geliştirme'}</Badge>
                  </Group>
                </Accordion.Control>
                <Accordion.Panel>
                  <Text mb="sm">{module.description}</Text>
                  <Text fw={500} size="sm" mb="xs">Planlanan Özellikler:</Text>
                  <List size="sm" withPadding>
                    {module.features.map((feature, fIndex) => (
                      <List.Item 
                        key={fIndex}
                        icon={
                          <ThemeIcon color="dental" size={18} radius="xl">
                            <IconCircleCheck size={12} />
                          </ThemeIcon>
                        }
                      >
                        {feature}
                      </List.Item>
                    ))}
                  </List>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion>
        </Paper>
      </SimpleGrid>
      
      <Paper withBorder p="lg" radius="md" mt="xl">
        <Title order={3} mb="md">Geliştirme Notları</Title>
        
        <Stack gap="md">
          <Text>
            Diş kliniği yönetim sistemimiz aktif geliştirme aşamasındadır. Sistemin temel modülleri (Hasta Yönetimi, Randevu Sistemi) tamamlanmış durumda olup, diğer modüller öncelik sırasına göre geliştirilecektir.
          </Text>
          <Text>
            Her yeni modül, kullanıcı geri bildirimleri doğrultusunda şekillendirilmektedir. Modüllerin gelişim süreci boyunca yeni özellikler eklenebilir veya mevcut özellikler değiştirilebilir.
          </Text>
          <Text>
            Geribildirimleriniz doğrultusunda geliştirme öncelikleri değişebilir. Lütfen önerilerinizi iletişim sayfasından bizimle paylaşın.
          </Text>
        </Stack>
      </Paper>

      {/* Detaylı Modüller */}
      <Paper withBorder p="lg" mt="xl">
        <Title order={3} mb="lg">Modül Detayları</Title>
        
        <Accordion>
          {[...completedModules, ...pendingModules].map((module, index) => (
            <Accordion.Item key={index} value={module.title}>
              <Accordion.Control 
                icon={
                  <ThemeIcon 
                    color={module.status === 'completed' ? 'green' : 'blue'} 
                    variant="light" 
                    size={30} 
                    radius="xl"
                  >
                    {module.status === 'completed' 
                      ? <IconCircleCheck size={18} /> 
                      : <IconCircleDashed size={18} />
                    }
                  </ThemeIcon>
                }
              >
                <Group gap="xs">
                  {module.title}
                  <Badge 
                    color={module.status === 'completed' ? 'green' : 'grape'} 
                    variant="light"
                  >
                    {module.status === 'completed' ? 'Tamamlandı' : 'Planlama'}
                  </Badge>
                </Group>
              </Accordion.Control>
              <Accordion.Panel>
                <Text mb="sm">{module.description}</Text>
                <Text fw={500} size="sm" mb="xs">Özellikler:</Text>
                <List spacing="xs" size="sm" center withPadding>
                  {module.features.map((feature, fIndex) => (
                    <List.Item key={fIndex}>{feature}</List.Item>
                  ))}
                </List>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      </Paper>
    </Container>
  );
};

export default DevelopmentRoadmap; 