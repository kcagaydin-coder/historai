import React, { useMemo, useState } from 'react';
import { 
  Paper, 
  Stack, 
  Text, 
  Group, 
  Badge, 
  Loader, 
  Title, 
  Button, 
  ThemeIcon, 
  Box,
  Tabs, 
  Divider, 
  ActionIcon, 
  Tooltip, 
} from '@mantine/core';
import { 
  IconMessageCircle, IconCalendar, IconVaccine, IconCurrencyLira,
  IconPrescription, IconFlask, IconNotes, IconClock, IconLayoutGrid,
  IconPencilPlus, IconAlertTriangle, IconUser, IconTag 
} from '@tabler/icons-react';


// ARABİRİMLER (INTERFACES)
interface NoteActivityItem {
  id: string;
  type: 'note' | 'appointment' | 'treatment' | 'payment' | 'prescription' | 'laboratory';
  date: Date;
  title: string;
  content: string;
  relatedInfo?: string; 
  creator?: string;
  metadata?: any; // Özel detaylar için metadata alanı eklendi
}

interface PatientNotesTimelineProps {
  notes?: any[];
  appointments?: any[];
  treatments?: any[];
  finances?: any[];
  prescriptions?: any[];
  laboratoryRequests?: any[];
  loading?: boolean;
  onAddNote?: () => void;
  patientImportantNote?: string;
}

type GroupedNotes = Record<NoteActivityItem['type'], NoteActivityItem[]>;


// Not tipine göre meta verileri döndürür
const getNoteMetadata = (type: NoteActivityItem['type']) => {
    switch (type) {
      case 'note': return { label: 'Not', icon: IconMessageCircle, color: 'blue' };
      case 'appointment': return { label: 'Randevu', icon: IconCalendar, color: 'teal' };
      case 'treatment': return { label: 'Tedavi', icon: IconVaccine, color: 'green' };
      case 'payment': return { label: 'Ödeme', icon: IconCurrencyLira, color: 'orange' };
      case 'prescription': return { label: 'Reçete', icon: IconPrescription, color: 'cyan' };
      case 'laboratory': return { label: 'Laboratuvar', icon: IconFlask, color: 'indigo' };
      default: return { label: 'Diğer', icon: IconNotes, color: 'gray' };
    }
};

// **SİMÜLASYON VERİ AKIŞI GÜNCELLEMESİ:**
// Gerçek uygulamada not içeriği ve meta verileri ayrı gelmelidir. 
// Simülasyon için `relatedInfo`'yu sadece ana özet tutacak şekilde bıraktım.
// ÖRNEK: finance notu için relatedInfo: "1000 ₺" ve metadata: { treatmentType: "Diş Taşı Temizliği", invoiceId: 1, cost: 3.60 } şeklinde düşünülmeli.

