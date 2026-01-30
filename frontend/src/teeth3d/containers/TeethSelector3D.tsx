import React, { useEffect, useState } from 'react';
import { Modal, Box, Loader, Center, Text, Group } from '@mantine/core';
import MainComponent from './main';

interface TeethSelector3DProps {
  opened: boolean;
  onClose: () => void;
  onSelectTooth: (
    teethArray: string[],
    treatmentKey: string,
    jawSelection: string
  ) => void;
  selectedTooth?: string;
  initialTreatmentKey?: string;
}

const TeethSelector3D: React.FC<TeethSelector3DProps> = ({
  opened,
  onClose,
  onSelectTooth,
  selectedTooth,
  initialTreatmentKey = 'base',
}) => {
  const [isReady, setIsReady] = useState(false);
  const [selectedInfo, setSelectedInfo] = useState<{ 
    teeth: string[]; 
    treatment: string;
    jawType: string;
  } | null>(null);

  useEffect(() => {
    if (opened) {
      setIsReady(false);
      setSelectedInfo(null);
      const timer = setTimeout(() => {
        setIsReady(true);
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setIsReady(false);
      setSelectedInfo(null);
    }
  }, [opened]);

  // 3D modelden gelen callback'i işle - ARRAY formatı
  const handleToothSelection = (
    teethArray: string[], 
    treatmentKey: string, 
    jawSelection: string
  ) => {
    console.log('🦷 3D Model Seçimi:', { teethArray, treatmentKey, jawSelection });
    
    // Tedavi anahtarını temizle ve normalize et
    let cleanTreatmentKey = treatmentKey.trim();
    
    // Eğer "Bracer Base" gibi boşluklu geliyorsa, camelCase'e çevir
    if (cleanTreatmentKey.includes(' ')) {
      cleanTreatmentKey = cleanTreatmentKey
        .split(' ')
        .map((word, index) => 
          index === 0 
            ? word.toLowerCase() 
            : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )
        .join('');
    }
    
    console.log('✅ Temizlenmiş veriler:', { 
      teethArray, 
      cleanTreatmentKey,
      jawSelection 
    });
    
    // Gösterim için state'i güncelle
    setSelectedInfo({ 
      teeth: teethArray, 
      treatment: cleanTreatmentKey,
      jawType: jawSelection
    });
    
    // ✨ TÜM dişleri tek seferde parent component'e gönder
    onSelectTooth(teethArray, cleanTreatmentKey, jawSelection);
    
    // Kısa bir gecikme sonrası modalı kapat
    setTimeout(() => {
      onClose();
    }, 300);
  };

  // Seçim bilgisini göster
  const renderSelectionInfo = () => {
    if (!selectedInfo) return null;

    const { teeth, treatment, jawType } = selectedInfo;
    
    let displayText = '';
    if (jawType === 'single') {
      displayText = `Diş #${teeth[0]}`;
    } else if (jawType === 'upper') {
      displayText = `Üst Çene (${teeth.length} diş)`;
    } else if (jawType === 'lower') {
      displayText = `Alt Çene (${teeth.length} diş)`;
    } else if (jawType === 'all') {
      displayText = `Tüm Dişler (${teeth.length} diş)`;
    }

    return (
      <Box
        style={{
          position: 'absolute',
          top: 20,
          right: 20,
          background: 'rgba(34, 139, 230, 0.95)',
          padding: '12px 20px',
          borderRadius: '8px',
          zIndex: 1000,
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
        }}
      >
        <Group gap="xs">
          <Text c="white" size="sm" fw={600}>
            {displayText}
          </Text>
          <Text c="white" size="sm">
            •
          </Text>
          <Text c="white" size="sm">
            {treatment}
          </Text>
        </Group>
        
        {/* Diş numaralarını göster (çok fazla değilse) */}
        {jawType === 'single' && teeth.length <= 8 && (
          <Text c="white" size="xs" mt={4} style={{ opacity: 0.9 }}>
            Dişler: {teeth.join(', ')}
          </Text>
        )}
      </Box>
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="3D Diş Seçimi"
      size="95%"
      padding={0}
      styles={{
        header: {
          padding: '1rem',
          borderBottom: '1px solid #e0e0e0',
        },
        body: {
          height: 'calc(90vh - 60px)',
          padding: 0,
          overflow: 'hidden',
        },
        content: {
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {!isReady ? (
        <Center style={{ height: '100%', minHeight: '500px' }}>
          <Loader size="xl" color="blue" />
        </Center>
      ) : (
        <Box
          style={{
            width: '100%',
            height: '100%',
            background: '#2c2c2c',
            position: 'relative',
          }}
        >
          {/* Seçim bilgisi gösterimi */}
          {renderSelectionInfo()}

          <MainComponent
            onToothSelect={handleToothSelection}
            selectedTooth={selectedTooth}
            initialTreatmentKey={initialTreatmentKey}
          />
        </Box>
      )}
    </Modal>
  );
};

export default TeethSelector3D;