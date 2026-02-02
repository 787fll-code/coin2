
import React, { Suspense, useRef, useState, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Float, Environment, ContactShadows, PerspectiveCamera, Center, Html, useTexture, Shadow } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter';
import { RefreshCcw, Rotate3d, Hand, Loader2, Share2, Download, Package, Lightbulb } from 'lucide-react';

interface Coin3DViewerProps {
  imageUrl: string;
  coinName?: string;
}

const CoinModel = ({ imageUrl, onRef }: { imageUrl: string, onRef: (ref: THREE.Group) => void }) => {
  const texture = useTexture(imageUrl);
  const coinRef = useRef<THREE.Group>(null!);

  useMemo(() => {
    if (texture) {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 16;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
    }
  }, [texture]);

  React.useEffect(() => {
    if (coinRef.current) onRef(coinRef.current);
  }, [onRef]);

  // יצירת טקסטורה משודרגת לשוליים עם אפקט של מתכת מוברשת
  const edgeTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // רקע מתכתי בסיסי
      const grad = ctx.createLinearGradient(0, 0, 128, 0);
      grad.addColorStop(0, '#5e4d2b'); 
      grad.addColorStop(0.5, '#d4af37'); 
      grad.addColorStop(1, '#5e4d2b');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
      
      // הוספת חריצים עדינים וכהים יותר למראה "Reeded" ריאליסטי
      for(let i=0; i<128; i+=2) {
        ctx.fillStyle = i % 4 === 0 ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.1)';
        ctx.fillRect(i, 0, 1, 128);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(60, 1); // יותר חריצים מסביב
    return tex;
  }, []);

  return (
    <group ref={coinRef}>
      {/* גוף המטבע */}
      <mesh castShadow receiveShadow rotation={[Math.PI / 2, 0, 0]}>
        {/* שימוש ב-160 סגמנטים למראה עגול מושלם */}
        <cylinderGeometry args={[1, 1, 0.07, 160]} />
        
        {/* חומר השוליים - מתכת מחורצת עם הברקה גבוהה */}
        <meshStandardMaterial 
          attach="material-0" 
          map={edgeTexture} 
          color="#d4af37" 
          metalness={1} 
          roughness={0.2} 
          envMapIntensity={1.5}
        />
        
        {/* פני המטבע - שימוש בטקסטורה גם כ-Bump Map ליצירת אפקט הטבעה (Embossing) */}
        <meshStandardMaterial 
          attach="material-1" 
          map={texture}
          bumpMap={texture}
          bumpScale={0.015} // נותן עומק לפרטים של המטבע
          metalness={1} 
          roughness={0.12} 
          transparent 
          alphaTest={0.5} 
          side={THREE.FrontSide}
          envMapIntensity={2.5} // השתקפות חזקה מהסביבה
        />
        
        {/* צד אחורי */}
        <meshStandardMaterial 
          attach="material-2" 
          map={texture}
          bumpMap={texture}
          bumpScale={0.015}
          metalness={1} 
          roughness={0.12} 
          transparent 
          alphaTest={0.5} 
          side={THREE.FrontSide}
          envMapIntensity={2.5}
        />
      </mesh>
    </group>
  );
};

const StudioLighting = () => {
  return (
    <>
      <ambientLight intensity={0.5} />
      {/* תאורת Rim - מדגישה את קווי המתאר של המטבע */}
      <spotLight position={[5, 5, 5]} angle={0.15} penumbra={1} intensity={10} castShadow shadow-mapSize={2048} />
      <spotLight position={[-5, 5, -5]} angle={0.15} penumbra={1} intensity={5} color="#d4af37" />
      {/* אור מלמעלה להדגשת ה-Bump Map */}
      <directionalLight position={[0, 10, 0]} intensity={1.5} />
      {/* נקודת אור צבעונית קטנה ליצירת עניין בהשתקפות */}
      <pointLight position={[2, -2, 2]} intensity={0.5} color="#ffaa00" />
    </>
  );
};

const CanvasLoader = () => (
  <Html center>
    <div className="flex flex-col items-center gap-6 bg-slate-950/80 p-12 rounded-[4rem] backdrop-blur-3xl border border-amber-500/20 shadow-[0_0_50px_rgba(245,158,11,0.15)]">
      <div className="relative">
        <Loader2 className="w-12 h-12 text-amber-500 animate-spin" />
        <div className="absolute inset-0 bg-amber-500 blur-2xl opacity-20 animate-pulse"></div>
      </div>
      <div className="text-center space-y-2">
        <p className="text-amber-500 text-sm font-black uppercase tracking-[0.3em]">מחשב פיזיקה מתכתי...</p>
        <p className="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Ray-Tracing Enabled</p>
      </div>
    </div>
  </Html>
);

