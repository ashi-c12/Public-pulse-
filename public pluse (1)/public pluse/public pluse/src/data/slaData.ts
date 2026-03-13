import mergedData from './sla_data.json';

export interface SLARecord {
  serviceName: string;
  districtName: string;
  mandalName: string;
  secretariatName: string;
  raisedMandal: string | number;
  raisedSecretariat: string | number;
  
  // Standard Roles
  subSlaVRO: number;
  timeTakenVRO: number;
  subSlaRI: number;
  timeTakenRI: number;
  subSlaTEH: number;
  timeTakenTEH: number;
  
  // New Roles (Optional)
  subSlaPSDDO?: number;
  timeTakenPSDDO?: number;
  subSlaEKYC?: number;
  timeTakenEKYC?: number;
}

export const slaData: SLARecord[] = mergedData as SLARecord[];

export const getUniqueDistricts = () => [...new Set(slaData.map(d => d.districtName))];

export const getUniqueMandals = (district?: string) => {
  const filtered = district && district !== "All Districts" 
    ? slaData.filter(d => d.districtName === district) 
    : slaData;
  return [...new Set(filtered.map(d => d.mandalName))];
};

export const getUniqueSecretariats = (mandal?: string) => {
  const filtered = mandal && mandal !== "All Mandals" 
    ? slaData.filter(d => d.mandalName === mandal) 
    : slaData;
  return [...new Set(filtered.map(d => d.secretariatName))];
};

export const getTotalDelay = (record: SLARecord): number => {
  const vroDelay = Math.max(0, record.timeTakenVRO - record.subSlaVRO);
  const riDelay = Math.max(0, record.timeTakenRI - record.subSlaRI);
  const tehDelay = Math.max(0, record.timeTakenTEH - record.subSlaTEH);
  
  // PSDDO Delay
  const psddoDelay = record.timeTakenPSDDO 
    ? Math.max(0, record.timeTakenPSDDO - (record.subSlaPSDDO || 0)) 
    : 0;

  // EKYC Delay
  const ekycDelay = record.timeTakenEKYC 
    ? Math.max(0, record.timeTakenEKYC - (record.subSlaEKYC || 0)) 
    : 0;

  return vroDelay + riDelay + tehDelay + psddoDelay + ekycDelay;
};

export const hasBreaches = (record: SLARecord): boolean => {
  return getTotalDelay(record) > 0;
};

export const getAlerts = () => {
  return slaData.filter(hasBreaches).map((record, index) => {
    const totalDelay = getTotalDelay(record);
    let severity: 'critical' | 'high' | 'medium' | 'low' = 'low';
    if (totalDelay > 10) severity = 'critical';
    else if (totalDelay > 5) severity = 'high';
    else if (totalDelay > 2) severity = 'medium';
    
    return {
      ...record,
      id: `ALR-${index + 1}`,
      severity,
      alert: `SLA Breach`,
      status: 'Active',
      totalDelay
    };
  });
};

export const getRoleWiseDelays = (filters?: { district?: string; mandal?: string; service?: string }) => {
  let filtered = slaData;
  if (filters?.service && filters.service !== "All Departments") 
    filtered = filtered.filter(d => d.serviceName === filters.service);
  if (filters?.district && filters.district !== "All Districts") 
    filtered = filtered.filter(d => d.districtName === filters.district);
  if (filters?.mandal && filters.mandal !== "All Mandals") 
    filtered = filtered.filter(d => d.mandalName === filters.mandal);
  
  let stats = {
    vro: { total: 0, delayed: 0 },
    ri: { total: 0, delayed: 0 },
    teh: { total: 0, delayed: 0 },
    psddo: { total: 0, delayed: 0 },
    ekyc: { total: 0, delayed: 0 }
  };
  
  filtered.forEach(r => {
    // Standard
    if (r.timeTakenVRO > 0) { stats.vro.total++; if (r.timeTakenVRO > r.subSlaVRO) stats.vro.delayed++; }
    if (r.timeTakenRI > 0) { stats.ri.total++; if (r.timeTakenRI > r.subSlaRI) stats.ri.delayed++; }
    if (r.timeTakenTEH > 0) { stats.teh.total++; if (r.timeTakenTEH > r.subSlaTEH) stats.teh.delayed++; }
    
    // New Roles
    if (r.timeTakenPSDDO && r.timeTakenPSDDO > 0) { 
        stats.psddo.total++; 
        if (r.timeTakenPSDDO > (r.subSlaPSDDO || 0)) stats.psddo.delayed++; 
    }
    if (r.timeTakenEKYC && r.timeTakenEKYC > 0) { 
        stats.ekyc.total++; 
        if (r.timeTakenEKYC > (r.subSlaEKYC || 0)) stats.ekyc.delayed++; 
    }
  });
  
  const calcPerc = (delayed: number, total: number) => ((delayed / (total || 1)) * 100).toFixed(1);

  return {
    vro: { ...stats.vro, percentage: calcPerc(stats.vro.delayed, stats.vro.total) },
    ri: { ...stats.ri, percentage: calcPerc(stats.ri.delayed, stats.ri.total) },
    teh: { ...stats.teh, percentage: calcPerc(stats.teh.delayed, stats.teh.total) },
    psddo: { ...stats.psddo, percentage: calcPerc(stats.psddo.delayed, stats.psddo.total) },
    ekyc: { ...stats.ekyc, percentage: calcPerc(stats.ekyc.delayed, stats.ekyc.total) }
  };
};

export const getDelayByDistrict = () => {
  const stats: Record<string, { total: number; delayed: number; avgDelay: number }> = {};
  slaData.forEach(record => {
    if (!stats[record.districtName]) stats[record.districtName] = { total: 0, delayed: 0, avgDelay: 0 };
    stats[record.districtName].total++;
    const delay = getTotalDelay(record);
    if (delay > 0) {
      stats[record.districtName].delayed++;
      stats[record.districtName].avgDelay += delay;
    }
  });
  return stats;
};