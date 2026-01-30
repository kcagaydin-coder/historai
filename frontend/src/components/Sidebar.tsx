import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Group, ThemeIcon, Menu, Text, UnstyledButton } from '@mantine/core';
import {
  IconDashboard,
  IconUsers,
  IconCalendar,
  IconHeartPlus,
  IconMessage2,
  IconBellRinging,
  IconPackage,
  IconCoin,
  IconHeadset,
  IconFileInvoice,
  IconSettings,
  IconMap,
  IconList,
  IconPrescription,
  IconFlask,
  IconCalendarTime,
} from '@tabler/icons-react';

const navItems = [
  { icon: IconDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: IconUsers, label: 'Hastalar', path: '/patients' },
  {
    icon: IconCalendar,
    label: 'Randevular',
    path: '/appointments',
    subItems: [
      { icon: IconCalendar, label: 'Randevular', path: '/appointments' },
      { icon: IconCalendar, label: 'Hızlı Randevular', path: '/appointments/quick' },  
    ]
  },
  { icon: IconFlask, label: 'Laboratuvar', path: '/laboratory' },
  { icon: IconPrescription, label: 'Reçeteler', path: '/prescriptions' },
  {
    icon: IconHeartPlus,
    label: 'Tedaviler',
    path: '/treatments',
    subItems: [
      { icon: IconHeartPlus, label: 'Tedaviler', path: '/treatments' },
      { icon: IconCalendarTime, label: 'Tedavi Planlaması', path: '/treatmentPlan' },
      { icon: IconMessage2, label: 'Konsültasyonlar', path: '/consultation-requests' },
    ],
  },
  { icon: IconBellRinging, label: 'SMS & Email', path: '/notifications' },
  { icon: IconPackage, label: 'Stok', path: '/inventory' },
  {
    icon: IconCoin,
    label: 'Finans',
    path: '/finance',
    subItems: [
      { icon: IconCoin, label: 'Finans Yönetimi', path: '/finance' },
      { icon: IconFileInvoice, label: 'Fatura Yönetimi', path: '/invoices' },
      { icon: IconFileInvoice, label: 'Rapor Yönetimi', path: '/reports' },
    ],
  },
  { icon: IconList, label: 'Hizmetler', path: '/treatment-types' },
  { icon: IconHeadset, label: 'Destek', path: '/support' },
  { icon: IconSettings, label: 'Ayarlar', path: '/settings' },
  { icon: IconMap, label: 'Geliştirme', path: '/roadmap' },
];

const HorizontalNavbar: React.FC = () => {
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const location = useLocation();

  const isButtonBgActive = (item: typeof navItems[0]) => {
    const subHovered = hoveredItem && item.subItems?.some(sub => sub.label === hoveredItem);
    const subActive = item.subItems?.some(sub => location.pathname.startsWith(sub.path));
    const selfActive = !item.subItems ? location.pathname.startsWith(item.path) : false;
    return selfActive || subActive || subHovered || hoveredItem === item.label;
  };

  const renderMenuItem = (item: typeof navItems[0]) => {
    const bgActive = isButtonBgActive(item);

    if (!item.subItems) {
      return (
        <NavLink key={item.label} to={item.path} style={{ textDecoration: 'none' }}>
          <UnstyledButton
            onMouseEnter={() => setHoveredItem(item.label)}
            onMouseLeave={() => setHoveredItem(null)}
            style={{
              padding: '8px 0',
              borderRadius: '6px',
              width: 65,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
              backgroundColor: bgActive ? 'rgba(0, 114, 176, 0.12)' : 'transparent',
              transition: 'background-color 0.2s',
            }}
          >
            <ThemeIcon size={28} variant="light" color={bgActive ? 'dental' : 'gray'}>
              <item.icon size={18} />
            </ThemeIcon>
            <div style={{ width: '100%' }}>
              <Text
                size="10px"
                fw={bgActive ? 600 : 500}
                c={bgActive ? 'dental' : 'dimmed'}
                style={{
                  whiteSpace: 'normal',
                  textAlign: 'center',
                  lineHeight: 1.1,
                  opacity: bgActive ? 1 : 0,
                  transition: 'opacity 0.2s',
                }}
              >
                {item.label}
              </Text>
            </div>
          </UnstyledButton>
        </NavLink>
      );
    }

    // Alt menü varsa
    return (
      <Menu
        key={item.label}
        trigger="hover"
        openDelay={50}
        closeDelay={200}
        position="bottom"
        offset={6}
      >
        <Menu.Target>
          <UnstyledButton
            onMouseEnter={() => setHoveredItem(item.label)}
            onMouseLeave={() => setHoveredItem(null)}
            style={{
              padding: '8px 0',
              borderRadius: '6px',
              width: 65,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
              backgroundColor: bgActive ? 'rgba(0, 114, 176, 0.12)' : 'transparent',
              transition: 'background-color 0.2s',
            }}
          >
            <ThemeIcon size={28} variant="light" color={bgActive ? 'dental' : 'gray'}>
              <item.icon size={18} />
            </ThemeIcon>
            <div style={{ width: '100%' }}>
              <Text
                size="10px"
                fw={bgActive ? 600 : 500}
                c={bgActive ? 'dental' : 'dimmed'}
                style={{
                  whiteSpace: 'normal',
                  textAlign: 'center',
                  lineHeight: 1.1,
                  opacity: bgActive ? 1 : 0,
                  transition: 'opacity 0.2s',
                }}
              >
                {item.label}
              </Text>
            </div>
          </UnstyledButton>
        </Menu.Target>

        <Menu.Dropdown>
          {item.subItems.map((subItem) => (
            <NavLink
              key={subItem.label}
              to={subItem.path}
              style={{ textDecoration: 'none' }}
            >
              <Menu.Item
                onMouseEnter={() => setHoveredItem(subItem.label)}
                onMouseLeave={() => setHoveredItem(null)}
                leftSection={
                  <ThemeIcon size="sm" variant="light" color={hoveredItem === subItem.label ? 'dental' : 'gray'}>
                    <subItem.icon size={16} />
                  </ThemeIcon>
                }
                style={{
                  backgroundColor: hoveredItem === subItem.label
                    ? 'rgba(0, 114, 176, 0.08)'
                    : 'transparent',
                }}
              >
                <Text size="sm" fw={500}>
                  {subItem.label}
                </Text>
              </Menu.Item>
            </NavLink>
          ))}
        </Menu.Dropdown>
      </Menu>
    );
  };

  return (
    <Group
      gap={2}
      wrap="nowrap"
      align="center"
      style={{
        overflowX: 'auto',
        overflowY: 'hidden',
        height: '100%',
      }}
    >
      {navItems.map((item) => renderMenuItem(item))}
    </Group>
  );
};

export default HorizontalNavbar;