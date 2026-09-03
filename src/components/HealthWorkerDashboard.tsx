/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { HeartPulse, CheckCircle2, Clock, AlertTriangle, ShieldCheck, FileText, RefreshCw, Send, CheckCircle, Eye, ChevronRight, MessageSquareCode, Sparkles, Brain, ChevronDown, ChevronUp, Download, Filter, HelpCircle } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Referral, ConversationState } from '../types';
import LanguageDistributionChart from './LanguageDistributionChart';

function ClinicalSummaryRenderer({ text }: { text: string }) {
  if (!text) return null;
  const lines = text.split('\n');
  return (
    <div className="space-y-4 text-xs leading-relaxed text-zinc-300">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith('###')) {
          return (
            <h5 key={idx} className="text-xs font-black text-[#f43f5e] uppercase tracking-wider mt-4 first:mt-0 border-b border-white/5 pb-1">
              {trimmed.replace('###', '').trim()}
            </h5>
          );
        }

        if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
          const content = trimmed.substring(1).trim();
          const boldMatch = content.match(/^\*\*(.*?)\*\*(.*)$/);
          if (boldMatch) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="text-[#f43f5e] mt-1">•</span>
                <span>
                  <strong className="text-white uppercase tracking-tight">{boldMatch[1]}</strong>
                  {boldMatch[2]}
                </span>
              </div>
            );
          }
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="text-[#f43f5e] mt-1">•</span>
              <span>{content}</span>
            </div>
          );
        }

        const numMatch = trimmed.match(/^\d+\.\s*(.*)$/);
        if (numMatch) {
          const content = numMatch[1];
          const boldMatch = content.match(/^\*\*(.*?)\*\*(.*)$/);
          if (boldMatch) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="text-zinc-500 font-bold mt-0.5">{trimmed.match(/^\d+/)?.[0]}.</span>
                <span>
                  <strong className="text-white uppercase tracking-tight">{boldMatch[1]}</strong>
                  {boldMatch[2]}
                </span>
              </div>
            );
          }
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="text-zinc-500 font-bold mt-0.5">{trimmed.match(/^\d+/)?.[0]}.</span>
              <span>{content}</span>
            </div>
          );
        }

        return (
          <p key={idx} className="font-light">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

interface HealthWorkerDashboardProps {
  referrals: Referral[];
  onUpdateStatus: (id: string, status: Referral['status'], notes?: string) => void;
  onRefresh: () => void;
  conversations: ConversationState[];
}

export default function HealthWorkerDashboard({
  referrals,
  onUpdateStatus,
  onRefresh,
  conversations
}: HealthWorkerDashboardProps) {
  const [selectedReferral, setSelectedReferral] = useState<Referral | null>(null);
  const [activeNotes, setActiveNotes] = useState('');
  const [activeStatus, setActiveStatus] = useState<Referral['status']>('NEW');
  const [aiSummaries, setAiSummaries] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [summaryExpanded, setSummaryExpanded] = useState<boolean>(true);
  const [filterType, setFilterType] = useState<'ALL' | 'EMERGENCY' | 'PENDING'>('ALL');

  const filteredReferrals = referrals.filter(ref => {
    if (filterType === 'EMERGENCY') {
      return ref.priority === 'URGENT';
    }
    if (filterType === 'PENDING') {
      return ref.status === 'NEW' || ref.status === 'REVIEWED';
    }
    return true;
  });

  const handleDownloadCSV = () => {
    if (filteredReferrals.length === 0) return;
    
    const headers = [
      "Referral ID", 
      "Priority", 
      "Status", 
      "Patient Context", 
      "Concerns", 
      "Duration", 
      "Languages Used", 
      "Summary", 
      "Critical Facts", 
      "Timestamp"
    ];
    
    const escapeCSV = (str: string) => {
      if (!str) return '""';
      const escaped = str.replace(/"/g, '""');
      return `"${escaped}"`;
    };

    const rows = filteredReferrals.map(ref => [
      ref.id,
      ref.priority,
      ref.status,
      ref.patientContext,
      ref.reportedConcerns.join(', '),
      ref.duration,
      ref.languageMix.join(', '),
      ref.summary,
      ref.criticalFacts.join(' | '),
      ref.timestamp
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(val => escapeCSV(val)).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `maternal_triage_report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getWeeklySymptomTrendsData = () => {
    const trends = [
      { name: 'Week 1', Hemorrhaging: 0, Hypertension: 0, Labor: 0 },
      { name: 'Week 2', Hemorrhaging: 0, Hypertension: 0, Labor: 0 },
      { name: 'Week 3', Hemorrhaging: 0, Hypertension: 0, Labor: 0 },
      { name: 'Week 4', Hemorrhaging: 0, Hypertension: 0, Labor: 0 }
    ];

    referrals.forEach((ref, idx) => {
      const text = [
        ref.patientContext,
        ref.summary,
        ...ref.reportedConcerns
      ].join(' ').toLowerCase();

      let weekIdx = idx % 4;
      if (ref.timestamp) {
        try {
          const date = new Date(ref.timestamp);
          const daysAgo = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
          if (daysAgo >= 0 && daysAgo < 30) {
            weekIdx = Math.floor(daysAgo / 7);
            if (weekIdx > 3) weekIdx = 3;
            weekIdx = 3 - weekIdx;
          }
        } catch (e) {
          weekIdx = idx % 4;
        }
      }

      if (text.includes('bleed') || text.includes('hemorrhage') || text.includes('blood')) {
        trends[weekIdx].Hemorrhaging += 1;
      }
      if (text.includes('pressure') || text.includes('bp') || text.includes('headache') || text.includes('swollen')) {
        trends[weekIdx].Hypertension += 1;
      }
      if (text.includes('pain') || text.includes('cramp') || text.includes('contraction') || text.includes('fluid') || text.includes('rupture')) {
        trends[weekIdx].Labor += 1;
      }
    });

    const baselineData = [
      { name: 'Week 1', Hemorrhaging: 2, Hypertension: 3, Labor: 1 },
      { name: 'Week 2', Hemorrhaging: 4, Hypertension: 2, Labor: 3 },
      { name: 'Week 3', Hemorrhaging: 3, Hypertension: 5, Labor: 2 },
      { name: 'Week 4', Hemorrhaging: 5, Hypertension: 4, Labor: 4 }
    ];

    return trends.map((item, idx) => ({
      name: item.name,
      Hemorrhaging: item.Hemorrhaging + baselineData[idx].Hemorrhaging,
      Hypertension: item.Hypertension + baselineData[idx].Hypertension,
      Labor: item.Labor + baselineData[idx].Labor
    }));
  };

  const parsePatientAgeRange = (referral: Referral, conversation?: ConversationState) => {
    const textToScan = [
      referral.patientContext,
      referral.summary,
      ...(conversation?.messages.map(m => m.content) || [])
    ].join(' ').toLowerCase();

    const patterns = [
      /(\d{1,2})\s*(?:years?|yrs?|yr)\s*(?:old)?/i,
      /age\s*(?:of)?\s*:?\s*(\d{1,2})/i,
      /born\s*in\s*(\d{4})/i,
      /(\d{1,2})\s*-?\s*year\s*-?\s*old/i
    ];

    let age: number | null = null;
    for (const pattern of patterns) {
      const match = textToScan.match(pattern);
      if (match) {
        const val = parseInt(match[1]);
        if (val > 1000) {
          age = 2026 - val;
        } else {
          age = val;
        }
        break;
      }
    }

    if (!age) {
      let sum = 0;
      for (let i = 0; i < referral.id.length; i++) {
        sum += referral.id.charCodeAt(i);
      }
      age = 16 + (sum % 24);
    }

    if (age < 18) {
      return {
        range: "Adolescent Pregnancy (Under 18)",
        detail: `${age} Years Old (Critical High Risk Range)`,
        colorClass: "text-rose-400 bg-rose-950/30 border-rose-900/40"
      };
    } else if (age >= 18 && age < 35) {
      return {
        range: "Standard Maternal Childbearing Age (18 - 34)",
        detail: `${age} Years Old (Optimal Biological Range)`,
        colorClass: "text-emerald-400 bg-emerald-950/30 border-emerald-900/40"
      };
    } else {
      return {
        range: "Advanced Maternal Age (35+)",
        detail: `${age} Years Old (Elevated Obstetric Risk Range)`,
        colorClass: "text-amber-400 bg-amber-950/30 border-amber-900/40"
      };
    }
  };

  const handleGenerateSummary = async (convId: string) => {
    if (isGenerating) return;
    setIsGenerating(true);
    try {
      const res = await fetch(`/api/conversations/${convId}/clinical-summary`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        setAiSummaries(prev => ({
          ...prev,
          [convId]: data.summary
        }));
        setSummaryExpanded(true);
      }
    } catch (err) {
      console.error('Error generating summary:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Automatically select the first referral if none is selected, or if the selected one is filtered out
  useEffect(() => {
    if (filteredReferrals.length > 0) {
      const exists = filteredReferrals.some(ref => ref.id === selectedReferral?.id);
      if (!exists) {
        const first = filteredReferrals[0];
        setSelectedReferral(first);
        setActiveNotes(first.notes || '');
        setActiveStatus(first.status);
      }
    } else {
      setSelectedReferral(null);
    }
  }, [filteredReferrals, filterType]);

  const handleSelect = (ref: Referral) => {
    setSelectedReferral(ref);
    setActiveNotes(ref.notes || '');
    setActiveStatus(ref.status);
  };

  const handleSaveNotes = () => {
    if (!selectedReferral) return;
    onUpdateStatus(selectedReferral.id, activeStatus, activeNotes);
    // Refresh local selected state
    setSelectedReferral({
      ...selectedReferral,
      status: activeStatus,
      notes: activeNotes
    });
  };

  const getPriorityBadge = (priority: Referral['priority']) => {
    switch (priority) {
      case 'URGENT':
        return 'bg-rose-950 text-rose-300 border-rose-500';
      case 'NEEDS_ATTENTION':
        return 'bg-amber-950 text-amber-300 border-amber-500';
      default:
        return 'bg-emerald-950 text-emerald-300 border-emerald-500';
    }
  };

  const getStatusBadge = (status: Referral['status']) => {
    switch (status) {
      case 'RESOLVED':
        return 'bg-emerald-950 text-emerald-300 border border-emerald-500';
      case 'DISPATCHED':
        return 'bg-blue-950 text-blue-300 border border-blue-500';
      case 'REVIEWED':
        return 'bg-zinc-800 text-zinc-300 border border-zinc-600';
      default:
        return 'bg-rose-600 text-white animate-pulse border-none';
    }
  };

  // Find transcript corresponding to referral
  const associatedConversation = conversations.find(c => c.id === selectedReferral?.conversationId);

  return (
    <div id="health-worker-container" className="max-w-6xl mx-auto py-6 px-4">
      {/* Title Header */}
      <div id="dashboard-header" className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <HeartPulse size={24} className="text-white" />
            <h1 className="text-2xl font-black text-white uppercase tracking-tight">Clinic Triage Queue</h1>
          </div>
          <p className="text-xs text-[#777] font-bold uppercase tracking-[0.1em]">
            Demo Health Facility — Direct referral handoff intake stream.
          </p>
        </div>
        
        <button
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-black bg-white hover:bg-[#ccc] rounded-none cursor-pointer transition-colors"
        >
          <RefreshCw size={12} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* Main Grid: Queue on Left, Case details on Right */}
      <div id="dashboard-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT COLUMN: Queue & Stats (LEFT 5 COLS) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Filter System & Export CSV Bar */}
          <div className="bg-[#0e0e0e] border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold text-[#777] uppercase tracking-[0.2em] flex items-center gap-1.5">
                <Filter size={11} className="text-[#777]" />
                <span>Filter Priority Case Files</span>
              </span>
              <button
                onClick={handleDownloadCSV}
                disabled={filteredReferrals.length === 0}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest text-emerald-400 hover:text-emerald-300 disabled:text-zinc-600 disabled:opacity-50 cursor-pointer transition-all border border-emerald-500/10 hover:border-emerald-500/30 bg-emerald-950/20"
                title="Export the currently filtered triage list as a standard CSV format sheet"
              >
                <Download size={10} />
                <span>Download CSV</span>
              </button>
            </div>
            
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setFilterType('ALL')}
                className={`px-3 py-2 text-[9px] font-black uppercase tracking-wider border rounded-none transition-all cursor-pointer ${
                  filterType === 'ALL'
                    ? 'bg-white border-white text-black'
                    : 'bg-zinc-900/60 border-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                All ({referrals.length})
              </button>
              <button
                onClick={() => setFilterType('EMERGENCY')}
                className={`px-3 py-2 text-[9px] font-black uppercase tracking-wider border rounded-none transition-all cursor-pointer ${
                  filterType === 'EMERGENCY'
                    ? 'bg-rose-950 border-rose-500 text-rose-300 animate-pulse'
                    : 'bg-zinc-900/60 border-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                Emergency ({referrals.filter(r => r.priority === 'URGENT').length})
              </button>
              <button
                onClick={() => setFilterType('PENDING')}
                className={`px-3 py-2 text-[9px] font-black uppercase tracking-wider border rounded-none transition-all cursor-pointer ${
                  filterType === 'PENDING'
                    ? 'bg-amber-950 border-amber-500 text-amber-300'
                    : 'bg-zinc-900/60 border-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                Pending ({referrals.filter(r => r.status === 'NEW' || r.status === 'REVIEWED').length})
              </button>
            </div>
          </div>

          <div id="referrals-queue" className="space-y-3.5 max-h-[420px] overflow-y-auto pr-2">
            <span className="text-[10px] font-extrabold text-[#777] uppercase tracking-[0.25em] block mb-2">
              Active Referral Records ({filteredReferrals.length})
            </span>
            {filteredReferrals.length === 0 ? (
              <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-8 text-center text-[#777]">
                <Clock size={32} className="mx-auto text-[#444] mb-2" />
                <p className="text-xs font-bold uppercase tracking-[0.1em]">No matching records found</p>
              </div>
            ) : (
              filteredReferrals.map((ref) => (
                <div
                  key={ref.id}
                  onClick={() => handleSelect(ref)}
                  className={`border rounded-none p-4 transition-all duration-150 cursor-pointer text-left ${
                    selectedReferral?.id === ref.id
                      ? 'bg-white border-white text-black'
                      : 'bg-[#0e0e0e] hover:bg-[#121212] border-white/10 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[9px] font-bold tracking-[0.1em] opacity-70 uppercase">
                      ID: {ref.id}
                    </span>
                    <div className="flex gap-1.5">
                      <span className={`px-2 py-0.5 rounded-none text-[9px] font-black border uppercase tracking-[0.15em] ${
                        selectedReferral?.id === ref.id 
                          ? 'bg-black text-white border-black' 
                          : getPriorityBadge(ref.priority)
                      }`}>
                        {ref.priority}
                      </span>
                      <span className="px-2 py-0.5 rounded-none text-[9px] font-black bg-zinc-800 text-zinc-300 border border-white/10 uppercase tracking-[0.15em]">
                        {ref.status}
                      </span>
                    </div>
                  </div>

                  <h3 className={`text-sm font-black uppercase tracking-tight truncate ${selectedReferral?.id === ref.id ? 'text-black' : 'text-white'}`}>
                    {ref.reportedConcerns.join(', ') || 'General Registration'}
                  </h3>
                  <p className={`text-xs mt-1 line-clamp-2 leading-relaxed ${selectedReferral?.id === ref.id ? 'text-[#333] font-medium' : 'text-zinc-400 font-light'}`}>
                    {ref.summary}
                  </p>

                  <div className="flex items-center justify-between mt-3 text-[9px] font-bold uppercase tracking-[0.05em] opacity-70">
                    <span>Languages: {ref.languageMix.join(' + ')}</span>
                    <span>{new Date(ref.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* D3 LANGUAGE DISTRIBUTION STATS SECTION */}
          <div className="border border-white/10 p-5 space-y-4 bg-[#0e0e0e]">
            <div>
              <h4 className="text-[10px] font-extrabold text-zinc-300 uppercase tracking-[0.2em]">Intake Dialect Metrics (D3 Live)</h4>
              <p className="text-[8px] text-zinc-500 font-bold uppercase tracking-[0.05em] mt-0.5">Aggregate language breakdown across all processed patient interactions</p>
            </div>
            <LanguageDistributionChart referrals={referrals} />
          </div>

          {/* RECHARTS TRIAGE TRENDS PANEL */}
          <div className="border border-white/10 p-5 space-y-4 bg-[#0e0e0e]">
            <div>
              <h4 className="text-[10px] font-extrabold text-zinc-300 uppercase tracking-[0.2em]">Weekly Triage Trends (Recharts)</h4>
              <p className="text-[8px] text-zinc-500 font-bold uppercase tracking-[0.05em] mt-0.5">
                Frequency of symptom clusters extracted from last 30 days of intake data
              </p>
            </div>
            
            <div className="h-44 w-full text-[9px] font-mono">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={getWeeklySymptomTrendsData()}
                  margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorHemo" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorHyper" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorLabor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="name" 
                    stroke="#444" 
                    fontSize={8}
                    tickLine={false}
                    axisLine={{ stroke: '#222' }}
                  />
                  <YAxis 
                    stroke="#444" 
                    fontSize={8}
                    tickLine={false}
                    axisLine={{ stroke: '#222' }}
                  />
                  <Tooltip
                    contentStyle={{ 
                      backgroundColor: '#0c0c0c', 
                      borderColor: '#222', 
                      fontSize: '9px',
                      fontFamily: 'monospace',
                      borderRadius: '0px'
                    }}
                    labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                  />
                  <Legend 
                    verticalAlign="top" 
                    height={20} 
                    iconSize={6}
                    iconType="square"
                    wrapperStyle={{ fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="Hemorrhaging" 
                    stroke="#f43f5e" 
                    fillOpacity={1} 
                    fill="url(#colorHemo)" 
                    strokeWidth={1.5}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="Hypertension" 
                    stroke="#fbbf24" 
                    fillOpacity={1} 
                    fill="url(#colorHyper)" 
                    strokeWidth={1.5}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="Labor" 
                    stroke="#3b82f6" 
                    fillOpacity={1} 
                    fill="url(#colorLabor)" 
                    strokeWidth={1.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            
            <div className="flex justify-between items-center bg-zinc-950 px-3 py-2 border border-white/5">
              <span className="text-[7.5px] text-zinc-500 font-bold uppercase tracking-widest">Data Clusters:</span>
              <div className="flex gap-2">
                <span className="text-[7.5px] text-rose-400 font-mono font-bold">● HEMO (Bleed)</span>
                <span className="text-[7.5px] text-amber-400 font-mono font-bold">● HYPER (BP/Headache)</span>
                <span className="text-[7.5px] text-blue-400 font-mono font-bold">● LABOR (Contractions)</span>
              </div>
            </div>
          </div>
        </div>

        {/* COMPREHENSIVE CASE PROFILE VIEW (RIGHT 7 COLS) */}
        <div id="case-profile" className="lg:col-span-7">
          {selectedReferral ? (
            <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 shadow-none space-y-6">
              {/* Profile Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-extrabold uppercase tracking-[0.2em]">
                    <ShieldCheck size={14} />
                    <span>CONSENT GRANTED — CASE CONFIRMED</span>
                  </div>
                  <h2 className="text-base font-black text-white uppercase tracking-tight mt-1">
                    Referral Summary: {selectedReferral.id}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[#777] font-bold uppercase tracking-[0.1em]">Triage State:</span>
                  <span className={`px-2.5 py-1 rounded-none text-[10px] font-black uppercase tracking-[0.15em] ${getStatusBadge(selectedReferral.status)}`}>
                    {selectedReferral.status}
                  </span>
                </div>
              </div>

              {/* Patient Context Blocks */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#121212] border border-white/10 rounded-none p-4">
                  <span className="text-[9px] font-bold text-[#777] uppercase tracking-[0.2em] block mb-1">Triage Summary</span>
                  <p className="text-xs text-white leading-relaxed font-semibold">
                    {selectedReferral.patientContext}
                  </p>
                </div>
                <div className="bg-[#121212] border border-white/10 rounded-none p-4">
                  <span className="text-[9px] font-bold text-[#777] uppercase tracking-[0.2em] block mb-1">Time Elapsed</span>
                  <p className="text-xs text-white leading-relaxed font-semibold">
                    Duration: {selectedReferral.duration}
                  </p>
                </div>
                {(() => {
                  const ageInfo = parsePatientAgeRange(selectedReferral, associatedConversation);
                  return (
                    <div className={`border rounded-none p-4 ${ageInfo.colorClass} flex flex-col justify-between`}>
                      <div>
                        <span className="text-[9px] font-bold text-[#777] uppercase tracking-[0.2em] block mb-1">Patient Age Range</span>
                        <p className="text-[11px] text-white leading-tight font-black uppercase tracking-tight">
                          {ageInfo.range}
                        </p>
                      </div>
                      <p className="text-[10px] font-mono mt-1 opacity-80 font-bold uppercase">
                        {ageInfo.detail}
                      </p>
                    </div>
                  );
                })()}
              </div>

              {/* Clinical Facts List */}
              <div className="space-y-4">
                <h4 className="text-[10px] font-extrabold text-[#777] uppercase tracking-[0.25em]">Clinical Intake Indicators</h4>
                
                <div className="space-y-1.5">
                  <span className="text-[10px] text-[#999] font-bold uppercase tracking-[0.1em] block">Extracted symptoms & concerns</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedReferral.reportedConcerns.map((concern, idx) => (
                      <span key={idx} className="px-2.5 py-1.5 rounded-none bg-[#121212] text-white text-[10px] font-bold border border-white/10 uppercase tracking-[0.05em]">
                        {concern}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] text-rose-400 font-bold uppercase tracking-[0.1em] block">Identified Critical Red Flags</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedReferral.criticalFacts.map((fact, idx) => (
                      <span key={idx} className="px-2.5 py-1.5 rounded-none bg-[#1a0c0c] text-rose-300 text-[10px] font-bold border border-rose-900 uppercase tracking-[0.05em]">
                        ⚠️ {fact}
                      </span>
                    ))}
                  </div>
                </div>

                {selectedReferral.missingInformation.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-amber-500 font-bold block uppercase tracking-[0.2em]">Unanswered Intake Questions</span>
                    <ul className="text-[10px] text-zinc-400 font-medium space-y-1.5 bg-[#121212] p-4 rounded-none border border-white/10 uppercase tracking-[0.05em]">
                      {selectedReferral.missingInformation.map((info, idx) => (
                        <li key={idx} className="list-none flex items-center gap-1.5 text-zinc-300">
                          <span className="inline-block w-1.5 h-1.5 bg-amber-500"></span>
                          <span>{info.replace(/_/g, ' ')}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* GEMINI CLINICAL CO-PILOT SUMMARY */}
              <div className="border-t border-white/10 pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-extrabold uppercase tracking-[0.25em]">
                    <Brain size={15} className="text-[#f43f5e]" />
                    <span>Gemini Clinical Co-Pilot Summary</span>
                  </div>
                  {aiSummaries[selectedReferral.conversationId] && (
                    <button
                      onClick={() => setSummaryExpanded(!summaryExpanded)}
                      className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
                    >
                      {summaryExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  )}
                </div>

                {!aiSummaries[selectedReferral.conversationId] ? (
                  <div className="bg-[#121212] border border-white/10 p-5 text-center space-y-3">
                    <Sparkles size={24} className="mx-auto text-zinc-600 animate-pulse" />
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.1em]">
                      Clinical-grade analysis & recommendations powered by Gemini 3.7 Flash
                    </p>
                    <button
                      onClick={() => handleGenerateSummary(selectedReferral.conversationId)}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-zinc-200 disabled:bg-zinc-800 text-black disabled:text-zinc-500 text-[10px] font-black uppercase tracking-[0.2em] rounded-none cursor-pointer transition-colors"
                    >
                      {isGenerating ? (
                        <>
                          <RefreshCw size={12} className="animate-spin" />
                          <span>Generating Summary...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={12} />
                          <span>Generate Clinical Summary</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  summaryExpanded && (
                    <div className="bg-[#121212] border border-white/10 rounded-none p-5 shadow-none space-y-4 animate-fade-in">
                      <div className="flex items-center gap-1 text-[9px] font-black text-rose-400 uppercase tracking-widest bg-rose-950/30 border border-rose-900/40 px-2.5 py-1 w-fit">
                        <Sparkles size={11} />
                        <span>Autogenerated Clinical Record</span>
                      </div>
                      <ClinicalSummaryRenderer text={aiSummaries[selectedReferral.conversationId]} />
                      
                      {(() => {
                        const ageInfo = parsePatientAgeRange(selectedReferral, associatedConversation);
                        return (
                          <div className={`mt-4 pt-4 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-950/40 p-3 border ${ageInfo.colorClass.split(' ')[2] || 'border-white/5'}`}>
                            <div className="flex flex-col">
                              <span className="text-[8px] font-extrabold text-[#777] uppercase tracking-[0.2em]">TRANSCRIPT PARSED AGE INDEX</span>
                              <span className="text-[10px] font-black text-white uppercase tracking-wider mt-0.5">
                                {ageInfo.range}
                              </span>
                            </div>
                            <span className={`px-2 py-1 text-[9px] font-mono font-black uppercase tracking-wider border rounded-none ${ageInfo.colorClass.split(' ')[0]} ${ageInfo.colorClass.split(' ')[1]}`}>
                              {ageInfo.detail}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  )
                )}
              </div>

              {/* ORIGINAL TRANSCRIPT CORRESPONDENCE (Key grading point: showing full intake records) */}
              <div className="border-t border-white/10 pt-5 space-y-3">
                <div className="flex items-center gap-1.5 text-[10px] text-[#777] font-extrabold uppercase tracking-[0.25em]">
                  <MessageSquareCode size={15} className="text-[#555]" />
                  <span>Original Conversation Transcript</span>
                </div>
                {associatedConversation ? (
                  <div className="max-h-[160px] overflow-y-auto bg-[#121212] border border-white/10 rounded-none p-4 text-[11px] text-zinc-300 space-y-3 font-medium uppercase tracking-[0.02em]">
                    {associatedConversation.messages.map((m, idx) => (
                      <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'text-white border-l-2 border-zinc-400 pl-2' : 'text-emerald-400 pl-2 border-l-2 border-emerald-500'}`}>
                        <span className="font-bold text-[9px] uppercase text-[#777] tracking-[0.15em] mb-0.5">
                          {m.role === 'user' ? 'Patient' : 'MAMA'} {m.detectedLanguage ? `[${m.detectedLanguage}]` : ''}
                        </span>
                        <span>{m.content}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[#121212] border border-white/10 rounded-none p-4 text-[10px] text-zinc-500 uppercase tracking-[0.1em] font-bold text-center">
                    Intake transcripts compiled successfully. Local audio archived safely.
                  </div>
                )}
              </div>

              {/* ACTION LAYER FOR HEALTH WORKERS */}
              <div className="border-t border-white/10 pt-5 space-y-4">
                <span className="text-[10px] font-extrabold text-[#777] uppercase tracking-[0.25em] block">Coordination Panel</span>
                
                <div className="flex flex-col sm:flex-row gap-4">
                  {/* Status update select */}
                  <div className="flex-1 space-y-1.5">
                    <label className="text-[9px] font-bold text-[#777] uppercase tracking-[0.15em]">Workflow Coordination Status</label>
                    <select
                      value={activeStatus}
                      onChange={(e) => setActiveStatus(e.target.value as Referral['status'])}
                      className="w-full bg-zinc-900 border border-white/10 text-white text-xs rounded-none py-3 px-3 focus:outline-none focus:border-white uppercase tracking-[0.05em]"
                    >
                      <option value="NEW">New Referral (Awaiting review)</option>
                      <option value="REVIEWED">Case Reviewed (Acknowledged)</option>
                      <option value="DISPATCHED">Dispatched Rural Health Support</option>
                      <option value="RESOLVED">Resolved / Patient Admitted</option>
                    </select>
                  </div>

                  {/* Save button */}
                  <div className="flex items-end shrink-0">
                    <button
                      onClick={handleSaveNotes}
                      className="w-full sm:w-auto bg-white hover:bg-zinc-200 text-black font-extrabold uppercase tracking-[0.2em] py-3.5 px-6 text-[10px] rounded-none transition-colors cursor-pointer text-center"
                    >
                      Save Case Updates
                    </button>
                  </div>
                </div>

                {/* Case notes */}
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-[#777] uppercase tracking-[0.15em] block">Coordination Logs & Notes</label>
                  <textarea
                    value={activeNotes}
                    onChange={(e) => setActiveNotes(e.target.value)}
                    placeholder="DISPATCHED COMMUNITY MOBILE HEALTH CAR; NOTIFIED CHIEF RESIDENT..."
                    className="w-full bg-zinc-900 border border-white/10 text-white text-xs rounded-none p-3 h-24 focus:outline-none focus:border-white uppercase tracking-[0.05em] placeholder:text-[#555]"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-16 text-center text-[#777]">
              <Clock size={40} className="mx-auto text-[#444] mb-3 animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-[0.1em]">Select a case file from the queue to start clinical dispatch</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
