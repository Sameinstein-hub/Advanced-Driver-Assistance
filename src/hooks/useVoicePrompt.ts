import { useCallback, useRef } from 'react';

export function useVoicePrompt() {
  const lastSpokenRef = useRef<string>('');
  const lastSpokenTimeRef = useRef<number>(0);
  const cooldownMs = 5000; // 5 second cooldown between same messages

  const speak = useCallback((message: string, priority: 'normal' | 'high' | 'urgent' = 'normal') => {
    const now = Date.now();
    
    // Prevent repeating the same message within cooldown period
    if (message === lastSpokenRef.current && now - lastSpokenTimeRef.current < cooldownMs) {
      return;
    }

    // Cancel current speech for urgent messages
    if (priority === 'urgent') {
      window.speechSynthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.rate = priority === 'urgent' ? 1.1 : 0.9;
    utterance.pitch = priority === 'urgent' ? 1.2 : 1.0;
    utterance.volume = 1.0;
    
    // Try to use a clear voice
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) 
      || voices.find(v => v.lang.startsWith('en'))
      || voices[0];
    
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    window.speechSynthesis.speak(utterance);
    lastSpokenRef.current = message;
    lastSpokenTimeRef.current = now;
  }, []);

  const speakProximityAlert = useCallback((object: string, camera: 'front' | 'rear') => {
    const direction = camera === 'front' ? 'ahead' : 'behind';
    const objectName = object.toLowerCase();
    
    let article = 'a';
    if (['a','e','i','o','u'].includes(objectName[0])) article = 'an';
    
    const knownVehicles = ['car', 'truck', 'bus', 'motorcycle', 'bicycle', 'van'];
    const knownPedestrians = ['person', 'pedestrian', 'child'];
    
    let message: string;
    if (knownVehicles.includes(objectName)) {
      message = `Warning! You are too close to the vehicle ${direction}.`;
    } else if (knownPedestrians.includes(objectName)) {
      message = `Warning! You are too close to the pedestrian ${direction}.`;
    } else {
      message = `Warning! You are too close to ${article} ${objectName} ${direction}.`;
    }
    
    speak(message, 'high');
    return message;
  }, [speak]);

  const speakDrowsinessAlert = useCallback(() => {
    const message = 'Kindly park and take a rest as you seem to be sleeping.';
    speak(message, 'urgent');
    return message;
  }, [speak]);

  const speakAccidentAlert = useCallback((emergencyNumber: string) => {
    const message = `An accident has been detected. Please proceed to call the emergency number ${emergencyNumber.split('').join(' ')} immediately.`;
    speak(message, 'urgent');
    return message;
  }, [speak]);

  return {
    speak,
    speakProximityAlert,
    speakDrowsinessAlert,
    speakAccidentAlert,
  };
}
