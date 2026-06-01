export interface User {
  id: string; // Student ID or Member ID
  qrCode: string; // Matches ID for scanning simplicity or specific code
  name: string;
  photo?: string; // base64 encoded photo or placeholder
  designation: string; // Grade level, Class, or Role
  category: string; // e.g. "Student", "Staff", "Guest"
  mobile: string;
  parentName: string;
  address: string;
  joiningDate: string; // YYYY-MM-DD
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export type SectionType =
  | 'Reading & Learning'
  | 'Book Issue/Return'
  | 'Creative Activities'
  | 'Mind Games'
  | 'Darts & Fun Games'
  | 'Robotics & AI for Kids'
  | 'Performing Stage'
  | 'Speed & Focus Activities'
  | 'Other';

export type PurposeType =
  | 'Reading'
  | 'Book Issue'
  | 'Book Return'
  | 'Activity'
  | 'Games'
  | 'Other';

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  userCategory: string;
  userDesignation: string;
  checkInTime: string; // ISO String
  checkOutTime?: string; // ISO String
  section: SectionType;
  purpose: PurposeType;
  date: string; // YYYY-MM-DD
  durationMinutes?: number; // Calculated on Check Out
}

export interface LibrarySettings {
  libraryName: string;
  libraryTagline: string;
  contactDetails: string;
  logoUrl?: string; // custom logo fallback
}

export interface AdminUser {
  username: string;
  role: 'Admin' | 'Staff';
}

export interface DashboardStats {
  todayTotalVisitors: number;
  currentlyInside: number;
  checkedInToday: number;
  checkedOutToday: number;
  sectionWiseCount: Record<string, number>;
  attendanceGraphData: Array<{
    date: string;
    visitors: number;
    checkIns: number;
    checkOuts: number;
  }>;
  recentScans: Array<AttendanceRecord & { userPhoto?: string }>;
}
