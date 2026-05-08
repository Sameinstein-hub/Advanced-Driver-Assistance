import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, AlertTriangle, Video } from 'lucide-react';

interface CameraViewProps {
  label: string;
  type: 'front' | 'rear' | 'dash';
  stream: MediaStream | null;
  active: boolean;
  error: string | null;
  detections?: Array<{
    class: string;
    score: number;
    bbox: [number, number, number, number];
    tooClose?: boolean;
    distance?: number;
  }>;
  drowsinessInfo?: {
    eyesClosed: boolean;
    drowsinessScore: number;
    isSleeping: boolean;
    yawning: boolean;
  };
  accidentDetected?: boolean;
  onVideoRef?: (video: HTMLVideoElement | null) => void;
}

export default function CameraView({
  label,
  type,
  stream,
  active,
  error,
  detections = [],
  drowsinessInfo,
  accidentDetected,
  onVideoRef,
}: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [stream]);

  useEffect(() => {
    if (onVideoRef) {
      onVideoRef(videoRef.current);
    }
  }, [onVideoRef, isPlaying]);

  // Draw detection overlays
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video || !isPlaying) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw object detection bounding boxes
    detections.forEach(det => {
      const [x, y, w, h] = det.bbox;
      const isTooClose = det.tooClose;

      // Bounding box
      ctx.strokeStyle = isTooClose ? '#ef4444' : '#22c55e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);

      // Label background
      const labelText = `${det.class} ${(det.score * 100).toFixed(0)}%${det.distance ? ` ${det.distance}m` : ''}`;
      ctx.font = '12px monospace';
      const textWidth = ctx.measureText(labelText).width;

      ctx.fillStyle = isTooClose ? 'rgba(239, 68, 68, 0.8)' : 'rgba(34, 197, 94, 0.8)';
      ctx.fillRect(x, y - 20, textWidth + 8, 20);

      ctx.fillStyle = '#fff';
      ctx.fillText(labelText, x + 4, y - 6);

      // Distance warning
      if (isTooClose) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
        ctx.setLineDash([]);
      }
    });

    // Drowsiness overlay
    if (drowsinessInfo?.isSleeping) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = 'bold 24px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText('⚠️ DROWSINESS DETECTED', canvas.width / 2, canvas.height / 2);
      ctx.textAlign = 'start';
    }

    // Accident overlay
    if (accidentDetected) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = 'bold 28px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText('🚨 ACCIDENT DETECTED', canvas.width / 2, canvas.height / 2);
      ctx.textAlign = 'start';
    }
  }, [detections, drowsinessInfo, accidentDetected, isPlaying]);

  const getTypeColor = () => {
    switch (type) {
      case 'front': return 'from-blue-500 to-cyan-500';
      case 'rear': return 'from-amber-500 to-orange-500';
      case 'dash': return 'from-purple-500 to-pink-500';
    }
  };

  const getTypeIcon = () => {
    if (type === 'dash') return '👤';
    if (type === 'front') return '🚗';
    return '🔙';
  };

  const getBorderColor = () => {
    if (accidentDetected) return 'border-red-500 shadow-red-500/30';
    if (drowsinessInfo?.isSleeping) return 'border-red-500 shadow-red-500/30';
    if (detections.some(d => d.tooClose)) return 'border-yellow-500 shadow-yellow-500/20';
    return 'border-gray-800';
  };

  return (
    <div className={`relative rounded-xl overflow-hidden border-2 ${getBorderColor()} bg-gray-900 transition-all duration-300 shadow-lg`}>
      {/* Camera Label */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-3 py-1.5 bg-gradient-to-b from-black/70 to-transparent">
        <div className="flex items-center gap-2">
          <span className="text-sm">{getTypeIcon()}</span>
          <span className={`text-xs font-bold bg-gradient-to-r ${getTypeColor()} bg-clip-text text-transparent uppercase tracking-wider`}>
            {label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {active && isPlaying && (
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[10px] text-red-400 font-medium">REC</span>
            </div>
          )}
          {detections.some(d => d.tooClose) && (
            <AlertTriangle className="w-4 h-4 text-yellow-400 animate-pulse" />
          )}
        </div>
      </div>

      {/* Drowsiness bar */}
      {type === 'dash' && drowsinessInfo && (
        <div className="absolute bottom-0 left-0 right-0 z-20 px-3 py-2 bg-gradient-to-t from-black/80 to-transparent">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-400">Alertness</span>
            <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  drowsinessInfo.drowsinessScore > 0.6 ? 'bg-red-500' :
                  drowsinessInfo.drowsinessScore > 0.3 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${Math.max(5, (1 - drowsinessInfo.drowsinessScore) * 100)}%` }}
              />
            </div>
            {drowsinessInfo.eyesClosed && <span className="text-[10px]">😴</span>}
            {drowsinessInfo.yawning && <span className="text-[10px]">🥱</span>}
          </div>
        </div>
      )}

      {/* Video Feed */}
      {active && stream ? (
        <div className="relative aspect-video bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${type === 'rear' ? 'scale-x-[-1]' : ''}`}
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />
        </div>
      ) : error ? (
        <div className="aspect-video bg-gray-900 flex flex-col items-center justify-center gap-3 p-4">
          <CameraOff className="w-8 h-8 text-gray-600" />
          <div className="text-center">
            <p className="text-gray-400 text-sm font-medium">Camera Unavailable</p>
            <p className="text-gray-600 text-xs mt-1">{error}</p>
          </div>
          {/* Simulated feed placeholder */}
          <div className="w-full h-32 bg-gradient-to-b from-gray-800 to-gray-900 rounded-lg flex items-center justify-center mt-2 border border-gray-800">
            <div className="text-center">
              <Video className="w-6 h-6 text-gray-600 mx-auto mb-1" />
              <p className="text-[10px] text-gray-600">Simulation Mode Active</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="aspect-video bg-gray-900 flex flex-col items-center justify-center gap-2">
          <Camera className="w-8 h-8 text-gray-700 animate-pulse" />
          <p className="text-gray-600 text-xs">Connecting...</p>
        </div>
      )}
    </div>
  );
}
