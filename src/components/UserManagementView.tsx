import React, { useState } from 'react';
import { User } from '../types';
import { 
  UserPlus, 
  Search, 
  Edit, 
  Trash2, 
  QrCode, 
  Check, 
  X, 
  Upload, 
  UserCheck, 
  Download, 
  Printer,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

interface UserManagementViewProps {
  users: User[];
  onAddUser: (user: Omit<User, 'createdAt'>) => Promise<boolean>;
  onUpdateUser: (userId: string, data: Partial<User>) => Promise<boolean>;
  onDeleteUser: (userId: string) => Promise<boolean>;
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  users,
  onAddUser,
  onUpdateUser,
  onDeleteUser
}) => {
  // Directory parameters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  
  // Editor / Modal active states
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  
  // Form parameters
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    designation: 'Grade 1',
    category: 'Student',
    mobile: '',
    parentName: '',
    address: '',
    joiningDate: new Date().toISOString().split('T')[0],
    status: 'Active' as 'Active' | 'Inactive',
    photo: ''
  });

  const [formError, setFormError] = useState<string | null>(null);

  // Active printed badge state
  const [printBadgeUser, setPrintBadgeUser] = useState<User | null>(null);

  // Filtered list
  const filteredUsers = users.filter((u) => {
    const matchesSearch = 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.parentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.mobile.includes(searchQuery);
    
    const matchesCategory = categoryFilter === 'All' || u.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  // Base64 image handler
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Image file size is too big. Please select a photo below 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, photo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditClick = (user: User) => {
    setEditingUserId(user.id);
    setFormData({
      id: user.id,
      name: user.name,
      designation: user.designation,
      category: user.category,
      mobile: user.mobile,
      parentName: user.parentName,
      address: user.address,
      joiningDate: user.joiningDate,
      status: user.status,
      photo: user.photo || ''
    });
    setFormError(null);
    setIsEditing(true);
    // Smooth scroll to editor
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const handleCreateNewClick = () => {
    setEditingUserId(null);
    setFormData({
      id: `KID-${1000 + users.length + 1}`,
      name: '',
      designation: 'Grade 1',
      category: 'Student',
      mobile: '',
      parentName: '',
      address: '',
      joiningDate: new Date().toISOString().split('T')[0],
      status: 'Active',
      photo: ''
    });
    setFormError(null);
    setIsEditing(true);
  };

  const handleDeleteClick = async (userId: string) => {
    if (confirm(`Are you sure you want to delete user ${userId}? This will clear their member profile.`)) {
      await onDeleteUser(userId);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.id.trim() || !formData.name.trim()) {
      setFormError("Student/Member ID and Full Name are strictly required.");
      return;
    }

    const payload = {
      id: formData.id.trim(),
      qrCode: formData.id.trim(), // Simplicity rule: QR matches library ID badge standard
      name: formData.name.trim(),
      designation: formData.designation.trim(),
      category: formData.category,
      mobile: formData.mobile.trim(),
      parentName: formData.parentName.trim(),
      address: formData.address.trim(),
      joiningDate: formData.joiningDate,
      status: formData.status,
      photo: formData.photo
    };

    if (editingUserId) {
      // Edit User
      const success = await onUpdateUser(editingUserId, payload);
      if (success) {
        setIsEditing(false);
        setEditingUserId(null);
      } else {
        setFormError("Failed to update member. Verify details or check if ID conflicts.");
      }
    } else {
      // Add User
      const success = await onAddUser(payload);
      if (success) {
        setIsEditing(false);
      } else {
        setFormError(`User ID "${formData.id}" already exists. Please assign a unique code.`);
      }
    }
  };

  const triggerPrintBadge = (user: User) => {
    setPrintBadgeUser(user);
  };

  const executePrintAction = () => {
    const printContent = document.getElementById('kidopia-printable-badge');
    if (!printContent) return;

    const winPrint = window.open('', '', 'left=0,top=0,width=800,height=900,toolbar=0,scrollbars=0,status=0');
    if (winPrint) {
      winPrint.document.write(`
        <html>
          <head>
            <title>Print ID Badge - ${printBadgeUser?.name}</title>
            <style>
              body { font-family: 'Segoe UI', system-ui, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background-color: #fff; }
              .card { border: 4px solid #FFAE34; border-radius: 20px; width: 340px; padding: 20px; text-align: center; box-shadow: 0 4px 10px rgba(0,0,0,0.15); font-weight: bold; }
              .logo { font-size: 20px; color: #FF3B30; text-transform: uppercase; margin-bottom: 2px; }
              .sublogo { font-size: 10px; color: #48C056; letter-spacing: 2px; margin-bottom: 12px; }
              .photo-frame { width: 110px; height: 110px; border-radius: 50%; overflow: hidden; margin: 0 auto 15px; border: 4px solid #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.2); }
              .photo-frame img { width: 100%; height: 100%; object-cover: cover; }
              .default-photo { width: 100%; height: 100%; background: linear-gradient(135deg, #FF6B6B, #4E65FF); color: white; font-size: 40px; display: flex; align-items: center; justify-content: center; }
              .name { font-size: 18px; color: #1a202c; margin: 8px 0; }
              .details { font-size: 11px; color: #718096; margin: 4px 0; }
              .qr-box { margin-top: 15px; background: #f7fafc; padding: 12px; display: inline-block; border-radius: 12px; }
              .qr-text { font-family: monospace; font-size: 12px; color: #4A5568; margin-top: 5px; }
              @media print {
                body { background-color: white; }
                .card { page-break-inside: avoid; border: 4px solid #FFAE34 !important; -webkit-print-color-adjust: exact; }
              }
            </style>
          </head>
          <body>
            <div class="card">
              <div class="logo">KIDOPIA</div>
              <div class="sublogo">LIBRARY & ACTIVITY CENTER</div>
              
              <div class="photo-frame">
                ${printBadgeUser?.photo ? `<img src="${printBadgeUser.photo}" />` : `<div class="default-photo">${printBadgeUser?.name.charAt(0)}</div>`}
              </div>
              
              <div class="name">${printBadgeUser?.name}</div>
              <div class="details">Class/Designation: ${printBadgeUser?.designation}</div>
              <div class="details">Category: ${printBadgeUser?.category}</div>
              <div class="details">ID Card Code: ${printBadgeUser?.id}</div>
              
              <div class="qr-box">
                <!-- Fallback offline QR Code image leveraging public api for high fidelity -->
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(printBadgeUser?.id || '')}" width="120" height="120" />
                <div class="qr-text">${printBadgeUser?.id}</div>
              </div>
              
              <div class="sublogo" style="margin-top:15px; color:#FF5722; font-size:9px;">Learn • Play • Grow</div>
            </div>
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
      
      {/* 1. Header action zone */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-black text-2xl text-slate-900">Registered Kids & Staff Directory</h2>
          <p className="text-xs text-slate-400">Add members, customize classifications, or print custom ID card credentials with ease.</p>
        </div>

        <button
          onClick={handleCreateNewClick}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black shadow-sm flex items-center gap-2 cursor-pointer transition-all transform active:scale-95 shrink-0"
        >
          <UserPlus className="h-4.5 w-4.5" />
          ENROLL NEW MEMBER
        </button>
      </div>

      {/* 2. Modals/Editor side section */}
      {isEditing && (
        <div className="bg-white rounded-3xl p-5 md:p-6 border-4 border-indigo-500 shadow-md animate-scale-up">
          <div className="flex items-center justify-between border-b border-indigo-50 pb-3 mb-5">
            <span className="font-display font-bold text-lg text-indigo-950 flex items-center gap-2">
              <UserCheck className="h-5.5 w-5.5 text-indigo-600" />
              {editingUserId ? `Edit Details: ${formData.name}` : "Enrolling New Kidopia Library Member"}
            </span>
            <button
              onClick={() => setIsEditing(false)}
              className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-5">
            {formError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border-2 border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-left text-xs font-bold text-slate-600">
              
              {/* Profile Image input with Camera upload option */}
              <div className="md:col-span-3 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl p-4 bg-slate-50 relative group">
                {formData.photo ? (
                  <div className="relative">
                    <img
                      src={formData.photo}
                      alt="Preview"
                      className="h-28 w-28 rounded-full object-cover border-4 border-white shadow-md"
                      referrerPolicy="no-referrer"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, photo: '' })}
                      className="absolute -top-1 -right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 shadow-sm cursor-pointer"
                      title="Clear photo"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="h-16 w-16 mx-auto bg-slate-200 text-slate-500 rounded-full flex items-center justify-center mb-2">
                      <Upload className="h-6 w-6" />
                    </div>
                    <span className="text-[10px] text-slate-400">JPEG/PNG Max 2MB</span>
                  </div>
                )}

                <label className="mt-4 w-full text-center">
                  <span className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-black text-[10px] rounded-lg cursor-pointer transition-all">
                    Choose Photo
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Text Param inputs */}
              <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div>
                  <label className="block mb-1">User ID / Student ID *</label>
                  <input
                    type="text"
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                    disabled={!!editingUserId}
                    placeholder="e.g. KID-1009"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                  <span className="text-[9px] text-slate-400 font-normal">Acts as unique QR key login credential.</span>
                </div>

                <div>
                  <label className="block mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Aarav Joshi"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block mb-1">Designation / Grade Class</label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="e.g. Grade 4 / Club Member"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block mb-1">Category Group</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white cursor-pointer font-bold text-slate-700"
                  >
                    <option value="Student">Student</option>
                    <option value="Staff">Staff</option>
                    <option value="Guest">Guest</option>
                  </select>
                </div>

                <div>
                  <label className="block mb-1">Mobile / Parental Contact No</label>
                  <input
                    type="text"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    placeholder="e.g. 9823456789"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block mb-1">Parent / Guardian Name</label>
                  <input
                    type="text"
                    value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    placeholder="e.g. Milind Joshi"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={formData.joiningDate}
                    onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white cursor-pointer text-slate-700"
                  />
                </div>

                <div>
                  <label className="block mb-1">Account Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white cursor-pointer font-bold"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block mb-1">Address Location</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Flat, building and landmark..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>

              </div>
            </div>

            <div className="pt-4 border-t border-slate-150 flex justify-end gap-3.5">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-extrabold text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm cursor-pointer"
              >
                Save Details
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. Filter and Catalog Listing section */}
      <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-xs">
        
        {/* Listing controls */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center pb-5 border-b border-slate-50">
          <div className="relative w-full md:max-w-sm">
            <input
              type="text"
              placeholder="Filter list by ID, kid's name, or parent..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 hover:border-slate-300 rounded-2xl text-xs font-bold bg-slate-50 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          </div>

          <div className="flex gap-2.5 flex-wrap">
            {['All', 'Student', 'Staff', 'Guest'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-slate-800 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Directory table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Kid Details</th>
                <th className="py-3 px-4">Student ID / Badge Code</th>
                <th className="py-3 px-4">Parent Guardian</th>
                <th className="py-3 px-4">Contact Number</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-all font-medium text-slate-700">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {user.photo ? (
                        <img
                          src={user.photo}
                          alt={user.name}
                          className="h-9 w-9 rounded-full object-cover border"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-full bg-kids-rainbow text-white font-display text-xs font-black flex items-center justify-center uppercase shadow-xs shrink-0">
                          {user.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <span className="font-display font-black text-slate-900 block leading-tight">
                          {user.name}
                        </span>
                        <div className="flex gap-1.5 mt-0.5 text-[9px] font-bold text-slate-400">
                          <span className="text-[#FF9500]">{user.category}</span>
                          <span>•</span>
                          <span>{user.designation}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">
                    {user.id}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {user.parentName}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {user.mobile}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black ${
                      user.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50/50 text-rose-500 border border-rose-200'
                    }`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => triggerPrintBadge(user)}
                        className="p-1.5 rounded-lg bg-orange-50 border border-orange-100 text-orange-600 hover:bg-orange-100 transition-all cursor-pointer"
                        title="Print ID Card"
                      >
                        <QrCode className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleEditClick(user)}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all cursor-pointer"
                        title="Edit Details"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(user.id)}
                        className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-all cursor-pointer"
                        title="Delete User"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-xs text-slate-400 font-bold">
                    No registered Kidopia users matched your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Digital ID Card print popup modal state */}
      {printBadgeUser && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full border-4 border-[#FFAE34] overflow-hidden shadow-2xl animate-scale-up">
            
            <div className="bg-[#FFAE34]/15 p-4 border-b border-[#FFAE34]/30 flex items-center justify-between">
              <span className="font-display font-black text-slate-900 text-sm">
                Kidopia official ID card
              </span>
              <button
                onClick={() => setPrintBadgeUser(null)}
                className="p-1 hover:bg-[#FFAE34]/35 text-orange-950 rounded-full transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Simulated Badge container strictly formatted for screenshotting/printing */}
            <div className="p-6 text-center">
              
              <div 
                id="kidopia-printable-badge" 
                className="border-3 border-[#FFAE34] rounded-2xl p-5 bg-white shadow-inner max-w-full text-center relative"
              >
                
                {/* Visual Watermark */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.03] select-none text-[80px] font-black tracking-widest text-[#FFAE34]">
                  KIDOPIA
                </div>

                <span className="text-sm font-black font-display tracking-widest text-orange-600 block leading-tight">
                  KIDOPIA
                </span>
                <span className="text-[8px] font-bold text-emerald-600 block tracking-widest uppercase mb-4">
                  Library & Activity Center
                </span>

                <div className="relative inline-block mb-3">
                  {printBadgeUser.photo ? (
                    <img
                      src={printBadgeUser.photo}
                      alt={printBadgeUser.name}
                      className="h-20 w-20 rounded-full object-cover border-3 border-orange-100 shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="h-20 w-20 rounded-full bg-kids-rainbow text-white font-display text-2xl font-black flex items-center justify-center border-3 border-orange-100 shadow-sm uppercase mx-auto">
                      {printBadgeUser.name.charAt(0)}
                    </div>
                  )}
                </div>

                <h4 className="font-display font-black text-base text-slate-900 truncate">
                  {printBadgeUser.name}
                </h4>
                
                <div className="space-y-0.5 text-[10px] font-bold text-slate-500 mt-1">
                  <div>Class: <span className="text-slate-800">{printBadgeUser.designation}</span></div>
                  <div>Category: <span className="text-slate-800">{printBadgeUser.category}</span></div>
                  <div>Badge ID: <span className="font-mono text-indigo-700">{printBadgeUser.id}</span></div>
                </div>

                {/* Simulated Quick response Bar */}
                <div className="mt-4 bg-slate-50 border border-slate-100 p-2 rounded-xl inline-block">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(printBadgeUser.id)}`} 
                    alt="QR Code" 
                    className="w-24 h-24 mx-auto"
                  />
                  <span className="font-mono text-[9px] text-slate-400 mt-1 block">
                    {printBadgeUser.id}
                  </span>
                </div>

                <div className="text-[8px] font-bold tracking-wider text-slate-400 mt-3.5">
                  Learn • Play • Grow
                </div>

              </div>
              
              <div className="mt-5 flex gap-2.5">
                <button
                  onClick={() => {
                    const downloadUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(printBadgeUser.id)}`;
                    const tag = document.createElement('a');
                    tag.href = downloadUrl;
                    tag.target = '_blank';
                    tag.download = `QR_${printBadgeUser.id}.png`;
                    tag.click();
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-900 border text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Download className="h-4 w-4" />
                  Save QR Code
                </button>
                <button
                  onClick={executePrintAction}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#FFAE34] hover:bg-[#FFA300] text-orange-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all animate-pulse"
                >
                  <Printer className="h-4 w-4" />
                  Print badge
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
};
export default UserManagementView;
