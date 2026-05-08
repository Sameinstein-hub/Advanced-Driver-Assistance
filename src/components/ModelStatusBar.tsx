import { Cpu, Car, Eye, Brain, AlertTriangle } from 'lucide-react';
import type { ModelStatus } from '../types';

interface ModelStatusBarProps {
  status: ModelStatus;
}

export default function ModelStatusBar({ status }: ModelStatusBarProps) {
  const models = [
    { key: 'proximity' as const, label: 'Proximity', dataset: 'nuScenes', icon: Car, color: 'cyan' },
    { key: 'objectDetection' as const, label: 'Object Det.', dataset: 'COCO-SSD', icon: Eye, color: 'green' },
    { key: 'drowsiness' as const, label: 'Drowsiness', dataset: 'BlazeFace', icon: Brain, color: 'yellow' },
    { key: 'accident' as const, label: 'Accident', dataset: 'MM-AU', icon: AlertTriangle, color: 'red' },
  ];

  const getStatusColor = (s: string, color: string) => {
    if (s === 'ready') return `text-${color}-400`;
    if (s === 'loading') return 'text-gray-500';
    if (s === 'error') return 'text-red-500';
    return 'text-gray-600';
  };

  const getStatusDot = (s: string) => {
    if (s === 'ready') return 'bg-green-500';
    if (s === 'loading') return 'bg-yellow-500 animate-pulse';
    if (s === 'error') return 'bg-red-500';
    return 'bg-gray-600';
  };

  return (
    <div className="bg-gray-900/80 backdrop-blur border border-gray-800 rounded-xl p-3">
      <div className="flex items-center gap-2 mb-2">
        <Cpu className="w-3.5 h-3.5 text-cyan-400" />
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">AI Models</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {models.map(({ key, label, dataset, icon: Icon }) => (
          <div key={key} className="flex flex-col items-center gap-1 p-2 rounded-lg bg-gray-800/50">
            <Icon className={`w-4 h-4 ${getStatusColor(status[key], 'cyan')}`} />
            <span className="text-[10px] text-gray-400 font-medium">{label}</span>
            <div className="flex items-center gap-1">
              <div className={`w-1.5 h-1.5 rounded-full ${getStatusDot(status[key])}`} />
              <span className="text-[9px] text-gray-500">{dataset}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
