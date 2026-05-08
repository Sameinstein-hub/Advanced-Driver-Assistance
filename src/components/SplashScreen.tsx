import { useEffect, useState } from 'react';
import { Shield, Car, Eye, AlertTriangle, Brain } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Initializing system...');

  useEffect(() => {
    const steps = [
      { progress: 15, text: 'Loading proximity detection model (nuScenes)...' },
      { progress: 35, text: 'Loading object detection model (COCO-SSD)...' },
      { progress: 55, text: 'Loading drowsiness detection model (BlazeFace)...' },
      { progress: 75, text: 'Loading accident detection model (MM-AU)...' },
      { progress: 90, text: 'Calibrating sensors...' },
      { progress: 100, text: 'System ready!' },
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        setProgress(steps[currentStep].progress);
        setStatusText(steps[currentStep].text);
        currentStep++;
      } else {
        clearInterval(interval);
        setTimeout(onComplete, 600);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gray-950 overflow-hidden">
      {/* Background image with overlay */}
      <div className="absolute inset-0">
        <img
          src="/images/splash-bg.jpg"
          alt=""
          className="w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-gray-950/80 via-gray-950/60 to-gray-950/90" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-6">
        {/* Logo */}
        <div className="relative">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-2xl shadow-cyan-500/30 animate-pulse">
            <Shield className="w-12 h-12 text-white" />
          </div>
          <div className="absolute -inset-4 rounded-3xl bg-cyan-500/20 blur-xl animate-pulse" />
        </div>

        {/* Title */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white tracking-tight">
            ADAS
          </h1>
          <p className="text-cyan-400 text-lg font-medium mt-1">
            Advanced Driver Assistance System
          </p>
        </div>

        {/* Model Icons */}
        <div className="flex gap-6 mt-4">
          {[
            { icon: Car, label: 'Proximity', color: progress >= 15 ? 'text-cyan-400' : 'text-gray-600' },
            { icon: Eye, label: 'Detection', color: progress >= 35 ? 'text-green-400' : 'text-gray-600' },
            { icon: Brain, label: 'Drowsiness', color: progress >= 55 ? 'text-yellow-400' : 'text-gray-600' },
            { icon: AlertTriangle, label: 'Accident', color: progress >= 75 ? 'text-red-400' : 'text-gray-600' },
          ].map(({ icon: Icon, label, color }) => (
            <div key={label} className="flex flex-col items-center gap-2 transition-colors duration-500">
              <Icon className={`w-6 h-6 ${color} transition-colors duration-500`} />
              <span className={`text-xs ${color} transition-colors duration-500`}>{label}</span>
            </div>
          ))}
        </div>

        {/* Progress Bar */}
        <div className="w-80 mt-6">
          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-gray-400 text-sm text-center mt-3 min-h-[1.5rem]">
            {statusText}
          </p>
        </div>
      </div>
    </div>
  );
}
