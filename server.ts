import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), 'database.json');

// Middlewares to handle request parsing with large limits (for base64 images and backups)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Helper to format Date as YYYY-MM-DD
function getLocalDateString(date: Date) {
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
}

// Initial Data Setup
function getInitialData() {
  const users = [
    {
      id: "KID-1001",
      qrCode: "KID-1001",
      name: "Aarav Joshi",
      photo: "",
      designation: "Grade 3",
      category: "Student",
      mobile: "9876543210",
      parentName: "Milind Joshi",
      address: "Flat 402, Sunshine Meadows, Pune",
      joiningDate: "2025-11-15",
      status: "Active",
      createdAt: new Date().toISOString()
    },
    {
      id: "KID-1002",
      qrCode: "KID-1002",
      name: "Ananya Patil",
      photo: "",
      designation: "Grade 5",
      category: "Student",
      mobile: "9823456789",
      parentName: "Sanjay Patil",
      address: "12, Shanti Niwas, Erandwane, Pune",
      joiningDate: "2025-12-01",
      status: "Active",
      createdAt: new Date().toISOString()
    },
    {
      id: "KID-1003",
      qrCode: "KID-1003",
      name: "Rohan Sharma",
      photo: "",
      designation: "Grade 4",
      category: "Student",
      mobile: "9911223344",
      parentName: "Vijay Sharma",
      address: "B-501, Orchid Towers, Baner, Pune",
      joiningDate: "2026-01-10",
      status: "Active",
      createdAt: new Date().toISOString()
    },
    {
      id: "KID-1004",
      qrCode: "KID-1004",
      name: "Siddhi Deshmukh",
      photo: "",
      designation: "Grade 2",
      category: "Student",
      mobile: "9552233441",
      parentName: "Rahul Deshmukh",
      address: "Lane No 3, Sahakar Nagar, Pune",
      joiningDate: "2026-02-21",
      status: "Active",
      createdAt: new Date().toISOString()
    },
    {
      id: "KID-1005",
      qrCode: "KID-1005",
      name: "Kabir Mehta",
      photo: "",
      designation: "Robotics Club",
      category: "Student",
      mobile: "8888777766",
      parentName: "Amit Mehta",
      address: "Hermes Heritage, Shastri Nagar, Pune",
      joiningDate: "2026-03-01",
      status: "Active",
      createdAt: new Date().toISOString()
    },
    {
      id: "KID-1006",
      qrCode: "KID-1006",
      name: "Ira Kulkarni",
      photo: "",
      designation: "Creative DIY",
      category: "Student",
      mobile: "9123456780",
      parentName: "Nitin Kulkarni",
      address: "Prabhat Road, Decan, Pune",
      joiningDate: "2026-03-15",
      status: "Active",
      createdAt: new Date().toISOString()
    },
    {
      id: "KID-1007",
      qrCode: "KID-1007",
      name: "Yuvraj Patil",
      photo: "",
      designation: "Grade 1",
      category: "Student",
      mobile: "9898989898",
      parentName: "Abhijit Patil",
      address: "Singhad Road, Pune",
      joiningDate: "2026-04-10",
      status: "Active",
      createdAt: new Date().toISOString()
    },
    {
      id: "KID-1008",
      qrCode: "KID-1008",
      name: "Meera Nair",
      photo: "",
      designation: "Librarian Staff",
      category: "Staff",
      mobile: "9000000001",
      parentName: "N/A",
      address: "Wakad, Pune",
      joiningDate: "2025-05-10",
      status: "Active",
      createdAt: new Date().toISOString()
    }
  ];

  // Let's generate synthetic attendance records for the last 7 days to seed stats beautiful graphs
  const attendance: any[] = [];
  const sections = [
    'Reading & Learning',
    'Book Issue/Return',
    'Creative Activities',
    'Mind Games',
    'Darts & Fun Games',
    'Robotics & AI for Kids',
    'Performing Stage',
    'Speed & Focus Activities',
    'Other'
  ];
  const purposes = ['Reading', 'Book Issue', 'Book Return', 'Activity', 'Games', 'Other'];

  const todayStr = getLocalDateString(new Date());

  for (let i = 7; i >= 0; i--) {
    const checkDate = new Date();
    checkDate.setDate(checkDate.getDate() - i);
    const dateStr = getLocalDateString(checkDate);

    // Filter students for check in today (exclude staff for random variations)
    // Create 3-6 records per day
    const recordsToday = 3 + (i % 4);
    const shuffledUsers = [...users].sort(() => 0.5 - Math.random());

    for (let u = 0; u < Math.min(shuffledUsers.length, recordsToday); u++) {
      const user = shuffledUsers[u];
      const checkInHour = 9 + (u * 2) + Math.floor(Math.random() * 2);
      const checkInMin = Math.floor(Math.random() * 60);
      const checkInTime = new Date(checkDate);
      checkInTime.setHours(checkInHour, checkInMin, 0);

      // Randomly check out unless it's today and we want someone currently inside
      const isCurrentlyInside = i === 0 && u === 0; // aarav joshi or first user remains in library today

      let checkOutTime: string | undefined = undefined;
      let durationMinutes: number | undefined = undefined;

      if (!isCurrentlyInside) {
        const duration = 45 + Math.floor(Math.random() * 120); // 45 to 165 minutes
        const checkOutDate = new Date(checkInTime.getTime() + duration * 60 * 1000);
        checkOutTime = checkOutDate.toISOString();
        durationMinutes = duration;
      }

      const randomSec = sections[(u + i) % sections.length];
      const randomPurp = purposes[(u * i) % purposes.length];

      attendance.push({
        id: `ATT-${Date.now()}-${i}-${u}`,
        userId: user.id,
        userName: user.name,
        userCategory: user.category,
        userDesignation: user.designation,
        checkInTime: checkInTime.toISOString(),
        checkOutTime,
        section: randomSec,
        purpose: randomPurp,
        date: dateStr,
        durationMinutes
      });
    }
  }

  return {
    settings: {
      libraryName: "Kidopia Library & Activity Center",
      libraryTagline: "Learn • Play • Grow",
      contactDetails: "Contact: +91 98765 43210 | Location: Baner, Pune | Email: hello@kidopialibrary.com"
    },
    users,
    attendance,
    admins: [
      { username: "admin", passwordHash: "admin123", role: "Admin" },
      { username: "staff", passwordHash: "staff123", role: "Staff" }
    ]
  };
}

