
export interface CoinAnalysisResult {
  name: string;
  country: string;
  denomination: string;
  year: string;
  material: string;
  diameter: string;
  weight: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Extremely Rare';
  estimatedValue: {
    low: number;
    high: number;
    currency: string;
  };
  historicalContext: string;
  keyFeatures: string[];
  mintageInfo?: string;
  gradeEstimate?: string;
  boundingBox?: [number, number, number, number]; // [ymin, xmin, ymax, xmax] normalized to 1000
  marketTrend?: 'Rising' | 'Stable' | 'Falling';
  authenticationTips?: string[];
  verificationSources?: string[];
  confidenceScore: number; // 0-100
  specificVariety?: string; // e.g. "Small Date", "Mint Mark D", "Double Die"
}

export interface CoinHistoryEntry {
  id: string;
  timestamp: number;
  image: string;
  result: CoinAnalysisResult;
}

export interface RelatedCoin {
  name: string;
  country: string;
  year: string;
  reason: string;
  material: string;
}
