import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext"; 
import { patientService , Patient, BirthdayPatient} from "../services/patientService";
import { getAllAppointments, deleteAppointment, treatmentTypeService } from "../services/appointmentService";
import  financeApiService  from "../services/financeService";
import { authService} from '../services/authService';
import api from "../services/api";
import { useNavigate } from "react-router-dom"; 
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip as RechartsTooltip } from 'recharts';
import {
  Container, Grid, Paper, Text, Title, Badge, Card, SimpleGrid, Flex, Stack,
  useMantineTheme, Center, RingProgress, Button, TextInput, Table, ActionIcon,
  Modal, Loader, Group, Alert, Box, Select, Tooltip, Collapse
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconUsers, IconCalendarEvent, IconCurrencyLira, IconCalendar,
  IconTrash, IconPencil, IconPlus, IconChevronLeft, IconChevronRight,
  IconCurrencyDollar, IconCurrencyEuro, IconInfoCircle, IconX, IconBell, IconMaximize, IconHeartPlus
} from "@tabler/icons-react";
import { AIBotPopup } from '../components/AIBotPopup';

const formatDateTime = (datetimeStr: string) => {
  if (!datetimeStr) return "";
  const date = new Date(datetimeStr);
  return date.toLocaleString('tr-TR', { 
    day: '2-digit', 
    month: '2-digit', 
    year: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit'
  }).replace(',', '');
};

const fetchCurrencyData = async () => {
  try {
    const currencyResponse = await fetch('https://api.frankfurter.app/latest?from=TRY&to=USD,EUR');
    const currencyData = await currencyResponse.json();
    
    return {
      usd: (1 / currencyData.rates.USD).toFixed(2),
      eur: (1 / currencyData.rates.EUR).toFixed(2),
      lastUpdated: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    };
  } catch (error) {
    console.error('Döviz verisi alınamadı:', error);
    return {
      usd: "0.00",
      eur: "0.00",
      lastUpdated: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    };
  }
};

const getSpecialDays = () => [
  { date: "01-01", label: "Yılbaşı", type: "international", message: "Yeni yıl kutlu olsun! 🎉" },
  { date: "04-23", label: "Ulusal Egemenlik ve Çocuk Bayramı", type: "national", message: "23 Nisan Ulusal Egemenlik ve Çocuk Bayramı kutlu olsun! 🇹🇷" },
  { date: "05-01", label: "Emek ve Dayanışma Günü", type: "national", message: "1 Mayıs Emek ve Dayanışma Günü kutlu olsun! ✊" },
  { date: "05-19", label: "Atatürk'ü Anma, Gençlik ve Spor Bayramı", type: "national", message: "19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı kutlu olsun! 🏃‍♂️" },
  { date: "07-20", label: "Ramazan Bayramı (1. Gün)", type: "religious", message: "Ramazan Bayramınız mübarek olsun! 🌙" },
  { date: "07-21", label: "Ramazan Bayramı (2. Gün)", type: "religious", message: "Ramazan Bayramınız mübarek olsun! 🌙" },
  { date: "07-22", label: "Ramazan Bayramı (3. Gün)", type: "religious", message: "Ramazan Bayramınız mübarek olsun! 🌙" },
  { date: "08-30", label: "Zafer Bayramı", type: "national", message: "30 Ağustos Zafer Bayramı kutlu olsun! 🇹🇷" },
  { date: "10-29", label: "Cumhuriyet Bayramı", type: "national", message: "29 Ekim Cumhuriyet Bayramı kutlu olsun! 🇹🇷" },
  { date: "12-25", label: "Noel", type: "international", message: "Mutlu Noeller! 🎄" },
  { date: "02-14", label: "Sevgililer Günü", type: "special", message: "Sevgililer Gününüz kutlu olsun! ❤️" },
  { date: "03-08", label: "Kadınlar Günü", type: "special", message: "8 Mart Dünya Kadınlar Günü kutlu olsun! 👩" },
  { date: "03-21", label: "Nevruz", type: "cultural", message: "Nevruz Bayramınız kutlu olsun! 🌸" },
  { date: "11-10", label: "Atatürk'ü Anma Günü", type: "national", message: "Ulu Önder Atatürk'ü saygı ve minnetle anıyoruz. 🇹🇷" },
];

const COLOR_PALETTE = ["#FFB3BA", "#BAE1FF", "#B5EAD7", "#FFDAC1", "#E2F0CB", "#C7CEEA", "#F7C5CC", "#D5ECC2", "#E0BBE4", "#FFDFD3", "#C9E4DE", "#F1C0E8", "#FFD6A5", "#BDE0FE", "#A2D2FF", "#FFC8DD", "#D0F4DE", "#FFB5A7", "#FCD5CE", "#E2ECE9", "#FFE5B4"];

interface SpecialDayPopupProps {
  specialDays: Array<{date: string; label: string; type: string; message: string}>;
  onClose: () => void;
}

const SpecialDayPopup = ({ specialDays, onClose }: SpecialDayPopupProps) => {
  const theme = useMantineTheme();
  
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'national': return 'red';
      case 'religious': return 'green';
      case 'international': return 'blue';
      case 'special': return 'pink';
      case 'cultural': return 'orange';
      default: return 'gray';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'national': return '🇹🇷';
      case 'religious': return '🌙';
      case 'international': return '🌍';
      case 'special': return '❤️';
      case 'cultural': return '🌸';
      default: return '📅';
    }
  };

  return (
    <Modal
      opened={true}
      onClose={onClose}
      title={
        <Group>
          <IconBell size={20} color={theme.colors.orange[6]} />
          <Text fw={600}>Özel Günler Hatırlatması</Text>
        </Group>
      }
      size="md"
      centered
    >
      <Stack gap="md">
        {specialDays.map((day, index) => (
          <Alert
            key={day.date}
            icon={<span style={{ fontSize: '18px' }}>{getTypeIcon(day.type)}</span>}
            title={day.label}
            color={getTypeColor(day.type)}
            variant="light"
            radius="md"
          >
            <Text size="sm">{day.message}</Text>
            <Badge 
              size="xs" 
              variant="filled" 
              color={getTypeColor(day.type)}
              mt="xs"
            >
              {(() => {
                const [month, dayNum] = day.date.split('-');
                const date = new Date(new Date().getFullYear(), parseInt(month) - 1, parseInt(dayNum));
                return date.toLocaleDateString('tr-TR', { 
                  day: 'numeric', 
                  month: 'long' 
                });
              })()}
            </Badge>
          </Alert>
        ))}
        
        <Button 
          onClick={onClose} 
          variant="light" 
          fullWidth 
          mt="md"
          leftSection={<IconX size={16} />}
        >
          Kapat
        </Button>
      </Stack>
    </Modal>
  );
};