// Read database file safely
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const defaultData = getInitialData();
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2), 'utf-8');
      return defaultData;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading database.json, generating default data:", err);
    return getInitialData();
  }
}

// Save database file safely
function saveDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error("Error saving database.json:", err);
    return false;
  }
}

// -------------------------------------------------------------
// CORE SYSTEM API ROUTES
// -------------------------------------------------------------

// 1. Settings Router
app.get('/api/settings', (req, res) => {
  const db = readDB();
  res.json(db.settings);
});

app.post('/api/settings', (req, res) => {
  const db = readDB();
  const { libraryName, libraryTagline, contactDetails } = req.body;
  if (!libraryName) {
    return res.status(400).json({ error: "Library Name is required" });
  }
  db.settings = { libraryName, libraryTagline, contactDetails };
  saveDB(db);
  res.json({ message: "Settings updated successfully", settings: db.settings });
});

// 2. Auth Router
app.post('/api/auth/login', (req, res) => {
  const db = readDB();
  const { username, password } = req.body;
  
  const found = db.admins.find((a: any) => a.username === username && a.passwordHash === password);
  if (!found) {
    return res.status(401).json({ error: "Invalid username or password" });
  }
  
  res.json({
    message: "Login successful",
    user: { username: found.username, role: found.role }
  });
});

app.post('/api/auth/change-password', (req, res) => {
  const db = readDB();
  const { username, oldPassword, newPassword } = req.body;

  const adminIndex = db.admins.findIndex((a: any) => a.username === username && a.passwordHash === oldPassword);
  if (adminIndex === -1) {
    return res.status(401).json({ error: "Authenticity check failed. Incorrect current password." });
  }

  db.admins[adminIndex].passwordHash = newPassword;
  saveDB(db);
  res.json({ message: "Password updated successfully" });
});

// 3. Admin Backup & Restore
app.get('/api/admin/backup', (req, res) => {
  const db = readDB();
  res.set({
    'Content-Type': 'application/json',
    'Content-Disposition': 'attachment; filename="kidopia_db_backup.json"'
  });
  res.send(JSON.stringify(db, null, 2));
});

