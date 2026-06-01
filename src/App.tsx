import React, { useState, useEffect } from 'react';
import { 
  LibrarySettings, 
  User, 
  AttendanceRecord, 
  DashboardStats, 
  AdminUser, 
  SectionType, 
  PurposeType 
} from './types';
import sfx from './utils/audio';

// Components
import { KidopiaLogo } from './components/KidopiaLogo';
import { DashboardView } from './components/DashboardView';
import { QRScannerView } from './components/QRScannerView';
import { UserManagementView } from './components/UserManagementView';
import { ExcelImportExportView } from './components/ExcelImportExportView';
import { ReportsView } from './components/ReportsView';
import { AdminPanelView } from './components/AdminPanelView';

// Icons
import { 
  LayoutDashboard, 
  QrCode, 
  Users, 
  FileSpreadsheet, 
  BookOpen, 
  Sliders, 
  LogIn, 
  LogOut, 
  HelpCircle,
  AlertTriangle,
  X,
  Sparkles,
  PhoneCall
} from 'lucide-react';

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<'dashboard' | 'scanner' | 'users' | 'excel' | 'reports' | 'admin'>('dashboard');

  // Master Data States
  const [settings, setSettings] = useState<LibrarySettings>({
    libraryName: "Kidopia Library & Activity Center",
    libraryTagline: "Learn • Play • Grow",
    contactDetails: "Contact: +91 98765 43210 | Location: Baner, Pune"
  });

  const [stats, setStats] = useState<DashboardStats>({
    todayTotalVisitors: 0,
    currentlyInside: 0,
    checkedInToday: 0,
    checkedOutToday: 0,
    sectionWiseCount: {},
    attendanceGraphData: [],
    recentScans: []
  });

  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<AttendanceRecord[]>([]);

  // Auth States
  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => {
    const saved = localStorage.getItem('kidopia_admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Login Trigger Dialog
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [pendingTabRedirect, setPendingTabRedirect] = useState<any>(null);

  // General Loading Indicator
  const [isLoading, setIsLoading] = useState(true);

  // 1. Data Fetch Controllers
  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch (e) {
      console.warn("Settings fetch failed:", e);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.warn("Stats fetch failed:", e);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setAllUsers(data);
      }
    } catch (e) {
      console.warn("Users fetch failed:", e);
    }
  };

  const fetchAttendanceLogs = async () => {
    try {
      const res = await fetch('/api/attendance');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (e) {
      console.warn("Attendance fetch failed:", e);
    }
  };

  const loadAllStates = async () => {
    setIsLoading(true);
    await Promise.all([
      fetchSettings(),
      fetchStats(),
      fetchUsers(),
      fetchAttendanceLogs()
    ]);
    setIsLoading(false);
  };

  useEffect(() => {
    loadAllStates();
  }, []);

  // 2. Authentication Logic
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      // Successful login
      const loggedUser: AdminUser = data.user;
      setAdminUser(loggedUser);
      localStorage.setItem('kidopia_admin_user', JSON.stringify(loggedUser));
      setShowLoginModal(false);
      setLoginUsername('');
      setLoginPassword('');

      // If they were trying to access a restricted tab, send them there
      if (pendingTabRedirect) {
        setActiveTab(pendingTabRedirect);
        setPendingTabRedirect(null);
      }
    } catch (err: any) {
      setLoginError(err.message || "Invalid credentials. Please use admin/admin123 or staff/staff123.");
      sfx.playError();
    }
  };

  const handleLogout = () => {
    setAdminUser(null);
    localStorage.removeItem('kidopia_admin_user');
    setActiveTab('dashboard');
  };

  // 3. REST API CRUD Wrapper actions
  const handleAddUser = async (userPayload: Omit<User, 'createdAt'>): Promise<boolean> => {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userPayload)
      });
      if (res.ok) {
        await Promise.all([fetchUsers(), fetchStats()]);
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleUpdateUser = async (userId: string, data: Partial<User>): Promise<boolean> => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        await Promise.all([fetchUsers(), fetchStats()]);
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleDeleteUser = async (userId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await Promise.all([fetchUsers(), fetchStats()]);
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleImportUsers = async (newUsers: any[]): Promise<{ success: number; failed: number; errors: string[] }> => {
    try {
      const res = await fetch('/api/users/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ users: newUsers })
      });
      const data = await res.json();
      await Promise.all([fetchUsers(), fetchStats()]);
      return data.report || { success: 0, failed: 0, errors: [] };
    } catch (err: any) {
      return { success: 0, failed: 1, errors: [err.message] };
    }
  };

  const handleUpdateSettings = async (newSettingsPayload: LibrarySettings): Promise<boolean> => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettingsPayload)
      });
      if (res.ok) {
        const result = await res.json();
        setSettings(result.settings);
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleChangePassword = async (oldP: string, newP: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: adminUser?.username || 'admin', oldPassword: oldP, newPassword: newP })
      });
      return res.ok;
    } catch (err) {
      return false;
    }
  };

  const handleTriggerBackup = () => {
    window.open('/api/admin/backup', '_blank');
  };

  const handleRestoreBackup = async (backupContent: any): Promise<{ success: number; failed: number } | null> => {
    try {
      const res = await fetch('/api/admin/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backupContent)
      });
      if (res.ok) {
        const result = await res.json();
        await loadAllStates();
        return { success: result.stats.usersCount, failed: 0 };
      }
      return null;
    } catch (err) {
      console.error(err);
      return null;
    }
  };

  // Quick scan trigger from dashboard user clicks
  const handleQuickSimulateScan = async (qrCode: string, section?: SectionType, purpose?: PurposeType) => {
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrCode, section, purpose })
      });
      if (res.ok) {
        await Promise.all([fetchStats(), fetchAttendanceLogs()]);
      }
    } catch (err) {
      console.warn(err);
    }
  };

  // Navigation tab intercept (locks restriction tabs behind authentication box)
  const handleTabClick = (tabId: typeof activeTab) => {
    const isProtected = ['users', 'excel', 'reports', 'admin'].includes(tabId);
    if (isProtected && !adminUser) {
      setPendingTabRedirect(tabId);
      setShowLoginModal(true);
    } else {
      setActiveTab(tabId);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-slate-50/50">

      {/* 1. Header Banner & Identity */}
      <header className="bg-white border-b border-orange-100 shadow-xs max-w-7xl mx-auto w-full sticky top-0 z-40 px-4 md:px-6 py-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-2">
            <KidopiaLogo size="md" />
          </div>

          {/* Quick Stats banner or active account */}
          <div className="flex items-center gap-4">
            
            {/* Quick Location label */}
            <div className="hidden lg:flex items-center gap-1.5 text-[11px] font-bold text-slate-400 bg-slate-50 py-1.5 px-3 rounded-xl">
              <PhoneCall className="h-4 w-4 text-orange-500 animate-pulse" />
              <span>{settings.contactDetails || "Locate us Baner, Pune"}</span>
            </div>

            {adminUser ? (
              <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 p-1.5 rounded-2xl">
                <div className="h-7 w-7 rounded-lg bg-indigo-650 text-white font-display text-[10px] font-black flex items-center justify-center shrink-0 uppercase">
                  {adminUser.username.slice(0, 2)}
                </div>
                <div className="text-left leading-none font-sans">
                  <span className="text-[10px] uppercase font-black text-slate-400 leading-none">Security role</span>
                  <span className="text-[11px] font-bold text-slate-700 block mt-0.5 capitalize">{adminUser.role} ({adminUser.username})</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1 px-2.5 ml-2 rounded-lg bg-white border border-indigo-200 text-indigo-700 font-extrabold text-[10px] hover:bg-slate-50 flex items-center gap-1 cursor-pointer transition-all"
                  title="Log out from console"
                >
                  <LogOut className="h-3 w-3" />
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setPendingTabRedirect(null);
                  setShowLoginModal(true);
                }}
                className="px-4.5 py-2.5 bg-slate-800 hover:bg-slate-950 text-white rounded-2xl text-[11px] font-black tracking-wide flex items-center gap-1.5 cursor-pointer shadow-sm animate-pulse"
              >
                <LogIn className="h-3.5 w-3.5 text-[#FFAE34]" />
                STAFF LOG IN
              </button>
            )}
          </div>

        </div>
      </header>

      {/* 2. Horizontal Navigation Center Menu */}
      <nav className="bg-[#1e293b] text-white max-w-7xl mx-auto w-full px-4 py-2.5 flex flex-wrap gap-2 justify-center border-t border-slate-700">
        <button
          onClick={() => handleTabClick('dashboard')}
          className={`px-4.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'dashboard'
              ? 'bg-[#FF5C5C] text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          Dashboard
        </button>

        <button
          onClick={() => handleTabClick('scanner')}
          className={`px-4.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'scanner'
              ? 'bg-[#FFAE34] text-orange-950'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <QrCode className="h-4 w-4" />
          QR Live Scan Station
        </button>

        <button
          onClick={() => handleTabClick('users')}
          className={`px-4.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer relative ${
            activeTab === 'users'
              ? 'bg-[#48C056] text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Users className="h-4 w-4" />
          Kids Directory
          {!adminUser && <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-orange-500 border border-[#1e293b]" title="Authentication Restricted" />}
        </button>

        <button
          onClick={() => handleTabClick('excel')}
          className={`px-4.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer relative ${
            activeTab === 'excel'
              ? 'bg-[#3A86FF] text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          Excel Bulk Sync
          {!adminUser && <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-orange-500 border border-[#1e293b]" title="Authentication Restricted" />}
        </button>

        <button
          onClick={() => handleTabClick('reports')}
          className={`px-4.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer relative ${
            activeTab === 'reports'
              ? 'bg-[#8338EC] text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Reports & Logs
          {!adminUser && <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-orange-500 border border-[#1e293b]" title="Authentication Restricted" />}
        </button>

        <button
          onClick={() => handleTabClick('admin')}
          className={`px-4.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer relative ${
            activeTab === 'admin'
              ? 'bg-slate-600 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Sliders className="h-4 w-4" />
          Admin Panel
          {!adminUser && <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-orange-500 border border-[#1e293b]" title="Authentication Restricted" />}
        </button>
      </nav>

      {/* 3. Main Body Core Render Workspace */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl p-6 border-2 border-dashed text-slate-400">
            <span className="h-10 w-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4" />
            <span className="font-display font-medium text-slate-800 text-base">Polling Database state ...</span>
            <p className="text-xs text-slate-400 mt-1">Reading Kidopia configuration variables securely</p>
          </div>
        ) : (
          <div className="animate-fade-in">
            {activeTab === 'dashboard' && (
              <DashboardView
                stats={stats}
                allUsers={allUsers}
                onSearchSelectUser={(u) => handleTabClick('users')}
                onQuickSimulateScan={handleQuickSimulateScan}
              />
            )}

            {activeTab === 'scanner' && (
              <QRScannerView
                allUsers={allUsers}
                onScanSuccess={async () => {
                  await Promise.all([fetchStats(), fetchAttendanceLogs()]);
                }}
              />
            )}

            {activeTab === 'users' && (
              <UserManagementView
                users={allUsers}
                onAddUser={handleAddUser}
                onUpdateUser={handleUpdateUser}
                onDeleteUser={handleDeleteUser}
              />
            )}

            {activeTab === 'excel' && (
              <ExcelImportExportView
                users={allUsers}
                onImportUsers={handleImportUsers}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                logs={logs}
                allUsers={allUsers}
              />
            )}

            {activeTab === 'admin' && (
              <AdminPanelView
                settings={settings}
                adminUser={adminUser}
                onUpdateSettings={handleUpdateSettings}
                onChangePassword={handleChangePassword}
                onTriggerBackup={handleTriggerBackup}
                onRestoreBackup={handleRestoreBackup}
              />
            )}
          </div>
        )}
      </main>

      {/* 4. Footer credits banner */}
      <footer className="bg-slate-900 text-slate-400 mt-auto py-8 text-center text-xs font-semibold leading-relaxed px-4 max-w-7xl mx-auto w-full border-t border-slate-800">
        <span className="text-white font-display block text-sm font-black mb-1 select-none">
          KIDOPIA LIBRARY & ACTIVITY CENTER
        </span>
        <span className="text-[#FFAE34] block font-mono text-[10px] uppercase font-bold tracking-widest mb-3.5">
          Learn • Play • Grow
        </span>
        <p className="max-w-2xl mx-auto text-slate-500 text-[11px]">
          Designed with a child-friendly visual scheme for Kidopia Baner center. Double check to ensure camera access permissions are enabled on your school's QR scanners for real-time web scans.
        </p>
        <div className="text-[10px] mt-4 font-bold text-slate-600 font-sans uppercase">
          &copy; {new Date().getFullYear()} Kidopia. All rights reserved.
        </div>
      </footer>

      {/* 5. Authorization Lock Dialog Pop-up */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full border-4 border-indigo-500 overflow-hidden shadow-2xl animate-scale-up">
            
            <div className="bg-indigo-50/50 p-4 border-b border-indigo-100 flex items-center justify-between">
              <span className="font-display font-black text-indigo-950 text-sm flex items-center gap-1.5">
                <Lock className="h-4.5 w-4.5 text-indigo-600 animate-pulse" />
                Staff Authentication Required
              </span>
              <button
                onClick={() => {
                  setShowLoginModal(false);
                  setPendingTabRedirect(null);
                }}
                className="p-1 hover:bg-indigo-100 text-slate-400 hover:text-slate-600 rounded-full transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-left">
              <p className="text-xs text-slate-400 leading-normal font-medium">
                The section you of this kid-friendly workspace is password protected to secure student profile records and database configs from accidental modifications.
              </p>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {loginError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold rounded-xl flex items-start gap-1.5 leading-snug">
                    <AlertTriangle className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" />
                    <span>{loginError}</span>
                  </div>
                )}

                <div className="space-y-3.5 text-xs font-bold text-slate-600">
                  <div>
                    <label className="block mb-1">Pass-key Username</label>
                    <input
                      type="text"
                      placeholder="Enter 'admin' or 'staff'"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block mb-1">Security Password</label>
                    <input
                      type="password"
                      placeholder="Enter administrator password..."
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowLoginModal(false);
                      setPendingTabRedirect(null);
                    }}
                    className="flex-1 py-2.5 border text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-extrabold cursor-pointer transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-sm cursor-pointer transition-all active:scale-98"
                  >
                    Unlock Section
                  </button>
                </div>
              </form>

              <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-bold flex items-center justify-between">
                <span>Standard Username Key: admin / staff</span>
                <span>Default Password: admin123</span>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
