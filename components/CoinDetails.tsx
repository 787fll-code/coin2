
import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, MapPin, Calendar, Layers, Info, Award, CircleDot, 
  TrendingDown, Activity, Box, X, FileSpreadsheet, Share2, Check, 
  Sparkles, ArrowLeftRight, Coins, ShieldCheck, Link as LinkIcon, ExternalLink, 
  Target, Fingerprint, SearchCheck, Wand2, Image as ImageIcon
} from 'lucide-react';
import { CoinAnalysisResult, RelatedCoin } from '../types';
import Coin3DViewer from './Coin3DViewer';
import * as XLSX from 'xlsx';
import { getRelatedCoins } from '../services/geminiService';

interface CoinDetailsProps {
  data: CoinAnalysisResult;
  capturedImage?: string;
  originalImage?: string;
  processedCoinImage?: string;
}

const CoinDetails: React.FC<CoinDetailsProps> = ({ data, capturedImage, processedCoinImage }) => {
  const [show3D, setShow3D] = useState(false);
  const [copied, setCopied] = useState(false);
  const [relatedCoins, setRelatedCoins] = useState<RelatedCoin[]>([]);
  const [isLoadingRelated, setIsLoadingRelated] = useState(false);

  useEffect(() => {
    const fetchRelated = async () => {
      setIsLoadingRelated(true);
      const suggestions = await getRelatedCoins(data);
      setRelatedCoins(suggestions);
      setIsLoadingRelated(false);
    };
    fetchRelated();
  }, [data]);

  const exportSingleToExcel = () => {
    const excelData = [{
      'שם המטבע': data.name,
      'וריאציה': data.specificVariety || 'סטנדרטי',
      'מדינה': data.country,
      'שנה': data.year,
      'נדירות': data.rarity,
      'שווי מינימלי': data.estimatedValue.low,
      'שווי מקסימלי': data.estimatedValue.high,
      'מטבע': data.estimatedValue.currency,
      'ביטחון זיהוי': `${data.confidenceScore}%`,
      'הקשר היסטורי': data.historicalContext
    }];

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "דוח זיהוי מקצועי");
    XLSX.writeFile(workbook, `NumisScan_Expert_${data.name.replace(/\s+/g, '_')}.xlsx`);
  };

  const handleShare = async () => {
    const shareText = `זיהוי נומיסמטי מקצועי: ${data.name}\nשווי: ${data.estimatedValue.low}-${data.estimatedValue.high} ${data.estimatedValue.currency}`;
    if (navigator.share) {
      try { await navigator.share({ title: `NumisScan Expert: ${data.name}`, text: shareText, url: window.location.href }); } catch (err) {}
    } else {
      navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'Common': return 'bg-slate-500';
      case 'Uncommon': return 'bg-blue-500';
      case 'Rare': return 'bg-purple-500';
      case 'Very Rare': return 'bg-orange-500';
      case 'Extremely Rare': return 'bg-red-600';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {show3D && (processedCoinImage || capturedImage) && (
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4">
          <button onClick={() => setShow3D(false)} className="absolute top-8 right-8 z-[110] bg-slate-800 text-white p-4 rounded-full border border-slate-600 transition-all hover:rotate-90">
            <X className="w-6 h-6" />
          </button>
          <div className="w-full max-w-5xl">
             <Coin3DViewer imageUrl={processedCoinImage || capturedImage || ''} coinName={data.name} />
          </div>
        </div>
      )}

      {copied && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] bg-slate-900 border border-amber-500 px-8 py-4 rounded-3xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-top-4">
          <Check className="w-5 h-5 text-amber-500" />
          <p className="font-black text-amber-500 text-sm">הנתונים הועתקו!</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-800/50 rounded-3xl overflow-hidden border border-slate-700 shadow-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="relative p-8 bg-slate-900/40 flex items-center justify-center group min-h-[350px]">
                <div className="relative z-10 transition-all duration-500 transform group-hover:scale-110">
                   <div className="absolute inset-0 bg-amber-500/20 blur-[60px] rounded-full animate-pulse"></div>
                   <img 
                      src={processedCoinImage || capturedImage} 
                      alt="Coin Preview" 
                      className="max-w-full max-h-[300px] object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative z-20"
                   />
                </div>
                <div className="absolute bottom-6 left-6 flex gap-2 z-30">
                  <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 flex items-center gap-2">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest">חיתוך רקע פעיל</span>
                  </div>
                </div>
              </div>

              <div className="p-8 flex flex-col justify-center text-right" dir="rtl">
                <h2 className="text-4xl font-black text-amber-500 tracking-tight leading-none mb-2">{data.name}</h2>
                <div className="flex flex-col gap-2 text-slate-400 font-medium mb-6">
                  <span className="flex items-center gap-2 justify-end">{data.country} <MapPin className="w-4 h-4 text-amber-500/50" /></span>
                  <span className="flex items-center gap-2 justify-end">הוטבע בשנת {data.year} <Calendar className="w-4 h-4 text-amber-500/50" /></span>
                  <div className="mt-2 flex items-center justify-end">
                    <div className={`px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase text-white ${getRarityColor(data.rarity)}`}>
                      {data.rarity}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-3xl p-8 border border-slate-700 text-right" dir="rtl">
            <div className="flex items-center justify-end gap-3 mb-6">
               <h3 className="text-2xl font-black text-slate-100">סקירה נומיסמטית</h3>
               <Award className="w-6 h-6 text-amber-500" />
            </div>
            <p className="text-slate-300 leading-relaxed text-lg italic border-r-4 border-amber-500 pr-6 mb-8">
              "{data.historicalContext}"
            </p>

            {/* Verification Sources Section */}
            {data.verificationSources && data.verificationSources.length > 0 && (
              <div className="mt-8 pt-8 border-t border-slate-700/50">
                <div className="flex items-center justify-end gap-2 mb-4 text-amber-500/80">
                  <span className="text-xs font-black uppercase tracking-widest">מקורות אימות וסימוכין</span>
                  <LinkIcon className="w-4 h-4" />
                </div>
                <div className="flex flex-wrap justify-end gap-3">
                  {data.verificationSources.map((url, idx) => (
                    <a 
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-slate-900/50 hover:bg-slate-700 border border-slate-700 px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-amber-500 transition-all flex items-center gap-2 max-w-[200px]"
                    >
                      <span className="truncate">{new URL(url).hostname}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-4 mt-10">
              <button onClick={() => setShow3D(true)} className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-900 px-8 py-5 rounded-[2rem] font-black flex items-center justify-center gap-4 transition-all shadow-xl text-sm uppercase tracking-widest group">
                <Box className="w-6 h-6" />
                צפה ושתף ב-3D
              </button>
              <button onClick={handleShare} className="p-5 bg-slate-900 hover:bg-slate-700 border border-slate-700 rounded-[2rem] text-amber-500 transition-all">
                <Share2 className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-amber-600 to-yellow-700 rounded-[3rem] p-10 text-white shadow-2xl text-right">
             <h3 className="text-[10px] font-black opacity-70 mb-2 uppercase tracking-widest">הערכת שווי</h3>
             <div className="text-5xl font-black mb-8">
               ₪{data.estimatedValue.low.toLocaleString()} <span className="text-xl opacity-60">-</span> {data.estimatedValue.high.toLocaleString()}
             </div>
             <button onClick={exportSingleToExcel} className="w-full py-5 bg-white text-amber-900 font-black rounded-3xl flex items-center justify-center gap-3">
               <FileSpreadsheet className="w-6 h-6" />
               ייצוא דוח PDF/Excel
             </button>
          </div>
          
          <div className="bg-slate-800/30 rounded-[2rem] p-6 border border-slate-700/50 text-right">
            <div className="flex items-center justify-end gap-2 mb-4 text-slate-400">
               <span className="text-[10px] font-black uppercase tracking-widest">ביטחון זיהוי AI</span>
               <Target className="w-4 h-4" />
            </div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
               <div 
                 className="h-full bg-amber-500 rounded-full transition-all duration-1000" 
                 style={{ width: `${data.confidenceScore}%` }}
               ></div>
            </div>
            <p className="mt-2 text-2xl font-black text-amber-500">{data.confidenceScore}%</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CoinDetails;
