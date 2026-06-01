import React, { useState } from 'react';
import { DashboardStats, User, SectionType, PurposeType } from '../types';
import { 
  Users, 
  MapPin, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Search, 
  UserPlus, 
  Activity, 
  Clock,
  Compass,
  FileSpreadsheet,
  Layers,
  Sparkles
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';

interface DashboardViewProps {
  stats: DashboardStats;
  allUsers: User[];
  onSearchSelectUser: (user: User) => void;
  onQuickSimulateScan: (qrCode: string, section?: SectionType, purpose?: PurposeType) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  allUsers,
  onSearchSelectUser,
  onQuickSimulateScan
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Localized Search across users
  const filteredUsers = searchQuery.trim()
    ? allUsers.filter(u => 
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.mobile.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.qrCode.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5)
    : [];

  // Child-friendly color mapping for sections which matches Kidopia's vibrant palette
  const SECTION_COLORS: Record<string, string> = {
    'Reading & Learning': '#4E65FF', // blue
    'Book Issue/Return': '#FF5C5C', // red/pink
    'Creative Activities': '#FFAE34', // orange
    'Mind Games': '#8338EC', // purple
    'Darts & Fun Games': '#3A86FF', // royal blue
    'Robotics & AI for Kids': '#2EC4B6', // teal/green
    'Performing Stage': '#FF2D55', // raspberry
    'Speed & Focus Activities': '#48C056', // lime green
    'Other': '#718096'             // slate
  };

  const getSectionBg = (sec: string) => {
    return SECTION_COLORS[sec] || '#4A5568';
  };

  // Convert stats object format to Recharts-friendly arrays
  const sectionChartData = Object.entries(stats.sectionWiseCount).map(([name, count]) => ({
    name,
    count: count as number,
    fill: getSectionBg(name)
  })).sort((a, b) => (b.count as number) - (a.count as number));

  return (
    <div className="space-y-6">
      
      {/* 1. Quick search and lookup bar */}
      <div className="bg-white rounded-3xl p-5 border-4 border-cyan-400 shadow-xs relative overflow-hidden">
        
        {/* Playful background detail */}
        <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-cyan-100/40 shrink-0 pointer-events-none" />

        <div className="relative">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="font-display font-black text-slate-800 text-lg flex items-center gap-2">
                <Search className="h-5 w-5 text-cyan-500 animate-pulse" />
                Who is visiting today?
              </span>
              <p className="text-xs text-slate-400 mt-1">Search immediately by student ID, parents name, mobile, or scanning code.</p>
            </div>
            
            <div className="relative w-full sm:max-w-xs">
              <input
                type="text"
                placeholder="Type name, ID KID-XXXX, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border-2 border-slate-200 hover:border-slate-300 rounded-2xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-cyan-400 focus:bg-white"
              />
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            </div>
          </div>

          {/* Prompted Search Results index overlay */}
          {searchQuery && (
            <div className="absolute z-30 left-0 right-0 mt-3 bg-white rounded-2xl border-2 border-cyan-200 shadow-xl overflow-hidden divide-y divide-slate-100 animate-slide-down">
              <div className="bg-cyan-50 py-1.5 px-4 text-[10px] font-black text-cyan-800 tracking-wider">
                SEARCH MATCHES ({filteredUsers.length})
              </div>
              
              {filteredUsers.map((user) => (
                <div
                  key={user.id}
                  onClick={() => {
                    onSearchSelectUser(user);
                    setSearchQuery('');
                  }}
                  className="p-3.5 hover:bg-slate-50 transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-kids-rainbow text-white font-display text-sm font-black flex items-center justify-center uppercase shadow-xs">
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <span className="font-display font-bold text-slate-900 group-hover:text-cyan-600">
                        {user.name}
                      </span>
                      <div className="flex gap-2 text-[10px] font-medium text-slate-400 mt-0.5">
                        <span>ID: <strong className="font-mono">{user.id}</strong></span>
                        <span>•</span>
                        <span>Class: <strong>{user.designation}</strong></span>
                        <span>•</span>
                        <span>Parent: <strong>{user.parentName}</strong></span>
                      </div>
                    </div>
                  </div>

                  <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                    user.status === 'Active'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {user.status}
                  </span>
                </div>
              ))}

              {filteredUsers.length === 0 && (
                <div className="p-5 text-center text-xs text-slate-400 font-medium">
                  No matching kids or staff found inside Kidopia registry directory.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. Big child-friendly statistics KPI panel cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* KPI 1: Today's Visitors */}
        <div className="bg-white rounded-3xl p-4 md:p-5 border-4 border-[#FF3B30] shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 bg-red-100 text-[#FF3B30] rounded-xl">
              <Users className="h-5 w-5" />
            </div>
            <span className="text-[10px] uppercase font-black text-[#FF3B30] tracking-widest pl-1 bg-red-50 py-0.5 px-2 rounded-sm select-none">
              Today
            </span>
          </div>
          <div>
            <span className="text-3xl md:text-4xl font-black font-display text-slate-900 block leading-none">
              {stats.todayTotalVisitors}
            </span>
            <span className="text-xs font-bold text-slate-500 mt-1 block">
              Total Visitors Today
            </span>
          </div>
          <div className="absolute right-0 bottom-0 opacity-10 font-display font-black text-7xl select-none leading-none -mb-3 -mr-1">
            KV
          </div>
        </div>

        {/* KPI 2: Currently Inside */}
        <div className="bg-white rounded-3xl p-4 md:p-5 border-4 border-[#FF9500] shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 bg-orange-100 text-[#FF9500] rounded-xl relative">
              <MapPin className="h-5 w-5" />
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-orange-600 animate-ping" />
            </div>
            <span className="text-[10px] uppercase font-black text-[#FF9500] tracking-widest pl-1 bg-orange-50 py-0.5 px-2 rounded-sm select-none">
              Inside
            </span>
          </div>
          <div>
            <span className="text-3xl md:text-4xl font-black font-display text-slate-900 block leading-none flex items-baseline gap-1.5">
              {stats.currentlyInside}
              <span className="text-xs font-medium text-slate-400">kids/staff</span>
            </span>
            <span className="text-xs font-bold text-slate-500 mt-1 block">
              Currently in Library
            </span>
          </div>
          <div className="absolute right-0 bottom-0 opacity-10 font-display font-black text-7xl select-none leading-none -mb-3 -mr-1">
            IN
          </div>
        </div>

        {/* KPI 3: Check-Ins */}
        <div className="bg-white rounded-3xl p-4 md:p-5 border-4 border-[#34C759] shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 bg-emerald-100 text-[#34C759] rounded-xl">
              <ArrowUpRight className="h-5 w-5" />
            </div>
            <span className="text-[10px] uppercase font-black text-emerald-800 tracking-widest pl-1 bg-emerald-50 py-0.5 px-2 rounded-sm select-none font-sans">
              Entries
            </span>
          </div>
          <div>
            <span className="text-3xl md:text-4xl font-black font-display text-slate-900 block leading-none">
              {stats.checkedInToday}
            </span>
            <span className="text-xs font-bold text-slate-500 mt-1 block">
              Logged Quick Check-ins
            </span>
          </div>
          <div className="absolute right-0 bottom-0 opacity-10 font-display font-black text-7xl select-none leading-none -mb-3 -mr-1">
            OK
          </div>
        </div>

        {/* KPI 4: Check-Outs */}
        <div className="bg-white rounded-3xl p-4 md:p-5 border-4 border-[#9333EA] shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 bg-purple-100 text-[#9333EA] rounded-xl">
              <ArrowDownLeft className="h-5 w-5" />
            </div>
            <span className="text-[10px] uppercase font-black text-[#9333EA] tracking-widest pl-1 bg-purple-50 py-0.5 px-2 rounded-sm select-none">
              Exits
            </span>
          </div>
          <div>
            <span className="text-3xl md:text-4xl font-black font-display text-slate-900 block leading-none">
              {stats.checkedOutToday}
            </span>
            <span className="text-xs font-bold text-slate-500 mt-1 block">
              Checked Out Today
            </span>
          </div>
          <div className="absolute right-0 bottom-0 opacity-10 font-display font-black text-7xl select-none leading-none -mb-3 -mr-1">
            BYE
          </div>
        </div>

      </div>

      {/* 3. Graphical Trends and Analytics section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: 7 Days Attendance Trend Area Chart */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">Attendance & Visit Trends (Last 7 Days)</h3>
                <p className="text-xs text-slate-400">Showing user check-in volumes and distinct reader histories</p>
              </div>
            </div>
          </div>

          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={stats.attendanceGraphData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4E65FF" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#4E65FF" stopOpacity={0.01}/>
                  </linearGradient>
                  <linearGradient id="colorCheckins" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34C759" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#34C759" stopOpacity={0.01}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  stroke="#94a3b8" 
                  fontSize={10} 
                  fontWeight="bold"
                />
                <YAxis 
                  stroke="#94a3b8" 
                  fontSize={10} 
                  fontWeight="bold"
                  allowDecimals={false}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    borderRadius: '12px', 
                    border: 'none', 
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="visitors" 
                  name="Unique Readers"
                  stroke="#4E65FF" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorVisitors)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="checkIns" 
                  name="Log Check-Ins"
                  stroke="#34C759" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorCheckins)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Section-wise distribution */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-5">
              <div className="p-2 bg-[#FF9500]/10 text-[#FF9500] rounded-xl">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">Current Zone Density</h3>
                <p className="text-xs text-slate-400">Headcount in active sections</p>
              </div>
            </div>

            {sectionChartData.length > 0 ? (
              <div className="space-y-3.5 max-h-[290px] overflow-y-auto pr-1">
                {sectionChartData.map((sec) => (
                  <div key={sec.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span className="flex items-center gap-2">
                        <span 
                          className="h-2 w-2 rounded-full shrink-0" 
                          style={{ backgroundColor: sec.fill }}
                        />
                        {sec.name}
                      </span>
                      <span className="font-mono text-slate-900 bg-slate-50 px-2.5 py-0.5 rounded-lg border border-slate-100">
                        {sec.count} inside
                      </span>
                    </div>
                    {/* Linear Progress bar */}
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500" 
                        style={{ 
                          width: `${Math.min(100, ((sec.count as number) / Math.max(1, stats.currentlyInside)) * 100)}%`,
                          backgroundColor: sec.fill
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400 font-bold flex flex-col items-center gap-2">
                <Compass className="h-8 w-8 text-slate-300 animate-spin" />
                No readers logged in sections at the moment.
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-3.5 mt-4 text-[10px] font-bold text-orange-500 flex items-center justify-between">
            <span>Learn • Play • Grow</span>
            <span className="font-mono bg-orange-50 border border-orange-100 text-orange-700 px-2 py-0.5 rounded-sm">Active Sessions</span>
          </div>
        </div>

      </div>

      {/* 4. Recent scans stream section with photos */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-teal-50 text-teal-600 rounded-xl">
              <Clock className="h-5 w-5 text-teal-500" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">Live Library Scan Activity</h3>
              <p className="text-xs text-slate-400">Updates instantly when physical or simulated badges are tapped</p>
            </div>
          </div>
          
          <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-extrabold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
            <Sparkles className="h-3.5 w-3.5 text-emerald-500 animate-spin" />
            Live Stream
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Kid Details</th>
                <th className="py-3 px-4 text-center">In/Out Status</th>
                <th className="py-3 px-4">Logged Time</th>
                <th className="py-3 px-4">Active Library Section</th>
                <th className="py-3 px-4 text-center">Visit Goal</th>
                <th className="py-3 px-4 text-right">Elapsed Session</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {stats.recentScans.map((record) => {
                const isCheckIn = !record.checkOutTime;
                return (
                  <tr key={record.id} className="hover:bg-slate-50/50 transition-all font-medium text-slate-700">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {record.userPhoto ? (
                          <img
                            src={record.userPhoto}
                            alt={record.userName}
                            className="h-8 w-8 rounded-full object-cover shadow-xs border"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-kids-rainbow text-white text-[10px] font-black font-display flex items-center justify-center uppercase shadow-xs">
                            {record.userName.charAt(0)}
                          </div>
                        )}
                        <div>
                          <span className="font-display font-bold text-slate-900 block leading-tight">
                            {record.userName}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {record.userId} • {record.userDesignation}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                        isCheckIn
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-550/10 text-rose-600 border border-rose-200'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${isCheckIn ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'}`} />
                        {isCheckIn ? 'INSIDE' : 'CHECKED OUT'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800">
                          {new Date(record.checkInTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {record.checkOutTime && (
                          <span className="text-[10px] text-slate-400">
                            Out: {new Date(record.checkOutTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs font-semibold text-slate-700 block">
                        {record.section}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-sm bg-indigo-50 border border-indigo-150 text-indigo-700 font-bold text-[10px] uppercase">
                        {record.purpose}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-600">
                      {record.checkOutTime ? (
                        <span className="text-emerald-700-600 font-bold">
                          {record.durationMinutes} mins
                        </span>
                      ) : (
                        <span className="text-yellow-600 font-bold animate-pulse">
                          Active...
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {stats.recentScans.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-xs text-slate-400 font-bold">
                    No scans recorded in system logs today.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
export default DashboardView;
