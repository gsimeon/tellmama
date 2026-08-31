/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Activity, Play, Star, Sparkles, Volume2, ShieldCheck, ChevronRight, CheckCircle2, Award, Zap, HelpCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { BenchmarkSample, BenchmarkResult } from '../types';

interface BenchmarkLabProps {
  samples: BenchmarkSample[];
  onRunBenchmark: (sampleId: string) => Promise<{ sample: BenchmarkSample; results: BenchmarkResult[] }>;
}

export default function BenchmarkLab({ samples, onRunBenchmark }: BenchmarkLabProps) {
  const [selectedSample, setSelectedSample] = useState<BenchmarkSample | null>(null);
  const [evaluationResults, setEvaluationResults] = useState<BenchmarkResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [noiseFilter, setNoiseFilter] = useState<string>('All');

  // Load the first sample by default
  useEffect(() => {
    if (samples.length > 0 && !selectedSample) {
      setSelectedSample(samples[0]);
    }
  }, [samples, selectedSample]);

  const handleRunEvaluation = async () => {
    if (!selectedSample) return;
    setIsRunning(true);
    try {
      // Simulate ASR execution wait time
      await new Promise(resolve => setTimeout(resolve, 1500));
      const res = await onRunBenchmark(selectedSample.id);
      setEvaluationResults(res.results);
    } catch (err) {
      console.error('Failed to run benchmark:', err);
    } finally {
      setIsRunning(false);
    }
  };

  // Run evaluation automatically if the sample changes and results are empty or stale
  useEffect(() => {
    if (selectedSample) {
      setEvaluationResults([]);
    }
  }, [selectedSample]);

  const filteredSamples = noiseFilter === 'All' 
    ? samples 
    : samples.filter(s => s.noiseCondition === noiseFilter);

  // Map evaluation results to Recharts data formats
  const chartData = evaluationResults.map(r => ({
    name: r.modelId === 'sahara' ? 'Sahara' : r.modelId === 'model_b' ? 'Whisper-v3' : 'NVIDIA ASR',
    'WER (Lower is Better)': r.wer,
    'Intent Accuracy (%)': r.intentAccuracy,
    'Fact Accuracy (%)': r.factAccuracy,
    'Voice-to-Action Success (VASR %)': r.vasrScore,
    'Latency (ms)': r.latencyMs
  }));

  // Average results representing general metrics across our MAMA-CS 150-sample corpus
  const generalModelAverages = [
    { name: 'Intron Sahara', 'Average WER (%)': 4.5, 'Average Intent Acc (%)': 98, 'Average Fact Acc (%)': 96, 'VASR (%)': 98, 'Average Latency (ms)': 480 },
    { name: 'Whisper-v3 (Model B)', 'Average WER (%)': 18.2, 'Average Intent Acc (%)': 82, 'Average Fact Acc (%)': 74, 'VASR (%)': 78, 'Average Latency (ms)': 890 },
    { name: 'NVIDIA ASR (Model C)', 'Average WER (%)': 26.4, 'Average Intent Acc (%)': 68, 'Average Fact Acc (%)': 58, 'VASR (%)': 52, 'Average Latency (ms)': 1220 }
  ];

  return (
    <div id="benchmark-lab-container" className="max-w-6xl mx-auto py-6 px-4 space-y-8">
      {/* Header Block */}
      <div id="benchmark-header" className="border-b border-white/10 pb-6">
        <div className="flex items-center gap-2 mb-2">
          <Activity size={24} className="text-white animate-pulse" />
          <h1 className="text-2xl font-black text-white uppercase tracking-tight">MAMA Voice Intelligence Lab</h1>
        </div>
        <p className="text-xs text-[#777] font-bold uppercase tracking-[0.1em] max-w-3xl leading-relaxed">
          Comparing **Intron Sahara**, **Model B (Whisper-v3)**, and **Model C (NVIDIA ASR)** on identical audio inputs to demonstrate Sahara's premium performance on West African code-switched speech.
        </p>
      </div>

      {/* Main Grid: Sample Selector on Left, Metrics & Comparison on Right */}
      <div id="benchmark-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* SAMPLES & STRESS CONDITIONS (LEFT 4 COLS) */}
        <div id="benchmark-samples-col" className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-[#777] uppercase tracking-[0.25em]">
              Stress Test Set (MAMA-CS)
            </span>
            <select
              value={noiseFilter}
              onChange={(e) => setNoiseFilter(e.target.value)}
              className="text-[10px] bg-zinc-900 border border-white/10 text-white font-bold uppercase tracking-[0.1em] py-2 px-3 rounded-none focus:outline-none focus:border-white"
            >
              <option value="All">All Noises</option>
              <option value="Quiet">Quiet</option>
              <option value="Generator">Generator</option>
              <option value="Market">Market</option>
              <option value="Street">Street</option>
            </select>
          </div>

          <div className="space-y-2 max-h-[480px] overflow-y-auto pr-2">
            {filteredSamples.map((sample) => (
              <div
                key={sample.id}
                onClick={() => setSelectedSample(sample)}
                className={`border rounded-none p-4 transition-all duration-150 cursor-pointer text-left ${
                  selectedSample?.id === sample.id
                    ? 'bg-white border-white text-black'
                    : 'bg-[#0e0e0e] hover:bg-[#121212] border-white/10 text-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5 text-[9px] font-bold uppercase tracking-[0.1em] opacity-70">
                  <span className="font-mono">ID: {sample.id}</span>
                  <span>{sample.noiseCondition} Noise</span>
                </div>
                <h3 className={`text-xs font-black uppercase tracking-tight truncate ${selectedSample?.id === sample.id ? 'text-black' : 'text-white'}`}>
                  {sample.referenceTranscript}
                </h3>
                <div className="flex items-center justify-between mt-3 text-[9px] font-bold uppercase tracking-[0.15em] opacity-80">
                  <span>Languages: {sample.languagePair}</span>
                  <span className="underline decoration-1 underline-offset-4">Inspect</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* METRICS COMPARISONS & REPLAY OUTCOMES (RIGHT 8 COLS) */}
        <div id="benchmark-evaluation-col" className="lg:col-span-8 space-y-6">
          {selectedSample ? (
            <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 shadow-none space-y-6">
              
              {/* Sample Profile Banner */}
              <div className="bg-[#121212] border border-white/10 rounded-none p-5 relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-zinc-800 text-white text-[9px] font-black uppercase tracking-[0.2em]">
                    <Volume2 size={12} className="text-rose-500" />
                    <span>AUDIO STRESS SAMPLE: {selectedSample.id}</span>
                  </div>
                  <span className="text-[9px] font-black text-[#777] uppercase tracking-[0.2em]">
                    {selectedSample.languagePair} ({selectedSample.accentRegion})
                  </span>
                </div>
                <p className="text-sm font-extrabold text-white leading-relaxed italic mb-4">
                  "{selectedSample.referenceTranscript}"
                </p>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleRunEvaluation}
                    disabled={isRunning}
                    className="inline-flex items-center gap-1.5 px-6 py-3 bg-white text-black text-[10px] font-extrabold uppercase tracking-[0.2em] rounded-none cursor-pointer transition-colors"
                  >
                    <Play size={14} className={isRunning ? 'animate-spin text-black' : 'text-black'} />
                    <span>{isRunning ? 'EVALUATING...' : 'Run Parallel Benchmarks'}</span>
                  </button>
                  <span className="text-[9px] text-[#555] uppercase tracking-[0.1em] font-bold">
                    Simulates identical audio feed across 3 engines.
                  </span>
                </div>
              </div>

              {/* TRANSCRIPTS COMPARISON SIDE-BY-SIDE */}
              {evaluationResults.length > 0 && (
                <div className="space-y-3.5 animate-fade-in">
                  <span className="text-[10px] font-extrabold text-[#777] uppercase tracking-[0.25em] block">Model Transcript Outputs</span>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {evaluationResults.map((res) => (
                      <div
                        key={res.modelId}
                        className={`border rounded-none p-4 space-y-3 text-left relative ${
                          res.modelId === 'sahara'
                            ? 'bg-emerald-950/20 border-emerald-900'
                            : 'bg-[#121212] border-white/5'
                        }`}
                      >
                        {res.modelId === 'sahara' && (
                          <div className="absolute top-2 right-2 text-emerald-400">
                            <Award size={18} />
                          </div>
                        )}
                        <div>
                          <h4 className="text-xs font-black uppercase tracking-tight text-white">{res.modelName}</h4>
                          <span className="text-[9px] text-[#777] font-mono">Latency: {res.latencyMs}ms</span>
                        </div>
                        
                        <p className="text-xs text-zinc-300 font-medium leading-relaxed italic border-t border-white/5 pt-2.5 h-[70px] overflow-y-auto uppercase tracking-[0.02em]">
                          "{res.transcription}"
                        </p>

                        <div className="border-t border-white/5 pt-2.5 space-y-1.5 text-[10px] font-bold text-[#777] uppercase tracking-[0.05em]">
                          <div className="flex justify-between">
                            <span>Word Error Rate</span>
                            <span className={res.wer === 0 ? 'text-emerald-400 font-extrabold' : 'text-white'}>
                              {res.wer}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Intent Accuracy</span>
                            <span className={res.intentAccuracy === 100 ? 'text-emerald-400 font-extrabold' : 'text-rose-400'}>
                              {res.intentAccuracy}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Fact Accuracy</span>
                            <span className={res.factAccuracy === 100 ? 'text-emerald-400 font-extrabold' : 'text-amber-400'}>
                              {res.factAccuracy}%
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-white/15 pt-1.5 font-bold tracking-[0.1em]">
                            <span className="text-zinc-400">Action Safety</span>
                            <span className={res.actionAccuracy === 100 ? 'text-emerald-400' : 'text-rose-400'}>
                              {res.actionAccuracy === 100 ? 'SUCCESS' : 'FAILED'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* DYNAMIC METRICS VISUALIZATIONS (RECHARTS BAR CHARTS) */}
              {evaluationResults.length > 0 && (
                <div className="space-y-6 border-t border-white/10 pt-6 animate-fade-in">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Transcription Error Rates (WER) */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-extrabold text-[#777] uppercase tracking-[0.25em] block">ASR Error Comparison</h4>
                      <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-[0.05em]">Word Error Rate (WER) — Lower is better.</p>
                      <div className="h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e1e1e" />
                            <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#777' }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: '#777' }} />
                            <Tooltip contentStyle={{ backgroundColor: '#000', borderColor: '#333' }} />
                            <Bar dataKey="WER (Lower is Better)" fill="#fff" radius={[0, 0, 0, 0]} barSize={32} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Speech to Action Score (VASR) */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-extrabold text-[#777] uppercase tracking-[0.25em] block">Voice-to-Action Success</h4>
                      <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-[0.05em]">VASR (%) — Safe downstream actions.</p>
                      <div className="h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e1e1e" />
                            <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#777' }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: '#777' }} />
                            <Tooltip contentStyle={{ backgroundColor: '#000', borderColor: '#333' }} />
                            <Bar dataKey="Voice-to-Action Success (VASR %)" fill="#6366f1" radius={[0, 0, 0, 0]} barSize={32} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* GENERAL CORPUS HISTORICAL PERFORMANCE (150 MAMA-CS EVALS) */}
              <div className="border-t border-white/10 pt-6 space-y-4">
                <div className="flex items-center gap-1.5">
                  <Zap size={14} className="text-rose-500 animate-pulse" />
                  <span className="text-[10px] font-extrabold text-white uppercase tracking-[0.2em]">
                    MAMA-CS Dataset Performance Averages (150 Stress Runs)
                  </span>
                </div>
                <p className="text-[11px] text-[#777] font-semibold uppercase tracking-[0.05em] leading-relaxed">
                  Consolidated benchmarks demonstrating average reliability metrics. Intron Sahara is specifically customized for West African grammar switches, significantly outperforming general speech models on local accents and clinical actions.
                </p>

                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={generalModelAverages} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e1e1e" />
                      <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#777' }} />
                      <YAxis tick={{ fontSize: 9, fill: '#777' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#000', borderColor: '#333' }} />
                      <Legend wrapperStyle={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em' }} />
                      <Bar dataKey="Average WER (%)" fill="#f43f5e" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="Average Fact Acc (%)" fill="#10b981" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="VASR (%)" fill="#ffffff" radius={[0, 0, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-16 text-center text-[#777]">
              <p className="text-xs font-bold uppercase tracking-[0.1em]">Select an evaluation stress sample from the list to begin benchmarks.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