interface StatsCardProps {
  title: string;
  value: string;
  diff?: number;
  icon: React.ReactNode;
  subtitle?: string;
  loading?: boolean;
}
const StatsCard = ({ title, value, diff, icon, subtitle, loading }: StatsCardProps) => {
  const theme = useMantineTheme();
  const diffColor = diff ? (diff > 0 ? "teal" : diff < 0 ? "red" : "gray") : "gray";
  
  return (
    <Card withBorder p="md" radius="md">
      <Flex justify="space-between" align="center">
        <Text size="xs" c="dimmed" fw={700}>{title}</Text>
        {icon}
      </Flex>
      <Flex align="flex-end" gap="xs" mt={25}>
        {loading ? (
          <Loader size="sm" />
        ) : (
          <>
            <Text fz="xl" fw={700}>{value}</Text>
            {diff && <Text c={diffColor} fz="sm" fw={500}>{diff}%</Text>}
          </>
        )}
      </Flex>
      <Text fz="xs" c="dimmed" mt={7}>
        {subtitle || (diff ? "Geçen aya göre" : "")}
      </Text>
    </Card>
  );
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <Paper 
        p="xs" 
        shadow="md" 
        withBorder 
        style={{ 
          pointerEvents: 'none',
          backgroundColor: 'white', 
          border: '1px solid #e0e0e0', 
          borderRadius: '4px', 
          zIndex: 1000, 
        }}
      >
        <Text fw={700} size="sm" c={data.color}>{data.label}</Text>
        <Text size="xs" c="dimmed">Adet: {data.value}</Text>
        <Text size="xs" c="dimmed">Oran: %{data.percentage}</Text>
      </Paper>
    );
  }

  return null;
};

interface TreatmentDistributionPieProps {
  treatments: Array<{ treatment_type_id?: number }>;
  treatmentTypes: { value: string; label: string }[];
}

