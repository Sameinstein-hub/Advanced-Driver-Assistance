export interface SessionData {
  phoneNumber: string;
  emergencyNumber: string;
  vehicleStartTime: string;
  sessionId: string;
}

export interface Detection {
  class: string;
  score: number;
  bbox: [number, number, number, number];
  camera: 'front' | 'rear';
}

export interface ProximityAlert {
  type: 'too_close';
  object: string;
  camera: 'front' | 'rear';
  distance: number;
  timestamp: number;
}

export interface DrowsinessAlert {
  type: 'drowsiness';
  confidence: number;
  eyeClosedDuration: number;
  timestamp: number;
}

export interface AccidentAlert {
  type: 'accident';
  camera: 'front' | 'rear';
  confidence: number;
  timestamp: number;
}

export type Alert = ProximityAlert | DrowsinessAlert | AccidentAlert;

export interface ModelStatus {
  proximity: 'loading' | 'ready' | 'error' | 'idle';
  objectDetection: 'loading' | 'ready' | 'error' | 'idle';
  drowsiness: 'loading' | 'ready' | 'error' | 'idle';
  accident: 'loading' | 'ready' | 'error' | 'idle';
}

export interface CameraFeed {
  id: string;
  label: string;
  type: 'front' | 'rear' | 'dash';
  stream: MediaStream | null;
  active: boolean;
}

export interface LogEntry {
  timestamp: string;
  type: 'info' | 'warning' | 'alert' | 'emergency';
  message: string;
  data?: Record<string, unknown>;
}
