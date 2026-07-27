import {
  LayoutDashboard,
  GraduationCap,
  Users,
  School,
  CalendarCheck,
  ClipboardList,
  Wallet,
  Settings,
} from 'lucide-react';

export const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/students', label: 'Students', icon: GraduationCap },
  { to: '/teachers', label: 'Teachers', icon: Users },
  { to: '/classes', label: 'Classes', icon: School },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/grades', label: 'Grades', icon: ClipboardList },
  { to: '/fees', label: 'Fees', icon: Wallet },
  { to: '/settings', label: 'Settings', icon: Settings },
];