const TreatmentDistributionPieChart = ({ treatments, treatmentTypes }: TreatmentDistributionPieProps) => {
  const theme = useMantineTheme();
  const totalTreatments = treatments?.length || 0;

  const treatmentCounts: Record<string, number> = treatments.reduce((acc, treatment) => {
    const typeId = treatment.treatment_type_id !== undefined ? treatment.treatment_type_id.toString() : "other";
    acc[typeId] = (acc[typeId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const data = treatmentTypes.map((type, index) => {
    const count = treatmentCounts[type.value] || 0;
    return {
      label: type.label,
      value: count,
      color: COLOR_PALETTE[index % COLOR_PALETTE.length],
      percentage: totalTreatments > 0 ? ((count / totalTreatments) * 100).toFixed(1) : '0',
    };
  }).filter(d => d.value > 0);

  const otherCount = treatmentCounts['other'] || 0;
  if (otherCount > 0) {
    data.push({
      label: 'Diğer',
      value: otherCount,
      color: theme.colors.gray[6],
      percentage: totalTreatments > 0 ? ((otherCount / totalTreatments) * 100).toFixed(1) : '0',
    });
  }
  
  const PIE_INNER_RADIUS = 50; 
  const PIE_OUTER_RADIUS = 85; 
  const PIE_CENTER_Y = 140; 

  return (
    <div style={{ position: 'relative', width: '100%', height: 320 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <Pie
            data={data}
            dataKey="value" 
            nameKey="label" 
            cx="50%" 
            cy={PIE_CENTER_Y} 
            innerRadius={PIE_INNER_RADIUS} 
            outerRadius={PIE_OUTER_RADIUS} 
            fill="#8884d8"
            paddingAngle={2} 
            labelLine={false} 
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.color} 
                stroke={theme.colors.gray[0]} 
                strokeWidth={1}
              />
            ))}
          </Pie>
          
          <RechartsTooltip 
            content={CustomTooltip as any} 
            wrapperStyle={{ zIndex: 9999 }} 
          /> 

          <Legend 
              layout="horizontal" 
              verticalAlign="bottom" 
              align="center" 
          />
        </PieChart>
      </ResponsiveContainer>
      
      <Center
        style={{
          position: 'absolute',
          top: PIE_CENTER_Y, 
          left: '50%', 
          transform: 'translate(-50%, -50%)', 
          pointerEvents: 'none', 
          width: PIE_INNER_RADIUS * 2,
          height: PIE_INNER_RADIUS * 2,
          borderRadius: '50%',
        }}
      >
        <Stack gap={0} align="center">
          <Text size="xs" c="dimmed" fw={500}>Toplam</Text>
          <Text fz="xl" fw={700} c={theme.colors.blue[6]}>{totalTreatments}</Text>
          <Text size="xs" c="dimmed" fw={500}>Tedavi</Text>
        </Stack>
      </Center>
    </div>
  );
};

// WeeklyCalendar
interface WeeklyCalendarProps {
  appointments: any[];
  navigate: (path: string) => void;
  allPatients: { id: string; name: string; important_note?: string }[];
  allDoctors?: { id: string; name: string }[];
  isModalView?: boolean;
  onMaximize?: () => void;
  onPatientSelect: (patientId: string) => void;
}

const WeeklyCalendar = ({
  appointments,
  navigate,
  allPatients,
  allDoctors = [],
  isModalView = false,
  onMaximize,
  onPatientSelect,
}: WeeklyCalendarProps) => {
  const theme = useMantineTheme();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [legendOpen, setLegendOpen] = useState(false);

  const timeSlots = Array.from({ length: 48 }, (_, i) => {
    const totalMinutes = (7 * 60) + (i * 30);
    const hour = Math.floor(totalMinutes / 60) % 24;
    const minute = totalMinutes % 60;
    return `${hour.toString().padStart(2, "0")}.${minute.toString().padStart(2, "0")}`;
  });

  const getWeekStart = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  };

  const weekStart = getWeekStart(currentDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + i);
    return date;
  });

  const dayNames = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

  const getAppointmentsForDay = (date: Date) => {
    const localDateStr = date.toISOString().split('T')[0];
    
    return appointments.filter((apt) => {
      if (!apt.start) return false;
      
      const aptDate = new Date(apt.start);
      const aptDateStr = aptDate.toISOString().split('T')[0];
      
      const dateMatch = aptDateStr === localDateStr;
      const patientMatch = selectedPatientId
        ? apt.originalData.patient_id?.toString() === selectedPatientId
        : true;
      const doctorMatch = selectedDoctorId
        ? apt.originalData.doctor_id?.toString() === selectedDoctorId
        : true;
      
      return dateMatch && patientMatch && doctorMatch;
    });
  };

  const getAppointmentPosition = (startTime: string, endTime?: string) => {
    const startDate = new Date(startTime);
    const startHours = startDate.getHours();
    const startMinutes = startDate.getMinutes();
  
    const CALENDAR_START_HOUR = 7;
    const TOTAL_SLOTS = 48;
    const rowHeight = (window.innerHeight - 250) / TOTAL_SLOTS;
  
    let totalMinutes = (startHours - CALENDAR_START_HOUR) * 60 + startMinutes;
  
    if (startHours < CALENDAR_START_HOUR) {
      totalMinutes = (24 - CALENDAR_START_HOUR + startHours) * 60 + startMinutes;
    }
  
    const top = (totalMinutes / 30) * rowHeight;
  
    let height = rowHeight;
    if (endTime) {
      const endDate = new Date(endTime);
      const durationMs = endDate.getTime() - startDate.getTime();
      const durationMinutes = durationMs / (1000 * 60);
      height = (durationMinutes / 30) * rowHeight;
    }
  
    return { top, height };
  };
  
  const goToPreviousWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() - 7);
    setCurrentDate(newDate);
  };

  const goToNextWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() + 7);
    setCurrentDate(newDate);
  };

  const goToToday = () => setCurrentDate(new Date());

  const appointmentTypes = Array.from(new Set(appointments.map(a => a.originalData.appointment_type || "Diğer")));
  const appointmentTypeColors: Record<string, string> = {};
  appointmentTypes.forEach((type, index) => {
    appointmentTypeColors[type] = COLOR_PALETTE[index % COLOR_PALETTE.length];
  });

  const specialDays: { date: string; label: string }[] = [];

  const patientSelectData = [
    { value: "all", label: "Tüm Hastalar" },
    ...allPatients.map(p => ({ value: p.id, label: p.name }))
  ];

  const doctorSelectData = [
    { value: "all", label: "Tüm Doktorlar" },
    ...allDoctors.map(d => ({ value: d.id, label: d.name }))
  ];

  return (
    <Paper withBorder p={isModalView ? 0 : "md"} radius="md" h="100%">
      <Flex justify="space-between" align="center" p="md" style={{ borderBottom: "1px solid #e9ecef" }}>
        <Flex align="center" gap="xs">
          <IconCalendar size={isModalView ? 45 : 54} color={theme.colors.blue[6]} />
          <Title order={isModalView ? 2 : 3}>Haftalık Takvim</Title>
        </Flex>

        <Flex gap="sm" direction={isModalView ? "row" : "column"} align={isModalView ? "center" : "flex-end"}>
          <Group gap="xs">
            <Text size="sm" c="dimmed" fw={500}>Hasta:</Text>
            <Select
              placeholder="Hasta Seçin"
              searchable
              clearable
              data={patientSelectData}
              value={selectedPatientId || "all"}
              onChange={(value) => setSelectedPatientId(value === "all" ? null : value)}
              style={{ width: 140 }}
            />
          </Group>

          <Group gap="xs">
            <Text size="sm" c="dimmed" fw={500}>Doktor:</Text>
            <Select
              placeholder="Doktor Seçin"
              searchable
              clearable
              data={doctorSelectData}
              value={selectedDoctorId || "all"}
              onChange={(value) => setSelectedDoctorId(value === "all" ? null : value)}
              style={{ width: 140 }}
            />
          </Group>

          {selectedPatientId && (
            <Button
              size={isModalView ? "sm" : "md"}
              variant={isModalView ? "light" : "filled"}
              color="teal"
              onClick={() => onPatientSelect?.(selectedPatientId)}
              leftSection={<IconInfoCircle size={isModalView ? 16 : 18} />}
              style={{ width: 140 }}
            >
              Hasta Detay
            </Button>
          )}
        </Flex>

        <Flex align="center" gap="xs">
          <button onClick={goToPreviousWeek} style={{ background: theme.colors.gray[0], border: "none", borderRadius: 6, padding: "4px 8px", cursor: "pointer" }}>
            <IconChevronLeft size={16} color={theme.colors.blue[6]} />
          </button>
          <Text fw={500} size="sm">
            {weekStart.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}
          </Text>
          <button onClick={goToNextWeek} style={{ background: theme.colors.gray[0], border: "none", borderRadius: 6, padding: "4px 8px", cursor: "pointer" }}>
            <IconChevronRight size={16} color={theme.colors.blue[6]} />
          </button>
          <Button onClick={goToToday} size="sm" variant="light">Bugün</Button>
          <Button leftSection={<IconPlus size={16} />} onClick={() => navigate("/appointments/new")} color="#fd7e14" size="sm">Yeni Randevu</Button>

          {!isModalView && onMaximize && <ActionIcon variant="default" size="lg" onClick={onMaximize} title="Takvimi Tam Ekran Gör"><IconMaximize size={18} /></ActionIcon>}
          {isModalView && onMaximize && <ActionIcon variant="filled" size="lg" color="red" onClick={onMaximize} title="Kapat"><IconX size={18} /></ActionIcon>}
        </Flex>
      </Flex>

      <Group mb="xs" mt="xs" ml="xs">
        <ActionIcon
          variant="light"
          color="blue"
          onClick={() => setLegendOpen((o) => !o)}
          title="Renk Anlamlarını Göster"
        >
          <IconInfoCircle size={18} />
        </ActionIcon>
      </Group>
      <Collapse in={legendOpen}>
        <Group mb="sm" mt="xs" ml="xs" gap="md">
          {Object.entries(appointmentTypeColors).map(([type, color]) => (
            <Flex key={type} align="center" gap="xs">
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 3,
                  backgroundColor: color,
                }}
              />
              <Text size="xs" c="dimmed">{type}</Text>
            </Flex>
          ))}
        </Group>
      </Collapse>

      <div style={{ maxHeight: isModalView ? "calc(100vh - 120px)" : 1500}}>
        <Grid gutter={0} mb="xs">
          <Grid.Col span={1}><div style={{ height: 40 }}></div></Grid.Col>
          {weekDays.map((day, index) => {
            const dayMonthDay = `${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
            const specialDay = specialDays.find(d => d.date === dayMonthDay);
            return (
              <Grid.Col span={11 / 7} key={index}>
                <Paper p="xs" style={{ textAlign: "center", background: new Date().toDateString() === day.toDateString() ? "#e6f0ff" : undefined }}>
                  <Text fw={600} size="sm">{dayNames[index]}</Text>
                  <Text size="xs" c="dimmed">{day.getDate()}</Text>
                  {specialDay && <Badge color="orange" size="xs" mt={2}>{specialDay.label}</Badge>}
                </Paper>
              </Grid.Col>
            );
          })}
        </Grid>

        {timeSlots.map((time, timeIndex) => (
          <Grid
            key={time}
            gutter={0}
            style={{
              height: `calc((100vh - 250px) / 48)`,
              borderTop:
                timeIndex % 2 === 0 ? "1px solid #e9ecef" : "1px dashed #f1f3f4",
            }}
          >
            <Grid.Col span={1}>
              <Flex align="center" justify="center" h="100%">
                <Text size="xs" c="dimmed" fw={timeIndex % 2 === 0 ? 600 : 400}>
                  {timeIndex % 2 === 0 ? time : ""}
                </Text>
              </Flex>
            </Grid.Col>

            {weekDays.map((day, dayIndex) => {
              const appointmentsOfDay = getAppointmentsForDay(day);

              return (
                <Grid.Col
                  key={`${dayIndex}-${time}`}
                  span="auto"
                  style={{
                    position: "relative",
                    borderLeft: "1px solid #f1f3f4",
                    borderBottom: "1px solid #f8f9fa",
                    height: `calc((100vh - 250px) / 48)`, 
                    cursor: "pointer",
                    transition: "background 0.2s ease, border-left 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "#FFF8E1";
                    e.currentTarget.style.borderLeft = "3px solid #A8E6CF";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                    e.currentTarget.style.borderLeft = "1px solid #f1f3f4";
                  }}
                  onClick={() => {
                    const [hour, minute] = time.split(".");
                    const startDate = new Date(day);
                    
                    startDate.setHours(parseInt(hour), parseInt(minute), 0, 0);
                    
                    const endDate = new Date(startDate);
                    endDate.setMinutes(startDate.getMinutes() + 30);
                    
                    navigate(
                      `/appointments/new?start=${startDate.toISOString()}&end=${endDate.toISOString()}`
                    );
                  }}
                >
                  {timeIndex === 0 &&
                    appointmentsOfDay.map((appt) => {
                      const pos = getAppointmentPosition(appt.start, appt.end);
                      if (pos.top < 0) return null;

                      const color =
                        appointmentTypeColors[
                          appt.originalData.appointment_type || "Diğer"
                        ];

                      const doctorName =
                        appt.originalData.doctor_first_name &&
                        appt.originalData.doctor_last_name
                          ? `Dr. ${appt.originalData.doctor_first_name} ${appt.originalData.doctor_last_name}`
                          : "Doktor Belirtilmemiş";

                      const appointmentType =
                        appt.originalData.appointment_type || "Randevu";
                      const formattedDateTime = formatDateTime(appt.start);

                      const condition = appt.originalData?.patient_condition;
                      const conditionLabel =
                        condition === "hard"
                          ? "Kooperasyon Düzeyi: Zor 🟥"
                          : condition === "medium"
                          ? "Kooperasyon Düzeyi: Orta 🟧"
                          : condition === "easy"
                          ? "Kooperasyon Düzeyi: Kolay 🟩"
                          : "Durum bilgisi yok";

                      const patient = allPatients.find(
                        (p) => p.id === appt.originalData.patient_id?.toString()
                      );
                      const importantNote = patient?.important_note;
                  
                  const apptDate = new Date(appt.start);
                  const apptTimeStr = `${apptDate.getUTCHours().toString().padStart(2, '0')}:${apptDate.getUTCMinutes().toString().padStart(2, '0')}`;


                  return (
                    <Tooltip
                      key={appt.start}
                      label={
                        <div>
                          <div>
                            <b>{appt.title}</b>
                          </div>
                          <div>{formattedDateTime}</div>
                          <div>Tip: {appointmentType}</div>
                          <div>{doctorName}</div>
                          <div>{conditionLabel}</div>
                          {importantNote && (
                            <div style={{ marginTop: "4px", color: "#ffd43b" }}>
                              ⚠️ {importantNote}
                            </div>
                          )}
                        </div>
                      }
                      withArrow
                      position="right"
                    >
                      <div
                        style={{
                          position: "absolute",
                          top: pos.top,
                          left: 2,
                          right: 2,
                          height: Math.max(pos.height, 28),
                          backgroundColor: `${color}33`,
                          borderLeft: `3px solid ${color}`,
                          borderRadius: 4,
                          padding: 4,
                          zIndex: 20,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          cursor: "pointer",
                          boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/appointments/${appt.originalData.id}/edit`);
                        }}
                      >
                        <Text size="xs" fw={600} truncate>
                          {appt.originalData.patient_name || appt.title} ({apptTimeStr})
                        </Text>
                      </div>
                    </Tooltip>
                  );
                })}
            </Grid.Col>
          );
        })}
      </Grid>
    ))}
      </div>
    </Paper>
  );
};

