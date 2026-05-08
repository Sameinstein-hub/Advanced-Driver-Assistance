import { AlertTriangle, Phone, Moon, Car, Volume2, Clock, Eye } from 'lucide-react';
import type { LogEntry } from '../types';

interface AlertPanelProps {
  alerts: LogEntry[];
  emergencyNumber: string;
  isAccident: boolean;
  isDrowsy: boolean;
  onCallEmergency: () => void;
}

export default function AlertPanel({ alerts, emergencyNumber, isAccident, isDrowsy, onCallEmergency }: AlertPanelProps) {
  const recentAlerts = alerts.slice(-10).reverse();

  return (
    <div className="space-y-3">
      {/* Emergency Accident Banner */}
      {isAccident && (
        <div className="bg-red-500/20 border-2 border-red-500 rounded-xl p-4 animate-pulse">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-red-400 font-bold text-lg">ACCIDENT DETECTED</h3>
              <p className="text-red-300 text-sm">Please call emergency services immediately</p>
            </div>
          </div>
          <button
            onClick={onCallEmergency}
            className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <Phone className="w-5 h-5" />
            Call Emergency: {emergencyNumber}
          </button>
        </div>
      )}

      {/* Drowsiness Warning Banner */}
      {isDrowsy && !isAccident && (
        <div className="bg-amber-500/20 border-2 border-amber-500 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center">
              <Moon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-amber-400 font-bold">DROWSINESS ALERT</h3>
              <p className="text-amber-300 text-sm">Kindly park and take a rest</p>
            </div>
          </div>
        </div>
      )}

      {/* Alert Log */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-800 bg-gray-900/50">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-cyan-400" />
            <span className="text-sm font-semibold text-gray-300">Alert Log</span>
          </div>
          <span className="text-xs text-gray-600">{alerts.length} events</span>
        </div>

        <div className="max-h-60 overflow-y-auto">
          {recentAlerts.length === 0 ? (
            <div className="p-6 text-center">
              <Eye className="w-6 h-6 text-gray-700 mx-auto mb-2" />
              <p className="text-gray-600 text-sm">Monitoring active. No alerts yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-800/50">
              {recentAlerts.map((alert, idx) => (
                <div key={idx} className="px-4 py-2.5 flex items-start gap-3 hover:bg-gray-800/30 transition-colors">
                  <div className="mt-0.5">
                    {alert.type === 'emergency' ? (
                      <AlertTriangle className="w-4 h-4 text-red-400" />
                    ) : alert.type === 'alert' ? (
                      <Moon className="w-4 h-4 text-amber-400" />
                    ) : alert.type === 'warning' ? (
                      <Car className="w-4 h-4 text-yellow-400" />
                    ) : (
                      <Clock className="w-4 h-4 text-gray-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs leading-relaxed ${
                      alert.type === 'emergency' ? 'text-red-300' :
                      alert.type === 'alert' ? 'text-amber-300' :
                      alert.type === 'warning' ? 'text-yellow-300' :
                      'text-gray-400'
                    }`}>
                      {alert.message}
                    </p>
                    <p className="text-[10px] text-gray-600 mt-0.5">{alert.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
