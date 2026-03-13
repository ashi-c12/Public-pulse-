import { motion } from "framer-motion";
import { FileSearch, Search, Filter, Eye, Calendar, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { Card3D } from "@/components/ui/Card3D";
import { Input3D } from "@/components/ui/Input3D";
import { Button3D } from "@/components/ui/Button3D";
import { Select3D } from "@/components/ui/Select3D";
import DashboardLayout from "@/components/DashboardLayout";
import { useState, useMemo } from "react";
import { slaData, getUniqueDistricts, getTotalDelay, hasBreaches } from "@/data/slaData";

export default function RealTimeAnalysis() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedDepartment, setSelectedDepartment] = useState("All");

  const districts = useMemo(() => ["All", ...getUniqueDistricts()], []);
  const statuses = ["All", "On-Time", "Delayed"];

  const departments = useMemo(() => {
    const services = new Set(slaData.map(d => d.serviceName || "Unknown Service"));
    return ["All", ...Array.from(services)];
  }, []);

  const cases = useMemo(() => {
    return slaData.map((record, index) => {
      const totalDelay = getTotalDelay(record);
      const totalTimeTaken = record.timeTakenVRO + record.timeTakenRI + record.timeTakenTEH;
      const totalSLA = record.subSlaVRO + record.subSlaRI + record.subSlaTEH;
      
      let status: 'on-time' | 'at-risk' | 'delayed' = 'on-time';
      if (totalDelay > 5) status = 'delayed';
      else if (totalDelay > 0) status = 'at-risk';
      
      let currentStage = 'Completed';
      if (record.timeTakenTEH === 0 && record.timeTakenRI > 0) currentStage = 'TEH Pending';
      else if (record.timeTakenRI === 0 && record.timeTakenVRO > 0) currentStage = 'RI Pending';
      else if (record.timeTakenVRO === 0) currentStage = 'VRO Pending';
      
      const progress = totalTimeTaken === 0 ? 0 : Math.min(100, Math.round((totalTimeTaken / totalSLA) * 100));
      
      return {
        id: `CASE-${String(index + 1).padStart(4, '0')}`,
        type: record.serviceName || 'Unknown Service',
        district: record.districtName,
        mandal: record.mandalName,
        secretariat: record.secretariatName,
        status,
        currentStage,
        progress: status === 'on-time' && totalTimeTaken > 0 ? 100 : progress,
        timeTaken: {
          vro: record.timeTakenVRO,
          ri: record.timeTakenRI,
          teh: record.timeTakenTEH,
        },
        sla: {
          vro: record.subSlaVRO,
          ri: record.subSlaRI,
          teh: record.subSlaTEH,
        },
        totalDelay,
      };
    });
  }, []);

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const matchesSearch = 
        c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.mandal.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.secretariat.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDistrict = selectedDistrict === "All" || c.district === selectedDistrict;
      const matchesDepartment = selectedDepartment === "All" || c.type === selectedDepartment;
      const matchesStatus = selectedStatus === "All" || 
        (selectedStatus === "On-Time" && c.status === "on-time") ||
        (selectedStatus === "Delayed" && (c.status === "delayed" || c.status === "at-risk"));
      
      return matchesSearch && matchesDistrict && matchesStatus && matchesDepartment;
    });
  }, [cases, searchQuery, selectedDistrict, selectedStatus, selectedDepartment]);

  const stats = useMemo(() => {
    const total = filteredCases.length;
    const onTime = filteredCases.filter(c => c.status === 'on-time').length;
    const delayed = filteredCases.filter(c => c.status === 'delayed' || c.status === 'at-risk').length;
    return { total, onTime, delayed };
  }, [filteredCases]);

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="w-12 sm:w-14 h-12 sm:h-14 rounded-2xl bg-gradient-to-br from-accent to-primary flex items-center justify-center">
              <FileSearch className="w-6 sm:w-7 h-6 sm:h-7 text-accent-foreground" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">Real time tracking</h1>
              <p className="text-sm sm:text-base text-muted-foreground">Detailed view of service requests from dataset</p>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <Card3D variant="glass" className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 sm:w-10 h-8 sm:h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileSearch className="w-4 sm:w-5 h-4 sm:h-5 text-primary" />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{stats.total}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Total Filtered Cases</p>
              </div>
            </div>
          </Card3D>
          <Card3D variant="glass" className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 sm:w-10 h-8 sm:h-10 rounded-xl bg-success/10 flex items-center justify-center">
                <CheckCircle2 className="w-4 sm:w-5 h-4 sm:h-5 text-success" />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{stats.onTime}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">On-Time</p>
              </div>
            </div>
          </Card3D>
          <Card3D variant="glass" className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 sm:w-10 h-8 sm:h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                <AlertTriangle className="w-4 sm:w-5 h-4 sm:h-5 text-destructive" />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{stats.delayed}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Delayed/At-Risk</p>
              </div>
            </div>
          </Card3D>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="w-full max-w-full overflow-hidden"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:max-w-[1400px] xl:mx-auto gap-3 sm:gap-4 p-2.5 sm:p-4 bg-secondary/20 rounded-lg border border-border/40">
            <div className="col-span-1 sm:col-span-2 lg:col-span-1 w-full min-w-0">
              <Input3D
                placeholder="Search details..."
                icon={<Search className="w-5 h-5" />}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="w-full min-w-0">
              <Select3D
                label=""
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                options={departments.map(d => ({ value: d, label: d }))}
              />
            </div>
            <div className="w-full min-w-0">
              <Select3D
                label=""
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                options={districts.map(d => ({ value: d, label: d }))}
              />
            </div>
            <div className="w-full min-w-0">
              <Select3D
                label=""
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                options={statuses.map(s => ({ value: s, label: s }))}
              />
            </div>
          </div>
        </motion.div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCases.slice(0, 15).map((caseItem, index) => (
            <motion.div
              key={caseItem.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + index * 0.03 }}
            >
              <Card3D
                variant="elevated"
                glow={caseItem.status === "on-time" ? "success" : "warning"}
                className="p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="font-mono text-sm text-muted-foreground">{caseItem.id}</p>
                    <h3 className="font-semibold text-foreground text-sm uppercase">{caseItem.type}</h3>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      caseItem.status === "on-time" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
                  }`}>
                    {caseItem.status.replace("-", " ")}
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">District</span>
                    <span className="text-foreground font-medium truncate ml-2">{caseItem.district}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Mandal</span>
                    <span className="text-foreground truncate ml-2">{caseItem.mandal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Secretariat</span>
                    <span className="text-foreground truncate ml-2">{caseItem.secretariat}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Stage</span>
                    <span className="text-foreground">{caseItem.currentStage}</span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-2">Processing Time (Days)</p>
                  <div className="flex justify-between text-xs">
                    <div className={`text-center ${caseItem.timeTaken.vro > caseItem.sla.vro ? 'text-destructive' : 'text-success'}`}>
                      <p className="font-bold">{caseItem.timeTaken.vro}/{caseItem.sla.vro}</p>
                      <p>VRO</p>
                    </div>
                    <div className="text-muted-foreground">→</div>
                    <div className={`text-center ${caseItem.timeTaken.ri > caseItem.sla.ri ? 'text-destructive' : 'text-success'}`}>
                      <p className="font-bold">{caseItem.timeTaken.ri}/{caseItem.sla.ri}</p>
                      <p>RI</p>
                    </div>
                    <div className="text-muted-foreground">→</div>
                    <div className={`text-center ${caseItem.timeTaken.teh > caseItem.sla.teh ? 'text-destructive' : 'text-success'}`}>
                      <p className="font-bold">{caseItem.timeTaken.teh}/{caseItem.sla.teh}</p>
                      <p>TEH</p>
                    </div>
                  </div>
                </div>

                {caseItem.totalDelay > 0 && (
                  <div className="mt-3 p-2 rounded-lg bg-destructive/10 text-center">
                    <span className="text-sm font-medium text-destructive">
                      Total Delay: {caseItem.totalDelay} days
                    </span>
                  </div>
                )}
              </Card3D>
            </motion.div>
          ))}
        </div>

        {filteredCases.length > 15 && (
          <div className="text-center text-sm text-muted-foreground">
            Showing 15 of {filteredCases.length} filtered cases
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}