interface FullCalendarModalProps {
  opened: boolean;
  onClose: () => void;
  appointments: any[];
  allPatients: { id: string; name: string }[];
  allDoctors: { id: string; name: string }[];
  navigate: (path: string) => void;
  onPatientSelect: (patientId: string) => void; 
}

const FullCalendarModal = ({ opened, onClose, appointments, allPatients, allDoctors, navigate, onPatientSelect }: FullCalendarModalProps) => {
    const navigateWrapper = (path: string) => {
        if (typeof path === 'string' && (path === "/appointments/new" || path.startsWith("/appointments/"))) {
            onClose();
            navigate(path);
        } 
    }
    
    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={null}
            fullScreen
            padding="md"
        >
            <WeeklyCalendar 
                appointments={appointments} 
                navigate={navigateWrapper} 
                allPatients={allPatients}
                allDoctors={allDoctors}
                isModalView={true} 
                onMaximize={onClose} 
                onPatientSelect={onPatientSelect}
            />
        </Modal>
    );
};

interface PatientDetailsModalProps {
    opened: boolean;
    onClose: () => void;
    patientId: string | null;
    allPatients: { id: string; name: string }[];
    appointments: any[];
    navigate: (path: string) => void;
}

const PatientDetailsModal = ({ opened, onClose, patientId, allPatients, appointments, navigate }: PatientDetailsModalProps) => {
    const theme = useMantineTheme();
    
    const selectedPatient = allPatients.find(p => p.id === patientId);
    
    const patientAppointments = appointments
        .filter(apt => apt.originalData.patient_id?.toString() === patientId)
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    if (!selectedPatient || !patientId) return null;

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={<Title order={3}>{selectedPatient.name} Detayları</Title>}
            size="lg"
            centered
        >
            <Alert 
                icon={<IconInfoCircle size={16} />} 
                title="Hasta Profili" 
                color="blue" 
                variant="light" 
                mb="md"
            >
                <Text size="sm">
                    Bu alan, hastanın adres, telefon, yaş, borç durumu gibi tüm detaylarının gösterileceği yerdir. 
                </Text>
            </Alert>

            <Group justify="flex-end" mb="md">
                <Button 
                    variant="filled" 
                    color="blue" 
                    onClick={() => {
                        onClose();
                        navigate(`/patients/${patientId}`);
                    }}
                    leftSection={<IconMaximize size={16} />}
                >
                    Tam Profile Git
                </Button>
            </Group>

            <Title order={4} mt="lg" mb="sm">Yaklaşan Randevular ({patientAppointments.length})</Title>
            {patientAppointments.length > 0 ? (
                <Table verticalSpacing="xs">
                    <thead>
                        <tr>
                            <th>Tarih</th>
                            <th>Saat</th>
                            <th>İşlem</th>
                            <th>Doktor</th>
                        </tr>
                    </thead>
                    <tbody>
                      {patientAppointments.map(apt => (
                          <tr key={apt.originalData.id} style={{ cursor: 'pointer' }} onClick={() => {
                              onClose();
                              navigate(`/appointments/${apt.originalData.id}/edit`);
                          }}>
                              <td style={{ textAlign: 'center' }}>
                                  {formatDateTime(apt.start).split(' ')[1]}
                              </td>
                              
                              <td style={{ textAlign: 'center' }}>
                                  {formatDateTime(apt.start).split(' ')[0]}
                              </td>
                              
                              <td style={{ textAlign: 'center' }}>
                                  <Badge color="violet" variant="light" size="sm">
                                      {apt.originalData.appointment_type || "Randevu"}
                                  </Badge>
                              </td>
                              <td style={{ textAlign: "center" }}>
                                {apt.originalData.doctor_first_name && apt.originalData.doctor_last_name
                                  ? `Dr. ${apt.originalData.doctor_first_name} ${apt.originalData.doctor_last_name}`
                                  : "Belirtilmemiş"}
                              </td>
                          </tr>
                      ))}
                  </tbody>
                </Table>
            ) : (
                <Text color="dimmed" size="sm">Bu hastanın kayıtlı randevusu bulunmamaktadır.</Text>
            )}
        </Modal>
    );
}

