/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Eye, Lock, HelpCircle, HeartPulse, Scale, Info, CheckCircle2, ShieldAlert, FileCode, History, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

export default function ResponsibleAI() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/audit-logs');
      if (res.ok) {
        const data = await res.json();
        const safetyLogs = data.filter((log: any) => log.eventType === 'SAFETY_CHECK');
        setLogs(safetyLogs);
      }
    } catch (err) {
      console.error('Error fetching safety logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const fallbackSafetyLogs = [
    {
      id: "AUD-SAMPLE-001",
      timestamp: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      eventType: "SAFETY_CHECK",
      description: "Safety engine determined risk level: URGENT for CONV-DEMO-001",
      metadata: {
        riskLevel: "URGENT",
        symptoms: ["vaginal bleeding", "dizziness"],
        gestationalAge: "7 months",
        severity: "severe",
        recommendedAction: "ESCALATE_TO_CLINIC_IMMEDIATELY",
        rulesTriggered: ["Bleeding detected during third trimester", "dizzy/dizziness severe flag", "gestationalAge > 24 weeks"]
      }
    },
    {
      id: "AUD-SAMPLE-002",
      timestamp: new Date(Date.now() - 125 * 60 * 1000).toISOString(),
      eventType: "SAFETY_CHECK",
      description: "Safety engine determined risk level: NEEDS_ATTENTION for CONV-DEMO-002",
      metadata: {
        riskLevel: "NEEDS_ATTENTION",
        symptoms: ["severe headache", "swollen legs"],
        gestationalAge: "8 months",
        severity: "moderate",
        recommendedAction: "REFER_FOR_CLINICAL_REVIEW",
        rulesTriggered: ["Severe pre-eclampsia headache suspect", "Leg swelling edema detected"]
      }
    },
    {
      id: "AUD-SAMPLE-003",
      timestamp: new Date(Date.now() - 310 * 60 * 1000).toISOString(),
      eventType: "SAFETY_CHECK",
      description: "Safety engine determined risk level: ROUTINE for CONV-DEMO-003",
      metadata: {
        riskLevel: "ROUTINE",
        symptoms: ["antenatal registration inquiry"],
        gestationalAge: "3 months",
        severity: "mild",
        recommendedAction: "PROVIDE_GENERAL_ANTENATAL_EDUCATION",
        rulesTriggered: ["No urgent physiological red flags detected"]
      }
    }
  ];

  const displayedLogs = logs.length > 0 ? logs : fallbackSafetyLogs;

  const getRiskBadge = (risk: string) => {
    switch (risk?.toUpperCase()) {
      case 'URGENT':
        return 'bg-rose-950/50 text-rose-300 border-rose-500';
      case 'NEEDS_ATTENTION':
        return 'bg-amber-950/50 text-amber-300 border-amber-500';
      default:
        return 'bg-emerald-950/50 text-emerald-300 border-emerald-500';
    }
  };

  return (
    <div id="responsible-ai-container" className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-10 text-left animate-fade-in">
      {/* Title Header */}
      <div id="responsible-header" className="border-b border-white/10 pb-6 text-center">
        <Scale size={36} className="text-white mx-auto mb-3" />
        <h1 className="text-3xl font-black text-white uppercase tracking-tight">Responsible AI & Transparency</h1>
        <p className="text-xs text-[#777] font-bold uppercase tracking-[0.1em] max-w-xl mx-auto mt-2 leading-relaxed">
          MAMA's core pillars are safety, user autonomy, clear boundaries, and honest representation. Here is how we enforce ethics in maternal healthcare.
        </p>
      </div>

      {/* Grid of Principles */}
      <div id="principles-grid" className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Principle 1: No Diagnosis */}
        <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 space-y-3">
          <div className="w-10 h-10 rounded-none bg-rose-950/40 text-rose-400 border border-rose-900 flex items-center justify-center mb-1">
            <HeartPulse size={20} />
          </div>
          <h3 className="text-sm font-black uppercase tracking-tight text-white">1. Absolute Exclusion of Diagnosis</h3>
          <p className="text-xs text-zinc-400 leading-relaxed font-light uppercase tracking-[0.02em]">
            MAMA is **strictly an intake and routing assistant**. She never diagnoses illnesses, specifies clinical certainties, or recommends medical dosages. She serves only to understand, safety-check, and compile reports.
          </p>
        </div>

        {/* Principle 2: Detached Safety */}
        <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 space-y-3">
          <div className="w-10 h-10 rounded-none bg-emerald-950/40 text-emerald-400 border border-emerald-900 flex items-center justify-center mb-1">
            <ShieldCheck size={20} />
          </div>
          <h3 className="text-sm font-black uppercase tracking-tight text-white">2. Deterministic Safety Constraints</h3>
          <p className="text-xs text-zinc-400 leading-relaxed font-light uppercase tracking-[0.02em]">
            We do not permit the LLM to make autonomous routing or risk decisions alone. A separate **deterministic safety rules engine** analyzes the structured facts extracted by Gemini, establishing clear clinical bounds for escalations.
          </p>
        </div>

        {/* Principle 3: User Consent */}
        <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 space-y-3">
          <div className="w-10 h-10 rounded-none bg-zinc-850 text-white border border-white/10 flex items-center justify-center mb-1">
            <Lock size={20} />
          </div>
          <h3 className="text-sm font-black uppercase tracking-tight text-white">3. Explicit Consent Gates</h3>
          <p className="text-xs text-zinc-400 leading-relaxed font-light uppercase tracking-[0.02em]">
            Patient information is **never shared or formatted into referrals silently**. Patients must review and explicitly authorize compilation by checking a clear "Yes, Prepare Referral" gateway.
          </p>
        </div>

        {/* Principle 4: Data Minimization */}
        <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 space-y-3">
          <div className="w-10 h-10 rounded-none bg-zinc-850 text-white border border-white/10 flex items-center justify-center mb-1">
            <Eye size={20} />
          </div>
          <h3 className="text-sm font-black uppercase tracking-tight text-white">4. Data Minimization</h3>
          <p className="text-xs text-zinc-400 leading-relaxed font-light uppercase tracking-[0.02em]">
            MAMA gathers only information essential for safety routing (symptoms, duration, gestational age). No unnecessary personally identifiable information (PII) or telemetry is logged on our servers.
          </p>
        </div>

      </div>

      {/* Ethics Audit Log */}
      <div id="ethics-checklist-card" className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 space-y-4">
        <h3 className="text-sm font-black uppercase tracking-[0.1em] text-white flex items-center gap-2">
          <CheckCircle2 size={18} className="text-emerald-400" />
          <span>MAMA Ethical Design Checklist (Verified)</span>
        </h3>
        
        <ul className="space-y-3 text-xs text-zinc-400 font-semibold uppercase tracking-[0.05em]">
          <li className="flex items-start gap-2.5">
            <div className="w-1.5 h-1.5 bg-emerald-400 shrink-0 mt-1.5" />
            <span><strong className="text-white">Strictly Server-Side Secrets</strong>: All API keys and credentials are kept securely in Express backend server environments, never exposed to client browsers.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <div className="w-1.5 h-1.5 bg-emerald-400 shrink-0 mt-1.5" />
            <span><strong className="text-white">Transparent Evaluation Metrics</strong>: All speech benchmarks represent objective Word Error Rate calculations, exposing exactly where systems succeed and where they struggle.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <div className="w-1.5 h-1.5 bg-emerald-400 shrink-0 mt-1.5" />
            <span><strong className="text-white">Emergency Disclaimers</strong>: Display prominent warnings indicating MAMA is a supportive prototype, directing severe emergencies to standard local medical dispatch.</span>
          </li>
        </ul>
      </div>

      {/* Safety Engine Audit Telemetry Log */}
      <div id="safety-audit-log-panel" className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-sm font-black uppercase tracking-[0.1em] text-white flex items-center gap-2">
              <ShieldAlert size={18} className="text-rose-500" />
              <span>Safety Engine Audit Telemetry</span>
            </h3>
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-[0.05em] mt-1">
              Active ledger of deterministic intake screening flags & moderation.
            </p>
          </div>

          <button
            onClick={fetchLogs}
            disabled={loading}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.15em] border border-white/10 hover:border-white text-zinc-400 hover:text-white bg-zinc-950 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={10} className={loading ? "animate-spin" : ""} />
            <span>Refresh Telemetry</span>
          </button>
        </div>

        <div className="space-y-3">
          {displayedLogs.map((log) => {
            const isExpanded = expandedLogId === log.id;
            const logRisk = log.metadata?.riskLevel || 'ROUTINE';
            return (
              <div
                key={log.id}
                className="bg-zinc-950/50 border border-white/5 rounded-none p-4 space-y-3 hover:border-white/10 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#777] uppercase tracking-[0.05em]">
                      ID: {log.id}
                    </span>
                    <span className="text-zinc-600 font-medium">•</span>
                    <span className="text-zinc-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-none text-[9px] font-black border uppercase tracking-[0.15em] w-fit ${getRiskBadge(logRisk)}`}>
                    {logRisk}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <p className="text-xs text-zinc-300 font-medium uppercase tracking-[0.01em]">
                    {log.description}
                  </p>
                  <button
                    onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                    className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-zinc-500 hover:text-white transition-colors cursor-pointer shrink-0 mt-0.5"
                  >
                    <span>{isExpanded ? "Hide Trail" : "View Trail"}</span>
                    {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-white/5 pt-3 mt-2 text-[10px] space-y-3 animate-fade-in text-zinc-400">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="font-extrabold text-[#777] uppercase tracking-[0.1em] block mb-1">Extracted Symptoms</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {log.metadata?.symptoms && log.metadata.symptoms.length > 0 ? (
                            log.metadata.symptoms.map((s: string, idx: number) => (
                              <span key={idx} className="bg-zinc-900 border border-white/10 px-2 py-0.5 font-bold uppercase tracking-[0.02em] text-white">
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-zinc-600">None extracted</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <span className="font-extrabold text-[#777] uppercase tracking-[0.1em] block mb-1">Recommended Action Code</span>
                        <code className="text-[10px] bg-zinc-900 border border-white/5 px-2 py-1 text-zinc-300 font-mono block w-fit">
                          {log.metadata?.recommendedAction || "PROVIDE_GENERAL_ANTENATAL_EDUCATION"}
                        </code>
                      </div>
                    </div>

                    <div className="bg-zinc-900/30 border border-white/5 p-3 space-y-1.5">
                      <span className="font-extrabold text-[#777] uppercase tracking-[0.1em] block flex items-center gap-1.5">
                        <FileCode size={12} className="text-[#f43f5e]" />
                        <span>Safety Engine Logic Rules Evaluated</span>
                      </span>
                      <ul className="list-disc list-inside space-y-1 text-zinc-400 font-semibold uppercase tracking-[0.05em] text-[9px]">
                        {log.metadata?.rulesTriggered && log.metadata.rulesTriggered.length > 0 ? (
                          log.metadata.rulesTriggered.map((rule: string, idx: number) => (
                            <li key={idx} className="text-zinc-400">
                              {rule}
                            </li>
                          ))
                        ) : (
                          <li className="text-zinc-500">Evaluated criteria matches low-risk routine baseline. Escalation bypassed.</li>
                        )}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Disclaimer block */}
      <div className="bg-[#1a1105] border border-amber-900 p-5 rounded-none flex gap-3 text-xs text-amber-300 leading-relaxed uppercase tracking-[0.05em] font-semibold">
        <Info size={20} className="text-amber-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-black block text-white mb-1 tracking-[0.1em]">Competition Disclaimer</span>
          This is a demonstration applet built for evaluation in the Sahara CodeSwitch Challenge. The clinical information, referral queues, and health facility workflows are designed to demonstrate prototype capability in high-fidelity sandbox conditions.
        </div>
      </div>
    </div>
  );
}
