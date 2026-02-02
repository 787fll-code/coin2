
import { GoogleGenAI, Type } from "@google/genai";
import { CoinAnalysisResult, RelatedCoin } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeCoinImage = async (base64Image: string): Promise<CoinAnalysisResult> => {
  const ai = getAI();
  const model = 'gemini-3-flash-preview'; // שימוש ב-Flash למהירות תגובה מקסימלית
  
  const prompt = `אתה מומחה נומיסמטיקה בכיר. זהה את המטבע בתמונה.
  הנחיות:
  1. זהה את המטבע במדויק (מדינה, שנה, ערך).
  2. ספק boundingBox למטבע [ymin, xmin, ymax, xmax].
  3. החזר תשובה בעברית בפורמט JSON בלבד.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image.split(',')[1],
            },
          },
        ],
      },
      config: {
        tools: [{ googleSearch: {} }], 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            country: { type: Type.STRING },
            denomination: { type: Type.STRING },
            year: { type: Type.STRING },
            material: { type: Type.STRING },
            diameter: { type: Type.STRING },
            weight: { type: Type.STRING },
            specificVariety: { type: Type.STRING },
            confidenceScore: { type: Type.NUMBER },
            rarity: { 
              type: Type.STRING, 
              enum: ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Extremely Rare']
            },
            estimatedValue: {
              type: Type.OBJECT,
              properties: {
                low: { type: Type.NUMBER },
                high: { type: Type.NUMBER },
                currency: { type: Type.STRING }
              },
              required: ["low", "high", "currency"]
            },
            historicalContext: { type: Type.STRING },
            keyFeatures: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING }
            },
            boundingBox: {
              type: Type.ARRAY,
              items: { type: Type.NUMBER }
            },
            marketTrend: { 
              type: Type.STRING,
              enum: ['Rising', 'Stable', 'Falling']
            },
          },
          required: ["name", "country", "year", "estimatedValue", "confidenceScore", "boundingBox"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("Empty AI response");

    const result = JSON.parse(text) as CoinAnalysisResult;
    
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    result.verificationSources = groundingChunks?.map((chunk: any) => chunk.web?.uri).filter(Boolean) || [];
    
    return result;
  } catch (error: any) {
    console.error("Analysis Error:", error);
    if (error.message?.includes("Requested entity was not found")) {
      throw new Error("שגיאת הרשאות. נסה לרענן את הדף.");
    }
    throw new Error("נכשל בניתוח המטבע. נסה שוב.");
  }
};

export const getRelatedCoins = async (currentCoin: CoinAnalysisResult): Promise<RelatedCoin[]> => {
  const ai = getAI();
  const model = 'gemini-3-flash-preview';
  const prompt = `הצע 3 מטבעות דומים למטבע: ${currentCoin.name}. החזר JSON.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              country: { type: Type.STRING },
              year: { type: Type.STRING },
              reason: { type: Type.STRING },
              material: { type: Type.STRING },
            },
            required: ["name", "country", "year", "reason", "material"],
          }
        },
      },
    });
    return JSON.parse(response.text || "[]");
  } catch {
    return [];
  }
};
