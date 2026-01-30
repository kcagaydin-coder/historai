import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import {
  AppShell,
  Group,
  Title,
  Avatar,
  UnstyledButton,
  Text,
  Menu,
  Divider,
  rem,
  Box
} from '@mantine/core';
import { IconLogout, IconUser, IconSettings } from '@tabler/icons-react';
import HorizontalNavbar from './Sidebar';
import { useAuth } from '../contexts/AuthContext';

const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Dinamik olarak tenant adını veya varsayılan değeri belirle
  const clinicName = user?.tenant_name || 'HistorAI Clinic';

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    logout();
    navigate('/login');
  };

  const handleProfileClick = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate('/profile');
  };

  const handleSettingsClick = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate('/settings');
  };

  return (
    <AppShell
      padding="md"
      header={{ height: 110 }} 
    >
      <AppShell.Header>
        {/* Top Header - Logo ve User Menu */}
        <Box style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
          <Group h={55} px="lg" justify="space-between">
            <Group gap={8}>
              <img 
                src="/images/historai-logo.png" 
                alt="HistorAI Logo" 
                style={{ width: '50px', height: '50px' }} 
              />
              {/* 💡 GÜNCELLEME 1: Başlık artık dinamik */}
              <Title order={4} c="dental">{clinicName}</Title>
            </Group>
            
            <Menu shadow="md" position="bottom-end">
              <Menu.Target>
                <UnstyledButton>
                  <Group gap={8}>
                    <Avatar color="dental" radius="xl" size="sm">
                      {user ? `${user.first_name?.[0]}${user.last_name?.[0]}` : '?'}
                    </Avatar>
                    <div style={{ flex: 1 }}>
                      <Text size="sm" fw={500}>
                        {user ? `${user.first_name} ${user.last_name}` : 'Kullanıcı'}
                      </Text>
                      <Text c="dimmed" size="xs">
                        {user?.email || 'kullanici@example.com'}
                      </Text>
                    </div>
                  </Group>
                </UnstyledButton>
              </Menu.Target>

              <Menu.Dropdown>
                <Menu.Item 
                  leftSection={<IconUser style={{ width: rem(14), height: rem(14) }} />} 
                  onClick={handleProfileClick}
                >
                  Profilim
                </Menu.Item>
                <Menu.Item 
                  leftSection={<IconSettings style={{ width: rem(14), height: rem(14) }} />} 
                  onClick={handleSettingsClick}
                >
                  Ayarlar
                </Menu.Item>
                <Divider />
                <Menu.Item 
                  leftSection={<IconLogout style={{ width: rem(14), height: rem(14) }} />}
                  color="red"
                  onClick={handleLogout}
                >
                  Çıkış Yap
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Box>

        {/* Navigation Bar */}
        <Box 
          px="lg" 
          style={{ 
            borderBottom: '1px solid var(--mantine-color-gray-2)',
            overflowX: 'auto',
            overflowY: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '55px'
          }}
        >
          <HorizontalNavbar />
        </Box>
      </AppShell.Header>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>

      <AppShell.Footer p="md">
        <Text size="sm" ta="center" c="dimmed">
          {/* 💡 GÜNCELLEME 2: Footer metni artık dinamik */}
          © {new Date().getFullYear()} {clinicName}. Tüm hakları saklıdır.
        </Text>
      </AppShell.Footer>
    </AppShell>
  );
};

export default Layout;