const Coin3DViewer: React.FC<Coin3DViewerProps> = ({ imageUrl, coinName = "Coin" }) => {
  const [controlMode, setControlMode] = useState<'rotate' | 'pan'>('rotate');
  const [isExporting, setIsExporting] = useState(false);
  const coinMeshRef = useRef<THREE.Group | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleCaptureSnapshot = async () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `${coinName}_3D.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `צילום 3D של ${coinName}`,
            text: `זיהיתי את המטבע הזה ב-NumisScan AI! איכות תצוגה מדהימה.`,
          });
        } catch (err) { console.error(err); }
      } else {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${coinName}_Snapshot.png`;
        link.click();
      }
    }, 'image/png');
  };

  const handleExportGLB = () => {
    if (!coinMeshRef.current) return;
    setIsExporting(true);
    const exporter = new GLTFExporter();
    exporter.parse(
      coinMeshRef.current,
      (result) => {
        const output = JSON.stringify(result, null, 2);
        const blob = new Blob([output], { type: 'model/gltf+json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${coinName.replace(/\s+/g, '_')}.gltf`;
        link.click();
        setIsExporting(false);
      },
      (error) => {
        console.error('Export error:', error);
        setIsExporting(false);
      },
      { binary: false }
    );
  };

  return (
    <div className="w-full h-[500px] md:h-[700px] bg-gradient-to-b from-[#020617] via-[#0f172a] to-[#020617] rounded-[4rem] overflow-hidden relative border border-slate-800/50 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
      {/* כפתורי בקרה מעוצבים בסגנון עתידני */}
      <div className="absolute top-10 right-10 z-20 flex flex-col gap-4">
        <button 
          onClick={handleCaptureSnapshot}
          className="p-5 bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-3xl text-amber-500 hover:bg-amber-500 hover:text-slate-950 transition-all shadow-2xl group active:scale-90"
          title="שתף צילום מסך איכותי"
        >
          <Share2 className="w-6 h-6 group-hover:scale-110 transition-transform" />
        </button>
        
        <button 
          onClick={handleExportGLB}
          disabled={isExporting}
          className="p-5 bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-3xl text-amber-500 hover:bg-amber-500 hover:text-slate-950 transition-all shadow-2xl disabled:opacity-50 group active:scale-90"
          title="ייצא כמודל תלת-ממד"
        >
          {isExporting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Package className="w-6 h-6 group-hover:scale-110 transition-transform" />}
        </button>

        <div className="w-12 mx-auto h-px bg-slate-800/50 my-2" />

        <div className="bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-3xl p-1.5 flex flex-col gap-2 shadow-2xl">
          <button 
            onClick={() => setControlMode('rotate')} 
            className={`p-4 rounded-2xl transition-all ${controlMode === 'rotate' ? 'bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.4)]' : 'text-slate-400 hover:text-white'}`}
          >
            <Rotate3d className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setControlMode('pan')} 
            className={`p-4 rounded-2xl transition-all ${controlMode === 'pan' ? 'bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.4)]' : 'text-slate-400 hover:text-white'}`}
          >
            <Hand className="w-6 h-6" />
          </button>
        </div>
      </div>

      <Canvas 
        ref={canvasRef} 
        shadows 
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <PerspectiveCamera makeDefault position={[0, 0, 4.5]} fov={22} />
        
        <Suspense fallback={<CanvasLoader />}>
          {/* שימוש בסביבת סטודיו מקצועית להשתקפויות מתכתיות */}
          <Environment preset="city" />
          <StudioLighting />
          
          <Center>
            <Float speed={2} rotationIntensity={0.6} floatIntensity={0.4}>
              <CoinModel imageUrl={imageUrl} onRef={(ref) => coinMeshRef.current = ref} />
            </Float>
          </Center>
          
          {/* צללים רכים שנותנים משקל למטבע */}
          <ContactShadows 
            position={[0, -1.3, 0]} 
            opacity={0.6} 
            scale={8} 
            blur={2.8} 
            far={4} 
            color="#000000" 
          />
        </Suspense>

        <OrbitControls 
          enablePan={controlMode === 'pan'} 
          enableRotate={controlMode === 'rotate'} 
          autoRotate={controlMode === 'rotate'}
          autoRotateSpeed={1.0}
          minDistance={3}
          maxDistance={7}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>

      {/* תווית איכות תחתונה */}
      <div className="absolute bottom-10 inset-x-0 flex justify-center pointer-events-none">
        <div className="bg-black/40 backdrop-blur-2xl px-10 py-3 rounded-full border border-amber-500/20 shadow-2xl">
          <p className="text-[10px] text-amber-500 font-black uppercase tracking-[0.4em] flex items-center gap-4">
            <span className="w-2 h-2 bg-amber-500 rounded-full animate-ping"></span>
            סימולציית מתכת בטכנולוגיית PBR
          </p>
        </div>
      </div>
    </div>
  );
};

export default Coin3DViewer;
