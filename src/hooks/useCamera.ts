import { useState, useCallback, useRef, useEffect } from 'react';

interface CameraState {
  stream: MediaStream | null;
  active: boolean;
  error: string | null;
}

export function useCamera() {
  const [cameras, setCameras] = useState<{
    front: CameraState;
    rear: CameraState;
    dash: CameraState;
  }>({
    front: { stream: null, active: false, error: null },
    rear: { stream: null, active: false, error: null },
    dash: { stream: null, active: false, error: null },
  });

  const streamsRef = useRef<MediaStream[]>([]);

  const startCamera = useCallback(async (type: 'front' | 'rear' | 'dash') => {
    try {
      const facingMode = type === 'dash' ? 'user' : type === 'front' ? 'environment' : 'environment';
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });

      streamsRef.current.push(stream);
      
      setCameras(prev => ({
        ...prev,
        [type]: { stream, active: true, error: null },
      }));

      return stream;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Camera access denied';
      setCameras(prev => ({
        ...prev,
        [type]: { stream: null, active: false, error: errorMessage },
      }));
      return null;
    }
  }, []);

  const startAllCameras = useCallback(async () => {
    // For web demo, we'll try to get one camera and reuse it
    // In a real Android app, each camera would be a different hardware camera
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });

      streamsRef.current.push(stream);

      setCameras({
        front: { stream, active: true, error: null },
        rear: { stream, active: true, error: null },
        dash: { stream, active: true, error: null },
      });

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Camera access denied';
      setCameras({
        front: { stream: null, active: false, error: errorMessage },
        rear: { stream: null, active: false, error: errorMessage },
        dash: { stream: null, active: false, error: errorMessage },
      });
      return false;
    }
  }, []);

  const stopAllCameras = useCallback(() => {
    streamsRef.current.forEach(stream => {
      stream.getTracks().forEach(track => track.stop());
    });
    streamsRef.current = [];
    setCameras({
      front: { stream: null, active: false, error: null },
      rear: { stream: null, active: false, error: null },
      dash: { stream: null, active: false, error: null },
    });
  }, []);

  useEffect(() => {
    return () => {
      streamsRef.current.forEach(stream => {
        stream.getTracks().forEach(track => track.stop());
      });
    };
  }, []);

  return {
    cameras,
    startCamera,
    startAllCameras,
    stopAllCameras,
  };
}