app.post('/api/admin/restore', (req, res) => {
  try {
    const backupContent = req.body;
    if (!backupContent || !Array.isArray(backupContent.users) || !Array.isArray(backupContent.attendance)) {
      return res.status(400).json({ error: "Invalid backup format. Ensure backup has users and attendance folders." });
    }
    // Update data with fallback defaults if settings/admins missing
    const restored = {
      settings: backupContent.settings || { libraryName: "Kidopia Library & Activity Center", libraryTagline: "Learn • Play • Grow", contactDetails: "" },
      users: backupContent.users,
      attendance: backupContent.attendance,
      admins: backupContent.admins || [
        { username: "admin", passwordHash: "admin123", role: "Admin" },
        { username: "staff", passwordHash: "staff123", role: "Staff" }
      ]
    };
    saveDB(restored);
    res.json({ message: "Database restored successfully", stats: { usersCount: restored.users.length, logsCount: restored.attendance.length } });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to restore backup: " + err.message });
  }
});

// 4. User Configuration (CRUD)
app.get('/api/users', (req, res) => {
  const db = readDB();
  res.json(db.users);
});

app.post('/api/users', (req, res) => {
  const db = readDB();
  const newUser = req.body;

  if (!newUser.id || !newUser.name) {
    return res.status(400).json({ error: "User ID / Student ID and Full Name are required" });
  }

  // Validate duplicated ID
  const exists = db.users.find((u: any) => u.id === newUser.id || u.qrCode === newUser.qrCode);
  if (exists) {
    return res.status(400).json({ error: `User with ID or QR Code "${newUser.id}" already exists.` });
  }

  const user = {
    ...newUser,
    qrCode: newUser.qrCode || newUser.id,
    createdAt: new Date().toISOString()
  };

  db.users.push(user);
  saveDB(db);
  res.status(201).json({ message: "User registered successfully", user });
});

app.put('/api/users/:id', (req, res) => {
  const db = readDB();
  const userId = req.params.id;
  const updatedData = req.body;

  const index = db.users.findIndex((u: any) => u.id === userId);
  if (index === -1) {
    return res.status(404).json({ error: "User not found" });
  }

  // Prevent QR code collisions if updating qrCode
  if (updatedData.qrCode && updatedData.qrCode !== db.users[index].qrCode) {
    const collides = db.users.find((u: any) => u.id !== userId && u.qrCode === updatedData.qrCode);
    if (collides) {
      return res.status(400).json({ error: "QR code is already assigned to another user" });
    }
  }

  db.users[index] = {
    ...db.users[index],
    ...updatedData,
    id: userId // keep uniform ID
  };

  saveDB(db);
  res.json({ message: "User details updated successfully", user: db.users[index] });
});

app.delete('/api/users/:id', (req, res) => {
  const db = readDB();
  const userId = req.params.id;

  const beforeLen = db.users.length;
  db.users = db.users.filter((u: any) => u.id !== userId);

  if (db.users.length === beforeLen) {
    return res.status(404).json({ error: "User not found" });
  }

  saveDB(db);
  res.json({ message: "User deleted successfully" });
});

// Import users directly from Excel upload json structure
app.post('/api/users/import', (req, res) => {
  const db = readDB();
  const { users: newUsers } = req.body;
  if (!Array.isArray(newUsers)) {
    return res.status(400).json({ error: "Input should be an array of users." });
  }

  const report = {
    success: 0,
    failed: 0,
    errors: [] as string[]
  };

  newUsers.forEach((u: any) => {
    const id = String(u.id || u["User ID"] || u["Student ID"] || "").trim();
    const name = String(u.name || u["Name"] || "").trim();
    if (!id || !name) {
      report.failed++;
      report.errors.push(`Row named "${name || 'Unnamed'}" omitted: User ID or Name is invalid.`);
      return;
    }

    // Check duplicate inside database
    const inDB = db.users.find((exist: any) => exist.id === id || exist.qrCode === id);
    if (inDB) {
      report.failed++;
      report.errors.push(`User ID "${id}" ("${name}") skipped: ID is already duplicate.`);
      return;
    }

    const brandUser = {
      id,
      qrCode: id,
      name,
      photo: "",
      designation: String(u.designation || u["Designation"] || u["Class"] || "Grade 1").trim(),
      category: String(u.category || u["Category"] || "Student").trim(),
      mobile: String(u.mobile || u["Mobile"] || u["Mobile Number"] || "").trim(),
      parentName: String(u.parentName || u["Parent Name"] || "N/A").trim(),
      address: String(u.address || u["Address"] || "").trim(),
      joiningDate: String(u.joiningDate || u["Joining Date"] || getLocalDateString(new Date())).trim(),
      status: "Active" as 'Active' | 'Inactive',
      createdAt: new Date().toISOString()
    };

    db.users.push(brandUser);
    report.success++;
  });

  if (report.success > 0) {
    saveDB(db);
  }

  res.json({ message: "Import completed", report });
});

