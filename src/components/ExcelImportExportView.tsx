import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { User } from '../types';
import { 
  FileSpreadsheet, 
  Download, 
  Upload, 
  CheckCircle, 
  AlertTriangle, 
  HelpCircle,
  FileUp, 
  FileDown,
  Sparkles
} from 'lucide-react';

interface ExcelImportExportViewProps {
  users: User[];
  onImportUsers: (newUsers: any[]) => Promise<{ success: number; failed: number; errors: string[] }>;
}

export const ExcelImportExportView: React.FC<ExcelImportExportViewProps> = ({
  users,
  onImportUsers
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importReport, setImportReport] = useState<{
    success: number;
    failed: number;
    errors: string[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Download Sample Excel template using sheetjs
  const downloadSampleTemplate = () => {
    // Demo columns according to master values requested
    const sampleHeaders = [
      {
        "User ID": "KID-5001",
        "Name": "Kabir Deshmukh",
        "Designation": "Grade 3",
        "Category": "Student",
        "Mobile": "9812345678",
        "Parent Name": "Rajesh Deshmukh",
        "Address": "Orchid Park, Kothrud, Pune",
        "Joining Date": "2026-06-01"
      },
      {
        "User ID": "KID-5002",
        "Name": "Siddharth Malhotra",
        "Designation": "Grade 5",
        "Category": "Student",
        "Mobile": "9011223344",
        "Parent Name": "Anil Malhotra",
        "Address": "Magarpatta City, Pune",
        "Joining Date": "2026-06-01"
      },
      {
        "User ID": "KID-5003",
        "Name": "Ananya Sen-Gupta",
        "Designation": "Art Section",
        "Category": "Student",
        "Mobile": "9422003311",
        "Parent Name": "Indranil Sen-Gupta",
        "Address": "Viman Nagar, Pune",
        "Joining Date": "2026-06-01"
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleHeaders);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Kidopia Import Template");

    // Produce Excel output
    XLSX.writeFile(workbook, "Kidopia_Library_Import_Sample.xlsx");
  };

  // 2. Export All Registry Users to Excel sheet
  const exportRegistryToExcel = () => {
    if (users.length === 0) {
      alert("No registered users exist currently inside Kidopia library database.");
      return;
    }

    const formattedData = users.map((u) => ({
      "User ID / Student ID": u.id,
      "Name": u.name,
      "Designation / Class": u.designation,
      "Category": u.category,
      "Mobile Contact": u.mobile,
      "Parent Name": u.parentName,
      "Address": u.address,
      "Joining Date": u.joiningDate,
      "Account Status": u.status,
      "Profile Photo Base64": u.photo ? "Included" : "None"
    }));

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Kidopia Registry Directory");

    XLSX.writeFile(workbook, `Kidopia_Students_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // 3. Import XLS file processor
  const processExcelFile = (file: File) => {
    setIsProcessing(true);
    setImportReport(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = e.target?.result;
        if (!data) throw new Error("Could not parse file data.");

        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert to JSON row logs
        const jsonRows: any[] = XLSX.utils.sheet_to_json(worksheet);

        if (jsonRows.length === 0) {
          throw new Error("No entries or rows found inside uploaded spreadsheet.");
        }

        // Normalize Excel headers to uniform schema values
        const normalizedList = jsonRows.map((row) => ({
          id: String(row["User ID"] || row["User ID / Student ID"] || row["Student ID"] || row["ID"] || "").trim(),
          name: String(row["Name"] || row["Full Name"] || row["Student Name"] || "").trim(),
          designation: String(row["Designation"] || row["Designation / Class"] || row["Class"] || row["Grade"] || "Grade 1").trim(),
          category: String(row["Category"] || row["Category Group"] || "Student").trim(),
          mobile: String(row["Mobile"] || row["Mobile Contact"] || row["Mobile Number"] || row["Contact"] || "").trim(),
          parentName: String(row["Parent Name"] || row["Parent Guardian"] || row["Parent"] || "N/A").trim(),
          address: String(row["Address"] || row["Address Location"] || "").trim(),
          joiningDate: String(row["Joining Date"] || "").trim()
        }));

        const report = await onImportUsers(normalizedList);
        setImportReport(report);
      } catch (err: any) {
        setImportReport({
          success: 0,
          failed: 1,
          errors: [`XLSX File Reader Error: ${err.message}`]
        });
      } finally {
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      setImportReport({
        success: 0,
        failed: 1,
        errors: ["Browser FileReader failed to open selected file binary."]
      });
      setIsProcessing(false);
    };

    reader.readAsBinaryString(file);
  };

  // Handle upload drop/triggers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processExcelFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processExcelFile(file);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
      
      {/* Description Column */}
      <div className="lg:col-span-5 space-y-5">
        
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl w-fit mb-4">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="font-display font-black text-xl text-slate-900 leading-tight">Excel Bulk Sync Center</h2>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">
            Quickly bulk-import your entire cohort of kids and members into Kidopia Library from external spreadsheets. Perfect for initial onboarding!
          </p>

          <div className="mt-5 space-y-3.5">
            <button
              onClick={downloadSampleTemplate}
              className="w-full py-3 px-4 rounded-xl border-2 border-emerald-500 bg-emerald-50 hover:bg-emerald-100/50 text-emerald-800 text-xs font-black flex items-center justify-between transition-all cursor-pointer shadow-xs active:scale-99"
            >
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                <span>Download Sample Excel Template</span>
              </div>
              <Download className="h-4.5 w-4.5 shrink-0" />
            </button>

            <button
              onClick={exportRegistryToExcel}
              className="w-full py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-between transition-all cursor-pointer shadow-xs"
            >
              <div className="flex items-center gap-2">
                <FileDown className="h-5 w-5 text-indigo-600" />
                <span>Export Active Directory to Excel</span>
              </div>
              <Download className="h-4.5 w-4.5 shrink-0" />
            </button>
          </div>
        </div>

        {/* Dynamic Help guidelines */}
        <div className="bg-amber-50/50 border border-amber-200 p-4 rounded-2xl text-xs text-amber-900">
          <span className="font-bold flex items-center gap-1 mb-2">
            <AlertTriangle className="h-4.5 w-4.5 text-amber-600" />
            Mandatory Validation Rules:
          </span>
          <ul className="list-disc pl-5 space-y-1 text-slate-600 font-medium">
            <li>Columns <strong>User ID</strong> and <strong>Name</strong> cannot be left empty.</li>
            <li>Double registrations of duplicates containing same ID will be skipped.</li>
            <li>Default Category falls back to <strong>Student</strong> if not specified.</li>
            <li>Make sure dates follow standard formats (e.g. YYYY-MM-DD).</li>
          </ul>
        </div>

      </div>

      {/* Upload Dropzone Column */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* Dropzone container */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`h-64 rounded-3xl border-4 border-dashed transition-all flex flex-col items-center justify-center p-6 text-center cursor-pointer ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-slate-300 bg-white hover:border-indigo-400'
          }`}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".xlsx, .xls"
            className="hidden"
          />

          <div className="p-4 bg-indigo-50 text-indigo-500 rounded-full mb-3.5 group-hover:scale-105 transition-all">
            <FileUp className="h-10 w-10 text-indigo-600 animate-bounce" />
          </div>

          {isProcessing ? (
            <div className="space-y-2">
              <span className="font-display font-bold text-slate-800 text-sm">Processing Spreadsheet...</span>
              <p className="text-xs text-slate-400">Verifying columns and filtering duplications</p>
            </div>
          ) : (
            <div className="space-y-1">
              <span className="font-display font-black text-slate-800 text-sm block">
                Drag and Drop Excel here or click to browse
              </span>
              <p className="text-[11px] text-slate-400">
                Supports Excel spreadsheets formats (.xlsx, .xls)
              </p>
            </div>
          )}
        </div>

        {/* Detailed Import Success/Error reports */}
        {importReport && (
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm animate-scale-up space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
              <CheckCircle className="h-5 w-5 text-emerald-500" />
              <span className="font-display font-black text-slate-800 text-sm">Spreadsheet Import Progress Report</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-2xl text-center">
                <span className="text-2xl font-black font-display text-emerald-700 block">
                  {importReport.success}
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  Successfully Enrolled
                </span>
              </div>

              <div className="bg-rose-50 border border-rose-100 p-3 rounded-2xl text-center">
                <span className="text-2xl font-black font-display text-rose-700 block">
                  {importReport.failed}
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  Duplicates / Skipped
                </span>
              </div>
            </div>

            {importReport.errors.length > 0 && (
              <div className="space-y-1.5 text-[11px]">
                <span className="font-black text-slate-500 block uppercase tracking-wider">
                  Skipped Row Issues Log ({importReport.errors.length}):
                </span>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-[140px] overflow-y-auto font-mono text-slate-600 space-y-1">
                  {importReport.errors.map((err, idx) => (
                    <div key={idx} className="flex gap-1.5 items-start">
                      <span className="text-red-500shrink-0">•</span>
                      <span>{err}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      </div>

    </div>
  );
};
export default ExcelImportExportView;
