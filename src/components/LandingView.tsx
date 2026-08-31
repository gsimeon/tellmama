/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PhoneCall, Sparkles, Mic, Activity, ShieldCheck, HeartPulse, MessageSquare, Flame } from 'lucide-react';

interface LandingViewProps {
  onStartConversation: () => void;
  onNavigateToTab: (tab: string) => void;
  patientName: string;
  setPatientName: (name: string) => void;
}

export default function LandingView({ onStartConversation, onNavigateToTab, patientName, setPatientName }: LandingViewProps) {
  const [selectedLang, setSelectedLang] = React.useState<string>(() => {
    return localStorage.getItem('mama_asr_lang') || 'MULTILINGUAL';
  });

  return (
    <div id="landing-view-container" className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8 text-left select-none">
      
      {/* Image-Synchronized Hero Header */}
      <div id="landing-hero-section" className="mb-10 relative">
        {/* Soft Beige Pill Badge with Coral Dot */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5ECE3] dark:bg-zinc-800 border border-transparent shadow-sm mb-6 select-none">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E0533C]" />
          <span className="text-[10px] font-extrabold text-[#905641] dark:text-[#E4B5A5] uppercase tracking-[0.15em]">
            Maternal access, monitoring & action
          </span>
        </div>
        
        {/* Elegant Display Title Matching Image */}
        <h1 id="landing-main-title" className="text-4xl sm:text-7xl lg:text-[76px] font-black tracking-tight text-[#1C2E3A] dark:text-white leading-[1.05] mb-4">
          Tell MAMA <br />
          <span className="text-[#D97A5B]">what's happening.</span>
        </h1>

        {/* Cohesive Subtitle / Tagline */}
        <p id="landing-tagline" className="max-w-2xl text-base sm:text-lg text-[#5C6F81] dark:text-zinc-300 font-medium leading-relaxed mb-10">
          A calm, voice-first bridge for pregnancy and postpartum care. Speak naturally in English and code-switch across 12 African languages.
        </p>

        {/* Double Pill Buttons Container */}
        <div className="flex flex-wrap items-center gap-4 mb-16">
          <button
            id="start-intake-voice-btn"
            onClick={onStartConversation}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-[#F5B01E] text-black font-black tracking-wide text-xs sm:text-sm rounded-full shadow-md hover:shadow-lg hover:bg-[#E0A015] active:scale-[0.98] transition-all cursor-pointer"
          >
            <Mic size={18} className="stroke-[3]" />
            <span>Start with your voice</span>
          </button>
          <button
            id="start-intake-type-btn"
            onClick={onStartConversation}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 hover:border-slate-300 text-[#1C2E3A] dark:text-white font-black tracking-wide text-xs sm:text-sm rounded-full shadow-sm hover:shadow active:scale-[0.98] hover:bg-slate-50 dark:hover:bg-zinc-850 transition-all cursor-pointer"
          >
            <MessageSquare size={18} className="text-[#5C6F81] stroke-[2.5]" />
            <span>Type instead</span>
          </button>
        </div>
      </div>

      {/* Settings Panel & Intake Config Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-12">
        {/* Patient Identification Card */}
        <div className="lg:col-span-5 bg-white dark:bg-[#141414] border border-[#E5DEC9] dark:border-white/10 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-[#F5B01E] rounded-full animate-pulse"></span>
              <span className="text-[9px] font-black tracking-widest text-[#905641] dark:text-amber-400 uppercase">Intake Personalization</span>
            </div>
            <h3 className="text-base font-extrabold text-[#1C2E3A] dark:text-white">Patient Information</h3>
            <p className="text-xs text-[#5C6F81] dark:text-zinc-400 leading-normal">
              Provide your name to customize voice prompts, referrals, and diagnostic alerts dynamically.
            </p>
            <div className="space-y-2 pt-2">
              <label className="block text-[9px] font-black text-[#5C6F81] dark:text-zinc-500 uppercase tracking-widest">
                Preferred Name
              </label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => {
                  setPatientName(e.target.value);
                  localStorage.setItem('mama_patient_name', e.target.value);
                }}
                placeholder="e.g. AMINA BELLO or CHIOMA NWACHUKWU"
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-white/10 text-[#1C2E3A] dark:text-white text-xs px-4 py-3 rounded-xl focus:outline-none focus:border-[#F5B01E] uppercase tracking-wider font-extrabold placeholder:text-slate-300"
              />
            </div>
          </div>
        </div>

        {/* Language & Dialect Target Card */}
        <div className="lg:col-span-7 bg-white dark:bg-[#141414] border border-[#E5DEC9] dark:border-white/10 p-6 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#10B981] rounded-full"></span>
            <span className="text-[9px] font-black tracking-widest text-[#10B981] uppercase">Cognitive Speech Switcher</span>
          </div>
          <h3 className="text-base font-extrabold text-[#1C2E3A] dark:text-white">Sahara Optimization Mode</h3>
          <p className="text-xs text-[#5C6F81] dark:text-zinc-400 leading-normal">
            Select a primary dialect target or keep Auto-Detect active for mixed expressions.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              { id: 'MULTILINGUAL', label: '🇳🇬 Auto-Detect Mix' },
              { id: 'ENGLISH', label: '🇬🇧 English Only' },
              { id: 'PIDGIN', label: '🇳🇬 Nigerian Pidgin' },
              { id: 'YORUBA', label: '🇳🇬 Yoruba Mix' },
              { id: 'IGBO', label: '🇳🇬 Igbo Mix' },
            ].map((lang) => {
              const isSelected = selectedLang === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => {
                    localStorage.setItem('mama_asr_lang', lang.id);
                    setSelectedLang(lang.id);
                    window.dispatchEvent(new Event('storage'));
                  }}
                  className={`px-3.5 py-2 text-[10px] font-black uppercase tracking-wider border rounded-xl transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1C2E3A] text-white border-[#1C2E3A] dark:bg-white dark:text-black dark:border-white'
                      : 'bg-slate-50 text-[#5C6F81] border-slate-200 dark:bg-zinc-950 dark:text-zinc-400 dark:border-white/5 hover:border-[#1C2E3A]/30 dark:hover:border-white/20'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
          <div className="bg-[#FAF7F2] dark:bg-zinc-950/40 p-2.5 rounded-lg border border-[#FAF7F2] dark:border-white/5 text-[9px] text-[#5C6F81] dark:text-zinc-500 font-bold uppercase tracking-wide">
            Mode Status: <span className="text-[#1C2E3A] dark:text-white font-extrabold">{selectedLang === 'ENGLISH' ? 'English Only Engine Active' : selectedLang === 'PIDGIN' ? 'Nigerian Pidgin Optimizer Engaged' : selectedLang === 'YORUBA' ? 'Yoruba Dialect-Filter Loaded' : selectedLang === 'IGBO' ? 'Igbo Dialect-Filter Loaded' : 'Dynamic West African Code-Switch Transcriber Active'}</span>
          </div>
        </div>
      </div>

      {/* Pillars and Capabilities Grid - Elegant rounded cards */}
      <div id="pillars-grid" className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div id="pillar-ears" className="bg-white dark:bg-[#141414] border border-[#E5DEC9] dark:border-white/10 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-[#F5B01E]/40 transition-all duration-300">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-[#F5B01E] flex items-center justify-center">
              <Mic size={20} className="stroke-[2.5]" />
            </div>
            <span className="text-[9px] font-black tracking-widest text-[#5C6F81] uppercase block">Layer 01 • Sahara Hears</span>
            <h4 className="text-sm font-extrabold uppercase text-[#1C2E3A] dark:text-white tracking-tight">Phenomenal Acoustics</h4>
            <p className="text-xs text-[#5C6F81] dark:text-zinc-400 leading-relaxed">
              Transcribes rapid blends of local dialects under noisy public health center conditions.
            </p>
          </div>
        </div>

        <div id="pillar-reasons" className="bg-white dark:bg-[#141414] border border-[#E5DEC9] dark:border-white/10 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-[#10B981]/40 transition-all duration-300">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <Activity size={20} />
            </div>
            <span className="text-[9px] font-black tracking-widest text-[#5C6F81] uppercase block">Layer 02 • Gemini Reasons</span>
            <h4 className="text-sm font-extrabold uppercase text-[#1C2E3A] dark:text-white tracking-tight">Symptom Extraction</h4>
            <p className="text-xs text-[#5C6F81] dark:text-zinc-400 leading-relaxed">
              Extracts high-risk symptoms, pain indices, and gestational markers for clinicians.
            </p>
          </div>
        </div>

        <div id="pillar-acts" className="bg-white dark:bg-[#141414] border border-[#E5DEC9] dark:border-white/10 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-rose-500/40 transition-all duration-300">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <Flame size={20} />
            </div>
            <span className="text-[9px] font-black tracking-widest text-[#5C6F81] uppercase block">Layer 03 • MAMA Acts</span>
            <h4 className="text-sm font-extrabold uppercase text-[#1C2E3A] dark:text-white tracking-tight">Intelligent Alerts</h4>
            <p className="text-xs text-[#5C6F81] dark:text-zinc-400 leading-relaxed">
              Assigns emergency tiers and initiates immediate clinical triage queues across regions.
            </p>
          </div>
        </div>
      </div>

      {/* Target Languages */}
      <div id="supported-languages-box" className="border-t border-[#E5DEC9] dark:border-white/10 pt-8 mb-10">
        <span className="text-[9px] tracking-[0.3em] uppercase text-[#5C6F81] font-bold block mb-4">Recognized West African Idioms</span>
        <div className="flex flex-wrap gap-2">
          {['English', 'Nigerian Pidgin', 'Yoruba Mix', 'Igbo Mix', 'Hausa Expressions', 'West African Slang'].map((idiom) => (
            <span key={idiom} className="px-3.5 py-2 rounded-xl text-[10px] font-extrabold tracking-wider uppercase bg-white dark:bg-[#141414] text-[#1C2E3A] dark:text-zinc-400 border border-[#E5DEC9] dark:border-white/5 shadow-sm">
              {idiom}
            </span>
          ))}
        </div>
      </div>

      {/* Bottom Shortcuts */}
      <div id="landing-shortcuts" className="flex flex-wrap items-center gap-6 text-[10px] font-bold uppercase tracking-[0.15em] text-[#5C6F81] border-t border-[#E5DEC9] dark:border-white/10 pt-6">
        <button onClick={() => onNavigateToTab('judge')} className="hover:text-[#1C2E3A] dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1.5">
          <ShieldCheck size={14} />
          <span>Pitch Walkthrough</span>
        </button>
        <span>/</span>
        <button onClick={() => onNavigateToTab('benchmark')} className="hover:text-[#1C2E3A] dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1.5">
          <Activity size={14} />
          <span>Speech Lab</span>
        </button>
        <span>/</span>
        <button onClick={() => onNavigateToTab('health-worker')} className="hover:text-[#1C2E3A] dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1.5">
          <HeartPulse size={14} />
          <span>Clinic Queue</span>
        </button>
      </div>
    </div>
  );
}
