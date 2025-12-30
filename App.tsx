import React, { useState } from 'react';
import { CameraView } from './components/CameraView';
import { AppState } from './types';

const App: React.FC = () => {
  const [currentAppState, setCurrentAppState] = useState<AppState>(AppState.IDLE);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden bg-slate-950">
      
      {/* Ambient Background Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-96 bg-cyan-500/10 blur-[100px] rounded-full pointer-events-none"></div>
      
      <header className="relative z-10 mb-8 text-center space-y-2">
        <div className="inline-block px-3 py-1 rounded-full bg-cyan-900/30 border border-cyan-500/20 mb-2">
          <span className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">AI Powered Vision</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-cyan-400">
          Age Guesser
        </h1>
        <p className="text-slate-400 text-sm md:text-base max-w-md mx-auto">
          Look at the camera and let the AI analyze your face to estimate your age.
        </p>
      </header>

      <main className="relative z-10 w-full">
        <CameraView onStateChange={setCurrentAppState} />
      </main>

      <footer className="mt-12 text-slate-600 text-xs">
        <p>© {new Date().getFullYear()} Age Guesser AI. Powered by Google Gemini.</p>
      </footer>
    </div>
  );
};

export default App;
