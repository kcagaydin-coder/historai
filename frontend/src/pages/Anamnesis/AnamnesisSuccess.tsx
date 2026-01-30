import React from 'react';
import { Container, Paper, Title, Text, Button, Stack, Center, Box } from '@mantine/core';
import { IconCircleCheck } from '@tabler/icons-react';

const AnamnesisSuccess = () => {
  return (
    <Container size="sm" py="xl">
      <Paper withBorder shadow="md" p={50} radius="md">
        <Center mb="xl">
          <Box style={{ 
            width: 80, 
            height: 80, 
            borderRadius: '50%', 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <IconCircleCheck size={50} color="white" stroke={2.5} />
          </Box>
        </Center>
        
        <Stack gap="md" align="center">
          <Title order={2} ta="center" style={{ color: '#2c3e50' }}>
            Teşekkürler!
          </Title>
          
          <Text size="lg" ta="center" c="dimmed" fw={500}>
            Anamnez formunuz başarıyla kaydedildi.
          </Text>
          
          <Box 
            mt="md" 
            p="md" 
            style={{ 
              background: '#f8f9fa', 
              borderRadius: 8, 
              border: '1px solid #e9ecef',
              width: '100%'
            }}
          >
            <Text size="sm" ta="center" c="dimmed">
              📋 Doktorunuz en kısa sürede formunuzu inceleyecek ve size geri dönüş yapacaktır.
            </Text>
          </Box>
          
          <Text size="sm" ta="center" fw={600} mt="md" style={{ color: '#2c3e50' }}>
            🏥 Randevunuz için kliniğimize bekleriz.
          </Text>
          
          <Button 
            size="md" 
            mt="xl" 
            onClick={() => window.close()}
            variant="gradient"
            gradient={{ from: '#667eea', to: '#764ba2', deg: 135 }}
            style={{ minWidth: 200 }}
          >
            Sayfayı Kapat
          </Button>
          
          <Text size="xs" c="dimmed" ta="center" mt="md">
            Bu pencere kapanmazsa, tarayıcınızın sekme kapatma butonunu kullanabilirsiniz.
          </Text>
        </Stack>
      </Paper>
    </Container>
  );
};

export default AnamnesisSuccess;