// BİLEŞEN
const PatientNotesTimeline: React.FC<PatientNotesTimelineProps> = (props) => {
  const {
    notes = [], appointments = [], treatments = [], finances = [], 
    prescriptions = [], laboratoryRequests = [], loading = false, 
    onAddNote, patientImportantNote
  } = props;
  
  const [viewMode, setViewMode] = useState<'timeline' | 'tabs'>('timeline');

  // Tüm notları birleştirme ve sıralama (Ters Kronolojik) - (AYNI KALIR)
  const allNotes: NoteActivityItem[] = useMemo(() => {
    const noteItems: NoteActivityItem[] = [];
    
    // Veri Enjeksiyonu
    notes.forEach((note: any) => noteItems.push({ id: `note-${note.id}`, type: 'note', date: new Date(note.created_at), title: 'Hasta Notu', content: note.note, creator: note.creator_name }));
    appointments.forEach((apt: any) => apt.notes?.trim() && noteItems.push({ id: `appointment-note-${apt.id}`, type: 'appointment', date: new Date( apt.created_at), title: 'Randevu Notu', content: apt.notes, relatedInfo: apt.doctor_name }));
    
    // Tedavi Notu (Ekstra Detaylar İçin metadata ekledim)
    treatments.forEach((treatment: any) => treatment.notes?.trim() && noteItems.push({ 
        id: `treatment-note-${treatment.id}`, 
        type: 'treatment', 
        date: new Date(treatment.start_date || treatment.created_at), 
        title: 'Tedavi Notu', 
        content: treatment.notes, 
        relatedInfo: treatment.treatment_type?.name, // Ana Özet
        metadata: { 
            tooth: treatment.tooth, // Örn: Diş: 12
        }
    }));
    
    // Finans Notu (Ekstra Detaylar İçin metadata ekledim)
    finances.forEach((finance: any) => finance.notes?.trim() && noteItems.push({ 
        id: `payment-note-${finance.id}`, 
        type: 'payment', 
        date: new Date(finance.transaction_date || finance.created_at), 
        title: 'Ödeme Notu', 
        content: finance.notes, // Asıl manuel not
        relatedInfo: `${finance.amount} ₺`, // Ana Özet
        metadata: {
            invoiceId: finance.invoice_id,
            treatmentType: finance.treatment_type,
            materialCost: finance.material_cost ? `${finance.material_cost} ₺` : undefined
        }
    }));

    prescriptions.forEach((prescription: any) => prescription.notes?.trim() && noteItems.push({ id: `prescription-note-${prescription.id}`, type: 'prescription', date: new Date(prescription.created_at || prescription.date), title: 'Reçete Notu', content: prescription.notes, relatedInfo: prescription.doctor_name }));
    laboratoryRequests.forEach((lab: any) => {
        if (lab.notes?.trim()) noteItems.push({ id: `lab-note-${lab.id}`, type: 'laboratory', date: new Date(lab.request_date || lab.created_at), title: 'Laboratuvar Notu', content: lab.notes, relatedInfo: lab.test_name });
        if (lab.result_notes?.trim()) noteItems.push({ id: `lab-result-note-${lab.id}`, type: 'laboratory', date: new Date(lab.result_date || lab.created_at), title: 'Laboratuvar Sonuç Notu', content: lab.result_notes, relatedInfo: lab.test_name });
    });
    
    return noteItems.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [notes, appointments, treatments, finances, prescriptions, laboratoryRequests]);


  // Kategori bazlı gruplama (AYNI KALIR)
  const groupedNotes: GroupedNotes = useMemo(() => {
    return allNotes.reduce((acc, note) => {
      const type = note.type;
      if (!acc[type]) {
        acc[type] = [];
      }
      acc[type].push(note); 
      return acc;
    }, {} as GroupedNotes);
  }, [allNotes]);
  
  
  // *** BURASI YENİDEN YAPILANDIRILDI ***
  const renderNoteItem = (noteItem: NoteActivityItem, isTimeline: boolean = false): React.ReactElement => {
    const { color, label, icon: Icon } = getNoteMetadata(noteItem.type);
  
    const pad = (n: number) => n.toString().padStart(2, '0');
  
    // 🔹 Eğer Hasta Notu ise lokal zamanı, diğerlerinde UTC zamanı kullan
    const isLocalTime = noteItem.type === 'note' || 'appointment';
  
    const datePart = isLocalTime
      ? `${pad(noteItem.date.getDate())}.${pad(noteItem.date.getMonth() + 1)}.${noteItem.date.getFullYear()}`
      : `${pad(noteItem.date.getUTCDate())}.${pad(noteItem.date.getUTCMonth() + 1)}.${noteItem.date.getUTCFullYear()}`;
  
    const timePart = isLocalTime
      ? `${pad(noteItem.date.getHours())}:${pad(noteItem.date.getMinutes())}`
      : `${pad(noteItem.date.getUTCHours())}:${pad(noteItem.date.getUTCMinutes())}`;

    
    
    // Not Tipine Özgü Meta Veri Grubu (Her iki görünümde de kullanılacak)
    const renderMetadataDetails = () => {
        const metadataItems: { label: string, value: string | number | undefined, icon?: React.ReactNode }[] = [];
        
        if (noteItem.type === 'payment' && noteItem.metadata) {
            if (noteItem.metadata.treatmentType) metadataItems.push({ label: 'Tedavi Tipi', value: noteItem.metadata.treatmentType, icon: <IconVaccine size={14} /> });
            if (noteItem.metadata.materialCost) metadataItems.push({ label: 'Malzeme Maliyeti', value: noteItem.metadata.materialCost, icon: <IconCurrencyLira size={14} /> });
        }
        
        if (noteItem.type === 'treatment' && noteItem.metadata?.tooth) {
             metadataItems.push({ label: 'İşlem Dişi', value: `Diş: ${noteItem.metadata.tooth}`, icon: <IconTag size={14} /> });
        }
        
        if (metadataItems.length === 0) return null;
        
        // Metadata'yı okunabilir satırlar halinde render et
        return (
            <Stack gap={5} p="xs" bg="gray.0" mt="xs">
                {metadataItems.map((item, index) => item.value ? (
                    <Group key={index} gap="xs" wrap="nowrap">
                        <ThemeIcon variant="light" size="xs" color="gray">{item.icon}</ThemeIcon>
                        <Text size="xs" fw={500} c="gray.7">{item.label}:</Text>
                        <Text size="xs" fw={600} c="dark">{item.value}</Text>
                    </Group>
                ) : null)}
            </Stack>
        );
    };

    const NoteCardContent = (
        <Stack gap={5}>
            {/* 1. Başlık, Tip ve Tarih/Saat */}
            <Group justify="space-between" wrap="nowrap" align="flex-start">
                <Group gap="xs" wrap="nowrap">
                    <Text fw={600} size="sm">{noteItem.title}</Text>
                    <Badge color={color} size="xs" variant="filled">{label}</Badge>
                </Group>
                <Stack gap={0} align="flex-end">
                    <Text size="xs" fw={500} c="dimmed">{datePart}</Text>
                    <Text size="xs" c="dimmed">{timePart}</Text>
                </Stack>
            </Group>
            
            {/* 2. Ana Özet (relatedInfo) */}
            {noteItem.relatedInfo && (
              <Text size="sm" c="indigo" fw={600} style={{ borderBottom: '1px dotted var(--mantine-color-indigo-1)' }}>
                {label === 'Ödeme' ? 'Tutar:' : 'İlişkili Bilgi:'} {noteItem.relatedInfo}
              </Text>
            )}
            
            {/* 3. Notun Asıl İçeriği (Content) */}
            {noteItem.content && (
                <Box pt={5}>
                    <Text size="sm" c="dark" style={{ whiteSpace: 'pre-wrap' }}>
                        {noteItem.content}
                    </Text>
                </Box>
            )}

            {/* 4. Metadata Detayları (Ayrılmış kısım) */}
            {renderMetadataDetails()}
            
            {/* 5. Oluşturan Bilgisi */}
            {noteItem.creator && (
                <Group gap={5} pt={5}>
                    <IconUser size={14} color="var(--mantine-color-gray-5)" />
                    <Text size="xs" c="gray.6">
                        Oluşturan: **{noteItem.creator}**
                    </Text>
                </Group>
            )}
       </Stack>
    );

    // ZAMAN AKIŞI KART GÖRÜNÜMÜ
    if (isTimeline) {
      return (
        <Paper 
          key={noteItem.id} 
          withBorder 
          p="md"
          radius="md" 
          shadow="xs" 
          style={{
            borderLeft: `5px solid var(--mantine-color-${color}-6)`,
            position: 'relative',
            marginLeft: '20px'
          }}
        >
          {NoteCardContent}
        </Paper>
      );
    } 
    
    // SEKME/LİSTE GÖRÜNÜMÜ
    return (
        <Box key={noteItem.id} p="sm" style={{ border: '1px solid var(--mantine-color-gray-1)', borderRadius: 'var(--mantine-radius-md)' }}>
            {NoteCardContent}
            {/* Son öğe hariç Divider ekle */}
            <Divider mt="md" mb="md" variant="dotted" /> 
        </Box>
    );
  }

  // Yüklenme Durumu (AYNI KALIR)
  if (loading) {
     return (
        <Paper withBorder p="xl" style={{ textAlign: 'center' }} radius="md">
            <Loader />
            <Text mt="md">Notlar yükleniyor...</Text>
        </Paper>
    );
  }

  // Ana Bileşen Gövdesi (AYNI KALIR)
  return (
    <Stack gap="xl">
      <Group justify="space-between" align="center">
        <Group>
          <Title order={3}>Hasta Kayıtları</Title>
          {allNotes.length > 0 && (
             <Group gap={3}> {/* Tooltip'li ActionIcon'lar */}
                <Tooltip label="Zaman Akışı Görünümü" position="bottom" withArrow>
                    <ActionIcon
                        size="lg"
                        variant={viewMode === 'timeline' ? 'light' : 'subtle'}
                        color={viewMode === 'timeline' ? 'indigo' : 'gray'}
                        onClick={() => setViewMode('timeline')}
                        aria-label="Zaman Akışı Görünümü"
                    >
                        <IconClock size={20} />
                    </ActionIcon>
                </Tooltip>
                <Tooltip label="Kategori Bazlı Görünüm" position="bottom" withArrow>
                    <ActionIcon
                        size="lg"
                        variant={viewMode === 'tabs' ? 'light' : 'subtle'}
                        color={viewMode === 'tabs' ? 'indigo' : 'gray'}
                        onClick={() => setViewMode('tabs')}
                        aria-label="Kategori Bazlı Sekme Görünümü"
                    >
                        <IconLayoutGrid size={20} />
                    </ActionIcon>
                </Tooltip>
             </Group>
          )}
        </Group>
        {onAddNote && (
          <Button 
            onClick={onAddNote}
            leftSection={<IconPencilPlus size={18} />}
            variant="filled"
            color="indigo"
          >
            Yeni Not Ekle
          </Button>
        )}
      </Group>

      {/* ÖNEMLİ NOT ALANI (AYNI KALIR) */}
      {patientImportantNote && (
        <Paper withBorder p="md" radius="md" bg="red.0" style={{ borderLeft: '5px solid var(--mantine-color-red-6)' }}>
          <Group mb="xs">
            <IconAlertTriangle size={20} color="red" />
            <Text fw={700} c="red.7">HASTAYA ÖZEL ÖNEMLİ NOT</Text>
          </Group>
          <Text size="sm">{patientImportantNote}</Text>
        </Paper>
      )}

      {/* BOŞ DURUM (AYNI KALIR) */}
      {allNotes.length === 0 ? (
        <Paper withBorder p="xl" radius="md" style={{ textAlign: 'center' }}>
          <IconNotes size={48} color="var(--mantine-color-gray-4)" style={{ marginBottom: 16 }} />
          <Text size="lg" mb="md" fw={500}>Henüz kayıtlı bir aktivite veya not bulunmuyor</Text>
          <Text c="dimmed" mb="md">Bu hasta için ilk kaydı veya notu ekleyerek geçmişi oluşturun</Text>
          {onAddNote && (
            <Button 
              onClick={onAddNote}
              leftSection={<IconPencilPlus size={16} />}
              variant="light"
            >
              İlk Notu Ekle
            </Button>
          )}
        </Paper>
      ) : viewMode === 'timeline' ? (
        /* 1. ZAMAN AKIŞI GÖRÜNÜMÜ */
        <Box 
            style={{ 
                borderLeft: '2px solid var(--mantine-color-gray-2)', 
                paddingLeft: 20,
                position: 'relative'
            }}
        >
            <Stack gap="xl">
                {allNotes.map((noteItem) => (
                    <Box key={noteItem.id} style={{ position: 'relative' }}>
                        {/* Zaman Akışı Noktası */}
                        <ThemeIcon 
                            size={12} 
                            radius="xl" 
                            color={getNoteMetadata(noteItem.type).color}
                            style={{ 
                                position: 'absolute', 
                                left: -27, 
                                top: 18, 
                                zIndex: 1, 
                                border: '3px solid var(--mantine-color-white)' 
                            }}
                        />
                        {renderNoteItem(noteItem, true)} 
                    </Box>
                ))}
            </Stack>
        </Box>
      ) : (
        /* 2. KATEGORİ BAZLI SEKME GÖRÜNÜMÜ */
        <Paper withBorder p="md" radius="md" shadow="sm">
            <Tabs 
                defaultValue={Object.keys(groupedNotes)[0] || 'note'} 
                color="indigo"
                keepMounted={false} 
            >
                <Tabs.List>
                    {/* Tüm Notlar Sekmesi */}
                    <Tabs.Tab value="all" leftSection={<IconNotes size={16} />}>
                        Tümü ({allNotes.length})
                    </Tabs.Tab>

                    {Object.keys(groupedNotes).map((type) => {
                        const notesForType = groupedNotes[type as NoteActivityItem['type']];
                        const { label, icon: Icon, color } = getNoteMetadata(type as NoteActivityItem['type']);

                        return (
                            <Tabs.Tab 
                                key={type} 
                                value={type} 
                                leftSection={<Icon size={16} color={`var(--mantine-color-${color}-6)`} />}
                            >
                                {label} ({notesForType.length})
                            </Tabs.Tab>
                        );
                    })}
                </Tabs.List>
                
                {/* Tüm Notlar İçeriği */}
                <Tabs.Panel value="all" pt="md">
                    <Stack gap="0">
                         {allNotes.map((note) => renderNoteItem(note, false))}
                    </Stack>
                </Tabs.Panel>


                {/* Her Kategori İçin İçerik */}
                {Object.keys(groupedNotes).map((type) => {
                    const notesForType = groupedNotes[type as NoteActivityItem['type']];
                    
                    return (
                        <Tabs.Panel key={`panel-${type}`} value={type} pt="md">
                            {notesForType.length === 0 ? (
                                <Text c="dimmed">Bu kategoride kayıt bulunmamaktadır.</Text>
                            ) : (
                                <Stack gap="0">
                                    {notesForType.map((note) => renderNoteItem(note, false))} 
                                </Stack>
                            )}
                        </Tabs.Panel>
                    );
                })}
            </Tabs>
        </Paper>
      )}
    </Stack>
  );
};

export default PatientNotesTimeline;