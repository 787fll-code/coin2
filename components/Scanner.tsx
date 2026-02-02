
import React, { useRef, useState, useEffect } from 'react';
import { Upload, RotateCw, ShieldCheck, Camera, X, AlertTriangle, Loader2 } from 'lucide-react';

interface ScannerProps {
  onImageCaptured: (base64: string) => void;
  isAnalyzing: boolean;
}

const Scanner: React.FC<ScannerProps> = ({ onImageCaptured, isAnalyzing }) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [isCameraMode, setIsCameraMode] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<{title: string, message: string} | null>(null);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCameraMode && stream && videoRef.current) {
      const video = videoRef.current;
      video.srcObject = stream;
      
      const playVideo = async () => {
        try {
          await video.play();
          setIsCameraLoading(false);
        } catch (err) {
          console.error("Video auto-play failed:", err);
          setTimeout(() => video.play().catch(console.error), 100);
        }
      };
      
      playVideo();
    }
  }, [isCameraMode, stream]);

  const startCamera = async () => {
    setCameraError(null);
    setIsCameraLoading(true);
    
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError({
        title: "דפדפן לא נתמך",
        message: "הדפדפן שלך אינו תומך בגישה למצלמה. נסה להשתמש ב-Chrome או Safari מעודכנים."
      });
      setIsCameraLoading(false);
      return;
    }

    try {
      const constraints: MediaStreamConstraints = { 
        video: { 
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 }, // רזולוציה גבוהה יותר
          height: { ideal: 1080 }
        }, 
        audio: false 
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      setIsCameraMode(true);
    } catch (err: any) {
      console.error("Camera access error:", err);
      setIsCameraLoading(false);
      
      let title = "שגיאת מצלמה";
      let message = "לא ניתן לגשת למצלמה.";

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        title = "אין הרשאה";
        message = "עליך לאשר גישה למצלמה בהגדרות הדפדפן כדי לצלם.";
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        title = "מצלמה לא נמצאה";
        message = "לא נמצאה מצלמה מחוברת למכשיר.";
      } else {
        message = "ייתכן שהמצלמה בשימוש על ידי אפליקציה אחרת או שהדפדפן חוסם את הגישה.";
      }

      setCameraError({ title, message });
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraMode(false);
    setIsCameraLoading(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      const width = video.videoWidth;
      const height = video.videoHeight;
      
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(video, 0, 0, width, height);
        // איכות מקסימלית (0.98) כדי למנוע טשטוש
        const base64 = canvas.toDataURL('image/jpeg', 0.98);
        setPreview(base64);
        onImageCaptured(base64);
        stopCamera();
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setPreview(base64);
        onImageCaptured(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const reset = () => {
    setPreview(null);
    setCameraError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="relative group">
        {!preview && !isCameraMode ? (
          <div className="flex flex-col gap-4">
            <div 
              className="relative overflow-hidden rounded-3xl shadow-2xl bg-slate-800/50 border-2 border-dashed border-slate-600 cursor-pointer hover:bg-slate-800/80 transition-all flex flex-col items-center justify-center h-80"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="bg-slate-700 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform">
                <Upload className="w-8 h-8 text-amber-400" />
              </div>
              <h3 className="text-xl font-semibold mb-2">העלאת תמונת מטבע</h3>
              <p className="text-slate-400 text-center px-6">
                לחץ כאן לבחירת תמונה מהמכשיר או גרור קובץ
              </p>
              <input 
                type="file" 
                className="hidden" 
                ref={fileInputRef} 
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>
            
            <button 
              disabled={isCameraLoading}
              onClick={startCamera}
              className="w-full py-5 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-800 text-slate-900 rounded-2xl font-black text-lg flex items-center justify-center gap-3 transition-all shadow-xl shadow-amber-500/20 active:scale-[0.98] animate-glow"
            >
              {isCameraLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Camera className="w-6 h-6" />}
              {isCameraLoading ? 'מתחבר למצלמה...' : 'פתיחת מצלמה לזיהוי חי'}
            </button>
          </div>
        ) : isCameraMode ? (
          <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-black border border-slate-700 h-[500px] flex items-center justify-center">
            {isCameraLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-900">
                <Loader2 className="w-12 h-12 text-amber-500 animate-spin mb-4" />
                <p className="text-amber-500 font-bold">טוען זרם וידאו...</p>
              </div>
            )}
            
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="w-full h-full object-cover"
              style={{ display: isCameraLoading ? 'none' : 'block' }}
            />
            
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
               <div className="w-72 h-72 border-2 border-amber-500/40 rounded-3xl relative">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-amber-500 rounded-tl-xl"></div>
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-amber-500 rounded-tr-xl"></div>
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-amber-500 rounded-bl-xl"></div>
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-amber-500 rounded-br-xl"></div>
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent animate-[scan_2s_ease-in-out_infinite]"></div>
               </div>
            </div>

            <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-20">
               <button 
                onClick={stopCamera}
                className="p-3 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-black/60 transition-all border border-white/10"
              >
                <X className="w-6 h-6" />
              </button>
              <div className="bg-amber-500 text-slate-900 text-xs font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-lg">
                סריקה בזמן אמת
              </div>
            </div>

            <div className="absolute bottom-10 inset-x-0 flex justify-center items-center z-20">
              <button 
                onClick={capturePhoto}
                className="group relative w-20 h-20 flex items-center justify-center"
              >
                <div className="absolute inset-0 bg-white/20 rounded-full animate-ping opacity-20"></div>
                <div className="w-16 h-16 bg-white rounded-full border-4 border-slate-300 flex items-center justify-center hover:scale-105 active:scale-90 transition-all shadow-2xl">
                  <div className="w-12 h-12 bg-white rounded-full border-2 border-slate-900"></div>
                </div>
              </button>
            </div>
            
            <canvas ref={canvasRef} className="hidden" />
          </div>
        ) : (
          <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-slate-900 border border-slate-700">
            <img 
              src={preview!} 
              alt="תצוגה מקדימה" 
              className={`w-full h-96 object-contain bg-black transition-all ${isAnalyzing ? 'brightness-50' : ''}`}
            />
            
            {isAnalyzing && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
                <div className="relative">
                  <div className="w-24 h-24 border-4 border-amber-500/10 border-t-amber-500 rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <ShieldCheck className="w-10 h-10 text-amber-500 animate-pulse" />
                  </div>
                </div>
                <p className="mt-6 text-amber-400 font-black tracking-[0.2em] uppercase text-xs animate-pulse">
                  AI מנתח את המטבע שלך...
                </p>
              </div>
            )}

            {!isAnalyzing && (
              <button 
                onClick={reset}
                className="absolute top-6 right-6 p-3 bg-black/60 hover:bg-black/80 rounded-full text-white backdrop-blur-md transition-all border border-white/10 shadow-xl"
                title="סרוק שוב"
              >
                <RotateCw className="w-6 h-6" />
              </button>
            )}
          </div>
        )}
      </div>
      
      {cameraError && (
        <div className="mt-6 p-5 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 animate-in slide-in-from-top-2 duration-300 shadow-lg">
          <div className="flex items-center gap-3 mb-2 font-black">
            <AlertTriangle className="w-5 h-5" />
            {cameraError.title}
          </div>
          <p className="text-sm opacity-90 leading-relaxed pr-8">{cameraError.message}</p>
          <button 
            onClick={startCamera}
            className="mt-4 text-xs font-bold underline hover:no-underline"
          >
            נסה שוב
          </button>
        </div>
      )}
      
      <div className="mt-10 grid grid-cols-3 gap-6">
        <FeatureBadge label="זיהוי אופטי" color="bg-green-500" />
        <FeatureBadge label="מנתח בלייב" color="bg-blue-500" />
        <FeatureBadge label="מוגן ומוצפן" color="bg-amber-500" />
      </div>

      <style>{`
        @keyframes scan {
          0%, 100% { top: 0%; opacity: 0; }
          50% { top: 100%; opacity: 1; }
        }
      `}</style>
    </div>
  );
};

const FeatureBadge = ({ label, color }: { label: string, color: string }) => (
  <div className="flex flex-col items-center gap-3">
    <div className={`w-2 h-2 rounded-full ${color} shadow-[0_0_10px_rgba(0,0,0,0.5)] shadow-${color}/40`}></div>
    <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{label}</span>
  </div>
);

export default Scanner;
