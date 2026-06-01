import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { AttendanceRecord, User, SectionType, PurposeType } from '../types';
import { 
  Calendar, 
  User as UserIcon, 
  Briefcase, 
  TrendingUp, 
  Printer, 
  Download, 
  Search, 
  Clock, 
  Filter,
  BarChart,
  ListFilter
} from 'lucide-react';

interface ReportsViewProps {
  logs: AttendanceRecord[];
  allUsers: User[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ logs, allUsers }) => {
  const [reportType, setReportType] = useState<'daily' | 'monthly' | 'user' | 'section'>('daily');
  
  // Filtering states
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [generalSearch, setGeneralSearch] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  // Human friendly hours parser
  const formatDuration = (mins?: number) => {
    if (!mins) return "Active... ⏰";
    const hrs = Math.floor(mins / 60);
    const m = mins % 60;
    return hrs > 0 ? `${hrs}h ${m}m` : `${m} mins`;
  };

  // Human date string helper
  const formatDateStringLocal = (dateIsoStr: string) => {
    return new Date(dateIsoStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // 1. Process DAILY logs matching chosen date & flags
  const dailyLogs = logs.filter((log) => {
    const isMatchingDate = log.date === selectedDate;
    const matchesCategory = categoryFilter === 'All' || log.userCategory === categoryFilter;
    const matchesSearch = log.userName.toLowerCase().includes(generalSearch.toLowerCase()) || log.userId.toLowerCase().includes(generalSearch.toLowerCase());
    return isMatchingDate && matchesCategory && matchesSearch;
  });

  // 2. Process MONTHLY aggregation records
  const monthlyLogs = logs.filter((log) => {
    const isMatchingMonth = log.date.startsWith(selectedMonth);
    const matchesCategory = categoryFilter === 'All' || log.userCategory === categoryFilter;
    return isMatchingMonth && matchesCategory;
  });

  // Group monthly logs by user ID to show consolidated summary of counts & durations
  const monthlyAggregations = (Array.from(
    monthlyLogs.reduce((acc, log) => {
      const existing = acc.get(log.userId);
      if (existing) {
        existing.visits += 1;
        existing.totalMins += log.durationMinutes || 0;
        existing.sections.add(log.section);
      } else {
        acc.set(log.userId, {
          userId: log.userId,
          userName: log.userName,
          userCategory: log.userCategory,
          userDesignation: log.userDesignation,
          visits: 1,
          totalMins: log.durationMinutes || 0,
          sections: new Set([log.section])
        });
      }
      return acc;
    }, new Map<string, any>()).values()
  ) as Array<{
    userId: string;
    userName: string;
    userCategory: string;
    userDesignation: string;
    visits: number;
    totalMins: number;
    sections: Set<string>;
  }>).sort((a, b) => b.visits - a.visits);

  // 3. Process USER-wise visit logs
  const selectedUser = allUsers.find(u => u.id === selectedUserId);
  const userLogs = logs.filter((log) => {
    return log.userId === selectedUserId;
  });

  const totalUserMinutes = userLogs.reduce((acc, log) => acc + (log.durationMinutes || 0), 0);

  // 4. Process SECTION analysis logs
  const sectionMetrics = new Map<string, { section: string; scans: number; totalMins: number; completedScans: number }>();
  logs.forEach((log) => {
    const existing = sectionMetrics.get(log.section);
    if (existing) {
      existing.scans += 1;
      if (log.durationMinutes) {
        existing.totalMins += log.durationMinutes;
        existing.completedScans += 1;
      }
    } else {
      sectionMetrics.set(log.section, {
        section: log.section,
        scans: 1,
        totalMins: log.durationMinutes || 0,
        completedScans: log.durationMinutes ? 1 : 0
      });
    }
  });

  const sectionLogsList = Array.from(sectionMetrics.values()).map(item => ({
    section: item.section,
    scans: item.scans,
    totalMins: item.totalMins,
    completedScans: item.completedScans,
    avgMins: item.completedScans > 0 ? Math.round(item.totalMins / item.completedScans) : 0
  })).sort((a, b) => b.scans - a.scans);

  // EXPORT ENGINE: Export active dataset of report to Excel spreadsheet
  const handleExportToExcel = () => {
    let dataset: any[] = [];
    let fileName = '';

    if (reportType === 'daily') {
      dataset = dailyLogs.map(l => ({
        "Student ID": l.userId,
        "Name": l.userName,
        "Category": l.userCategory,
        "Class/Designation": l.userDesignation,
        "Check-In Time": l.checkInTime,
        "Check-Out Time": l.checkOutTime || "Not Logged Output",
        "Total Minutes": l.durationMinutes || 0,
        "Active Zone/Section": l.section,
        "Purpose": l.purpose,
        "Log Date": l.date
      }));
      fileName = `Kidopia_Daily_Report_${selectedDate}.xlsx`;
    } else if (reportType === 'monthly') {
      dataset = monthlyAggregations.map(m => ({
        "Student ID": m.userId,
        "Name": m.userName,
        "Category": m.userCategory,
        "Class": m.userDesignation,
        "Total Monthly Visits": m.visits,
        "Total Hours Spent": (m.totalMins / 60).toFixed(2),
        "Distinct Visited Zones": Array.from(m.sections).join(', ')
      }));
      fileName = `Kidopia_Monthly_Report_${selectedMonth}.xlsx`;
    } else if (reportType === 'user') {
      if (!selectedUser) {
        alert("Please search and select a specific student/member profile first.");
        return;
      }
      dataset = userLogs.map(l => ({
        "Log Date": l.date,
        "Section/Zone": l.section,
        "Activity Purpose": l.purpose,
        "Check In": l.checkInTime,
        "Check Out": l.checkOutTime || "Inside Library",
        "Duration Minutes": l.durationMinutes || 0
      }));
      fileName = `Kidopia_${selectedUser.id}_Visit_Logs.xlsx`;
    } else if (reportType === 'section') {
      dataset = sectionLogsList.map(s => ({
        "Library Zone/Section": s.section,
        "Total Check-ins Logged": s.scans,
        "Average Minutes Spent": s.avgMins
      }));
      fileName = `Kidopia_Section_Popularity_Report.xlsx`;
    }

    const worksheet = XLSX.utils.json_to_sheet(dataset);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report Sheet");
    XLSX.writeFile(workbook, fileName);
  };

  // PRINT CONTROL: Open native system print dialog with clean report layout
  const handlePrintReport = () => {
    const printContent = document.getElementById('kidopia-printable-report');
    if (!printContent) return;

    const winPrint = window.open('', '', 'left=0,top=0,width=900,height=900,toolbar=0,scrollbars=0,status=0');
    if (winPrint) {
      winPrint.document.write(`
        <html>
          <head>
            <title>Kidopia Report Ledger</title>
            <style>
              body { font-family: -apple-system, system-ui, sans-serif; padding: 30px; color: #1a202c; }
              .logo { text-align: center; margin-bottom: 25px; }
              .title { font-size: 24px; font-weight: bold; margin: 0; color: #FF3B30; }
              .sub { font-size: 11px; letter-spacing: 1.5px; color: #48C056; margin: 4px 0 20px; text-transform: uppercase; }
              table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 11px; }
              th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; }
              th { background-color: #f7fafc; color: #4a5568; font-weight: bold; text-transform: uppercase; }
              .summary-box { display: flex; gap: 20px; margin-bottom: 20px; background: #ebf8ff; padding: 15px; border-radius: 10px; font-size: 11px; font-weight: bold; }
              .text-right { text-align: right; }
            </style>
          </head>
          <body>
            <div class="logo">
              <div class="title">KIDOPIA LIBRARY & ACTIVITY CENTER</div>
              <div class="sub">Activity & Attendance Reports - Learn • Play • Grow</div>
            </div>
            ${printContent.innerHTML}
          </body>
        </html>
      `);
      winPrint.document.close();
      winPrint.focus();
      setTimeout(() => {
        winPrint.print();
      }, 500);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Header controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-black text-2xl text-slate-900">Library Ledger & Attendance Reports</h2>
          <p className="text-xs text-slate-400">Export and print chronological logs, monthly read counts, and detailed section density values.</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleExportToExcel}
            className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-900 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Excel Export
          </button>
          <button
            onClick={handlePrintReport}
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Printer className="h-4 w-4" />
            Print Log
          </button>
        </div>
      </div>

      {/* 2. Horizontal Navigation Tabs */}
      <div className="bg-white rounded-2xl p-1.5 border border-slate-100 shadow-xs flex flex-wrap gap-1">
        <button
          onClick={() => setReportType('daily')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            reportType === 'daily'
              ? 'bg-[#FF3B30] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Calendar className="h-4 w-4" />
          Daily Attendance
        </button>

        <button
          onClick={() => setReportType('monthly')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            reportType === 'monthly'
              ? 'bg-[#FF9500] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          Monthly Summary
        </button>

        <button
          onClick={() => setReportType('user')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            reportType === 'user'
              ? 'bg-[#3A86FF] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <UserIcon className="h-4 w-4" />
          User-Wise History
        </button>

        <button
          onClick={() => setReportType('section')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            reportType === 'section'
              ? 'bg-[#8338EC] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <BarChart className="h-4 w-4" />
          Zone Performance
        </button>
      </div>

      {/* 3. Parameter select bars depending on Tab Type */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs flex flex-wrap gap-4 items-center justify-between text-left">
        
        {reportType === 'daily' && (
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 select-none">1. Select Target Date</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold font-sans text-xs focus:ring-2 focus:ring-[#FF3B30] text-slate-700 cursor-pointer"
              />
            </div>

            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 select-none">2. Quick search user</span>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Filter name, grade, ID..."
                  value={generalSearch}
                  onChange={(e) => setGeneralSearch(e.target.value)}
                  className="pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-[#FF3B30] w-48 text-slate-700"
                />
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              </div>
            </div>

            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 select-none">3. Filter Role Ledger</span>
              <div className="flex gap-1.5">
                {['All', 'Student', 'Staff'].map((r) => (
                  <button
                    key={r}
                    onClick={() => setCategoryFilter(r)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      categoryFilter === r
                        ? 'bg-red-50 text-[#FF3B30] border border-[#FF3B30]'
                        : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {reportType === 'monthly' && (
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 select-none">Select Calendar Month</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:ring-2 focus:ring-[#FF9500] text-slate-700 cursor-pointer"
              />
            </div>

            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 select-none">Filter member group</span>
              <div className="flex gap-1">
                {['All', 'Student', 'Staff'].map((r) => (
                  <button
                    key={r}
                    onClick={() => setCategoryFilter(r)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      categoryFilter === r
                        ? 'bg-amber-50 text-[#FF9500] border border-[#FF9500]'
                        : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {reportType === 'user' && (
          <div className="flex flex-col w-full sm:max-w-md">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 select-none">Search kid / staff profile</span>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-sans text-slate-700 cursor-pointer"
            >
              <option value="">-- Choose student or member from list --</option>
              {allUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} (Code: {u.id} • Class: {u.designation})
                </option>
              ))}
            </select>
          </div>
        )}

        {reportType === 'section' && (
          <div>
            <span className="text-xs font-extrabold text-slate-600 block">
              Cumulative Zone Popularity Ledger
            </span>
            <span className="text-[11px] text-slate-400">
              Analysis tracks where members spend their key educational development sections.
            </span>
          </div>
        )}

        <div className="text-[10px] bg-slate-50 border px-3 py-1.5 rounded-lg text-slate-400 font-mono">
          Logs Database count: {logs.length}
        </div>

      </div>

      {/* 4. Display Report Content Container (Printable target container is #kidopia-printable-report) */}
      <div id="kidopia-printable-report" className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs">
        
        {/* TAB 1: DAILY REPORT VIEW */}
        {reportType === 'daily' && (
          <div className="space-y-4 animate-scale-up">
            <div className="flex items-center justify-between border-b pb-3.5">
              <div>
                <h3 className="font-display font-black text-lg text-slate-900">
                  Daily Attendance Report - {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </h3>
                <p className="text-xs text-slate-400">Total reader check-ins identified today: {dailyLogs.length}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead>
                  <tr className="bg-slate-50 font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Student ID</th>
                    <th className="py-2.5 px-3">Role Group</th>
                    <th className="py-2.5 px-3">In Time</th>
                    <th className="py-2.5 px-3">Out Time</th>
                    <th className="py-2.5 px-3">Zone Section</th>
                    <th className="py-2.5 px-3">Visit Purpose</th>
                    <th className="py-2.5 px-3 text-right">Elapsed Session</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dailyLogs.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/40">
                      <td className="py-2.5 px-3 font-display font-bold text-slate-900">{item.userName}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">{item.userId}</td>
                      <td className="py-2.5 px-3">{item.userCategory}</td>
                      <td className="py-2.5 px-3">{new Date(item.checkInTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td>
                      <td className="py-2.5 px-3">
                        {item.checkOutTime 
                          ? new Date(item.checkOutTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                          : <span className="text-orange-500 font-extrabold animate-pulse">Inside</span>}
                      </td>
                      <td className="py-2.5 px-3">{item.section}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-sm bg-indigo-50 text-indigo-600 text-[10px] font-bold uppercase">{item.purpose}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">{formatDuration(item.durationMinutes)}</td>
                    </tr>
                  ))}

                  {dailyLogs.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-xs text-slate-400 font-bold">
                        No activity records found on this date.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: MONTHLY LEDGER SUMMARY */}
        {reportType === 'monthly' && (
          <div className="space-y-4 animate-scale-up">
            <div className="flex items-center justify-between border-b pb-3.5">
              <div>
                <h3 className="font-display font-black text-lg text-slate-900">
                  Monthly Consolidation Analysis - {new Date(selectedMonth + '-02').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h3>
                <p className="text-xs text-slate-400">Unique monthly readers analyzed: {monthlyAggregations.length}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead>
                  <tr className="bg-slate-50 font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 px-3">Member Name</th>
                    <th className="py-2.5 px-3">ID Code</th>
                    <th className="py-2.5 px-3">Role Category</th>
                    <th className="py-2.5 px-3">Grade Class</th>
                    <th className="py-2.5 px-3 text-center">Total Visits logged</th>
                    <th className="py-2.5 px-3 text-right">Sum of Hours Spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {monthlyAggregations.map((item) => (
                    <tr key={item.userId} className="hover:bg-slate-50/40">
                      <td className="py-3 px-3 font-display font-bold text-slate-900">{item.userName}</td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-500">{item.userId}</td>
                      <td className="py-3 px-3">{item.userCategory}</td>
                      <td className="py-3 px-3">{item.userDesignation}</td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-display font-black bg-orange-50 border border-orange-100 text-orange-700 px-2.5 py-0.5 rounded-lg text-xs leading-none">
                          {item.visits} visits
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">
                        {formatDuration(item.totalMins)}
                      </td>
                    </tr>
                  ))}

                  {monthlyAggregations.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-xs text-slate-400 font-bold">
                        No monthly visit aggregations detected for the filtered month.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: USER SPECIFIC LOGS VIEW */}
        {reportType === 'user' && (
          <div className="space-y-5 animate-scale-up">
            
            {selectedUser ? (
              <>
                {/* Profile detail card */}
                <div className="bg-blue-50/40 border border-blue-100 p-4 rounded-3xl flex flex-col sm:flex-row gap-4 items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-kids-rainbow text-white font-display text-sm font-black flex items-center justify-center uppercase shadow-xs">
                      {selectedUser.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-display font-black text-base text-slate-900">{selectedUser.name}</h4>
                      <div className="flex gap-2 text-[10px] text-slate-400 font-bold mt-0.5 uppercase">
                        <span>ID: <strong className="font-mono">{selectedUser.id}</strong></span>
                        <span>•</span>
                        <span>Class: <strong>{selectedUser.designation}</strong></span>
                        <span>•</span>
                        <span>Parent: <strong>{selectedUser.parentName}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 border-l border-slate-100 pl-4">
                    <div className="text-center">
                      <span className="text-xl font-black font-display text-blue-800 block leading-none">{userLogs.length}</span>
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 mt-1 block">Total Visits</span>
                    </div>
                    <div className="text-center">
                      <span className="text-xl font-black font-display text-emerald-800 block leading-none">{formatDuration(totalUserMinutes)}</span>
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 mt-1 block">Reading Hours Spent</span>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead>
                      <tr className="bg-slate-50 font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 px-3">Visit Date</th>
                        <th className="py-2.5 px-3">Zone Section</th>
                        <th className="py-2.5 px-3">Check In</th>
                        <th className="py-2.5 px-3">Check Out</th>
                        <th className="py-2.5 px-3 text-center">Visit Goal</th>
                        <th className="py-2.5 px-3 text-right">Elapsed Session</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {userLogs.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/40">
                          <td className="py-2.5 px-3 font-bold text-slate-800">{new Date(item.checkInTime).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                          <td className="py-2.5 px-3">{item.section}</td>
                          <td className="py-2.5 px-3 font-mono">{new Date(item.checkInTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td>
                          <td className="py-2.5 px-3 font-mono">
                            {item.checkOutTime 
                              ? new Date(item.checkOutTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                              : <span className="text-orange-500 font-extrabold animate-pulse">Inside</span>}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-sm bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">{item.purpose}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">{formatDuration(item.durationMinutes)}</td>
                        </tr>
                      ))}

                      {userLogs.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-xs text-slate-400 font-bold">
                            This user has not registered any visits in library attendance logs yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400 font-extrabold flex flex-col items-center gap-2">
                <Search className="h-8 w-8 text-indigo-400 animate-pulse" />
                Please search & select a member profile from the dropdown picker to inspect their personal visit graph ledger.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SECTION INDICES */}
        {reportType === 'section' && (
          <div className="space-y-4 animate-scale-up">
            <div className="flex items-center justify-between border-b pb-3.5">
              <div>
                <h3 className="font-display font-black text-lg text-slate-900">
                  Zone Popularity & Attendance Metrics
                </h3>
                <p className="text-xs text-slate-400">Analyzing total logged entries per development zone</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[#2EC4B6]-800">
                <thead>
                  <tr className="bg-slate-50 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 px-4">Kidopia Zone Section</th>
                    <th className="py-2.5 px-4 text-center">Active Headcount Checked-In</th>
                    <th className="py-2.5 px-4 text-right">Average Session Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {sectionLogsList.map((item) => (
                    <tr key={item.section} className="hover:bg-slate-50/40">
                      <td className="py-3.5 px-4 font-display font-black text-slate-900">{item.section}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-xl text-indigo-800 text-xs font-black">
                          {item.scans} check-ins
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-700">
                        {item.avgMins > 0 ? `${item.avgMins} minutes spent` : 'N/A'}
                      </td>
                    </tr>
                  ))}

                  {sectionLogsList.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-12 text-center text-xs text-slate-400 font-bold">
                        No activity metrics logged in any section.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
export default ReportsView;
