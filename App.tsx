
import React, { useState, useMemo, useEffect } from 'react';
import { Search, History, BookOpen, Coins, AlertCircle, Trash2, FileSpreadsheet, Plus, Loader2 } from 'lucide-react';
import Scanner from './components/Scanner';
import CoinDetails from './components/CoinDetails';
import { analyzeCoinImage } from './services/geminiService';
import { CoinAnalysisResult, CoinHistoryEntry } from './types';

const App: React.FC = () => {
  const [currentResult, setCurrentResult] = useState<CoinAnalysisResult | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processedCoinImage, setProcessedCoinImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'scan' | 'history' | 'learn'>('scan');

  const [history, setHistory] = useState<CoinHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem('numis_collection');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const processCoinImage = async (base64: string, box: number[]): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = base64;
      
      const timeout = setTimeout(() => reject(new Error("Image processing timeout")), 15000);

      img.onload = () => {
        clearTimeout(timeout);
        const canvas = document.createElement('canvas');
        const [ymin, xmin, ymax, xmax] = box;
        
        // המרת קואורדינטות מנורמלות לפיקסלים
        const left = (xmin / 1000) * img.width;
        const top = (ymin / 1000) * img.height;
        const width = ((xmax - xmin) / 1000) * img.width;
        const height = ((ymax - ymin) / 1000) * img.height;
        
        // יצירת קנבס מרובע מושלם
        const size = Math.max(width, height);
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { alpha: true });
        
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          
          // ניקוי מלא
          ctx.clearRect(0, 0, size, size);
          
          // חיתוך מעגלי עם Anti-aliasing
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, (size / 2) - 1, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          
          // ציור המטבע במרכז
          ctx.drawImage(
            img,
            left, top, width, height,
            (size - width) / 2, (size - height) / 2, width, height
          );
          
          resolve(canvas.toDataURL('image/png', 1.0));
        } else {
          resolve(base64);
        }
      };
      img.onerror = () => {
        clearTimeout(timeout);
        reject(new Error("Failed to load image for processing"));
      };
    });
  };

  const handleImageCaptured = async (base64: string) => {
    setError(null);
    setIsAnalyzing(true);
    setCapturedImage(base64);
    
    try {
      const result = await analyzeCoinImage(base64);
      setCurrentResult(result);

      if (result.boundingBox) {
        setIsProcessing(true);
        try {
          const processed = await processCoinImage(base64, result.boundingBox);
          setProcessedCoinImage(processed);
        } catch (procErr) {
          console.warn("Processing failed, using original:", procErr);
          setProcessedCoinImage(base64);
        }
        setIsProcessing(false);
      }

      const newEntry: CoinHistoryEntry = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        image: base64,
        result
      };
      
      setHistory(prev => {
        const updated = [newEntry, ...prev];
        localStorage.setItem('numis_collection', JSON.stringify(updated));
        return updated;
      });
    } catch (err: any) {
      setError(err.message || "אירעה שגיאה בחיבור ל-AI");
      setCapturedImage(null);
    } finally {
      setIsAnalyzing(false);
      setIsProcessing(false);
    }
  };

  const resetScanner = () => {
    setCurrentResult(null);
    setCapturedImage(null);
    setProcessedCoinImage(null);
    setError(null);
  };

  const removeFromHistory = (id: string) => {
    setHistory(prev => {
      const newHistory = prev.filter(item => item.id !== id);
      localStorage.setItem('numis_collection', JSON.stringify(newHistory));
      return newHistory;
    });
  };

  const stats = useMemo(() => {
    const totalValue = history.reduce((sum, item) => sum + (item.result.estimatedValue?.high || 0), 0);
    const countries = new Set(history.map(item => item.result.country)).size;
    return { totalValue, countries, count: history.length };
  }, [history]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0f172a] text-slate-100">
      <header className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setActiveTab('scan'); resetScanner(); }}>
            <div className="bg-amber-500 p-2 rounded-lg shadow-lg shadow-amber-500/20">
              <Coins className="w-5 h-5 text-slate-900" />
            </div>
            <span className="text-xl font-bold tracking-tight">NumisScan <span className="text-amber-500">AI</span></span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-xs font-black uppercase tracking-widest text-slate-400">
            <button onClick={() => { setActiveTab('scan'); resetScanner(); }} className={activeTab === 'scan' ? 'text-amber-500' : 'hover:text-slate-200 transition-colors'}>סורק</button>
            <button onClick={() => setActiveTab('history')} className={activeTab === 'history' ? 'text-amber-500' : 'hover:text-slate-200 transition-colors'}>אוסף</button>
            <button onClick={() => setActiveTab('learn')} className={activeTab === 'learn' ? 'text-amber-500' : 'hover:text-slate-200 transition-colors'}>אקדמיה</button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 pb-24">
        {activeTab === 'scan' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="text-center space-y-2">
              <h1 className="text-4xl md:text-5xl font-black">זיהוי מטבעות Expert AI</h1>
              <p className="text-slate-400 italic">צלם תמונה ברורה לקבלת סימולציית 3D חדה</p>
            </div>
            
            {!currentResult || isAnalyzing ? (
              <Scanner onImageCaptured={handleImageCaptured} isAnalyzing={isAnalyzing || isProcessing} />
            ) : (
              <div className="flex justify-center">
                <button onClick={resetScanner} className="bg-slate-800 border border-slate-700 px-8 py-4 rounded-2xl font-black flex items-center gap-3 hover:bg-slate-700 transition-all shadow-2xl active:scale-95">
                  <Plus className="w-5 h-5 text-amber-500" /> סריקה חדשה
                </button>
              </div>
            )}
            
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 p-5 rounded-2xl text-red-400 flex items-center gap-3 max-w-lg mx-auto shadow-lg">
                <AlertCircle className="w-5 h-5" /> {error}
              </div>
            )}

            {currentResult && !isAnalyzing && (
              <CoinDetails 
                data={currentResult} 
                capturedImage={capturedImage || undefined} 
                processedCoinImage={processedCoinImage || undefined}
              />
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
               <h2 className="text-2xl font-black">האוסף הדיגיטלי שלי</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <StatCard label='פריטים שנסרקו' value={stats.count} />
              <StatCard label='שווי מוערך (₪)' value={stats.totalValue.toLocaleString()} />
              <div className="hidden md:block">
                <StatCard label='מדינות באוסף' value={stats.countries} />
              </div>
            </div>

            {history.length === 0 ? (
              <div className="text-center py-20 bg-slate-800/20 rounded-[2rem] border border-dashed border-slate-700">
                <History className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-500 font-bold">האוסף שלך עדיין ריק</p>
                <button onClick={() => setActiveTab('scan')} className="mt-4 text-amber-500 font-bold hover:underline">התחל לסרוק מטבעות</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {history.map(item => (
                  <div key={item.id} className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700 flex gap-4 group hover:border-amber-500/50 transition-all">
                    <img src={item.image} className="w-20 h-20 rounded-xl object-cover border border-slate-700 shadow-md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <p className="font-bold text-amber-500 truncate">{item.result.name}</p>
                        <button onClick={() => removeFromHistory(item.id)} className="text-slate-600 hover:text-red-500 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{item.result.country} • {item.result.year}</p>
                      <div className="mt-3 flex items-center justify-between">
                         <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{item.result.rarity}</span>
                         <span className="text-sm font-black text-green-400">₪{item.result.estimatedValue.high}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'learn' && (
          <div className="animate-in fade-in duration-500 py-12 text-center">
             <div className="max-w-2xl mx-auto bg-slate-800/30 p-12 rounded-[3rem] border border-slate-800">
               <BookOpen className="w-16 h-16 text-amber-500 mx-auto mb-6" />
               <h2 className="text-3xl font-black mb-4">אקדמיית הנומיסמטיקה</h2>
               <p className="text-slate-400 leading-relaxed">
                 עולם המטבעות רחב ומרתק. בקרוב נוסיף כאן מדריכים מקצועיים על שימור מטבעות, זיהוי זיופים והיסטוריה של המטבעות היקרים בעולם.
               </p>
               <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-700 text-right">
                    <p className="text-amber-500 font-bold mb-1">מדריך שימור</p>
                    <p className="text-xs text-slate-500">איך לנקות מטבעות בלי לפגוע בערכם</p>
                 </div>
                 <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-700 text-right">
                    <p className="text-amber-500 font-bold mb-1">מדריך דירוג</p>
                    <p className="text-xs text-slate-500">מה ההבדל בין Mint State ל-Very Fine</p>
                 </div>
               </div>
             </div>
          </div>
        )}
      </main>

      {/* Mobile Navigation Footer */}
      <footer className="md:hidden fixed bottom-0 inset-x-0 bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 flex justify-around p-4 z-50 shadow-2xl">
        <button 
          onClick={() => { setActiveTab('scan'); resetScanner(); }} 
          className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'scan' ? 'text-amber-500 scale-110' : 'text-slate-500'}`}
        >
          <Search className="w-6 h-6" />
          <span className="text-[10px] font-bold">סרוק</span>
        </button>
        <button 
          onClick={() => setActiveTab('history')} 
          className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'history' ? 'text-amber-500 scale-110' : 'text-slate-500'}`}
        >
          <History className="w-6 h-6" />
          <span className="text-[10px] font-bold">אוסף</span>
        </button>
        <button 
          onClick={() => setActiveTab('learn')} 
          className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'learn' ? 'text-amber-500 scale-110' : 'text-slate-500'}`}
        >
          <BookOpen className="w-6 h-6" />
          <span className="text-[10px] font-bold">למד</span>
        </button>
      </footer>
    </div>
  );
};

const StatCard = ({ label, value }: { label: string, value: string | number }) => (
  <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50 text-center shadow-inner">
    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">{label}</p>
    <p className="text-2xl font-black text-amber-500 leading-tight">{value}</p>
  </div>
);

export default App;
