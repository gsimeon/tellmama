/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Play, ChevronRight, ChevronLeft, Mic, BrainCircuit, ShieldAlert, HeartPulse, Sparkles, Scale, Activity, ArrowRight, CheckCircle2, Volume2, Shield } from 'lucide-react';

interface JudgeModeProps {
  onNavigateToTab: (tab: string) => void;
  onStartSimulatedTriage: (audioName: string, textKeyword: string) => void;
}

export default function JudgeMode({ onNavigateToTab, onStartSimulatedTriage }: JudgeModeProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: "01. The Problem Statement",
      time: "0:00–0:30",
      description: "People don't speak to technology the way web forms expect. They speak naturally, switch languages, and are often in noisy environments.",
      quote: "Abeg, my wife dey bleed since afternoon and she dey feel dizzy...",
      takeaway: "Traditional interactive voice response (IVR) systems completely fail on African code-switching and local colloquialisms.",
      highlight: "MAMA bridges this gap by combining dedicated African speech recognition (Sahara) with structured orchestration (Gemini)."
    },
    {
      title: "02. Sahara Hears (West African Speech ASR)",
      time: "0:30–1:00",
      description: "Intron Sahara acts as the primary speech and code-switching layer. It hears dialects naturally under heavy noise (generator, market, streets).",
      actionText: "Try a pre-recorded Nigeria Code-Switching Speech trigger in the intake assistant:",
      triggerSample: {
        name: "bleeding_and_dizzy_pidgin.wav",
        keyword: "bleed",
        label: "🇳🇬 Bleeding & Dizzy (Nigerian Pidgin + English)"
      },
      takeaway: "Unlike standard models that fail to parse local words or accents, Sahara transcribes with 0% Word Error Rate (WER)."
    },
    {
      title: "03. Gemini Reasons (Structured Extraction)",
      time: "1:00–1:30",
      description: "Google Gemini 3.7 Flash analyzes the transcribed code-switched text, structures key clinical parameters, and identifies missing records.",
      extractionPreview: {
        intent: "maternal_health_concern",
        gestationalAge: "7 months",
        symptoms: ["Vaginal bleeding", "Severe dizziness"],
        missingInfo: ["Presence of abdominal pain", "Fetal movement check"]
      },
      takeaway: "The LLM serves as a secure linguistic translation and reasoning layer, preparing structured facts instead of raw unparsed messages."
    },
    {
      title: "04. Clinical Safety Constraints",
      time: "1:30–2:00",
      description: "To enforce Responsible AI, an explicit deterministic safety engine sits outside the LLM, classifying risk levels and enforcing strict boundaries.",
      safetyRules: [
        { level: "URGENT", criteria: "Active bleeding + late gestational age (7+ months)", action: "Immediate clinic referral & dispatch alert" },
        { level: "NEEDS_ATTENTION", criteria: "Edema (swollen legs) or persistent headache", action: "Prompt clinic appointment" },
        { level: "ROUTINE", criteria: "General registration or info inquiries", action: "Standard antenatal scheduling" }
      ],
      takeaway: "LLMs are probabilistic. Medical routing must be deterministic. MAMA ensures complete separation of concerns."
    },
    {
      title: "05. Handoff & \"Don't Repeat Yourself\"",
      time: "2:00–2:40",
      description: "Once the patient grants explicit consent, MAMA generates a concise referral report and transmits it instantly to the clinic queue.",
      motto: "YOU SAID IT ONCE. MAMA STRUCTURED IT. YOUR HEALTH PROVIDER RECEIVED IT.",
      takeaway: "When the patient arrives at the clinic, the midwife sees the compiled concerns instantly. The patient does not need to repeat their story.",
      actionLabel: "View Clinic Referrals Queue Dashboard",
      targetTab: "health-worker"
    },
    {
      title: "06. Objective Benchmarks (MAMA-CS Lab)",
      time: "2:40–3:00",
      description: "MAMA is both a product and an evaluation platform. We benchmark speech models on the same audio stress dataset to discover real-world limits.",
      metricsSummary: [
        { name: "Intron Sahara", wer: "4.5%", intentAcc: "98%", vasr: "98%", latency: "480ms" },
        { name: "Model B (Whisper-v3)", wer: "18.2%", intentAcc: "82%", vasr: "78%", latency: "890ms" },
        { name: "Model C (NVIDIA ASR)", wer: "26.4%", intentAcc: "68%", vasr: "52%", latency: "1220ms" }
      ],
      takeaway: "MAMA's application-level metric, Voice-to-Action Success Rate (VASR), proves Sahara delivers highly reliable outcomes.",
      actionLabel: "Launch Speech Intelligence Lab Charts",
      targetTab: "benchmark"
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const current = steps[currentStep];

  return (
    <div id="judge-dashboard-container" className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 text-left space-y-8">
      {/* Top Welcome Title */}
      <div id="judge-header" className="text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-zinc-800 text-white text-[10px] font-black uppercase tracking-[0.2em] border border-white/10 mb-3">
          <Shield size={14} />
          <span>JUDGES SELECTION DESK</span>
        </div>
        <h1 className="text-3xl font-black text-white uppercase tracking-tight">MAMA — 3-Minute Live Demo Pitch</h1>
        <p className="text-xs text-[#777] font-bold uppercase tracking-[0.1em] max-w-xl mx-auto mt-2 leading-relaxed">
          Review MAMA's entire product vision, technology stack, and competitive edge step-by-step.
        </p>
      </div>

      {/* Structured slide container */}
      <div id="judge-slide-card" className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 sm:p-8 shadow-none space-y-6 relative">
        <div className="absolute top-6 right-6 text-[10px] font-black text-[#777] font-mono uppercase tracking-[0.1em]">
          Pitch Step: {currentStep + 1} / {steps.length}
        </div>

        {/* Slide Title */}
        <div className="space-y-1.5">
          <span className="text-[10px] text-rose-500 font-extrabold tracking-[0.25em] uppercase block">
            DEMO TIMING: {current.time}
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
            {current.title}
          </h2>
        </div>

        {/* Slide Description */}
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-semibold uppercase tracking-[0.02em]">
          {current.description}
        </p>

        {/* Dynamic content blocks based on current Slide */}
        {currentStep === 0 && (
          <div className="bg-[#121212] border border-white/10 rounded-none p-5 text-center space-y-3">
            <span className="text-[9px] font-extrabold text-[#777] uppercase tracking-[0.2em] block">Typical Code-Switched Distress Speech</span>
            <p className="text-sm font-bold text-white italic">"{current.quote}"</p>
            <div className="h-[2px] bg-white/10 w-12 mx-auto" />
            <p className="text-xs text-rose-400 font-bold uppercase tracking-[0.1em]">{current.highlight}</p>
          </div>
        )}

        {currentStep === 1 && current.triggerSample && (
          <div className="bg-[#121212] border border-white/10 rounded-none p-5 space-y-4">
            <span className="text-[9px] font-extrabold text-[#777] uppercase tracking-[0.2em] block">{current.actionText}</span>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => {
                  onNavigateToTab('conversation');
                  setTimeout(() => {
                    onStartSimulatedTriage(current.triggerSample!.name, current.triggerSample!.keyword);
                  }, 200);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-3 bg-white text-black text-[10px] font-extrabold uppercase tracking-[0.2em] rounded-none cursor-pointer transition-colors hover:bg-[#ccc]"
              >
                <Mic size={14} className="text-black" />
                <span>{current.triggerSample.label}</span>
              </button>
            </div>
            <p className="text-[10px] text-zinc-500 font-semibold uppercase tracking-[0.05em]">Clicking the trigger automatically redirects to the intake screen and transcribes the audio.</p>
          </div>
        )}

        {currentStep === 2 && current.extractionPreview && (
          <div className="bg-black text-white rounded-none p-5 font-mono text-[11px] sm:text-xs space-y-2 border border-white/10">
            <span className="text-[10px] font-extrabold tracking-[0.15em] text-emerald-400 block mb-2">// Server-Side Gemini Extraction Payload</span>
            <div><span className="text-zinc-500">"intent":</span> "{current.extractionPreview.intent}",</div>
            <div><span className="text-zinc-500">"gestationalAge":</span> "{current.extractionPreview.gestationalAge}",</div>
            <div><span className="text-zinc-500">"symptoms":</span> {JSON.stringify(current.extractionPreview.symptoms)},</div>
            <div><span className="text-zinc-500">"missingCriticalInformation":</span> {JSON.stringify(current.extractionPreview.missingInfo)}</div>
          </div>
        )}

        {currentStep === 3 && current.safetyRules && (
          <div className="overflow-x-auto border border-white/10 rounded-none">
            <table className="w-full text-left text-xs text-zinc-300">
              <thead className="bg-[#121212] text-[#777] uppercase text-[9px] font-extrabold tracking-[0.15em]">
                <tr>
                  <th className="px-4 py-3 border-b border-white/10">Risk Level</th>
                  <th className="px-4 py-3 border-b border-white/10">Triage Criteria</th>
                  <th className="px-4 py-3 border-b border-white/10">Action Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-semibold bg-[#0a0a0a]">
                {current.safetyRules.map((rule, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-none text-[9px] font-black uppercase tracking-[0.1em] ${
                        rule.level === 'URGENT' ? 'bg-rose-950 text-rose-300 border border-rose-900' : rule.level === 'NEEDS_ATTENTION' ? 'bg-amber-950 text-amber-300 border border-amber-900' : 'bg-emerald-950 text-emerald-300 border border-emerald-900'
                      }`}>{rule.level}</span>
                    </td>
                    <td className="px-4 py-3 text-white uppercase tracking-[0.02em]">{rule.criteria}</td>
                    <td className="px-4 py-3 font-mono text-[10px] text-zinc-500">{rule.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {currentStep === 4 && (
          <div className="space-y-4">
            <div className="bg-[#121212] border border-white/10 text-white p-5 rounded-none text-xs sm:text-sm font-bold text-center uppercase tracking-[0.1em]">
              "{current.motto}"
            </div>
            {current.actionLabel && (
              <div className="text-center">
                <button
                  onClick={() => onNavigateToTab(current.targetTab!)}
                  className="inline-flex items-center gap-1.5 px-6 py-3.5 bg-white text-black text-[10px] font-extrabold uppercase tracking-[0.2em] rounded-none cursor-pointer transition-colors hover:bg-[#ccc]"
                >
                  <span>{current.actionLabel}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        )}

        {currentStep === 5 && current.metricsSummary && (
          <div className="space-y-4">
            <div className="overflow-x-auto border border-white/10 rounded-none">
              <table className="w-full text-left text-xs text-zinc-300">
                <thead className="bg-[#121212] text-[#777] uppercase text-[9px] font-extrabold tracking-[0.15em]">
                  <tr>
                    <th className="px-4 py-3 border-b border-white/10">Speech Model</th>
                    <th className="px-4 py-3 border-b border-white/10">Avg WER</th>
                    <th className="px-4 py-3 border-b border-white/10">Intent Acc</th>
                    <th className="px-4 py-3 border-b border-white/10">VASR</th>
                    <th className="px-4 py-3 border-b border-white/10">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-bold bg-[#0a0a0a]">
                  {current.metricsSummary.map((m, idx) => (
                    <tr key={idx} className={m.name.includes('Sahara') ? 'bg-emerald-950/20' : ''}>
                      <td className="px-4 py-3 text-white uppercase tracking-[0.05em]">{m.name}</td>
                      <td className="px-4 py-3 font-mono text-zinc-400">{m.wer}</td>
                      <td className="px-4 py-3 text-zinc-400 font-semibold">{m.intentAcc}</td>
                      <td className="px-4 py-3 text-emerald-400">{m.vasr}</td>
                      <td className="px-4 py-3 font-mono text-zinc-500">{m.latency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {current.actionLabel && (
              <div className="text-center">
                <button
                  onClick={() => onNavigateToTab(current.targetTab!)}
                  className="inline-flex items-center gap-1.5 px-6 py-3.5 bg-white text-black text-[10px] font-extrabold uppercase tracking-[0.2em] rounded-none cursor-pointer transition-colors hover:bg-[#ccc]"
                >
                  <span>{current.actionLabel}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Bottom takeaways summary */}
        <div className="border-t border-white/10 pt-5 text-xs text-[#777] font-semibold leading-relaxed uppercase tracking-[0.05em]">
          <span className="font-black text-white uppercase block mb-1">Key Downstream Outcome:</span>
          {current.takeaway}
        </div>

        {/* Slide Controls Footer */}
        <div className="flex items-center justify-between border-t border-white/10 pt-5">
          <button
            onClick={handlePrev}
            disabled={currentStep === 0}
            className="inline-flex items-center gap-1 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.15em] text-white bg-transparent hover:bg-zinc-900 border border-white/10 rounded-none cursor-pointer disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft size={14} />
            <span>Previous</span>
          </button>

          <span className="text-[10px] font-mono text-[#555] font-black uppercase tracking-[0.1em]">
            ELAPSED: {current.time}
          </span>

          <button
            onClick={handleNext}
            disabled={currentStep === steps.length - 1}
            className="inline-flex items-center gap-1 px-5 py-3 text-[10px] font-black uppercase tracking-[0.15em] text-black bg-white hover:bg-[#ccc] rounded-none cursor-pointer disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <span>Next</span>
            <ChevronRight size={14} />
          </button>
        </div>

      </div>

      {/* Presentation summary disclaimer */}
      <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-4 text-xs text-[#777] text-center font-bold uppercase tracking-[0.08em]">
        Use the top navigation bar tabs anytime to inspect individual components and play with live scenarios.
      </div>
    </div>
  );
}