// Dashboard (Ana Component)
const Dashboard = () => {
  const { user } = useAuth();
  const [patientCount, setPatientCount] = useState(0);
  const [allAppointments, setAllAppointments] = useState<any[]>([]); 
  const [allPatients, setAllPatients] = useState<{ id: string; name: string; identity_number?: string; important_note?:string }[]>([]); 
  const [allDoctors, setAllDoctors] = useState<{ id: string; name: string }[]>([]); 

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<number | null>(null);

  const [fullCalendarModalOpen, setFullCalendarModalOpen] = useState(false); 
  
  const [patientDetailsModalOpen, setPatientDetailsModalOpen] = useState(false);
  const [selectedPatientIdForDetails, setSelectedPatientIdForDetails] = useState<string | null>(null);

  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [monthlyExpense, setMonthlyExpense] = useState(0);
  const [treatmentCount, setTreatmentCount] = useState(0);
  const [debtorList, setDebtorList] = useState<any[]>([]);
  const [loadingDebtors, setLoadingDebtors] = useState(false);
  
  const [birthdayPatients, setBirthdayPatients] = useState<BirthdayPatient[]>([]); 
  
  const [treatments, setTreatments] = useState<any[]>([]); 
  const [treatmentTypes, setTreatmentTypes] = useState<{ value: string; label: string; description?: string }[]>([]);
  const [loadingTreatmentTypes, setLoadingTreatmentTypes] = useState(false);

  const [currencyData, setCurrencyData] = useState({
    usd: "0.00",
    eur: "0.00",
    lastUpdated: ""
  });
  const [currencyLoading, setCurrencyLoading] = useState(true);

  const [specialDayPopupOpen, setSpecialDayPopupOpen] = useState(false);
  const [todaysSpecialDays, setTodaysSpecialDays] = useState<Array<{date: string; label: string; type: string; message: string}>>([]);

  const theme = useMantineTheme();
  const navigate = useNavigate();

  // 🔴 Doktor kontrolü için yardımcı fonksiyon
  const isDoctor = user?.role === "doctor";
  const currentDoctorId = user?.id;

  const isClinicdAdmin = user?.role === "clinic_admin";
  const isMasterdAdmin = user?.role === "master_admin";
  const isAssistant = user?.role === "assistant";

  const handlePatientSelectionForDetails = (patientId: string) => {
    setSelectedPatientIdForDetails(patientId);
    setPatientDetailsModalOpen(true);
  };
  
  const fetchBirthdayPatients = async () => {
    try {
      const patientsRes: Patient[] = await patientService.getAllPatients(); 
      const patients = patientsRes || [];
  
      const today = new Date();
      today.setHours(0, 0, 0, 0); 
      const next7Days = new Date(today);
      next7Days.setDate(today.getDate() + 7);
  
      const birthdayPatientsFiltered: BirthdayPatient[] = patients
        .filter((patient: Patient) => {
          if (!patient.birth_date) return false;
  
          const birthDate = new Date(patient.birth_date);
          const thisYearBirthday = new Date(
            today.getFullYear(),
            birthDate.getMonth(),
            birthDate.getDate()
          );
  
          if (thisYearBirthday < today) {
            thisYearBirthday.setFullYear(today.getFullYear() + 1);
          }
  
          return thisYearBirthday >= today && thisYearBirthday <= next7Days;
        })
        .map((patient: Patient) => {
          const birthDate = new Date(patient.birth_date);
          const thisYearBirthday = new Date(
            today.getFullYear(),
            birthDate.getMonth(),
            birthDate.getDate()
          );
  
          if (thisYearBirthday < today) {
            thisYearBirthday.setFullYear(today.getFullYear() + 1);
          }
  
          const diffTime = thisYearBirthday.getTime() - today.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
          let age = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (
            monthDiff < 0 ||
            (monthDiff === 0 && today.getDate() < birthDate.getDate())
          ) {
            age--;
          }
  
          return {
            ...patient,
            daysUntilBirthday: diffDays, 
            upcomingAge: age + 1, 
            birthdayDate: thisYearBirthday, 
            isToday: diffDays === 0, 
          } as BirthdayPatient; 
        });
  
      setBirthdayPatients(birthdayPatientsFiltered);
    } catch (error) {
      console.error("Doğum günü yaklaşan hastalar alınamadı:", error);
    }
  };  

  const checkSpecialDays = (showNotifications = true) => {
    const today = new Date();
    const todayMonthDay = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const specialDays = getSpecialDays();
    const todaysEvents = specialDays.filter(day => day.date === todayMonthDay);
    
    if (todaysEvents.length > 0) {
      setTodaysSpecialDays(todaysEvents);
      setSpecialDayPopupOpen(true);
      
      if (showNotifications) {
        todaysEvents.forEach(event => {
          notifications.show({
            title: "🎉 Özel Gün Hatırlatması",
            message: event.message,
            color: "orange",
            autoClose: 8000,
            position: "top-right",
          });
        });
      }
    } else {
      if (showNotifications) {
        notifications.show({
          title: "📅 Özel Gün Bilgisi",
          message: "Bugün herhangi bir özel gün bulunmuyor. İyi çalışmalar! 😊",
          color: "blue",
          autoClose: 5000,
          position: "top-right",
        });
      }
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
          amount: parseFloat(t.amount),
          date: t.date,
          status: "Borçlu"
        }));
  
      setDebtorList(debtors);
    } catch (error) {
      console.error("Borçlular alınamadı:", error);
      notifications.show({
        title: "Hata",
        message: "Borçlular yüklenemedi",
        color: "red"
      });
    } finally {
      setLoadingDebtors(false);
    }
  };  
  
  const fetchTreatmentTypes = async () => {
    setLoadingTreatmentTypes(true);
    try {
      const res = await treatmentTypeService.getAll();
      const data = res.map((t: any) => ({
        value: t.id.toString(),
        label: t.name,
        description: t.description,
      }));
      setTreatmentTypes(data);
    } catch (error) {
      console.error('Tedavi türleri çekme hatası:', error);
    } finally {
      setLoadingTreatmentTypes(false);
    }
  };

  const loadCurrencyData = async () => {
    setCurrencyLoading(true);
    try {
      const data = await fetchCurrencyData();
      setCurrencyData(data);
    } catch (error) {
      console.error('Döviz verileri yüklenirken hata:', error);
    } finally {
      setCurrencyLoading(false);
    }
  };

  useEffect(() => {
    fetchBirthdayPatients();
    checkSpecialDays(false);
    fetchDebtors();
    fetchTreatmentTypes();
    loadCurrencyData();
    
    const currencyInterval = setInterval(loadCurrencyData, 5 * 60 * 1000);
    
    const fetchData = async () => {
      try {
        const patientsRes = await api.get("/patients");
        const allPatientsData = patientsRes.data?.data || [];
        
        const doctorsRes = await api.get("/users");
        const allDoctorsData = doctorsRes.data?.data || [];

        // Doktorları filtrele ve formatla
        const doctorList = allDoctorsData
          .filter((u: any) => u.role === "doctor")
          .map((d: any) => ({
            id: d.id.toString(),
            name: `${d.first_name || ''} ${d.last_name || ''}`.trim() || 'İsimsiz Doktor'
          }));
        setAllDoctors(doctorList);

        const apptData = await getAllAppointments();
        
        // 🔴 Doktor ise sadece kendi randevularını filtrele
        let filteredAppointments = apptData;
        if (isDoctor && currentDoctorId) {
          filteredAppointments = apptData.filter((a: any) => 
            a.doctor_id?.toString() === currentDoctorId.toString()
          );
        }
        
        // 🔴 Doktor ise, randevusu olan hastaları bul
        let filteredPatients = allPatientsData;
        let uniquePatientIds: Set<string> = new Set();
        
        if (isDoctor && currentDoctorId) {
          // Doktorun randevularından hasta ID'lerini topla
          filteredAppointments.forEach((appt: any) => {
            if (appt.patient_id) {
              uniquePatientIds.add(appt.patient_id.toString());
            }
          });
          
          // Sadece randevusu olan hastaları filtrele
          filteredPatients = allPatientsData.filter((p: any) => 
            uniquePatientIds.has(p.id.toString())
          );
        }
        
        setPatientCount(filteredPatients.length);
        
        const patientList = allPatientsData.map((p: any) => ({
            id: p.id.toString(),
            name: `${p.first_name} ${p.last_name}`,
            identity_number: p.identity_number || "",
            important_note : p.important_note || ""
        }));
        setAllPatients(patientList);
        
        const mappedAppointments = filteredAppointments.map((a: any) => ({
            title: `${a.patient_first_name} ${a.patient_last_name}`,
            start: a.appointment_date,
            originalData: a,
        }));
        setAllAppointments(mappedAppointments); 

        const treatmentsRes = await api.get("/treatments");
        let allTreatmentsData = treatmentsRes.data?.data || [];
        
        // 🔴 Doktor ise sadece kendi tedavilerini filtrele
        if (isDoctor && currentDoctorId) {
          allTreatmentsData = allTreatmentsData.filter((t: any) => 
            t.doctor_id?.toString() === currentDoctorId.toString()
          );
        }
        
        setTreatments(allTreatmentsData);
        setTreatmentCount(allTreatmentsData.length);

        const financeRes = await api.get("/finance/transactions");
        let income = 0;
        let expense = 0;
        if (financeRes.data?.data) {
          const now = new Date();
          const currentMonth = now.getMonth();
          const currentYear = now.getFullYear();
          
          let transactionsToProcess = financeRes.data.data;
          
          // 🔴 Doktor ise sadece kendi hastalarının işlemlerini filtrele
          if (isDoctor && currentDoctorId && uniquePatientIds.size > 0) {
            transactionsToProcess = transactionsToProcess.filter((t: any) => 
              t.related_id && uniquePatientIds.has(t.related_id.toString())
            );
          }
          
          transactionsToProcess.forEach((t: any) => {
            const d = new Date(t.date);
            if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
              if (t.type === "gelir") income += Number(t.amount);
              if (t.type === "gider") expense += Number(t.amount);
            }
          });
        }
        setMonthlyIncome(income);
        setMonthlyExpense(expense);
      } catch (err) {
        notifications.show({ title: "Hata", message: "Veriler yüklenemedi", color: "red" });
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();

    return () => {
      clearInterval(currencyInterval);
    };
  }, [isDoctor, currentDoctorId]);

  const filteredAppointments = allAppointments.filter(a => {
    const titleMatch = a.title.toLowerCase().includes(searchTerm.toLowerCase());
    const patient = allPatients.find(p => a.originalData.patient_id?.toString() === p.id);
    const tcMatch = patient?.identity_number?.includes(searchTerm);
    return titleMatch || tcMatch;
  }).slice(0, 10);

  const handleDelete = async () => {
    if (!selectedAppointmentId) return;
    try {
      await deleteAppointment(selectedAppointmentId);
      setAllAppointments(prev => prev.filter(a => a.originalData.id !== selectedAppointmentId));
      notifications.show({ title: "Başarılı", message: "Randevu başarıyla silindi", color: "green" });
    } catch (error) {
      notifications.show({ title: "Hata", message: "Randevu silinirken bir hata oluştu", color: "red" });
    } finally {
      setDeleteModalOpen(false);
      setSelectedAppointmentId(null);
    }
  };

  return (
    <Container size="xl" px="xs">
      {specialDayPopupOpen && (
        <SpecialDayPopup
          specialDays={todaysSpecialDays}
          onClose={() => setSpecialDayPopupOpen(false)}
        />
      )}

      <FullCalendarModal 
          opened={fullCalendarModalOpen}
          onClose={() => setFullCalendarModalOpen(false)}
          appointments={allAppointments} 
          allPatients={allPatients}
          allDoctors={allDoctors}
          navigate={navigate}
          onPatientSelect={handlePatientSelectionForDetails}
      />
      
      <PatientDetailsModal
          opened={patientDetailsModalOpen}
          onClose={() => {
              setPatientDetailsModalOpen(false);
              setSelectedPatientIdForDetails(null);
          }}
          patientId={selectedPatientIdForDetails}
          allPatients={allPatients}
          appointments={allAppointments}
          navigate={navigate}
      />

      <Flex justify="space-between" align="center" mb="md">
        <Title order={2}>
          Genel Bakış 
          {isDoctor && <Badge color="blue" ml="sm">Doktor Görünümü</Badge>}
          {isClinicdAdmin && <Badge color="#add8e6" ml="sm">Klinik Yöneticisi Görünümü</Badge>}
          {isMasterdAdmin && <Badge color="red" ml="sm">Master Yönetici Görünümü</Badge>}
          {isAssistant && <Badge color="teal" ml="sm">Asistan Görünümü</Badge>}
        </Title>
        <Button
          variant="light"
          color="orange"
          size="sm"
          leftSection={<IconBell size={16} />}
          onClick={() => checkSpecialDays(true)} 
        >
          Özel Günleri Kontrol Et
        </Button>
      </Flex>

      {isDoctor ? (
  <>
    <Group
      gap="lg"
      justify="end"
      mt="xs"
      style={{
        opacity: 0.8,
      }}
    >
      <Group gap={4}>
        <IconCurrencyDollar size={14} color={theme.colors.green[6]} stroke={1.5} />
        <Text size="xs" c="dimmed">
          USD/TRY:{" "}
          <Text component="span" fw={600} c="green">
            {currencyLoading ? "..." : `₺${currencyData.usd}`}
          </Text>
        </Text>
      </Group>

      <Group gap={4}>
        <IconCurrencyEuro size={14} color={theme.colors.blue[6]} stroke={1.5} />
        <Text size="xs" c="dimmed">
          EUR/TRY:{" "}
          <Text component="span" fw={600} c="blue">
            {currencyLoading ? "..." : `₺${currencyData.eur}`}
          </Text>
        </Text>
      </Group>

      <Text size="xs" c="dimmed">
        Son güncelleme: {currencyData.lastUpdated}
      </Text>
    </Group>

    <Group
      align="center"
      justify="flex-end"
      gap="lg"
      mb="sm"
      style={{
        backgroundColor: theme.colors.gray[0],
        borderRadius: theme.radius.md,
        padding: "6px 12px",
      }}
    >
      <Group align="center" gap={6}>
        <IconUsers size={14} color={theme.colors.blue[6]} stroke={1.5} />
        <Text size="xs" c="dimmed">Toplam Hasta:</Text>
        <Text size="xs" fw={600} c="blue">{loading ? "..." : patientCount}</Text>
      </Group>

      <Group align="center" gap={6}>
        <IconHeartPlus size={14} color={theme.colors.orange[6]} stroke={1.5} />
        <Text size="xs" c="dimmed">Tedavi:</Text>
        <Text size="xs" fw={600} c="orange">{loading ? "..." : treatmentCount}</Text>
      </Group>

      <Group align="center" gap={6}>
        <IconCalendarEvent size={14} color={theme.colors.violet[6]} stroke={1.5} />
        <Text size="xs" c="dimmed">Randevu:</Text>
        <Text size="xs" fw={600} c="violet">{loading ? "..." : allAppointments.length}</Text>
      </Group>
    </Group>
  </>
  
) : (
  
  <SimpleGrid cols={{ base: 1, sm: 2, md: 7 }} spacing="md" mb="sm">
    <StatsCard
      title="Toplam Hasta"
      value={loading ? "..." : patientCount.toString()}
      icon={<IconUsers size={24} color={theme.colors.blue[6]} stroke={1.5} />}
    />
    <StatsCard
      title="Tedavi Sayısı"
      value={loading ? "..." : treatmentCount.toString()}
      icon={<IconHeartPlus size={24} color={theme.colors.orange[6]} />}
    />
    <StatsCard
      title="Randevu Sayısı"
      value={loading ? "..." : allAppointments.length.toString()}
      icon={<IconCalendarEvent size={24} color={theme.colors.violet[6]} stroke={1.5} />}
    />
    <StatsCard
      title="Aylık Gelir"
      value={loading ? "..." : `₺${monthlyIncome.toLocaleString("tr-TR")}`}
      icon={<IconCurrencyLira size={24} color={theme.colors.green[6]} stroke={1.5} />}
    />
    <StatsCard
      title="Aylık Gider"
      value={loading ? "..." : `₺${monthlyExpense.toLocaleString("tr-TR")}`}
      icon={<IconCurrencyLira size={24} color={theme.colors.red[6]} stroke={1.5} />}
    />
    <StatsCard
      title="USD/TRY"
      value={`₺${currencyData.usd}`}
      icon={<IconCurrencyDollar size={24} color={theme.colors.green[6]} stroke={1.5} />}
      subtitle={`Son güncelleme: ${currencyData.lastUpdated}`}
      loading={currencyLoading}
    />
    <StatsCard
      title="EUR/TRY"
      value={`₺${currencyData.eur}`}
      icon={<IconCurrencyEuro size={24} color={theme.colors.blue[6]} stroke={1.5} />}
      subtitle={`Son güncelleme: ${currencyData.lastUpdated}`}
      loading={currencyLoading}
    />
  </SimpleGrid>
)}

      <Grid gutter="md">
        <Grid.Col span={{ base: 12, md: isDoctor ? 8 : 8 }}>
          <Stack justify="space-between">
            <Paper withBorder p="md" radius="md" mb="md">
              <TextInput 
                placeholder="Hasta adı veya TC numarası ile ara..." 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.currentTarget.value)} 
                mb="md" 
              />
              <Group gap="xs">
                <Title order={4}>Randevular</Title>
                <Tooltip
                  label={
                    <div style={{ color: '#000' }}>
                      <div>
                        <span style={{ color: '#d11507', fontWeight: 600 }}>● Kırmızı:</span> Randevu tarihi geçmiş hastalar
                      </div>
                      <div>
                        <span style={{ color: '#000', fontWeight: 600 }}>● Siyah:</span> Aktif randevular
                      </div>
                    </div>
                  }
                  multiline
                  w={280}
                  withArrow
                  position="right"
                  color="gray.2"
                >
                  <ActionIcon variant="subtle" color="gray" size="sm">
                    <IconInfoCircle size={18} />
                  </ActionIcon>
                </Tooltip>
              </Group>
              <Table verticalSpacing="md">
              <thead>
                <tr>
                  <th style={{ fontWeight: 700, textAlign: 'left' }}>Hasta</th>
                  <th style={{ fontWeight: 700, textAlign: 'left' }}>Tipi</th>
                  <th style={{ fontWeight: 700, textAlign: 'left' }}>Tarih</th>
                  <th style={{ fontWeight: 700, textAlign: 'left' }}>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.length > 0 ? filteredAppointments.map((appt, i) => {
                  const isPast = new Date(appt.start) < new Date();
                  const condition = appt.originalData?.patient_condition;

                  const conditionLabel = condition === "hard"
                    ? "Kooperasyon Düzeyi: Zor 🟥"
                    : condition === "medium"
                    ? "Kooperasyon Düzeyi: Orta 🟧"
                    : condition === "easy"
                    ? "Kooperasyon Düzeyi: Kolay 🟩"
                    : "Durum bilgisi bulunamadı";

                  return (
                    <tr key={i} style={{ cursor: "pointer", backgroundColor: "#fff" }}>
                      <td style={{ color: isPast ? "#d11507" : "inherit", cursor: 'pointer' }}>
                        <Tooltip
                          label={conditionLabel}
                          withArrow
                          transitionProps={{ transition: 'fade', duration: 150 }}
                        >
                          <span onClick={() => navigate(`/patients/${appt.originalData.patient_id}`)}>
                            {`${appt.originalData.patient_first_name || ''} ${appt.originalData.patient_last_name || ''}`.trim() || appt.title}
                          </span>
                        </Tooltip>
                      </td>
                      <td style={{ color: isPast ? "#d11507" : "inherit" }}>
                        {appt.originalData.appointment_type}
                      </td>
                      <td style={{ color: isPast ? "#d11507" : "inherit" }}>
                        {formatDateTime(appt.start)}
                      </td>
                      <td>
                        <Flex gap={8}>
                          <ActionIcon
                            color="yellow"
                            variant="filled"
                            radius="xl"
                            onClick={() => navigate(`/appointments/${appt.originalData.id}/edit`)}
                            title="Düzenle"
                          >
                            <IconPencil size={18} />
                          </ActionIcon>
                          <ActionIcon
                            color="red"
                            variant="filled"
                            radius="xl"
                            onClick={() => {
                              setSelectedAppointmentId(appt.originalData.id);
                              setDeleteModalOpen(true);
                            }}
                            title="Sil"
                          >
                            <IconTrash size={18} />
                          </ActionIcon>
                        </Flex>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={4}>
                      <Center>
                        <Text color="dimmed" size="sm" py="md">
                          {loading ? <Loader size="sm" /> : "Aranan randevu bulunamadı."}
                        </Text>
                      </Center>
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>

              <Flex justify="flex-end" mt="md">
                <Button variant="light" onClick={() => navigate("/appointments")}>Tümünü Gör</Button>
              </Flex>
            </Paper>
            
            <div style={{marginTop: theme.spacing.md}}>
                <WeeklyCalendar 
                    appointments={allAppointments} 
                    navigate={navigate}
                    allPatients={allPatients}
                    allDoctors={allDoctors}
                    onMaximize={() => setFullCalendarModalOpen(true)}
                    onPatientSelect={handlePatientSelectionForDetails}
                />
            </div>
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          <Stack gap="md">
            {isDoctor && (
              <Card withBorder p="md" radius="md">
                <Title order={4} mb="md">Tedavi Dağılımı</Title>
                <TreatmentDistributionPieChart treatments={treatments} treatmentTypes={treatmentTypes} /> 
              </Card>
            )}
            
            {isDoctor && (
              <Card withBorder p="md" radius="md">
                <Group justify="space-between" mb="sm">
                  <Title order={4}>Yaklaşan Doğum Günleri</Title>
                  <Button size="xs" variant="outline" onClick={fetchBirthdayPatients}>Yenile</Button>
                </Group>
                <Stack gap="xs" style={{ maxHeight: 200, overflowY: "auto" }}>
                  {birthdayPatients.length > 0 ? (
                    birthdayPatients.map(patient => (
                      <Alert
                        key={patient.id}
                        icon={patient.isToday ? <span style={{ fontSize: '18px' }}>🎉</span> : <span style={{ fontSize: '18px' }}>🎂</span>}
                        title={`${patient.first_name} ${patient.last_name}`}
                        color={patient.isToday ? "pink" : "blue"}
                        variant="light"
                        radius="md"
                        onClick={() => navigate(`/patients/${patient.id}`)} style={{cursor: 'pointer'}}
                      >
                        <Text size="sm">
                          {patient.isToday 
                            ? `Bugün ${patient.upcomingAge} yaşına giriyor! 🎉` 
                            : `${patient.daysUntilBirthday} gün kaldı! (${patient.upcomingAge} yaş)`}
                        </Text>
                      </Alert>
                    ))
                  ) : (
                    <Alert icon={<IconInfoCircle size={16} />} title="Bilgi" color="teal" variant="light">
                      Önümüzdeki 7 gün içinde doğum günü olan hasta bulunmamaktadır.
                    </Alert>
                  )}
                </Stack>
              </Card>
            )}

            {!isDoctor && (
              <>
                <Card withBorder p="md" radius="md">
                  <Title order={4} mb="md">Tedavi Dağılımı</Title>
                  <TreatmentDistributionPieChart treatments={treatments} treatmentTypes={treatmentTypes} /> 
                </Card>

                <Card withBorder p="md" radius="md">
                  <Group justify="space-between" mb="sm">
                    <Title order={4}>Borçlu Hastalar</Title>
                    <Button size="xs" variant="outline" onClick={fetchDebtors}>Yenile</Button>
                  </Group>
                  <Stack gap="xs" style={{ maxHeight: 200, overflowY: "auto" }}>
                    {loadingDebtors ? (
                        <Center py="xl"><Loader size="sm" /></Center>
                    ) : debtorList.length > 0 ? (
                      debtorList.slice(0, 5).map(debtor => (
                        <Flex key={debtor.id} justify="space-between" align="center" p={8} style={{ borderBottom: '1px solid #eee' }}>
                          <Text size="sm" onClick={() => navigate("/finance")} style={{cursor: 'pointer', textDecoration: 'underline'}}>{debtor.patient}</Text>
                          <Badge color="red" variant="light">₺{debtor.amount.toLocaleString("tr-TR")}</Badge>
                        </Flex>
                      ))
                    ) : (
                      <Alert icon={<IconInfoCircle size={16} />} title="Harika!" color="green" variant="light">
                        Sistemde borçlu hasta bulunmamaktadır.
                      </Alert>
                    )}
                  </Stack>
                  <Flex justify="flex-end" mt="md">
                    <Button variant="light" size="xs" onClick={() => navigate("/finance")}>Tüm Borçları Gör</Button>
                  </Flex>
                </Card>

                <Card withBorder p="md" radius="md">
                  <Group justify="space-between" mb="sm">
                    <Title order={4}>Yaklaşan Doğum Günleri</Title>
                    <Button size="xs" variant="outline" onClick={fetchBirthdayPatients}>Yenile</Button>
                  </Group>
                  <Stack gap="xs" style={{ maxHeight: 200, overflowY: "auto" }}>
                    {birthdayPatients.length > 0 ? (
                      birthdayPatients.map(patient => (
                        <Alert
                          key={patient.id}
                          icon={patient.isToday ? <span style={{ fontSize: '18px' }}>🎉</span> : <span style={{ fontSize: '18px' }}>🎂</span>}
                          title={`${patient.first_name} ${patient.last_name}`}
                          color={patient.isToday ? "pink" : "blue"}
                          variant="light"
                          radius="md"
                          onClick={() => navigate(`/patients/${patient.id}`)} style={{cursor: 'pointer'}}
                        >
                          <Text size="sm">
                            {patient.isToday 
                              ? `Bugün ${patient.upcomingAge} yaşına giriyor! 🎉` 
                              : `${patient.daysUntilBirthday} gün kaldı! (${patient.upcomingAge} yaş)`}
                          </Text>
                        </Alert>
                      ))
                    ) : (
                      <Alert icon={<IconInfoCircle size={16} />} title="Bilgi" color="teal" variant="light">
                        Önümüzdeki 7 gün içinde doğum günü olan hasta bulunmamaktadır.
                      </Alert>
                    )}
                  </Stack>
                </Card>
              </>
            )}
          </Stack>
        </Grid.Col>
      </Grid>

      <Modal
        opened={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Randevu Silme Onayı"
        centered
      >
        <Text>Bu randevuyu kalıcı olarak silmek istediğinizden emin misiniz?</Text>
        <Text color="red" fw={700} mt="sm">Bu işlem geri alınamaz.</Text>
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setDeleteModalOpen(false)}>
            Vazgeç
          </Button>
          <Button color="red" onClick={handleDelete} leftSection={<IconTrash size={18} />}>
            Sil
          </Button>
        </Group>
      </Modal>
      
      <AIBotPopup 
        userId={user?.id || 0} 
      />
    </Container>
  );
};

export default Dashboard;