// 5. QR Scan & Visit Tracker Mechanics
app.post('/api/scan', (req, res) => {
  const db = readDB();
  const { qrCode, overwriteAction, section, purpose } = req.body;

  if (!qrCode) {
    return res.status(400).json({ error: "QR Code is missing" });
  }

  const user = db.users.find((u: any) => u.qrCode === qrCode || u.id === qrCode);
  if (!user) {
    return res.status(404).json({ error: `QR Code "${qrCode}" is invalid or does not correspond to any registered user.` });
  }

  if (user.status === 'Inactive') {
    return res.status(403).json({ error: `Access Denied: User "${user.name}" status is currently INACTIVE.` });
  }

  const todayStr = getLocalDateString(new Date());

  // Find user's active check-in (checkInTime exists, checkOutTime is empty)
  // Let's filter open logs regardless of today so we support overnight or late checkout
  const activeRecordIndex = db.attendance.findIndex((a: any) => a.userId === user.id && !a.checkOutTime);

  let updatedRecord;
  let status: 'IN' | 'OUT';

  if (overwriteAction === 'IN' || (activeRecordIndex === -1 && !overwriteAction)) {
    // Check-In
    const now = new Date();
    updatedRecord = {
      id: `ATT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: user.id,
      userName: user.name,
      userCategory: user.category,
      userDesignation: user.designation,
      checkInTime: now.toISOString(),
      section: section || 'Reading & Learning',
      purpose: purpose || 'Reading',
      date: todayStr
    };
    db.attendance.push(updatedRecord);
    status = 'IN';
  } else {
    // Check-Out
    const now = new Date();
    const indexToCheckout = activeRecordIndex;

    const openRecord = indexToCheckout !== -1 ? db.attendance[indexToCheckout] : db.attendance.reverse().find((a: any) => a.userId === user.id);

    if (openRecord) {
      openRecord.checkOutTime = now.toISOString();
      const inTime = new Date(openRecord.checkInTime);
      const diffMs = now.getTime() - inTime.getTime();
      openRecord.durationMinutes = Math.max(1, Math.round(diffMs / (1000 * 60)));
      
      // Override purpose/section if requested on checkout
      if (section) openRecord.section = section;
      if (purpose) openRecord.purpose = purpose;

      updatedRecord = openRecord;
      status = 'OUT';
    } else {
      // Direct checkout triggered manually (ensure fallback checkin is generated)
      const mockIn = new Date();
      mockIn.setHours(mockIn.getHours() - 1);
      updatedRecord = {
        id: `ATT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userId: user.id,
        userName: user.name,
        userCategory: user.category,
        userDesignation: user.designation,
        checkInTime: mockIn.toISOString(),
        checkOutTime: now.toISOString(),
        section: section || 'Reading & Learning',
        purpose: purpose || 'Reading',
        date: todayStr,
        durationMinutes: 60
      };
      db.attendance.push(updatedRecord);
      status = 'OUT';
    }
  }

  saveDB(db);

  res.json({
    message: status === 'IN' ? `Checked in: ${user.name}` : `Checked out: ${user.name}`,
    status,
    record: updatedRecord,
    user: {
      id: user.id,
      name: user.name,
      designation: user.designation,
      category: user.category,
      mobile: user.mobile,
      photo: user.photo,
      parentName: user.parentName
    }
  });
});

