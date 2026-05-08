import { useState, useCallback } from 'react';
import type { SessionData } from './types';
import SplashScreen from './components/SplashScreen';
import SetupScreen from './components/SetupScreen';
import Dashboard from './components/Dashboard';

type AppScreen = 'splash' | 'setup' | 'dashboard';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('splash');
  const [session, setSession] = useState<SessionData | null>(null);

  const handleSplashComplete = useCallback(() => {
    setCurrentScreen('setup');
  }, []);

  const handleSetupSubmit = useCallback((data: SessionData) => {
    setSession(data);
    // Log to console for record
    console.log('=== ADAS SESSION STARTED ===');
    console.log(`Phone: ${data.phoneNumber}`);
    console.log(`Emergency: ${data.emergencyNumber}`);
    console.log(`Vehicle Start Time: ${new Date(data.vehicleStartTime).toLocaleString()}`);
    console.log(`Session ID: ${data.sessionId}`);
    console.log('============================');
    setCurrentScreen('dashboard');
  }, []);

  const handleEndSession = useCallback(() => {
    if (session) {
      const endTime = new Date();
      const startTime = new Date(session.vehicleStartTime);
      const duration = Math.round((endTime.getTime() - startTime.getTime()) / 1000);
      
      console.log('=== ADAS SESSION ENDED ===');
      console.log(`Session ID: ${session.sessionId}`);
      console.log(`Duration: ${duration} seconds`);
      console.log(`End Time: ${endTime.toLocaleString()}`);
      console.log('==========================');
    }
    
    setSession(null);
    setCurrentScreen('setup');
  }, [session]);

  return (
    <div className="min-h-screen bg-gray-950">
      {currentScreen === 'splash' && (
        <SplashScreen onComplete={handleSplashComplete} />
      )}
      {currentScreen === 'setup' && (
        <SetupScreen onSubmit={handleSetupSubmit} />
      )}
      {currentScreen === 'dashboard' && session && (
        <Dashboard session={session} onEndSession={handleEndSession} />
      )}
    </div>
  );
}
