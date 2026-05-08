import { useState } from 'react';
import { Phone, AlertCircle, Car, Clock, ChevronRight, Shield } from 'lucide-react';
import type { SessionData } from '../types';

interface SetupScreenProps {
  onSubmit: (data: SessionData) => void;
}

export default function SetupScreen({ onSubmit }: SetupScreenProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emergencyNumber, setEmergencyNumber] = useState('');
  const [errors, setErrors] = useState<{ phone?: string; emergency?: string }>({});
  const [isStarting, setIsStarting] = useState(false);

  const validatePhone = (phone: string): boolean => {
    return phone.length >= 7 && /^[+\d\s()-]+$/.test(phone);
  };

  const handleSubmit = () => {
    const newErrors: { phone?: string; emergency?: string } = {};

    if (!phoneNumber.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!validatePhone(phoneNumber)) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    if (!emergencyNumber.trim()) {
      newErrors.emergency = 'Emergency number is required';
    } else if (!validatePhone(emergencyNumber)) {
      newErrors.emergency = 'Please enter a valid emergency number';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsStarting(true);
    const now = new Date();
    const sessionData: SessionData = {
      phoneNumber: phoneNumber.trim(),
      emergencyNumber: emergencyNumber.trim(),
      vehicleStartTime: now.toISOString(),
      sessionId: `ADAS-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };

    // Log session start
    console.log('=== ADAS SESSION LOG ===');
    console.log(`Session ID: ${sessionData.sessionId}`);
    console.log(`Phone Number: ${sessionData.phoneNumber}`);
    console.log(`Emergency Number: ${sessionData.emergencyNumber}`);
    console.log(`Vehicle Start Time: ${now.toLocaleString()}`);
    console.log('========================');

    setTimeout(() => {
      onSubmit(sessionData);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-b from-gray-900 to-gray-950 pt-12 pb-8 px-6">
        <div className="max-w-md mx-auto text-center">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 items-center justify-center mb-4 shadow-lg shadow-cyan-500/20">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">ADAS Setup</h1>
          <p className="text-gray-400 mt-2 text-sm">Configure your safety system before driving</p>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 px-6 py-8">
        <div className="max-w-md mx-auto space-y-6">
          {/* Phone Number Input */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
              <Phone className="w-4 h-4 text-cyan-400" />
              Your Phone Number
            </label>
            <p className="text-xs text-gray-500">Kindly input your phone number</p>
            <div className="relative">
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  setErrors(prev => ({ ...prev, phone: undefined }));
                }}
                placeholder="+1 (555) 000-0000"
                className={`w-full bg-gray-900 border ${
                  errors.phone ? 'border-red-500' : 'border-gray-700 focus:border-cyan-500'
                } rounded-xl px-4 py-3.5 text-white placeholder-gray-600 outline-none transition-colors text-lg tracking-wide`}
              />
              {errors.phone && (
                <p className="flex items-center gap-1 text-red-400 text-xs mt-1.5">
                  <AlertCircle className="w-3 h-3" />
                  {errors.phone}
                </p>
              )}
            </div>
          </div>

          {/* Emergency Number Input */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
              <AlertCircle className="w-4 h-4 text-red-400" />
              Emergency Response Number
            </label>
            <p className="text-xs text-gray-500">Kindly input an emergency response number</p>
            <div className="relative">
              <input
                type="tel"
                value={emergencyNumber}
                onChange={(e) => {
                  setEmergencyNumber(e.target.value);
                  setErrors(prev => ({ ...prev, emergency: undefined }));
                }}
                placeholder="911 or local emergency"
                className={`w-full bg-gray-900 border ${
                  errors.emergency ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                } rounded-xl px-4 py-3.5 text-white placeholder-gray-600 outline-none transition-colors text-lg tracking-wide`}
              />
              {errors.emergency && (
                <p className="flex items-center gap-1 text-red-400 text-xs mt-1.5">
                  <AlertCircle className="w-3 h-3" />
                  {errors.emergency}
                </p>
              )}
            </div>
          </div>

          {/* Vehicle Info */}
          <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-3">
              <Car className="w-5 h-5 text-cyan-400" />
              <span className="text-gray-300 text-sm font-medium">Vehicle Session Info</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <Clock className="w-4 h-4" />
              <span>Start time will be logged: {new Date().toLocaleString()}</span>
            </div>
            <div className="text-xs text-gray-600 space-y-1">
              <p>• 4 AI models will monitor your drive</p>
              <p>• Voice alerts for proximity warnings</p>
              <p>• Drowsiness detection active</p>
              <p>• Automatic accident detection</p>
            </div>
          </div>

          {/* Start Button */}
          <button
            onClick={handleSubmit}
            disabled={isStarting}
            className={`w-full py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-2 transition-all duration-300 ${
              isStarting
                ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500 shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 active:scale-[0.98]'
            }`}
          >
            {isStarting ? (
              <>
                <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                Starting Vehicle Systems...
              </>
            ) : (
              <>
                Start Driving
                <ChevronRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 text-center">
        <p className="text-gray-600 text-xs">
          ADAS v1.0 • Models: nuScenes · COCO-SSD · BlazeFace · MM-AU
        </p>
      </div>
    </div>
  );
}