// Manual Visit registration/overrides by admin
app.post('/api/attendance/manual', (req, res) => {
  const db = readDB();
  const { userId, type, section, purpose, customTime } = req.body;

  const user = db.users.find((u: any) => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const visitTime = customTime ? new Date(customTime) : new Date();
  const todayStr = getLocalDateString(visitTime);

  if (type === 'IN') {
    const newRecord = {
      id: `ATT-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userCategory: user.category,
      userDesignation: user.designation,
      checkInTime: visitTime.toISOString(),
      section: section || 'Reading & Learning',
      purpose: purpose || 'Reading',
      date: todayStr
    };
    db.attendance.push(newRecord);
    saveDB(db);
    return res.json({ message: `Manually checked in ${user.name}`, record: newRecord });
  } else {
    // Check out open record
    const openIndex = db.attendance.findIndex((a: any) => a.userId === userId && !a.checkOutTime);
    if (openIndex === -1) {
      // Create instant check-in/out
      const checkInTime = new Date(visitTime.getTime() - 601000 * 60); // 1 hour ago
      const newRecord = {
        id: `ATT-${Date.now()}`,
        userId: user.id,
        userName: user.name,
        userCategory: user.category,
        userDesignation: user.designation,
        checkInTime: checkInTime.toISOString(),
        checkOutTime: visitTime.toISOString(),
        section: section || 'Reading & Learning',
        purpose: purpose || 'Reading',
        date: todayStr,
        durationMinutes: 60
      };
      db.attendance.push(newRecord);
      saveDB(db);
      return res.json({ message: `Recorded custom visit for ${user.name}`, record: newRecord });
    } else {
      const rec = db.attendance[openIndex];
      rec.checkOutTime = visitTime.toISOString();
      if (section) rec.section = section;
      if (purpose) rec.purpose = purpose;
      const inTime = new Date(rec.checkInTime);
      rec.durationMinutes = Math.max(1, Math.round((visitTime.getTime() - inTime.getTime()) / (1000 * 60)));
      saveDB(db);
      return res.json({ message: `Manually checked out ${user.name}`, record: rec });
    }
  }
});

// Delete individual log
app.delete('/api/attendance/:id', (req, res) => {
  const db = readDB();
  const logId = req.params.id;
  const originalLen = db.attendance.length;
  db.attendance = db.attendance.filter((a: any) => a.id !== logId);
  if (db.attendance.length === originalLen) {
    return res.status(404).json({ error: "Attendance log not found" });
  }
  saveDB(db);
  res.json({ message: "Attendance record deleted successfully." });
});

// 6. Reports and Logs List
app.get('/api/attendance', (req, res) => {
  const db = readDB();
  // Simply return sorted logs (newest first)
  const list = [...db.attendance].sort((a, b) => new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime());
  res.json(list);
});

// 7. Dynamic Stats Engine for child-friendly main dashboard
app.get('/api/stats', (req, res) => {
  const db = readDB();
  const todayStr = getLocalDateString(new Date());

  // Count metrics
  const todayLogs = db.attendance.filter((a: any) => a.date === todayStr);

  const checkedInToday = todayLogs.length; // times check-in clicked today
  const currentlyInside = db.attendance.filter((a: any) => !a.checkOutTime).length;
  const checkedOutToday = todayLogs.filter((a: any) => a.checkOutTime).length;
  
  // Total unique visitors today
  const uniqueUsersToday = new Set(todayLogs.map((a: any) => a.userId)).size;

  // Section-wise metrics
  const sectionWiseCount: Record<string, number> = {};
  db.attendance.filter((a: any) => !a.checkOutTime).forEach((a: any) => {
    sectionWiseCount[a.section] = (sectionWiseCount[a.section] || 0) + 1;
  });

  // Graph Data (last 7 days attendance trends)
  const attendanceGraphData: any[] = [];
  for (let i = 6; i >= 0; i--) {
    const historicalDate = new Date();
    historicalDate.setDate(historicalDate.getDate() - i);
    const dateStr = getLocalDateString(historicalDate);

    const checkDateLogs = db.attendance.filter((a: any) => a.date === dateStr);
    const uniqueVisits = new Set(checkDateLogs.map((a: any) => a.userId)).size;
    const countCheckIns = checkDateLogs.length;
    const countCheckOuts = checkDateLogs.filter((a: any) => a.checkOutTime).length;

    // Display localized short date index
    const label = historicalDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    attendanceGraphData.push({
      date: label,
      rawDate: dateStr,
      visitors: uniqueVisits,
      checkIns: countCheckIns,
      checkOuts: countCheckOuts
    });
  }

  // Recent scans with photo
  const sortedLogs = [...db.attendance].sort((a, b) => new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime());
  const recentScans = sortedLogs.slice(0, 10).map((a: any) => {
    const user = db.users.find((u: any) => u.id === a.userId);
    return {
      ...a,
      userPhoto: user ? user.photo : ''
    };
  });

  res.json({
    todayTotalVisitors: uniqueUsersToday,
    currentlyInside,
    checkedInToday,
    checkedOutToday,
    sectionWiseCount,
    attendanceGraphData,
    recentScans
  });
});

// -------------------------------------------------------------
// VITE AND STATIC SERVING DEPLOYMENT BOOTSTRAP
// -------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Kidopia Server] Success. Running on http://localhost:${PORT}`);
  });
}

startServer();
