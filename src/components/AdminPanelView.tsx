import React, { useState } from 'react';
import { LibrarySettings, AdminUser } from '../types';
import { 
  Settings, 
  Download, 
  Upload, 
  Lock, 
  Globe, 
  Info,
  CheckCircle,
  HelpCircle,
  ShieldAlert,
  Save,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';

interface AdminPanelViewProps {
  settings: LibrarySettings;
  adminUser: AdminUser | null;
  onUpdateSettings: (settings: LibrarySettings) => Promise<boolean>;
  onChangePassword: (oldP: string, newP: string) => Promise<boolean>;
  onTriggerBackup: () => void;
  onRestoreBackup: (backupContent: any) => Promise<{ success: number; failed: number } | null>;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  settings,
  adminUser,
  onUpdateSettings,
  onChangePassword,
  onTriggerBackup,
  onRestoreBackup
}) => {
  // Settings Form
  const [libName, setLibName] = useState(settings.libraryName);
  const [libTagline, setLibTagline] = useState(settings.libraryTagline);
  const [libContact, setLibContact] = useState(settings.contactDetails || '');

  const [settingsMessage, setSettingsMessage] = useState<string | null>(null);

  // Password alteration Form
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwdError, setPasswdError] = useState<string | null>(null);
  const [passwdSuccess, setPasswdSuccess] = useState<string | null>(null);

  // Restore states
  const [restoreStatus, setRestoreStatus] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  // Multi-lingual instruction active state
  const [langActive, setLangActive] = useState<'EN' | 'HI' | 'MR'>('EN');

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMessage(null);
    const success = await onUpdateSettings({
      libraryName: libName,
      libraryTagline: libTagline,
      contactDetails: libContact
    });
    if (success) {
      setSettingsMessage("Branding & Library configurations successfully synchronized!");
      setTimeout(() => setSettingsMessage(null), 3500);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswdError(null);
    setPasswdSuccess(null);

    if (!oldPassword || !newPassword) {
      setPasswdError("Please fill out both the current and the desired password values.");
      return;
    }

    const ok = await onChangePassword(oldPassword, newPassword);
    if (ok) {
      setPasswdSuccess("Account credentials changed successfully!");
      setOldPassword('');
      setNewPassword('');
    } else {
      setPasswdError("Verification failed. Make sure your current password is input correctly.");
    }
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRestoreError(null);
    setRestoreStatus(null);
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        try {
          const json = JSON.parse(evt.target?.result as string);
          const report = await onRestoreBackup(json);
          if (report) {
            setRestoreStatus(`Database successfully restored! Synchronized ${report.success} users.`);
          } else {
            setRestoreError("The uploaded backup file does not correspond to a valid database scheme.");
          }
        } catch (err: any) {
          setRestoreError(`Invalid JSON format: ${err.message}`);
        }
      };
      reader.readAsText(file);
    }
  };

  // Human languages assistance logs
  const instructionGuides = {
    EN: {
      title: "Staff Attendance Checklist",
      step1: "Select the specific zone/section from the left menu panel before checking in students.",
      step2: "Click 'Start Webcam' and align the students physical barcode or QR in front of the lens.",
      step3: "System will chime and record the check-in (1st scan) or check-out (2nd scan).",
      step4: "Make manual changes or force check-ins directly in the 'Live Stream' logs list if a student forgets their badge."
    },
    HI: {
      title: "स्टाफ के लिए निर्देश (Hindi Guide)",
      step1: "छात्रों को बुलाने से पहले बाईं ओर के मेनू से उचित सेक्शन/जोन चुनें।",
      step2: "'Start Webcam' पर क्लिक करें और बच्चे के आईडी कार्ड बारकोड को कैमरे के सामने दिखाएं।",
      step3: "सिस्टम ट्यून के साथ पहली बार में 'चेक-इन' और दूसरी बार में 'चेक-आउट' दर्ज कर देगा।",
      step4: "यदि कोई बच्चा अपना कार्ड भूल जाए, तो 'Live Stream' सूची में सीधे क्लिक करके मैनुअल प्रविष्टि करें।"
    },
    MR: {
      title: "कर्मचारी माहिती पुस्तिका (Marathi Guide)",
      step1: "विद्यार्थ्यांच्या नोंदी करण्यापूर्वी डाव्या बाजूला दिलेला योग्य विभाग/तक्ता निवडा.",
      step2: "'Start Webcam' वर क्लिक करा आणि विद्यार्थ्याचा क्यूआर कोड किंवा ओळखपत्र कॅमेऱ्यासमोर धरा.",
      step3: "सिस्टम त्वरित आवाज करेल आणि पहिली स्कॅन 'हजेरी' व दुसरी स्कॅन 'निर्गमन' म्हणून नोंदवेल.",
      step4: "विद्यार्थी ओळखपत्र आणायला विसरल्यास, 'Live Stream' स्क्रीनवरून प्रत्यक्ष मॅन्युअल एन्ट्री करता येईल."
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
      
      {/* LEFT: Core Settings & Brand Configurations */}
      <div className="lg:col-span-8 space-y-6">
        
        {/* Branding Configuration */}
        <div className="bg-white rounded-3xl p-5 md:p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center gap-3 mb-5 border-b pb-3">
            <div className="p-2.5 bg-orange-150 text-orange-600 rounded-2xl">
              <Settings className="h-5 w-5 text-[#FF9500]" />
            </div>
            <div>
              <h3 className="font-display font-black text-slate-900 text-base">Branding & Identity System</h3>
              <p className="text-xs text-slate-400 font-medium">Update the visible name, motto, and contact details of the library.</p>
            </div>
          </div>

          <form onSubmit={handleSettingsSubmit} className="space-y-4 text-xs font-bold text-slate-600">
            {settingsMessage && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border-2 border-emerald-250 text-emerald-800 font-extrabold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                {settingsMessage}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1">Kidopia Center Name</label>
                <input
                  type="text"
                  value={libName}
                  onChange={(e) => setLibName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-sans"
                />
              </div>

              <div>
                <label className="block mb-1">Motto Tagline Banner</label>
                <input
                  type="text"
                  value={libTagline}
                  onChange={(e) => setLibTagline(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block mb-1">Official Location / Email / Helpline Contacts</label>
                <input
                  type="text"
                  value={libContact}
                  onChange={(e) => setLibContact(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-sans font-medium"
                />
              </div>
            </div>

            <div className="pt-3.5 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-slate-800 text-white hover:bg-slate-900 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all active:scale-97"
              >
                <Save className="h-4 w-4 text-[#FFAE34]" />
                Apply Branding Changes
              </button>
            </div>
          </form>
        </div>

        {/* Database backup & restoration */}
        <div className="bg-white rounded-3xl p-5 md:p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center gap-3 mb-5 border-b pb-3">
            <div className="p-2.5 bg-[#48C056]/15 text-[#48C056] rounded-2xl">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-black text-slate-900 text-base">System Backups & Recovery</h3>
              <p className="text-xs text-slate-400 font-medium">Download full backup archives of student registries and visit logs to secure against loss.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Backup generator */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col justify-between">
              <div>
                <span className="font-display font-bold text-xs text-slate-800 block mb-1">
                  1. Secure Backup Archive
                </span>
                <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                  Generates an offline downloadable JSON backup of users, attendance records, log metrics, and settings.
                </p>
              </div>

              <button
                onClick={onTriggerBackup}
                className="mt-4 py-2.5 px-4 bg-[#48C056] hover:bg-[#3FA64C] text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98"
              >
                <Download className="h-4 w-4" />
                DOWNLOAD DATABASE BACKUP
              </button>
            </div>

            {/* Restore system from backup */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-150 flex flex-col justify-between">
              <div>
                <span className="font-display font-bold text-xs text-slate-800 block mb-1">
                  2. Restore From File Restore
                </span>
                <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                  Carefully upload a previously exported Kidopia JSON backup file to override current states.
                </p>
              </div>

              <div className="mt-4">
                {restoreStatus && (
                  <p className="text-[11px] text-emerald-800 font-black mb-2">{restoreStatus}</p>
                )}
                {restoreError && (
                  <p className="text-[11px] text-red-500 font-black mb-2">{restoreError}</p>
                )}
                
                <label className="block w-full text-center">
                  <span className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-950 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer border shadow-sm">
                    <Upload className="h-4 w-4" />
                    Restore JSON File
                  </span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleRestoreFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* RIGHT: Multilingual instructions & staff guidance checklist */}
      <div className="lg:col-span-4 space-y-6">
        
        {/* Language assistance card */}
        <div className="bg-indigo-50/20 rounded-3xl p-5 border-2 border-indigo-200 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-indigo-100">
              <div className="flex items-center gap-2 text-indigo-950 font-display">
                <Globe className="h-5 w-5 text-indigo-600" />
                <span className="font-black text-sm">Staff Instructions</span>
              </div>
              
              <div className="flex bg-indigo-150 rounded-lg p-0.5 border border-indigo-200 text-[10px] font-black">
                {['EN', 'HI', 'MR'].map((lang) => (
                  <button
                    key={lang}
                    onClick={() => setLangActive(lang as any)}
                    className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                      langActive === lang
                        ? 'bg-indigo-650/40 text-indigo-950 font-black'
                        : 'text-indigo-600'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3.5">
              <span className="font-display font-bold text-xs text-indigo-950 block">
                {instructionGuides[langActive].title}
              </span>

              <div className="space-y-3 pl-1 text-[11px] text-slate-600 font-medium">
                <div className="flex gap-2 items-start">
                  <span className="h-4 w-4 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
                  <span>{instructionGuides[langActive].step1}</span>
                </div>
                <div className="flex gap-2 items-start">
                  <span className="h-4 w-4 rounded-full bg-orange-100 text-orange-800 text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
                  <span>{instructionGuides[langActive].step2}</span>
                </div>
                <div className="flex gap-2 items-start">
                  <span className="h-4 w-4 rounded-full bg-blue-100 text-blue-800 text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
                  <span>{instructionGuides[langActive].step3}</span>
                </div>
                <div className="flex gap-2 items-start">
                  <span className="h-4 w-4 rounded-full bg-purple-100 text-purple-800 text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">4</span>
                  <span>{instructionGuides[langActive].step4}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-indigo-100 flex items-center gap-2.5 text-[10px] font-bold text-indigo-600">
            <Info className="h-4.5 w-4.5 text-indigo-400 shrink-0" />
            <span>Switch language using the top selectors to view Hindi/Marathi guides.</span>
          </div>
        </div>

        {/* Credentials Alter Form Block */}
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm text-xs font-bold text-slate-600">
          <div className="flex items-center gap-2 mb-4 text-slate-800">
            <Lock className="h-4.5 w-4.5 text-slate-400" />
            <span className="font-display font-bold">Secure Access Credentials</span>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-3 text-left">
            {passwdSuccess && (
              <p className="text-[11px] text-emerald-800 font-extrabold bg-emerald-50 p-2 rounded-lg border">{passwdSuccess}</p>
            )}
            {passwdError && (
              <p className="text-[11px] text-rose-800 font-extrabold bg-rose-50 p-2 rounded-lg border">{passwdError}</p>
            )}

            <div>
              <label className="block mb-0.5">Current Password</label>
              <input
                type="password"
                placeholder="e.g. admin123"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block mb-0.5">Proposed Password</label>
              <input
                type="password"
                placeholder="Must be alphanumeric"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-slate-800 hover:bg-slate-900 border text-white text-xs font-bold rounded-lg transition-all"
            >
              Update Password
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};
export default AdminPanelView;
