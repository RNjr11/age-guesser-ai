import React, { useRef, useEffect, useState, useCallback } from 'react';
import { estimateAgeAndDetectFace } from '../services/geminiService';
import { AgeEstimationResult, AppState } from '../types';

interface CameraViewProps {
  onStateChange: (state: AppState) => void;
}

export const CameraView: React.FC<CameraViewProps> = ({ onStateChange }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [result, setResult] = useState<AgeEstimationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync internal state with parent
  useEffect(() => {
    onStateChange(appState);
  }, [appState, onStateChange]);

  // Initialize Camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        setErrorMsg("Could not access camera. Please allow permissions.");
        setAppState(AppState.ERROR);
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  const handleCapture = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setAppState(AppState.SCANNING);
    setErrorMsg(null);
    setResult(null);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Set canvas dimensions to match video frames
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw current video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get base64 string
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    const base64Image = dataUrl.split(',')[1]; // Remove prefix

    try {
      const prediction = await estimateAgeAndDetectFace(base64Image);
      setResult(prediction);
      setAppState(AppState.SUCCESS);
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to detect face or estimate age. Please try again.");
      setAppState(AppState.ERROR);
    }
  }, []);

  const handleReset = () => {
    setAppState(AppState.IDLE);
    setResult(null);
    setErrorMsg(null);
  };

  // Calculate box styles based on normalized 0-1000 coordinates
  const getBoxStyle = () => {
    if (!result) return {};
    const { ymin, xmin, ymax, xmax } = result.boundingBox;
    
    // Convert 0-1000 scale to percentages
    const top = ymin / 10;
    const left = xmin / 10;
    const height = (ymax - ymin) / 10;
    const width = (xmax - xmin) / 10;

    return {
      top: `${top}%`,
      left: `${left}%`,
      height: `${height}%`,
      width: `${width}%`,
    };
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto flex flex-col items-center gap-6">
      
      {/* Video Container */}
      <div className="relative w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover transform scale-x-[-1] transition-opacity duration-300 ${appState === AppState.SUCCESS ? 'opacity-50' : 'opacity-100'}`}
        />
        
        {/* Hidden Canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Scanning Overlay */}
        {appState === AppState.SCANNING && (
          <div className="absolute inset-0 bg-cyan-500/10 z-10">
            <div className="scan-line"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-cyan-400 font-mono text-lg animate-pulse tracking-widest bg-black/60 px-4 py-1 rounded">
                ANALYZING...
              </span>
            </div>
          </div>
        )}

        {/* Result Overlay */}
        {appState === AppState.SUCCESS && result && (
          <div 
            className="absolute border-4 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)] z-20 transition-all duration-500 transform scale-x-[-1]" 
            style={getBoxStyle()}
          >
            {/* Tag - We must reverse the scale-x transform on the text so it is readable if the box is flipped */}
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-cyan-400 text-black font-bold px-3 py-1 rounded-t-lg shadow-lg whitespace-nowrap transform scale-x-[-1]">
              <span className="text-sm uppercase tracking-wider mr-1 opacity-70">Age</span>
              <span className="text-xl">{result.age}</span>
            </div>
          </div>
        )}

        {/* Error Overlay */}
        {appState === AppState.ERROR && errorMsg && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-30 p-6 text-center">
            <div className="text-red-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p>{errorMsg}</p>
              <button 
                onClick={handleReset}
                className="mt-4 px-4 py-2 bg-white/10 hover:bg-white/20 rounded text-white text-sm transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col items-center">
        {appState === AppState.IDLE || appState === AppState.ERROR ? (
          <button
            onClick={handleCapture}
            disabled={!stream}
            className="group relative inline-flex items-center justify-center px-8 py-3 font-bold text-white transition-all duration-200 bg-cyan-600 font-pj rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="absolute inset-0 w-full h-full -mt-1 rounded-lg opacity-30 bg-gradient-to-b from-transparent via-transparent to-black"></span>
            <span className="relative flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              GUESS MY AGE
            </span>
          </button>
        ) : appState === AppState.SUCCESS ? (
           <button
            onClick={handleReset}
            className="px-8 py-3 font-bold text-cyan-400 border border-cyan-400/30 bg-cyan-950/30 rounded-full hover:bg-cyan-900/50 transition-all flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            SCAN ANOTHER
          </button>
        ) : (
          <div className="h-12 flex items-center text-cyan-500/70 text-sm font-mono animate-pulse">
            PROCESSING IMAGE...
          </div>
        )}
      </div>
      
      <div className="text-slate-500 text-xs max-w-md text-center">
        <p>Uses Gemini 2.5 Flash for age estimation. Results are AI-generated estimates.</p>
      </div>

    </div>
  );
};
