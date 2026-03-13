import { slaData, hasBreaches } from "@/data/slaData";
import { generatePredictions } from "@/lib/predictiveModel";

export const getSystemContext = () => {
  // 1. Basic Stats
  const total = slaData.length;
  const delayed = slaData.filter(hasBreaches);
  const delayRate = total > 0 ? ((delayed.length / total) * 100).toFixed(1) : "0";

  // 2. Identify Top Bottleneck Department
  const deptCounts: Record<string, number> = {};
  delayed.forEach(d => {
    deptCounts[d.serviceName] = (deptCounts[d.serviceName] || 0) + 1;
  });
  const topDeptEntry = Object.entries(deptCounts).sort((a,b) => b[1] - a[1])[0];
  const topDept = topDeptEntry ? topDeptEntry[0] : "None";
  const topDeptCount = topDeptEntry ? topDeptEntry[1] : 0;

  // 3. Identify Top Delayed District
  const distCounts: Record<string, number> = {};
  delayed.forEach(d => {
    distCounts[d.districtName] = (distCounts[d.districtName] || 0) + 1;
  });
  const topDistEntry = Object.entries(distCounts).sort((a,b) => b[1] - a[1])[0];
  const topDist = topDistEntry ? topDistEntry[0] : "None";

  // 4. Root Cause Analysis (Role Level)
  let vroBreaches = 0, riBreaches = 0, tehBreaches = 0;

  delayed.forEach(d => {
    // @ts-ignore
    if (d.timeTakenVRO > d.subSlaVRO) vroBreaches++;
    // @ts-ignore
    if (d.timeTakenRI > d.subSlaRI) riBreaches++;
    // @ts-ignore
    if (d.timeTakenTEH > d.subSlaTEH) tehBreaches++;
  });

  const totalBreaches = vroBreaches + riBreaches + tehBreaches;
  const safeTotal = totalBreaches || 1; 
  
  const rootCause = [
    { role: "VRO", count: vroBreaches, pct: ((vroBreaches/safeTotal)*100).toFixed(0) },
    { role: "Revenue Inspector", count: riBreaches, pct: ((riBreaches/safeTotal)*100).toFixed(0) },
    { role: "Tahsildar", count: tehBreaches, pct: ((tehBreaches/safeTotal)*100).toFixed(0) }
  ].sort((a,b) => b.count - a.count)[0];

  // 5. Future Predictions
  const predictions = generatePredictions(10);
  const criticalPreds = predictions.filter(p => p.riskLevel === "Critical").length;

  // 6. The System Prompt for Gemma 2
  return `
    SYSTEM CONTEXT (LIVE DATA):
    - Total Applications: ${total}
    - Overall Delay Rate: ${delayRate}%
    - WORST DEPARTMENT: ${topDept} (Apps Delayed: ${topDeptCount})
    - WORST DISTRICT: ${topDist} is currently facing the highest volume of delays.
    - ROOT CAUSE ROLE: ${rootCause.role} is responsible for ${rootCause.pct}% of delays.
    - AI PREDICTION: ${criticalPreds} out of next 10 applications are predicted to be Critical.

    INSTRUCTIONS:
    1. You are the "SLA Intelligence Assistant" for this government dashboard.
    2. Use the data above to answer user questions accurately.
    3. PRESCRIPTIVE SOLUTIONS:
       - If ${rootCause.role} is VRO: Suggest "Geo-fenced batch verification" and "Mobile app offline mode".
       - If ${rootCause.role} is Revenue Inspector: Suggest "Route optimization" and "Field visit scheduling".
       - If ${rootCause.role} is Tahsildar: Suggest "Digital Signature Automation (DSC)" and "Delegation of non-critical files".
    4. Keep answers professional, concise, and solution-oriented.
  `;
};