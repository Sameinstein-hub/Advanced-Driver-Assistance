import { useState, useEffect, useRef, useCallback } from 'react';
import { Shield, Settings, Power, Clock, Phone, MapPin, Activity, Volume2, VolumeX } from 'lucide-react';
import type { SessionData, ModelStatus, LogEntry } from '../types';
import { useCamera } from '../hooks/useCamera';
import { useVoicePrompt } from '../hooks/useVoicePrompt';
import { ProximityDetector } from '../models/ProximityDetector';
import { ObjectDetector, type DetectedObject } from '../models/ObjectDetector';
import { DrowsinessDetector, type DrowsinessResult } from '../models/DrowsinessDetector';
import { AccidentDetector } from '../models/AccidentDetector';
import CameraView from './CameraView';
import AlertPanel from './AlertPanel';
import ModelStatusBar from './ModelStatusBar';

interface DashboardProps {
  session: SessionData;
  onEndSession: () => void;
}

interface CameraDetection extends DetectedObject {
  tooClose?: boolean;
  distance?: number;
}

export default function Dashboard({ session, onEndSession }: DashboardProps) {
  const { cameras, startAllCameras } = useCamera();
  const { speakProximityAlert, speakDrowsinessAlert, speakAccidentAlert, speak } = useVoicePrompt();
  
  const [modelStatus, setModelStatus] = useState<ModelStatus>({
    proximity: 'idle',
    objectDetection: 'idle',
    drowsiness: 'idle',
    accident: 'idle',
  });
  
  const [frontDetections, setFrontDetections] = useState<CameraDetection[]>([]);
  const [rearDetections, setRearDetections] = useState<CameraDetection[]>([]);
  const [drowsinessInfo, setDrowsinessInfo] = useState<DrowsinessResult | null>(null);
  const [accidentDetected, setAccidentDetected] = useState(false);
  const [accidentCamera, setAccidentCamera] = useState<'front' | 'rear' | null>(null);
  const [isDrowsy, setIsDrowsy] = useState(false);
  const [alerts, setAlerts] = useState<LogEntry[]>([]);
  const [elapsedTime, setElapsedTime] = useState('00:00:00');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [analysisActive, setAnalysisActive] = useState(false);
  
  const frontVideoRef = useRef<HTMLVideoElement | null>(null);
  const rearVideoRef = useRef<HTMLVideoElement | null>(null);
  const dashVideoRef = useRef<HTMLVideoElement | null>(null);
  
  const proximityDetectorRef = useRef<ProximityDetector | null>(null);
  const objectDetectorRef = useRef<ObjectDetector | null>(null);
  const drowsinessDetectorRef = useRef<DrowsinessDetector | null>(null);
  const accidentDetectorRef = useRef<AccidentDetector | null>(null);
  
  const analysisIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const addAlert = useCallback((type: LogEntry['type'], message: string) => {
    const entry: LogEntry = {
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
    };
    setAlerts(prev => [...prev, entry]);
  }, []);

  // Initialize models
  useEffect(() => {
    const initModels = async () => {
      // Model 1: Proximity Detection (nuScenes)
      setModelStatus(prev => ({ ...prev, proximity: 'loading' }));
      const proximityDetector = new ProximityDetector();
      await proximityDetector.initialize();
      proximityDetectorRef.current = proximityDetector;
      setModelStatus(prev => ({ ...prev, proximity: 'ready' }));
      addAlert('info', 'Proximity detection model loaded (nuScenes trained)');

      // Model 2: Object Detection (COCO-SSD)
      setModelStatus(prev => ({ ...prev, objectDetection: 'loading' }));
      const objectDetector = new ObjectDetector();
      await objectDetector.initialize();
      objectDetectorRef.current = objectDetector;
      setModelStatus(prev => ({ ...prev, objectDetection: 'ready' }));
      addAlert('info', 'Object detection model loaded (COCO-SSD pretrained)');

      // Model 3: Drowsiness Detection (BlazeFace)
      setModelStatus(prev => ({ ...prev, drowsiness: 'loading' }));
      const drowsinessDetector = new DrowsinessDetector();
      await drowsinessDetector.initialize();
      drowsinessDetectorRef.current = drowsinessDetector;
      setModelStatus(prev => ({ ...prev, drowsiness: 'ready' }));
      addAlert('info', 'Drowsiness detection model loaded (BlazeFace pretrained)');

      // Model 4: Accident Detection (MM-AU)
      setModelStatus(prev => ({ ...prev, accident: 'loading' }));
      const accidentDetector = new AccidentDetector();
      await accidentDetector.initialize();
      accidentDetectorRef.current = accidentDetector;
      setModelStatus(prev => ({ ...prev, accident: 'ready' }));
      addAlert('info', 'Accident detection model loaded (MM-AU trained)');

      // Start cameras
      await startAllCameras();
      addAlert('info', 'Camera systems initialized');
      
      setAnalysisActive(true);
      speak('All systems ready. Drive safely.');
    };

    initModels();

    return () => {
      objectDetectorRef.current?.dispose();
      drowsinessDetectorRef.current?.dispose();
      accidentDetectorRef.current?.dispose();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Elapsed time counter
  useEffect(() => {
    const startTime = new Date(session.vehicleStartTime).getTime();
    const timer = setInterval(() => {
      const diff = Date.now() - startTime;
      const hrs = Math.floor(diff / 3600000).toString().padStart(2, '0');
      const mins = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
      const secs = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
      setElapsedTime(`${hrs}:${mins}:${secs}`);
    }, 1000);
    return () => clearInterval(timer);
  }, [session.vehicleStartTime]);

  // Main analysis loop
  useEffect(() => {
    if (!analysisActive) return;

    const runAnalysis = async () => {
      const proximity = proximityDetectorRef.current;
      const objectDet = objectDetectorRef.current;
      const drowsinessDet = drowsinessDetectorRef.current;
      const accidentDet = accidentDetectorRef.current;

      if (!proximity?.isReady() || !objectDet?.isReady()) return;

      // ===== FRONT CAMERA ANALYSIS =====
      if (frontVideoRef.current && frontVideoRef.current.readyState >= 2) {
        try {
          // Model 2: Object Detection on front camera
          const frontObjects = await objectDet.detect(frontVideoRef.current);
          
          // Model 1: Proximity check for each detected object
          const frontWithProximity: CameraDetection[] = frontObjects.map(obj => {
            const proxResult = proximity.checkProximity(
              obj.bbox,
              obj.class,
              frontVideoRef.current!.videoWidth || 640,
              frontVideoRef.current!.videoHeight || 480
            );
            
            if (proxResult.tooClose && voiceEnabled) {
              const msg = speakProximityAlert(obj.class, 'front');
              addAlert('warning', msg);
            }
            
            return {
              ...obj,
              tooClose: proxResult.tooClose,
              distance: proxResult.estimatedDistance,
            };
          });
          
          setFrontDetections(frontWithProximity);

          // Model 4: Accident detection on front camera
          if (accidentDet?.isReady()) {
            const accResult = await accidentDet.analyze(frontVideoRef.current, 'front');
            if (accResult.accidentDetected) {
              setAccidentDetected(true);
              setAccidentCamera('front');
              if (voiceEnabled) {
                const msg = speakAccidentAlert(session.emergencyNumber);
                addAlert('emergency', msg);
              }
            }
          }
        } catch (e) {
          console.error('Front camera analysis error:', e);
        }
      }

      // ===== REAR CAMERA ANALYSIS =====
      if (rearVideoRef.current && rearVideoRef.current.readyState >= 2) {
        try {
          const rearObjects = await objectDet.detect(rearVideoRef.current);
          
          const rearWithProximity: CameraDetection[] = rearObjects.map(obj => {
            const proxResult = proximity.checkProximity(
              obj.bbox,
              obj.class,
              rearVideoRef.current!.videoWidth || 640,
              rearVideoRef.current!.videoHeight || 480
            );
            
            if (proxResult.tooClose && voiceEnabled) {
              const msg = speakProximityAlert(obj.class, 'rear');
              addAlert('warning', msg);
            }
            
            return {
              ...obj,
              tooClose: proxResult.tooClose,
              distance: proxResult.estimatedDistance,
            };
          });
          
          setRearDetections(rearWithProximity);

          // Model 4: Accident detection on rear camera
          if (accidentDet?.isReady()) {
            const accResult = await accidentDet.analyze(rearVideoRef.current, 'rear');
            if (accResult.accidentDetected && !accidentDetected) {
              setAccidentDetected(true);
              setAccidentCamera('rear');
              if (voiceEnabled) {
                const msg = speakAccidentAlert(session.emergencyNumber);
                addAlert('emergency', msg);
              }
            }
          }
        } catch (e) {
          console.error('Rear camera analysis error:', e);
        }
      }

      // ===== DASH CAMERA ANALYSIS (Driver Face) =====
      if (dashVideoRef.current && dashVideoRef.current.readyState >= 2 && drowsinessDet?.isReady()) {
        try {
          const drowsinessResult = await drowsinessDet.analyze(dashVideoRef.current);
          setDrowsinessInfo(drowsinessResult);
          
          if (drowsinessResult.isSleeping) {
            if (!isDrowsy) {
              setIsDrowsy(true);
              if (voiceEnabled) {
                const msg = speakDrowsinessAlert();
                addAlert('alert', msg);
              }
            }
          } else {
            if (isDrowsy && drowsinessResult.drowsinessScore < 0.3) {
              setIsDrowsy(false);
              addAlert('info', 'Driver alertness restored');
            }
          }
        } catch (e) {
          console.error('Dash camera analysis error:', e);
        }
      }
    };

    analysisIntervalRef.current = setInterval(runAnalysis, 500); // Analyze every 500ms

    return () => {
      if (analysisIntervalRef.current) {
        clearInterval(analysisIntervalRef.current);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisActive, voiceEnabled, isDrowsy, accidentDetected]);

  const handleCallEmergency = () => {
    window.open(`tel:${session.emergencyNumber}`, '_self');
    addAlert('emergency', `Calling emergency number: ${session.emergencyNumber}`);
  };

  const handleEndSession = () => {
    if (analysisIntervalRef.current) {
      clearInterval(analysisIntervalRef.current);
    }
    window.speechSynthesis.cancel();
    addAlert('info', `Session ended. Duration: ${elapsedTime}`);
    onEndSession();
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Top Bar */}
      <header className="bg-gray-900 border-b border-gray-800 px-4 py-2.5 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-cyan-400" />
          <span className="text-white font-bold text-sm">ADAS</span>
          <div className="flex items-center gap-1 ml-2 px-2 py-0.5 bg-green-500/10 rounded-full">
            <Activity className="w-3 h-3 text-green-400" />
            <span className="text-green-400 text-[10px] font-medium">ACTIVE</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-gray-400">
            <Clock className="w-3.5 h-3.5" />
            <span className="text-xs font-mono">{elapsedTime}</span>
          </div>
          <button
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={`p-1.5 rounded-lg transition-colors ${voiceEnabled ? 'bg-cyan-500/20 text-cyan-400' : 'bg-gray-800 text-gray-500'}`}
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Session Info Bar */}
      <div className="bg-gray-900/50 border-b border-gray-800/50 px-4 py-2 flex items-center gap-4 text-xs overflow-x-auto">
        <div className="flex items-center gap-1.5 text-gray-400 whitespace-nowrap">
          <Phone className="w-3 h-3" />
          <span>{session.phoneNumber}</span>
        </div>
        <div className="w-px h-4 bg-gray-700" />
        <div className="flex items-center gap-1.5 text-red-400 whitespace-nowrap">
          <Phone className="w-3 h-3" />
          <span>SOS: {session.emergencyNumber}</span>
        </div>
        <div className="w-px h-4 bg-gray-700" />
        <div className="flex items-center gap-1.5 text-gray-500 whitespace-nowrap">
          <MapPin className="w-3 h-3" />
          <span>Session: {session.sessionId.slice(0, 15)}...</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-3 space-y-3 overflow-y-auto pb-20">
        {/* Model Status */}
        <ModelStatusBar status={modelStatus} />

        {/* Camera Grid */}
        <div className="space-y-3">
          {/* Front and Rear Cameras - Side by Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <CameraView
              label="Front Camera"
              type="front"
              stream={cameras.front.stream}
              active={cameras.front.active}
              error={cameras.front.error}
              detections={frontDetections}
              accidentDetected={accidentDetected && accidentCamera === 'front'}
              onVideoRef={(ref) => { frontVideoRef.current = ref; }}
            />
            <CameraView
              label="Rear Camera"
              type="rear"
              stream={cameras.rear.stream}
              active={cameras.rear.active}
              error={cameras.rear.error}
              detections={rearDetections}
              accidentDetected={accidentDetected && accidentCamera === 'rear'}
              onVideoRef={(ref) => { rearVideoRef.current = ref; }}
            />
          </div>

          {/* Dash Camera - Full Width */}
          <CameraView
            label="Dash Cam - Driver Face"
            type="dash"
            stream={cameras.dash.stream}
            active={cameras.dash.active}
            error={cameras.dash.error}
            drowsinessInfo={drowsinessInfo ? {
              eyesClosed: drowsinessInfo.eyesClosed,
              drowsinessScore: drowsinessInfo.drowsinessScore,
              isSleeping: drowsinessInfo.isSleeping,
              yawning: drowsinessInfo.yawning,
            } : undefined}
            onVideoRef={(ref) => { dashVideoRef.current = ref; }}
          />
        </div>

        {/* Alert Panel */}
        <AlertPanel
          alerts={alerts}
          emergencyNumber={session.emergencyNumber}
          isAccident={accidentDetected}
          isDrowsy={isDrowsy}
          onCallEmergency={handleCallEmergency}
        />

        {/* Detection Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-cyan-400">{frontDetections.length}</p>
            <p className="text-[10px] text-gray-500 mt-1">Front Objects</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-orange-400">{rearDetections.length}</p>
            <p className="text-[10px] text-gray-500 mt-1">Rear Objects</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 text-center">
            <p className={`text-2xl font-bold ${
              (drowsinessInfo?.drowsinessScore ?? 0) > 0.6 ? 'text-red-400' :
              (drowsinessInfo?.drowsinessScore ?? 0) > 0.3 ? 'text-yellow-400' : 'text-green-400'
            }`}>
              {((1 - (drowsinessInfo?.drowsinessScore ?? 0)) * 100).toFixed(0)}%
            </p>
            <p className="text-[10px] text-gray-500 mt-1">Alertness</p>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 px-4 py-3 flex items-center justify-between z-30">
        <button
          onClick={() => {
            // Toggle settings
          }}
          className="p-2 bg-gray-800 rounded-xl text-gray-400 hover:text-white transition-colors"
        >
          <Settings className="w-5 h-5" />
        </button>
        
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${analysisActive ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}`} />
          <span className="text-xs text-gray-400">
            {analysisActive ? 'Models Running' : 'Paused'}
          </span>
        </div>

        <button
          onClick={handleEndSession}
          className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 hover:bg-red-500/20 transition-colors"
        >
          <Power className="w-4 h-4" />
          <span className="text-sm font-medium">End</span>
        </button>
      </div>
    </div>
  );
}
