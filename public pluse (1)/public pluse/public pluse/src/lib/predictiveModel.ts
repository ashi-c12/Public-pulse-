import { slaData, SLARecord, getTotalDelay } from "@/data/slaData";

// --- TYPES ---
export interface PredictionResult {
  id: string;
  serviceName: string;
  districtName: string;
  mandalName: string;
  secretariatName: string;
  predictedDelay: number;
  riskLevel: "Critical" | "High" | "Medium" | "Low";
  confidence: number;
  reason: string;
  expectedBreachDate: string;
}

interface MandalProfile {
  totalCases: number;
  totalDelay: number;
  breachCount: number;
  avgVRO: number;
  avgRI: number;
  avgTeh: number;
  avgEKYC: number;
  avgPSDDO: number;
}

// --- 1. TRAIN: Build Profiles from Historical Data ---
const buildRiskProfiles = (data: SLARecord[]) => {
  const profiles: Record<string, MandalProfile> = {};

  data.forEach((record) => {
    // Group by Service + Mandal + Secretariat for granular prediction
    // We use a composite key to find specific historical patterns
    const key = `${record.serviceName}|${record.districtName}|${record.mandalName}|${record.secretariatName}`;

    if (!profiles[key]) {
      profiles[key] = { 
        totalCases: 0, totalDelay: 0, breachCount: 0,
        avgVRO: 0, avgRI: 0, avgTeh: 0, avgEKYC: 0, avgPSDDO: 0 
      };
    }

    const p = profiles[key];
    const delay = getTotalDelay(record);

    p.totalCases++;
    p.totalDelay += delay;
    if (delay > 0) p.breachCount++;
    
    // Summing up times
    p.avgVRO += record.timeTakenVRO || 0;
    p.avgRI += record.timeTakenRI || 0;
    p.avgTeh += record.timeTakenTEH || 0;
    // @ts-ignore
    p.avgEKYC += record.timeTakenEKYC || 0;
    // @ts-ignore
    p.avgPSDDO += record.timeTakenPSDDO || 0;
  });

  return profiles;
};

// --- 2. PREDICT: Generate Targeted Future Data ---
export const generatePredictions = (
  count: number = 50, 
  filters?: { service?: string; district?: string; mandal?: string }
): PredictionResult[] => {
  
  const profiles = buildRiskProfiles(slaData);
  let keys = Object.keys(profiles);

  // --- FILTERING LOGIC ---
  if (filters) {
    if (filters.service) {
      keys = keys.filter(k => k.startsWith(filters.service!));
    }
    if (filters.district) {
      keys = keys.filter(k => k.includes(`|${filters.district}|`));
    }
    if (filters.mandal) {
      keys = keys.filter(k => k.includes(`|${filters.mandal}|`));
    }
  }

  // If filter is too strict and finds nothing, fall back to empty array
  if (keys.length === 0) return [];

  const predictions: PredictionResult[] = [];
  
  // If a specific Mandal is selected, try to show ALL secretariats in that mandal (up to count)
  // Otherwise, random sampling
  const loopLimit = filters?.mandal ? keys.length : count;

  for (let i = 0; i < loopLimit; i++) {
    // If filtering by Mandal, iterate through all keys found. If random, pick randomly.
    const key = filters?.mandal ? keys[i] : keys[Math.floor(Math.random() * keys.length)];
    
    if (!key) continue;

    const profile = profiles[key];
    const [service, district, mandal, secretariat] = key.split('|');

    // SIMULATION LOGIC:
    // Predict Delay = Historical Avg + Variance
    // If the profile has very few cases, we add more variance (uncertainty)
    const uncertainty = profile.totalCases < 5 ? 0.5 : 0.2;
    const variance = 1 + (Math.random() * uncertainty * 2 - uncertainty); // +/- variance
    
    const historicalAvg = profile.totalCases > 0 ? (profile.totalDelay / profile.totalCases) : 0;
    const predictedDelay = Math.round(historicalAvg * variance);

    // Confidence Calculation
    const confidence = Math.min(98, 50 + (profile.totalCases * 5));

    // Risk Level Determination
    let risk: "Critical" | "High" | "Medium" | "Low" = "Low";
    if (predictedDelay > 15) risk = "Critical";
    else if (predictedDelay > 7) risk = "High";
    else if (predictedDelay > 3) risk = "Medium";

    // AI Reasoning Generator
    let reason = "Routine processing volume expected.";
    if (risk === "Critical") {
      reason = `Historical bottleneck detected in ${secretariat}. Avg delay: ${historicalAvg.toFixed(1)}d.`;
    } else if (risk === "High") {
      reason = `Trending delays observed in ${service} for this region.`;
    } else if (profile.totalCases < 3) {
      reason = "Low historical data available; prediction based on limited samples.";
    }

    // Generate Future Date
    const date = new Date();
    date.setDate(date.getDate() + Math.floor(Math.random() * 7) + 3); // 3-10 days out

    predictions.push({
      id: `PRED-${1000 + i}`,
      serviceName: service,
      districtName: district,
      mandalName: mandal,
      secretariatName: secretariat,
      predictedDelay,
      riskLevel: risk,
      confidence: Math.round(confidence),
      reason,
      expectedBreachDate: date.toISOString().split('T')[0]
    });
  }

  // Sort: Critical risks at the top
  return predictions.sort((a, b) => b.predictedDelay - a.predictedDelay);
};