import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import { sfx } from '../utils/audio';
import { User, SectionType, PurposeType, AttendanceRecord } from '../types';
import { 
  Camera, 
  CameraOff, 
  UserCheck, 
  UserMinus, 
  Tv, 
  AlertCircle, 
  CheckCircle2, 
  HelpCircle,
  Clock, 
  ArrowRightLeft,
  ChevronDown,
  BookOpen
} from 'lucide-react';

interface QRScannerViewProps {
  onScanSuccess?: () => void;
  allUsers: User[];
}

export const QRScannerView: React.FC<QRScannerViewProps> = ({ onScanSuccess, allUsers }) => {
  // Navigation & States
  const [activeTab, setActiveTab] = useState<'camera' | 'simulator'>('camera');
  const [selectedSection, setSelectedSection] = useState<SectionType>('Reading & Learning');
  const [selectedPurpose, setSelectedPurpose] = useState<PurposeType>('Reading');

  // Scanner states
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  
  // Last Scan record shown on screen
  const [scanDetails, setScanDetails] = useState<{
    user: User;
    status: 'IN' | 'OUT';
    record: AttendanceRecord;
    timestamp: string;
  } | null>(null);
  const [manualCode, setManualCode] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Web camera refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameId = useRef<number | null>(null);

  // Stop camera helper
  const stopCamera = () => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  // Start camera helper
  const startCamera = async () => {
    setCameraError(null);
    setScanDetails(null);
    setErrorMessage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true'); // Required for iOS
        videoRef.current.play();
        setCameraActive(true);
        setActiveTab('camera');
        // Start scanning frames
        animationFrameId.current = requestAnimationFrame(scanFrame);
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      setCameraError(
        "Camera access blocked or not available. Please allow camera permissions in your browser or use the Simulator tab instead."
      );
      setCameraActive(false);
    }
  };

  // Live scan runner
  const scanFrame = () => {
    if (!videoRef.current || !canvasRef.current || !streamRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code && code.data) {
        // Found QR code!
        handleQRDetected(code.data);
        return; // stop scanning loop until reset
      }
    }

    // Keep scanning
    animationFrameId.current = requestAnimationFrame(scanFrame);
  };

  // Handle Scan Detection (camera, manually, or simulator list click)
  const handleQRDetected = async (codeValue: string, manualInOrOut: 'IN' | 'OUT' | null = null) => {
    if (isProcessing) return;
    setIsProcessing(true);
    setErrorMessage(null);

    // Stop camera to show the results nicely
    stopCamera();

    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          qrCode: codeValue.trim(),
          section: selectedSection,
          purpose: selectedPurpose,
          overwriteAction: manualInOrOut // allow manual override
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to process attendance entry");
      }

      // Successful Scan
      if (result.status === 'IN') {
        sfx.playSuccessCheckIn();
      } else {
        sfx.playSuccessCheckOut();
      }

      setScanDetails({
        user: result.user,
        status: result.status,
        record: result.record,
        timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      });

      // Reset manual text
      setManualCode('');

      if (onScanSuccess) {
        onScanSuccess();
      }
    } catch (err: any) {
      sfx.playError();
      setErrorMessage(err.message || "An unexpected error occurred during attendance scanning.");
      setScanDetails(null);
    } finally {
      setIsProcessing(false);
    }
  };

  // Manual code entry check-in/out
  const handleManualFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleQRDetected(manualCode.trim());
  };

  // Cleanup effect
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Section List
  const sections: SectionType[] = [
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

  // Purpose List
  const purposes: PurposeType[] = [
    'Reading',
    'Book Issue',
    'Book Return',
    'Activity',
    'Games',
    'Other'
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* 1. Left controls panel to configure section/purpose BEFORE standard scans */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        
        {/* Playful Category Picker Box */}
        <div className="bg-white rounded-3xl p-5 border-4 border-emerald-400 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-2xl bg-emerald-100 text-emerald-600">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-lg text-emerald-950">1. Select Section</h3>
              <p className="text-xs text-gray-400 leading-none mt-1">Which zone are they entering?</p>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
            {sections.map((sec) => (
              <button
                key={sec}
                onClick={() => setSelectedSection(sec)}
                className={`w-full text-left py-2 px-3.5 rounded-xl border text-sm font-semibold transition-all duration-200 flex items-center justify-between ${
                  selectedSection === sec
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm scale-[1.01]'
                    : 'border-slate-100 hover:border-slate-300 bg-slate-50 text-slate-600'
                }`}
              >
                <span>{sec}</span>
                {selectedSection === sec && <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />}
              </button>
            ))}
          </div>
        </div>

        {/* Visit Purpose Box */}
        <div className="bg-white rounded-3xl p-5 border-4 border-indigo-400 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-2xl bg-indigo-100 text-indigo-600">
              <ArrowRightLeft className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-lg text-indigo-950">2. Visit Purpose</h3>
              <p className="text-xs text-gray-400 leading-none mt-1">Book tracking & goals logs</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {purposes.map((purp) => (
              <button
                key={purp}
                onClick={() => setSelectedPurpose(purp)}
                className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                  selectedPurpose === purp
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm scale-102'
                    : 'border-slate-100 hover:border-slate-300 bg-slate-50 text-slate-600'
                }`}
              >
                {purp}
              </button>
            ))}
          </div>
        </div>

        {/* Easy Simulation Trigger Info */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs text-slate-500">
          <div className="flex items-start gap-2.5">
            <HelpCircle className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-700 block mb-0.5">How qr scanning operates:</span>
              First scan registers a member's <span className="font-medium text-emerald-700">Check In</span>. Scanning their card again later logs a <span className="font-medium text-[#FF3B30]">Check Out</span> with time calculations.
            </div>
          </div>
        </div>

      </div>

      {/* 2. Main Center Webcam view / Scanner module */}
      <div className="lg:col-span-8 flex flex-col gap-6">

        {/* Scanner View Frame */}
        <div className="bg-white rounded-3xl border-4 border-orange-400 overflow-hidden shadow-sm">
          
          {/* Header tabs */}
          <div className="bg-orange-50 border-b border-orange-200 p-2 flex items-center justify-between">
            <span className="text-sm font-black font-display text-orange-950 pl-3">
              KIDOPIA QR ATTENDANCE STATION
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => {
                  stopCamera();
                  setActiveTab('camera');
                }}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'camera'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-orange-950 hover:bg-orange-100'
                }`}
              >
                Live Web Camera
              </button>
              <button
                onClick={() => {
                  stopCamera();
                  setActiveTab('simulator');
                }}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'simulator'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-orange-950 hover:bg-orange-100'
                }`}
              >
                Scan Simulator
              </button>
            </div>
          </div>

          <div className="p-6">
            
            {/* ALERT REPORTING */}
            {errorMessage && (
              <div className="mb-4 bg-rose-50 border-2 border-rose-300 text-rose-800 p-4 rounded-2xl flex items-start gap-3 animate-fade-in">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Scan Error Details:</span>
                  <p className="text-sm mt-0.5">{errorMessage}</p>
                  <button 
                    onClick={() => setErrorMessage(null)} 
                    className="mt-2 text-xs font-extrabold text-rose-600 underline hover:text-rose-800 block"
                  >
                    Clear Error
                  </button>
                </div>
              </div>
            )}

            {/* TAB 1: Real-time Live camera scanner */}
            {activeTab === 'camera' && (
              <div className="flex flex-col items-center">
                
                {cameraActive ? (
                  <div className="relative w-full max-w-md aspect-video bg-black rounded-2xl overflow-hidden border-4 border-slate-900 shadow-inner group">
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover"
                    />
                    <canvas
                      ref={canvasRef}
                      className="hidden"
                    />
                    
                    {/* Visual target pointer target box */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-48 h-48 border-4 border-dashed border-cyan-400 rounded-3xl animate-pulse flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                      </div>
                    </div>
                    
                    {/* Stop scanning control */}
                    <button
                      onClick={stopCamera}
                      className="absolute bottom-3 right-3 bg-red-600/90 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 backdrop-blur-xs hover:bg-red-700"
                    >
                      <CameraOff className="h-3.5 w-3.5" />
                      Deactivate Scanner
                    </button>

                    <div className="absolute top-3 left-3 bg-green-500/95 text-white text-[10px] font-bold px-2 py-1 rounded-sm tracking-widest flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                      CAMERA ONLINE
                    </div>
                  </div>
                ) : (
                  <div className="w-full max-w-md py-12 px-6 flex flex-col items-center justify-center text-center bg-slate-50 border-4 border-dashed border-slate-200 rounded-2xl">
                    <div className="p-4 rounded-full bg-orange-100 text-orange-500 mb-4 animate-bounce">
                      <Camera className="h-10 w-10" />
                    </div>
                    <span className="font-display font-medium text-slate-800 text-lg">Webcam Scan Terminal</span>
                    <p className="text-xs text-slate-400 max-w-xs mt-1.5 mb-6 leading-normal">
                      Scan your Kidopia ID badge in front of your camera to issue quick automated check-ins and check-outs.
                    </p>
                    
                    <button
                      onClick={startCamera}
                      className="px-6 py-3 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-sm tracking-wider shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5 flex items-center gap-2"
                    >
                      <Camera className="h-4.5 w-4.5" />
                      START WEBCAM SCANNER
                    </button>

                    {cameraError && (
                      <p className="text-[11px] text-red-500 mt-4 leading-normal font-sans max-w-xs">
                        {cameraError}
                      </p>
                    )}
                  </div>
                )}

                {/* Manual Text QR/ID Bar */}
                <form onSubmit={handleManualFormSubmit} className="mt-6 w-full max-w-md flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      placeholder="Enter Student ID / QR Code manual barcode..."
                      className="w-full pl-3.5 pr-2 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-medium focus:outline-hidden focus:ring-2 focus:ring-orange-500 focus:bg-white"
                      disabled={isProcessing}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="px-5 py-2.5 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-900 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
                  >
                    {isProcessing ? 'Processing...' : 'Manual Submit'}
                  </button>
                </form>

              </div>
            )}

            {/* TAB 2: Scan Simulator list (Pre-defined Kids Cards list) */}
            {activeTab === 'simulator' && (
              <div className="animate-fade-in text-center">
                <span className="font-display font-bold text-slate-800 text-base block mb-2">Simulate Physical ID Card Tap</span>
                <p className="text-xs text-slate-400 max-w-xl mx-auto mb-6 leading-relaxed">
                  Excellent option when camera is not available. Below are registered users. Select any user to simulate putting their QR badge in front of the scanner.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[290px] overflow-y-auto p-1 text-left">
                  {allUsers.map((user) => (
                    <div
                      key={user.id}
                      className="group p-3 border border-slate-100 hover:border-orange-200 rounded-2xl bg-slate-50/50 hover:bg-orange-50 transition-all cursor-pointer shadow-xs hover:shadow-xs relative flex flex-col justify-between"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-kids-rainbow text-white text-xs font-bold font-display flex items-center justify-center shrink-0 uppercase shadow-xs">
                          {user.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <span className="text-[11px] font-extrabold text-slate-800 block truncate leading-tight group-hover:text-orange-950">
                            {user.name}
                          </span>
                          <span className="text-[9px] font-medium text-slate-400 font-mono">
                            {user.id}
                          </span>
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 text-[8px] font-extrabold rounded-sm bg-indigo-50 text-indigo-600">
                            {user.designation}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3.5 flex gap-1 justify-content-end shrink-0">
                        <button
                          onClick={() => handleQRDetected(user.id, 'IN')}
                          className="flex-1 py-1 px-1.5 rounded-md bg-emerald-500 text-[9px] font-black text-white hover:bg-emerald-600 active:scale-95 cursor-pointer text-center"
                        >
                          Manual IN
                        </button>
                        <button
                          onClick={() => handleQRDetected(user.id, 'OUT')}
                          className="flex-1 py-1 px-1.5 rounded-md bg-rose-500 text-[9px] font-black text-white hover:bg-rose-600 active:scale-95 cursor-pointer text-center"
                        >
                          Manual OUT
                        </button>
                      </div>

                      {/* Small mock-up simulated tap help button */}
                      <button
                        onClick={() => handleQRDetected(user.id)}
                        className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-0.5 rounded-full bg-slate-200 text-slate-600 text-[8px] font-mono font-bold"
                        title="Simulate Auto-Detect Mode"
                      >
                        Auto
                      </button>
                    </div>
                  ))}

                  {allUsers.length === 0 && (
                    <div className="col-span-full text-center py-6 text-xs text-slate-400">
                      No registered users found. Click the "User Management" tab to enroll new users first.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SCAN RESULT OVERLAY OR PRESENTATION MODULE */}
            {scanDetails && (
              <div className="mt-8 border-4 border-indigo-400 bg-indigo-50/20 rounded-3xl p-5 md:p-6 animate-scale-up">
                
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2 text-indigo-950">
                    <CheckCircle2 className="h-5.5 w-5.5 text-emerald-500 shrink-0" />
                    <span className="font-display font-semibold text-base">SCAN SUCCESSFUL!</span>
                    <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md font-bold font-mono">
                      {scanDetails.timestamp}
                    </span>
                  </div>
                  
                  {/* Status Indicator Badge */}
                  <span className={`px-4 py-1 rounded-full text-xs font-black tracking-widest text-white shadow-xs flex items-center gap-1.5 animate-pulse ${
                    scanDetails.status === 'IN' ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}>
                    {scanDetails.status === 'IN' ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        CHECKED IN (IN)
                      </>
                    ) : (
                      <>
                        <UserMinus className="h-3.5 w-3.5" />
                        CHECKED OUT (OUT)
                      </>
                    )}
                  </span>
                </div>

                <div className="flex flex-col md:flex-row gap-5 items-center md:items-start text-left">
                  
                  {/* Photo Section */}
                  <div className="relative shrink-0">
                    {scanDetails.user.photo ? (
                      <img
                        src={scanDetails.user.photo}
                        alt={scanDetails.user.name}
                        className="h-24 w-24 md:h-28 md:w-28 rounded-2xl object-cover border-4 border-white shadow-md"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="h-24 w-24 md:h-28 md:w-28 rounded-2xl bg-kids-rainbow text-white font-display text-4xl font-extrabold flex items-center justify-center border-4 border-white shadow-md uppercase">
                        {scanDetails.user.name.charAt(0)}
                      </div>
                    )}
                    
                    <span className="absolute -bottom-2 -right-2 bg-slate-900 text-white font-mono text-[9px] px-2 py-0.5 rounded-md shadow-xs">
                      {scanDetails.user.id}
                    </span>
                  </div>

                  {/* Details parameters */}
                  <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-1 text-slate-800">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Member Name</span>
                      <span className="text-base font-black font-display text-slate-900">{scanDetails.user.name}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Class / Designation</span>
                      <span className="text-sm font-bold text-slate-700">{scanDetails.user.designation}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Category</span>
                      <span className="inline-block mt-0.5 px-2.5 py-0.5 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 font-sans">
                        {scanDetails.user.category}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Contact Number</span>
                      <span className="text-xs font-bold font-mono text-slate-700">{scanDetails.user.mobile}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Logged Library Zone</span>
                      <span className="text-xs font-black text-indigo-700 flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping" />
                        {scanDetails.record.section}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Logged Visit Goal</span>
                      <span className="text-xs font-extrabold text-teal-700">{scanDetails.record.purpose}</span>
                    </div>

                    {scanDetails.status === 'OUT' && scanDetails.record.durationMinutes && (
                      <div className="col-span-full mt-2 bg-indigo-50 border border-indigo-100 p-2.5 rounded-xl flex items-center justify-between text-xs font-bold">
                        <span className="text-indigo-950 flex items-center gap-1.5">
                          <Clock className="h-4 w-4 text-indigo-500" />
                          TOTAL HOURS SPENT IN LIBRARY GOAL SESSION:
                        </span>
                        <span className="text-emerald-700 font-mono">
                          {Math.floor(scanDetails.record.durationMinutes / 60)}h {scanDetails.record.durationMinutes % 60}m ({scanDetails.record.durationMinutes} mins)
                        </span>
                      </div>
                    )}
                  </div>

                </div>

                <div className="mt-5 pt-4 border-t border-indigo-100 flex flex-wrap gap-2 justify-end">
                  <button
                    onClick={() => {
                      setScanDetails(null);
                      startCamera();
                    }}
                    className="px-4 py-1.5 rounded-xl text-xs bg-slate-800 text-white font-bold hover:bg-slate-900 border border-transparent cursor-pointer"
                  >
                    Close & Keep Scanning
                  </button>
                  
                  {/* Manual corrections toggles */}
                  <span className="text-xs text-slate-400 flex items-center mr-auto font-sans leading-none pl-1">
                    Care to override status? Use buttons:
                  </span>
                  <button
                    onClick={() => handleQRDetected(scanDetails.user.id, 'IN')}
                    className="px-3.5 py-1.5 rounded-xl text-xs bg-emerald-600 text-white font-black hover:bg-emerald-700 cursor-pointer flex items-center gap-1 active:scale-95"
                  >
                    Force IN
                  </button>
                  <button
                    onClick={() => handleQRDetected(scanDetails.user.id, 'OUT')}
                    className="px-3.5 py-1.5 rounded-xl text-xs bg-rose-600 text-white font-black hover:bg-rose-700 cursor-pointer flex items-center gap-1 active:scale-95"
                  >
                    Force OUT
                  </button>
                </div>

              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
};
export default QRScannerView;
