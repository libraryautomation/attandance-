import React from 'react';

interface KidopiaLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'giant';
  showSubtitle?: boolean;
}

export const KidopiaLogo: React.FC<KidopiaLogoProps> = ({
  className = '',
  size = 'md',
  showSubtitle = true
}) => {
  // Setup sizing
  let dimensions = "h-10 w-10";
  if (size === 'sm') dimensions = "h-8 w-8";
  if (size === 'lg') dimensions = "h-16 w-16";
  if (size === 'giant') dimensions = "h-40 w-40";

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Playful Child-friendly Vector Kidopia Icon Badge */}
      <div className={`relative shrink-0 flex items-center justify-center rounded-full bg-white shadow-sm border border-orange-100 ${dimensions} p-1 overflow-hidden`}>
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer circle border colors mimicking logo ring */}
          <circle cx="100" cy="100" r="95" stroke="#FF5C5C" strokeWidth="4" />
          <path d="M100,5 A95,95 0 0,1 195,100" stroke="#FFAE34" strokeWidth="4" />
          <path d="M195,100 A95,95 0 0,1 100,195" stroke="#48C056" strokeWidth="4" />
          <path d="M100,195 A95,95 0 0,1 5,100" stroke="#3A86FF" strokeWidth="4" />
          <path d="M5,100 A95,95 0 0,1 100,5" stroke="#8338EC" strokeWidth="4" />

          {/* Core Logo Graphic: Kid Reading Silhouette and Stack of Books */}
          <path d="M50,150 C50,110 80,105 100,105 C120,105 150,110 150,150 Z" fill="#E5E7EB" />
          
          {/* Open Book */}
          <path d="M100,105 Q70,95 45,115 Q70,123 100,118 Q130,123 155,115 Q130,95 100,105 Z" fill="#3D5A80" />
          <path d="M100,118 L100,165" stroke="#FFFFFF" strokeWidth="2" />
          
          {/* Flying stars */}
          <polygon points="100,28 103,34 110,35 105,40 106,47 100,43 94,47 95,40 90,35 97,34" fill="#FFA300" />
          <polygon points="40,55 42,60 48,61 44,65 45,71 40,68 35,71 36,65 32,61 38,60" fill="#FF5C5C" />
          <polygon points="160,55 162,60 168,61 164,65 165,71 160,68 155,71 156,65 152,61 158,60" fill="#48C056" />

          {/* Child vectors simplified in cheerful colors */}
          {/* Centered Tree/Human element in central top */}
          <circle cx="100" cy="55" r="12" fill="#1D3557" />
          <path d="M100,68 C80,68 75,90 75,98 L125,98 C125,90 120,68 100,68 Z" fill="#1D3557" />
          <path d="M82,75 Q90,62 100,74 Q110,62 118,75" stroke="#48C0 green" strokeWidth="4" strokeLinecap="round" />

          {/* Rainbow colored leaves */}
          <path d="M100,40 C95,30 100,15 100,15 C100,15 105,30 100,40 Z" fill="#98C1D9" />
          <path d="M85,45 C75,38 72,25 72,25 C72,25 85,28 85,45 Z" fill="#FF5C5C" />
          <path d="M115,45 C125,38 128,25 128,25 C128,25 115,28 115,45 Z" fill="#FF9F1C" />
          <path d="M72,60 C62,58 55,48 55,48 C55,48 65,45 72,60 Z" fill="#2EC4B6" />
          <path d="M128,60 C138,58 145,48 145,48 C145,48 135,45 128,60 Z" fill="#8338EC" />
        </svg>
      </div>

      {/* Label Elements */}
      {showSubtitle && (
        <div className="flex flex-col select-none">
          {/* KIDOPIA in colorful rounded characters */}
          <div className="flex items-center text-xl font-black tracking-wide font-display leading-none">
            <span className="text-[#FF3B30] text-2xl font-black">K</span>
            <span className="text-[#FF9500] text-2xl font-black">I</span>
            <span className="text-[#34C759] text-2xl font-black">D</span>
            <span className="text-[#007AFF] text-2xl font-black">O</span>
            <span className="text-[#5856D6] text-2xl font-black">P</span>
            <span className="text-[#AF52DE] text-2xl font-black">I</span>
            <span className="text-[#FF2D55] text-2xl font-black">A</span>
          </div>

          <div className="flex items-center gap-1.5 mt-0.5 font-sans">
            <span className="text-[10px] font-black tracking-[0.25em] text-cyan-900 uppercase">
              Library & Activity Center
            </span>
          </div>
          
          <div className="flex items-center gap-1 text-[8px] font-bold tracking-widest text-[#FF5722] mt-0.5">
            <span>LEARN</span>
            <span className="text-[#4CAF50]">•</span>
            <span>PLAY</span>
            <span className="text-[#2196F3]">•</span>
            <span>GROW</span>
          </div>
        </div>
      )}
    </div>
  );
};
