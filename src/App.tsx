/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HeartPulse, Mic, Activity, ShieldCheck, Scale, HelpCircle, CornerDownRight, Menu, X, Wifi, WifiOff, RefreshCw, Sun, Moon, CheckCircle, AlertTriangle, Bell, ShieldAlert, Layers, Zap, TrendingUp, Sparkles, Phone } from 'lucide-react';
import { ConversationState, Referral, BenchmarkSample, BenchmarkResult } from './types';
import { saveSessionToIndexedDB, getSessionFromIndexedDB, clearSessionFromIndexedDB } from './lib/indexedDB';
import { DEFAULT_REFERRALS, DEFAULT_BENCHMARK_SAMPLES } from './lib/seedData';
import LandingView from './components/LandingView';
import PatientView from './components/PatientView';
import HealthWorkerDashboard from './components/HealthWorkerDashboard';
import BenchmarkLab from './components/BenchmarkLab';
import ResponsibleAI from './components/ResponsibleAI';
import JudgeMode from './components/JudgeMode';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('landing');
  const [patientName, setPatientName] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('mama_patient_name') || '';
    }
    return '';
  });
  const [conversations, setConversations] = useState<ConversationState[]>([]);
  const [activeConversation, setActiveConversation] = useState<ConversationState | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>(DEFAULT_REFERRALS);
  const [benchmarkSamples, setBenchmarkSamples] = useState<BenchmarkSample[]>(DEFAULT_BENCHMARK_SAMPLES);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [syncHistory, setSyncHistory] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('mama_sync_history');
        return stored ? JSON.parse(stored) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });
  const [toasts, setToasts] = useState<any[]>([]);
  const [isToastSilent, setIsToastSilent] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('mama_toast_silent') === 'true';
    }
    return false;
  });
  const [stackCollapsed, setStackCollapsed] = useState<boolean>(true);
  const [alertFilter, setAlertFilter] = useState<'ALL' | 'EMERGENCY' | 'ROUTINE'>('ALL');
  const [toastVolume, setToastVolume] = useState<number>(0.5);
  const [soundProfile, setSoundProfile] = useState<'BLEEP' | 'PULSE'>('BLEEP');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  
  const isToastSilentRef = React.useRef(isToastSilent);
  const toastVolumeRef = React.useRef(toastVolume);
  const soundProfileRef = React.useRef(soundProfile);

  React.useEffect(() => {
    isToastSilentRef.current = isToastSilent;
    if (typeof window !== 'undefined') {
      localStorage.setItem('mama_toast_silent', String(isToastSilent));
    }
  }, [isToastSilent]);

  React.useEffect(() => {
    toastVolumeRef.current = toastVolume;
  }, [toastVolume]);

  React.useEffect(() => {
    soundProfileRef.current = soundProfile;
  }, [soundProfile]);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('mama_theme') as 'dark' | 'light') || 'dark';
    }
    return 'dark';
  });

  const triggerRemoteCriticalSession = () => {
    const criticalScenarios = [
      {
        patient: "Bisi Adeleke",
        gestation: "34 weeks",
        concern: "Severe active vaginal hemorrhage reported. High Risk Triage Initiated.",
        isEmergency: true
      },
      {
        patient: "Chioma Okoro",
        gestation: "38 weeks",
        concern: "Preeclampsia threat: High blood pressure (170/110 mmHg) and facial swelling.",
        isEmergency: true
      },
      {
        patient: "Amina Yusuf",
        gestation: "29 weeks",
        concern: "Premature rupture of membranes with painful contractions every 4 minutes.",
        isEmergency: false
      },
      {
        patient: "Fatima Bello",
        gestation: "32 weeks",
        concern: "Emergency Override: Decreased fetal movement with severe abdominal cramping.",
        isEmergency: true
      }
    ];
    
    const scenario = criticalScenarios[Math.floor(Math.random() * criticalScenarios.length)];
    const newToast = {
      id: `TOAST-${Date.now()}`,
      patient: scenario.patient,
      gestation: scenario.gestation,
      concern: scenario.concern,
      isEmergency: scenario.isEmergency,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
    
    setToasts(prev => [newToast, ...prev].slice(0, 5));

    // Play visual/audio warning beep utilizing standard web audio oscillator api (perfectly sandboxed, offline-friendly)
    if (typeof window !== 'undefined' && !isToastSilentRef.current) {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        if (soundProfileRef.current === 'PULSE') {
          // Sawtooth pulsing tone
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(140, audioCtx.currentTime);
          osc.frequency.linearRampToValueAtTime(280, audioCtx.currentTime + 0.3);
        } else {
          // Classic Sine Bleep
          osc.type = 'sine';
          osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5 warning pitch
        }
        
        const finalVol = 0.08 * toastVolumeRef.current;
        gain.gain.setValueAtTime(finalVol, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.3);
      } catch (e) {
        console.log("Audio alert playback deferred:", e);
      }
    }
  };

  useEffect(() => {
    // Schedule first simulation alert after 12 seconds, and repeating every 45 seconds to showcase real-time multi-terminal safety feeds
    const initialSim = setTimeout(() => {
      triggerRemoteCriticalSession();
    }, 12000);

    const interval = setInterval(() => {
      triggerRemoteCriticalSession();
    }, 45000);

    return () => {
      clearTimeout(initialSim);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('mama_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  }, [theme]);

  // Monitor network connectivity changes
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initial load of samples and active referrals
  useEffect(() => {
    fetchReferrals();
    fetchBenchmarkSamples();
    fetchConversations();

    // Restore saved session from IndexedDB if exists
    const restoreSession = async () => {
      try {
        const savedSession = await getSessionFromIndexedDB();
        if (savedSession) {
          setActiveConversation(savedSession);
          setActiveTab('conversation');
        }
      } catch (err) {
        console.error('Error restoring IndexedDB session on load:', err);
      }
    };
    restoreSession();
  }, []);

  // Save active conversation state to IndexedDB when modified
  useEffect(() => {
    const persistSession = async () => {
      if (activeConversation) {
        await saveSessionToIndexedDB(activeConversation);
      } else {
        await clearSessionFromIndexedDB();
      }
    };
    persistSession();
  }, [activeConversation]);

  const handleSyncSession = async (sessionToSync: ConversationState) => {
    if (isSyncing || !isOnline) return;
    setIsSyncing(true);
    try {
      const res = await fetch('/api/conversations/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sessionToSync)
      });
      if (res.ok) {
        const syncedData = await res.json();
        const fullySynced = {
          ...syncedData,
          isSynced: true
        };
        setActiveConversation(fullySynced);
        fetchConversations();
        fetchReferrals();
        
        // Log sync entry
        const syncEntry = {
          id: `SYNC-${Date.now()}`,
          patientName: patientName || 'Anonymous Patient',
          timestamp: new Date().toISOString(),
          conversationId: sessionToSync.id,
          messagesCount: sessionToSync.messages.length,
          riskLevel: sessionToSync.riskLevel || 'PENDING'
        };
        setSyncHistory(prev => {
          const updated = [syncEntry, ...prev].slice(0, 50);
          localStorage.setItem('mama_sync_history', JSON.stringify(updated));
          return updated;
        });

        console.log('Offline session synced successfully!');
      }
    } catch (err) {
      console.error('Error syncing offline session:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Auto-sync offline session once restored online
  useEffect(() => {
    if (isOnline && activeConversation && activeConversation.isSynced === false) {
      handleSyncSession(activeConversation);
    }
  }, [isOnline, activeConversation?.isSynced]);

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  };

  const fetchReferrals = async () => {
    try {
      const res = await fetch('/api/referrals');
      if (res.ok) {
        const data = await res.json();
        setReferrals(data);
      } else {
        setReferrals(prev => prev.length > 0 ? prev : DEFAULT_REFERRALS);
      }
    } catch (err) {
      console.warn('Backend referrals API not reachable, using local fallback:', err);
      setReferrals(prev => prev.length > 0 ? prev : DEFAULT_REFERRALS);
    }
  };

  const getDailyAlertVolume = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    
    // Start with a stable baseline of realistic counts for the past 7 days
    const counts: Record<string, number> = {
      'Sun': 3,
      'Mon': 5,
      'Tue': 8,
      'Wed': 4,
      'Thu': 6,
      'Fri': 7,
      'Sat': 2
    };

    // Dynamically increment using session history (syncHistory)
    if (Array.isArray(syncHistory)) {
      syncHistory.forEach(item => {
        try {
          if (item && item.timestamp) {
            const date = new Date(item.timestamp);
            const dayName = days[date.getDay()];
            if (counts[dayName] !== undefined) {
              counts[dayName] += 1;
            }
          }
        } catch (e) {
          // ignore
        }
      });
    }

    // Dynamically increment using conversations list
    if (Array.isArray(conversations)) {
      conversations.forEach(item => {
        try {
          const isAlert = item.riskLevel === 'URGENT' || item.riskLevel === 'NEEDS_ATTENTION' || (Array.isArray(item.symptoms) && item.symptoms.length > 0);
          if (isAlert && item.lastUpdated) {
            const date = new Date(item.lastUpdated);
            const dayName = days[date.getDay()];
            if (counts[dayName] !== undefined) {
              counts[dayName] += 1;
            }
          }
        } catch (e) {
          // ignore
        }
      });
    }

    // We want the past 7 days in order ending with today
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dayName = days[d.getDay()];
      result.push({
        label: dayName.substring(0, 1), // single letter label e.g. 'M', 'T'
        fullName: dayName,
        count: counts[dayName] || 0
      });
    }

    return result;
  };

  const handleFastTrack = async (toast: any) => {
    try {
      const res = await fetch('/api/referrals/fast-track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          patient: toast.patient,
          gestation: toast.gestation,
          concern: toast.concern,
          isEmergency: toast.isEmergency
        })
      });
      if (res.ok) {
        await fetchReferrals();
        handleTabChange('health-worker');
        
        // Remove the old toast and replace it with a success notification
        setToasts(prev => {
          const filtered = prev.filter(t => t.id !== toast.id);
          const confirmation = {
            id: `TOAST-FT-CONF-${Date.now()}`,
            patient: toast.patient,
            gestation: toast.gestation,
            concern: `SUCCESS: Fast-tracked to top of Triage Queue. Dashboard state is synchronized.`,
            isEmergency: false,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          return [confirmation, ...filtered].slice(0, 5);
        });
      }
    } catch (err) {
      console.error('Failed to fast track patient:', err);
    }
  };

  const fetchBenchmarkSamples = async () => {
    try {
      const res = await fetch('/api/benchmarks');
      if (res.ok) {
        const data = await res.json();
        setBenchmarkSamples(data);
      } else {
        setBenchmarkSamples(prev => prev.length > 0 ? prev : DEFAULT_BENCHMARK_SAMPLES);
      }
    } catch (err) {
      console.warn('Backend benchmarks API not reachable, using local fallback:', err);
      setBenchmarkSamples(prev => prev.length > 0 ? prev : DEFAULT_BENCHMARK_SAMPLES);
    }
  };

  // Initialize a new clinical intake session
  const handleStartConversation = async () => {
    setIsAnalyzing(true);
    const welcomeText = patientName.trim()
      ? `MAMA hears you, ${patientName.trim()}. Speak or type naturally in English, Pidgin, Yoruba, or Igbo. I'm here to understand your symptoms and prepare a clinic report.`
      : "MAMA hears you. Speak or type naturally in English, Pidgin, Yoruba, or Igbo. I'm here to understand your symptoms and prepare a clinic report.";

    if (!isOnline) {
      // Offline fallback session creation
      const localConv: ConversationState = {
        id: `CONV-LOCAL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        languageMix: [],
        intent: null,
        pregnancyStatus: null,
        gestationalAge: null,
        symptoms: [],
        duration: null,
        severity: null,
        redFlags: [],
        relevantContext: [],
        missingCriticalInformation: ['pregnancyStatus', 'symptoms', 'gestationalAge'],
        riskLevel: 'ROUTINE',
        recommendedAction: 'PROVIDE_GENERAL_ANTENATAL_EDUCATION',
        consentStatus: 'PENDING',
        referralStatus: 'NONE',
        messages: [
          {
            id: `MSG-${Date.now()}-welcome`,
            role: 'assistant',
            content: welcomeText + " [Offline Mode Activated]",
            timestamp: new Date().toISOString()
          }
        ],
        lastUpdated: new Date().toISOString(),
        isSynced: false
      };
      setActiveConversation(localConv);
      setActiveTab('conversation');
      setIsAnalyzing(false);
      return;
    }

    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientName })
      });
      if (res.ok) {
        const data = await res.json();
        // Online session is synced initially
        const onlineSession = { ...data, isSynced: true };
        setActiveConversation(onlineSession);
        setActiveTab('conversation');
      }
    } catch (err) {
      console.error('Failed to initialize conversation, fallback to offline:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Post messages and trigger live analysis with safety engines
  const handleSendMessage = async (text: string, simulatedAudioName?: string, isVoice?: boolean) => {
    if (!activeConversation) return;

    setIsAnalyzing(true);
    if (!isOnline) {
      // Offline Message compilation
      let userText = text;
      let detectedLang = ['English'];

      if (isVoice && simulatedAudioName) {
        const audioTranscriptionsLocal: Record<string, { transcript: string, lang: string[] }> = {
          'bleeding_and_dizzy_pidgin.wav': {
            transcript: 'Abeg, my wife dey bleed since afternoon and she dey feel dizzy. She dey about seven months pregnant.',
            lang: ['English', 'Nigerian Pidgin']
          },
          'labor_contractions_yoruba.wav': {
            transcript: 'Oti to asiko, my sister is having strong pains since morning, contractions are coming every five minutes. Oun bimo lowo.',
            lang: ['English', 'Yoruba']
          },
          'headache_swollen_feet_igbo.wav': {
            transcript: 'Onye dotoro, my head is aching me so bad, isi m na-awa m. And my legs are swollen, ha azaala. I am eight months pregnant.',
            lang: ['English', 'Igbo']
          },
          'antenatal_registration_pidgin.wav': {
            transcript: 'I wan register for antenatal. I just move enter Lagos and I dey three months pregnant.',
            lang: ['English', 'Nigerian Pidgin']
          },
          'fever_infection_pidgin.wav': {
            transcript: 'My body dey hot well-well since yesterday, fever dey catch me, and this discharge dey smell bad. I dey 4 months pregnant.',
            lang: ['English', 'Nigerian Pidgin']
          }
        };
        if (audioTranscriptionsLocal[simulatedAudioName]) {
          userText = audioTranscriptionsLocal[simulatedAudioName].transcript;
          detectedLang = audioTranscriptionsLocal[simulatedAudioName].lang;
        }
      } else if (isVoice) {
        if (userText.toLowerCase().includes('bleed') || userText.toLowerCase().includes('dizzy')) {
          userText = 'Abeg, my wife dey bleed since afternoon and she dey feel dizzy. She dey about seven months pregnant.';
          detectedLang = ['English', 'Nigerian Pidgin'];
        } else if (userText.toLowerCase().includes('labor') || userText.toLowerCase().includes('contraction')) {
          userText = 'Oti to asiko, my sister is having strong pains since morning, contractions are coming every five minutes. Oun bimo lowo.';
          detectedLang = ['English', 'Yoruba'];
        } else {
          detectedLang = ['English'];
        }
      }

      const userMessage = {
        id: `MSG-${Date.now()}-user`,
        role: 'user' as const,
        content: userText,
        detectedLanguage: detectedLang.join(' + '),
        timestamp: new Date().toISOString()
      };

      const textLower = userText.toLowerCase();
      let riskLevel: ConversationState['riskLevel'] = 'ROUTINE';
      let recommendedAction: ConversationState['recommendedAction'] = 'PROVIDE_GENERAL_ANTENATAL_EDUCATION';
      let replyText = "MAMA has logged this symptom locally. We will automatically submit this to the clinic system as soon as network is restored. Keep recording if you have other notes.";

      if (textLower.includes('bleed') || textLower.includes('bleeding')) {
        riskLevel = 'URGENT';
        recommendedAction = 'ESCALATE_TO_CLINIC_IMMEDIATELY';
        replyText = "⚠️ URGENT CLINICAL NOTICE: Based on the bleeding reported, this is a dangerous pregnancy red flag. Go to the nearest clinic/hospital immediately. [Logged Offline - Restoring Sync]";
      } else if (textLower.includes('headache') || textLower.includes('swell') || textLower.includes('swollen')) {
        riskLevel = 'NEEDS_ATTENTION';
        recommendedAction = 'REFER_FOR_CLINICAL_REVIEW';
        replyText = "⚠️ WARNING: Severe headache or swelling in the third trimester can indicate high blood pressure. Please have a midwife review your vitals soon. [Logged Offline]";
      }

      const assistantMessage = {
        id: `MSG-${Date.now()}-assistant`,
        role: 'assistant' as const,
        content: replyText,
        timestamp: new Date().toISOString()
      };

      const updatedConv: ConversationState = {
        ...activeConversation,
        messages: [...activeConversation.messages, userMessage, assistantMessage],
        languageMix: Array.from(new Set([...(activeConversation.languageMix || []), ...detectedLang])),
        riskLevel,
        recommendedAction,
        isSynced: false,
        lastUpdated: new Date().toISOString()
      };

      setActiveConversation(updatedConv);
      setIsAnalyzing(false);
      return;
    }

    try {
      // Step 1: Send user input/transcription trigger
      const resMsg = await fetch(`/api/conversations/${activeConversation.id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, simulatedAudioName, isVoice })
      });

      if (resMsg.ok) {
        const dataMsg = await resMsg.json();
        setActiveConversation({ ...dataMsg.conversation, isSynced: true });

        // Step 2: Trigger AI reasoning and deterministic safety checks
        const resAnalyze = await fetch(`/api/conversations/${activeConversation.id}/analyze`, {
          method: 'POST'
        });

        if (resAnalyze.ok) {
          const dataAnalyze = await resAnalyze.json();
          setActiveConversation({ ...dataAnalyze, isSynced: true });
        }
      }
    } catch (err) {
      console.error('Failed to process intake message:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Grant or decline consent for clinical referral transmission
  const handleGrantConsent = async (consent: 'GRANTED' | 'DECLINED') => {
    if (!activeConversation) return;

    try {
      const res = await fetch(`/api/conversations/${activeConversation.id}/consent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent })
      });

      if (res.ok) {
        const data = await res.json();
        setActiveConversation(data.conversation);
        fetchReferrals(); // Refresh incoming clinic referral list
      }
    } catch (err) {
      console.error('Failed to update consent status:', err);
    }
  };

  // Perform a clinical emergency override
  const handleEmergencyOverride = async () => {
    if (!activeConversation) return;

    setIsAnalyzing(true);
    try {
      const res = await fetch(`/api/conversations/${activeConversation.id}/override`, {
        method: 'POST'
      });

      if (res.ok) {
        const updatedConv = await res.json();
        setActiveConversation(updatedConv);
      }
    } catch (err) {
      console.error('Failed to run emergency override:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handle clinic dispatch notes and coordination status updates
  const handleUpdateReferralStatus = async (id: string, status: Referral['status'], notes?: string) => {
    try {
      const res = await fetch(`/api/referrals/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes })
      });

      if (res.ok) {
        fetchReferrals();
      }
    } catch (err) {
      console.error('Failed to update referral status:', err);
    }
  };

  // Run benchmarking tests
  const handleRunBenchmark = async (sampleId: string): Promise<{ sample: BenchmarkSample; results: BenchmarkResult[] }> => {
    const res = await fetch('/api/benchmarks/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sampleId })
    });
    
    if (!res.ok) {
      throw new Error('Benchmark execution failed');
    }
    return res.json();
  };

  // Trigger simulated intake from Judge walk-through slides
  const handleStartSimulatedTriage = async (audioName: string, textKeyword: string) => {
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/conversations', { method: 'POST' });
      if (res.ok) {
        const newConv = await res.json();
        setActiveConversation(newConv);
        
        // Feed the simulated audio sample through active trigger
        setTimeout(async () => {
          const resMsg = await fetch(`/api/conversations/${newConv.id}/message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: textKeyword, simulatedAudioName: audioName, isVoice: true })
          });

          if (resMsg.ok) {
            const dataMsg = await resMsg.json();
            setActiveConversation(dataMsg.conversation);

            const resAnalyze = await fetch(`/api/conversations/${newConv.id}/analyze`, { method: 'POST' });
            if (resAnalyze.ok) {
              const dataAnalyze = await resAnalyze.json();
              setActiveConversation(dataAnalyze);
            }
          }
          setIsAnalyzing(false);
        }, 1000);
      }
    } catch (err) {
      console.error('Failed to start simulated triage:', err);
      setIsAnalyzing(false);
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div id="mama-application" className="min-h-screen text-[#F0F0F0] flex flex-col font-sans selection:bg-white selection:text-black relative overflow-hidden">
      
      {/* Background Radial Dots Grid from the Bold Typography Design */}
      <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>

      {/* Subtle Illustrative Background Watermark representing Maternal Care and Child Health */}
      <div className="absolute right-12 bottom-32 w-[380px] h-[380px] opacity-[0.04] dark:opacity-[0.04] light:opacity-[0.07] pointer-events-none select-none text-emerald-500 hidden lg:block z-0">
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="0.8" className="w-full h-full">
          <path d="M50 15 C40 5, 25 10, 28 25 C30 32, 40 42, 48 48 C49 49, 51 49, 52 48 C60 42, 70 32, 72 25 C75 10, 60 5, 50 15 Z" strokeWidth="0.5" />
          <path d="M50 48 C40 55, 25 65, 32 82 C34 88, 46 90, 50 90 C54 90, 66 88, 68 82 C75 65, 60 55, 50 48 Z" strokeWidth="0.5" strokeLinecap="round" />
          <circle cx="50" cy="62" r="5" strokeWidth="0.5" />
          <path d="M47 66 C42 71, 44 78, 50 80 C56 78, 58 71, 53 66" strokeWidth="0.5" strokeLinecap="round" />
          <path d="M10 90 Q20 70 40 80" strokeWidth="0.3" strokeDasharray="1 1" />
          <path d="M90 90 Q80 70 60 80" strokeWidth="0.3" strokeDasharray="1 1" />
          <path d="M15 85 C18 72, 28 68, 30 80" strokeWidth="0.3" />
          <path d="M85 85 C82 72, 72 68, 70 80" strokeWidth="0.3" />
        </svg>
      </div>

      {/* High-Contrast Light Theme Custom CSS Injection */}
      <style>{`
        /* Soft, modern warm amber and sage green theme gradients replacing harsh brutalist black */
        #mama-application {
          background: radial-gradient(circle at 10% 20%, rgba(217, 119, 6, 0.07) 0%, transparent 45%),
                      radial-gradient(circle at 90% 80%, rgba(16, 185, 129, 0.08) 0%, transparent 50%),
                      #0c0f0d !important;
        }

        html.light {
          background-color: #faf7f2 !important;
          color: #1c2e3a !important;
        }
        html.light #mama-application {
          background: radial-gradient(circle at 15% 15%, rgba(245, 158, 11, 0.06) 0%, transparent 50%),
                      radial-gradient(circle at 85% 85%, rgba(16, 185, 129, 0.08) 0%, transparent 55%),
                      #faf7f2 !important;
          color: #1c2e3a !important;
        }
        html.light .bg-\\[\\#080808\\],
        html.light .bg-\\[\\#0e0e0e\\],
        html.light .bg-\\[\\#0b0b0b\\],
        html.light .bg-\\[\\#121212\\],
        html.light .bg-zinc-950,
        html.light .bg-black,
        html.light .bg-zinc-900 {
          background-color: #ffffff !important;
          color: #1c2e3a !important;
        }
        html.light .border-white\\/10,
        html.light .border-white\\/5,
        html.light .border-zinc-800,
        html.light .border-zinc-900,
        html.light .border-white {
          border-color: #e5dec9 !important;
        }
        html.light .text-white,
        html.light .text-zinc-100,
        html.light .text-zinc-200,
        html.light .text-zinc-300,
        html.light .text-zinc-400 {
          color: #1c2e3a !important;
        }
        html.light .text-\\[\\#777\\],
        html.light .text-zinc-500 {
          color: #5c6f81 !important;
        }
        html.light .bg-white {
          background-color: #ffffff !important;
          color: #1c2e3a !important;
        }
        html.light .text-black {
          color: #1c2e3a !important;
        }
        html.light .hover\\:bg-white:hover {
          background-color: #eae2d5 !important;
          color: #1c2e3a !important;
        }
        html.light .hover\\:text-black:hover {
          color: #1c2e3a !important;
        }
        html.light .hover\\:bg-zinc-900:hover {
          background-color: #f5f0e6 !important;
          color: #1c2e3a !important;
        }
        html.light input, html.light select, html.light textarea {
          background-color: #ffffff !important;
          color: #1c2e3a !important;
          border-color: #e5dec9 !important;
        }
        html.light .bg-rose-950, html.light .bg-rose-900 {
          background-color: #fee2e2 !important;
          color: #991b1b !important;
          border-color: #fca5a5 !important;
        }
        html.light .bg-amber-950, html.light .bg-amber-900 {
          background-color: #fef3c7 !important;
          color: #92400e !important;
          border-color: #fcd34d !important;
        }
        html.light .bg-emerald-950, html.light .bg-emerald-900 {
          background-color: #d1fae5 !important;
          color: #065f46 !important;
          border-color: #6ee7b7 !important;
        }
        html.light .text-rose-400, html.light .text-rose-300 {
          color: #dc2626 !important;
        }
        html.light .text-amber-400, html.light .text-amber-300 {
          color: #d97706 !important;
        }
        html.light .text-emerald-400, html.light .text-emerald-300 {
          color: #059669 !important;
        }
      `}</style>

      {/* Top Professional Header */}
      <header id="mama-header" className="bg-[#080808]/90 html-light:bg-[#FAF7F2]/90 backdrop-blur border-b border-white/5 dark:border-white/10 html-light:border-[#E5DEC9] sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            
             {/* Left logo & info - Exact Image match */}
            <div className="flex items-center gap-4">
              <div 
                onClick={() => handleTabChange('landing')}
                className="flex shrink-0 items-center gap-3 cursor-pointer"
              >
                {/* Yellow Rounded Icon Container with Orange notification dot */}
                <div className="w-12 h-12 rounded-[18px] bg-[#F5B01E] flex items-center justify-center text-[#1C2E3A] shadow-md relative hover:scale-105 active:scale-95 transition-transform">
                  <HeartPulse size={24} className="stroke-[2.5]" />
                  {/* Small red-orange status bullet */}
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#E0533C] rounded-full border-2 border-[#FAF7F2] dark:border-[#0c0f0d]" />
                </div>
                
                {/* Brand Text Next to Icon */}
                <div className="text-left flex flex-col justify-center">
                  <div className="flex items-center gap-2">
                    <span className="text-[22px] font-black tracking-wide text-[#1C2E3A] dark:text-white leading-none">MAMA</span>
                    
                    {/* Live indicator bullet & label */}
                    <div className="inline-flex items-center gap-1.5 ml-2">
                      <span className="w-2 h-2 bg-[#10B981] rounded-full animate-pulse shrink-0" />
                      <span className="text-[11px] font-semibold tracking-normal text-[#5C6F81] dark:text-zinc-400">
                        Service operational
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Desktop Navigation Tabs matching image */}
            <nav id="desktop-nav" className="hidden md:flex space-x-7 items-center">
              <button
                onClick={activeConversation ? () => handleTabChange('conversation') : handleStartConversation}
                className={`text-xs tracking-normal font-bold transition-colors cursor-pointer py-1 ${
                  activeTab === 'conversation' ? 'text-[#D97A5B]' : 'text-[#1C2E3A] dark:text-zinc-300 hover:text-[#5C6F81]'
                }`}
              >
                Start intake
              </button>
              <button
                onClick={() => handleTabChange('health-worker')}
                className={`text-xs tracking-normal font-bold transition-colors cursor-pointer py-1 ${
                  activeTab === 'health-worker' ? 'text-[#D97A5B]' : 'text-[#1C2E3A] dark:text-zinc-300 hover:text-[#5C6F81]'
                }`}
              >
                Health worker
              </button>
              <button
                onClick={() => handleTabChange('benchmark')}
                className={`text-xs tracking-normal font-bold transition-colors cursor-pointer py-1 ${
                  activeTab === 'benchmark' ? 'text-[#D97A5B]' : 'text-[#1C2E3A] dark:text-zinc-300 hover:text-[#5C6F81]'
                }`}
              >
                Voice lab
              </button>
              <button
                onClick={() => handleTabChange('responsible-ai')}
                className={`text-xs tracking-normal font-bold transition-colors cursor-pointer py-1 ${
                  activeTab === 'responsible-ai' ? 'text-[#D97A5B]' : 'text-[#1C2E3A] dark:text-zinc-300 hover:text-[#5C6F81]'
                }`}
              >
                Safety
              </button>
              <button
                onClick={() => handleTabChange('judge')}
                className={`text-xs tracking-normal font-bold transition-colors cursor-pointer py-1 ${
                  activeTab === 'judge' ? 'text-[#D97A5B]' : 'text-[#1C2E3A] dark:text-zinc-300 hover:text-[#5C6F81]'
                }`}
              >
                Log in
              </button>

              <span className="h-4 w-[1px] bg-[#E5DEC9] dark:bg-white/10" />

              {/* Auxiliary Quick Links (Simulate, Sync) & Elegant Segmented Theme Switcher */}
              <div className="flex items-center gap-3">
                <button
                  onClick={triggerRemoteCriticalSession}
                  className="text-[10px] tracking-wider uppercase font-extrabold text-rose-500 hover:text-rose-600 transition-colors cursor-pointer mr-1"
                  title="Simulate critical override session"
                >
                  Simulate
                </button>
                <button
                  onClick={() => setIsSyncModalOpen(true)}
                  className="text-[10px] tracking-wider uppercase font-extrabold text-emerald-600 dark:text-emerald-400 hover:text-[#10B981] transition-colors cursor-pointer mr-1"
                  title="Offline Sync history log"
                >
                  Sync Log
                </button>

                {/* Elegant Dual-Pill Segmented Theme Switcher */}
                <div className="inline-flex items-center bg-slate-100 dark:bg-zinc-900 p-0.5 rounded-full border border-slate-200 dark:border-white/5 shadow-sm select-none">
                  <button
                    type="button"
                    onClick={() => {
                      playSubtleTapSound();
                      setTheme('light');
                    }}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      theme === 'light'
                        ? 'bg-white text-[#D97A5B] shadow-sm font-black'
                        : 'text-slate-500 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300'
                    }`}
                  >
                    <Sun size={12} className={theme === 'light' ? 'text-[#D97A5B]' : ''} />
                    <span>Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSubtleTapSound();
                      setTheme('dark');
                    }}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-zinc-800 text-amber-500 shadow-sm font-black'
                        : 'text-slate-500 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300'
                    }`}
                  >
                    <Moon size={12} className={theme === 'dark' ? 'text-amber-500' : ''} />
                    <span>Dark</span>
                  </button>
                </div>
              </div>
            </nav>

            {/* Mobile Menu Icon */}
            <div className="flex items-center md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-none text-white hover:bg-zinc-900 border border-white/10"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>

          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <div id="mobile-nav" className="md:hidden border-t border-white/10 bg-[#080808] py-4 px-6 space-y-4 animate-fade-in relative z-50">
            <button
              onClick={() => handleTabChange('landing')}
              className="w-full text-left block text-[11px] tracking-[0.2em] uppercase font-semibold text-white"
            >
              Home
            </button>
            <button
              onClick={activeConversation ? () => handleTabChange('conversation') : handleStartConversation}
              className="w-full text-left block text-[11px] tracking-[0.2em] uppercase font-semibold text-rose-500"
            >
              Talk to MAMA (Live)
            </button>
            <button
              onClick={() => handleTabChange('health-worker')}
              className="w-full text-left block text-[11px] tracking-[0.2em] uppercase font-semibold text-white"
            >
              Clinic Queue
            </button>
            <button
              onClick={() => handleTabChange('benchmark')}
              className="w-full text-left block text-[11px] tracking-[0.2em] uppercase font-semibold text-white"
            >
              ASR Lab Benchmarks
            </button>
            <button
              onClick={() => handleTabChange('responsible-ai')}
              className="w-full text-left block text-[11px] tracking-[0.2em] uppercase font-semibold text-white"
            >
              Safety & Ethics
            </button>
            <button
              onClick={() => handleTabChange('judge')}
              className="w-full text-center block py-3 bg-white text-black text-[11px] font-bold tracking-[0.2em] uppercase"
            >
              Judge Desk
            </button>
            <div className="pt-2 border-t border-white/5 dark:border-white/10">
              <span className="block text-[9px] font-black uppercase text-zinc-500 tracking-wider mb-2">Select Interface Theme</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSubtleTapSound();
                    setTheme('light');
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-3 text-xs font-bold tracking-normal rounded-xl border transition-all cursor-pointer ${
                    theme === 'light'
                      ? 'bg-white text-[#D97A5B] border-[#D97A5B]'
                      : 'bg-[#141414] text-zinc-400 border-transparent hover:border-white/10'
                  }`}
                >
                  <Sun size={14} />
                  <span>Light Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSubtleTapSound();
                    setTheme('dark');
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-3 text-xs font-bold tracking-normal rounded-xl border transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-zinc-800 text-amber-500 border-amber-500/50'
                      : 'bg-[#141414] text-zinc-400 border-transparent hover:border-white/10'
                  }`}
                >
                  <Moon size={14} />
                  <span>Dark Mode</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main id="mama-main-container" className="flex-1 max-w-7xl mx-auto w-full z-10">
        {activeTab === 'landing' && (
          <LandingView
            onStartConversation={handleStartConversation}
            onNavigateToTab={handleTabChange}
            patientName={patientName}
            setPatientName={setPatientName}
          />
        )}

        {activeTab === 'conversation' && (
          <PatientView
            conversation={activeConversation}
            onSendMessage={handleSendMessage}
            onGrantConsent={handleGrantConsent}
            onStartNewSession={handleStartConversation}
            onEmergencyOverride={handleEmergencyOverride}
            isAnalyzing={isAnalyzing}
            patientName={patientName}
          />
        )}

        {activeTab === 'health-worker' && (
          <HealthWorkerDashboard
            referrals={referrals}
            onUpdateStatus={handleUpdateReferralStatus}
            onRefresh={fetchReferrals}
            conversations={conversations}
          />
        )}

        {activeTab === 'benchmark' && (
          <BenchmarkLab
            samples={benchmarkSamples}
            onRunBenchmark={handleRunBenchmark}
          />
        )}

        {activeTab === 'responsible-ai' && (
          <ResponsibleAI />
        )}

        {activeTab === 'judge' && (
          <JudgeMode
            onNavigateToTab={handleTabChange}
            onStartSimulatedTriage={handleStartSimulatedTriage}
          />
        )}
      </main>

      {/* Footer copyright */}
      <footer id="mama-footer" className="bg-[#0c0c0c] border-t border-white/10 py-12 mt-16 text-center z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 text-left">
          <div className="flex flex-col">
            <span className="text-[10px] tracking-[0.2em] uppercase text-[#555] mb-2">Platform</span>
            <span className="text-sm font-medium text-[#999]">MAMA® Maternal Gateway</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] tracking-[0.2em] uppercase text-[#555] mb-2">Ecosystem</span>
            <span className="text-sm font-medium text-[#999]">Intron Sahara & Google Gemini</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] tracking-[0.2em] uppercase text-[#555] mb-2">Build Standards</span>
            <span className="text-sm font-medium italic text-[#999]">Brutal Minim v2.0</span>
          </div>
          <div className="flex md:justify-end items-end">
            <span className="text-[10px] tracking-[0.1em] uppercase text-[#444]">
              © 2026 MAMA - ALL RIGHTS RESERVED.
            </span>
          </div>
        </div>
      </footer>

      {/* Sync History Modal */}
      {isSyncModalOpen && (
        <div id="sync-history-modal-overlay" className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
          <div id="sync-history-modal" className="bg-[#121612] border-2 border-emerald-500/30 text-[#F0F0F0] max-w-xl w-full max-h-[80vh] flex flex-col rounded-none shadow-2xl relative">
            
            {/* Header */}
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-zinc-950/40">
              <div className="flex items-center gap-2">
                <CheckCircle className="text-emerald-400" size={18} />
                <div className="text-left">
                  <h3 className="text-sm font-black uppercase tracking-[0.15em] text-white">Offline Synchronization Log</h3>
                  <p className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Verified Clinical Queue Sync Registry</p>
                </div>
              </div>
              <button
                onClick={() => setIsSyncModalOpen(false)}
                className="text-zinc-500 hover:text-white uppercase font-black tracking-widest text-[10px] cursor-pointer"
              >
                Close (X)
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              <p className="text-[11px] text-zinc-400 uppercase tracking-wide leading-relaxed bg-emerald-950/20 p-3 border border-emerald-900/30 text-left">
                Below is the dynamic verification trail of maternal intake sessions successfully pushed from local browser storage to the primary health records database.
              </p>

              {syncHistory.length === 0 ? (
                <div className="text-center py-12 border border-white/5 bg-zinc-950/20">
                  <RefreshCw size={24} className="text-zinc-600 animate-spin mx-auto mb-3" />
                  <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">No Sync Events Recorded</p>
                  <p className="text-[9px] text-zinc-500 uppercase mt-1">Sessions started online are routed immediately. Offline records register here on network recovery sync.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {syncHistory.map((entry) => (
                    <div key={entry.id} className="bg-zinc-950/40 border border-white/5 p-4 flex items-center justify-between gap-4 hover:border-white/10 transition-colors text-left">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-white uppercase">{entry.patientName}</span>
                          <span className="text-[8px] font-black uppercase bg-emerald-950 text-emerald-400 px-2 py-0.5 border border-emerald-500/10">SYNCED</span>
                        </div>
                        <p className="text-[9px] text-zinc-500 uppercase font-bold tracking-wide">
                          Session: {entry.conversationId} • Messages: {entry.messagesCount} • Risk: {entry.riskLevel}
                        </p>
                        <p className="text-[9px] text-zinc-400 font-mono">
                          Pushed: {new Date(entry.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <CheckCircle size={16} className="text-emerald-500" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-white/10 bg-zinc-950/40 flex items-center justify-between">
              <button
                onClick={() => {
                  if (window.confirm("Are you sure you want to clear the local synchronization history? This cannot be undone.")) {
                    setSyncHistory([]);
                    localStorage.removeItem('mama_sync_history');
                  }
                }}
                className="text-[9px] font-bold text-rose-500 hover:text-rose-400 uppercase tracking-widest cursor-pointer"
              >
                Clear Sync Trail
              </button>
              <div className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">
                MAMA SYNC ENGINE • SECURE TRANSFER PROTOCOL
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Visual Toast Notification Container */}
      <motion.div layout id="maternal-toast-container" className="fixed bottom-6 right-6 z-[150] max-w-sm w-full space-y-3 pointer-events-none">
        {toasts.length > 0 && (
          <motion.div layout className="pointer-events-auto flex items-center justify-between gap-2 px-2.5 py-1.5 bg-zinc-950/95 border border-white/10 shadow-lg">
            <span className="text-[8px] font-black uppercase tracking-[0.2em] text-zinc-400">
              Maternal Alert Feed
            </span>
            <div className="flex items-center gap-1.5">
              {/* Dropdown severity filter */}
              <select
                id="toast-severity-filter"
                value={alertFilter}
                onChange={(e) => {
                  playSubtleTapSound();
                  setAlertFilter(e.target.value as any);
                }}
                className="bg-zinc-900 border border-white/10 hover:border-white/20 text-zinc-300 text-[8px] font-black uppercase tracking-wider px-1 py-0.5 outline-none cursor-pointer rounded-none"
              >
                <option value="ALL">All</option>
                <option value="EMERGENCY">Emergency Only</option>
                <option value="ROUTINE">Routine Only</option>
              </select>

              {toasts.length > 3 && (
                <button
                  onClick={() => {
                    playSubtleTapSound();
                    setStackCollapsed(!stackCollapsed);
                  }}
                  className="px-2 py-0.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-[8px] font-black uppercase tracking-wider text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  {stackCollapsed ? 'Expand' : 'Collapse'}
                </button>
              )}
              <button
                id="mute-all-alerts-btn"
                onClick={() => {
                  playSubtleTapSound();
                  setIsToastSilent(!isToastSilent);
                }}
                className={`px-2 py-0.5 border text-[8px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  isToastSilent
                    ? 'bg-rose-950/40 text-rose-400 border-rose-500/30'
                    : 'bg-zinc-900 text-zinc-400 border-white/5 hover:border-white/20'
                }`}
              >
                {isToastSilent ? '🔊 Unmute All' : '🔇 Mute All'}
              </button>
              
              <button
                onClick={() => {
                  playSubtleTapSound();
                  setIsSettingsOpen(!isSettingsOpen);
                }}
                className={`px-2 py-0.5 border text-[8px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  isSettingsOpen 
                    ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/30' 
                    : 'bg-zinc-900 text-zinc-400 border-white/5 hover:border-white/20'
                }`}
                title="Customize sound profile and alert volumes"
              >
                ⚙️ Setup
              </button>
            </div>
          </motion.div>
        )}

        {toasts.length > 0 && isSettingsOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-auto bg-zinc-950/95 border border-white/10 p-3 text-left space-y-2.5 rounded-none shadow-xl"
          >
            <div className="flex items-center justify-between text-[8px] font-black text-zinc-400 uppercase tracking-widest border-b border-white/5 pb-1.5">
              <span>Alert Audio Configuration</span>
              <button 
                onClick={() => setIsSettingsOpen(false)}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[7px] font-bold text-zinc-500 uppercase">Volume: {Math.round(toastVolume * 100)}%</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={toastVolume}
                  onChange={(e) => setToastVolume(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer h-1 bg-zinc-800"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[7px] font-bold text-zinc-500 uppercase">Alert Tone Profile</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => { playSubtleTapSound(); setSoundProfile('BLEEP'); }}
                    className={`flex-1 py-0.5 text-[7px] font-black uppercase tracking-wider border rounded-none ${
                      soundProfile === 'BLEEP' 
                        ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/30' 
                        : 'bg-zinc-900 text-zinc-500 border-white/5 hover:text-zinc-400'
                    }`}
                  >
                    Bleep
                  </button>
                  <button
                    onClick={() => { playSubtleTapSound(); setSoundProfile('PULSE'); }}
                    className={`flex-1 py-0.5 text-[7px] font-black uppercase tracking-wider border rounded-none ${
                      soundProfile === 'PULSE' 
                        ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/30' 
                        : 'bg-zinc-900 text-zinc-500 border-white/5 hover:text-zinc-400'
                    }`}
                  >
                    Pulse
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <AnimatePresence mode="popLayout">
          {(() => {
            const filteredToasts = toasts.filter(t => {
              if (alertFilter === 'EMERGENCY') return t.isEmergency;
              if (alertFilter === 'ROUTINE') return !t.isEmergency;
              return true;
            });

            // Priority ordering: Ensure 'Emergency Override' alerts are positioned at the very top of the stack
            const emergencies = filteredToasts.filter(t => t.isEmergency);
            const nonEmergencies = filteredToasts.filter(t => !t.isEmergency);

            const renderedElements: React.ReactNode[] = [];

            // 1. Render all emergency alerts individually at the top of the stack (Safety First!)
            emergencies.forEach((toast) => {
              renderedElements.push(
                <MaternalToast
                  key={toast.id}
                  toast={toast}
                  conversations={conversations}
                  onFastTrack={handleFastTrack}
                  onDismiss={() => {
                    playSubtleTapSound();
                    setToasts(prev => prev.filter(t => t.id !== toast.id));
                  }}
                  onNavigateToTab={(tab) => {
                    playSubtleTapSound();
                    handleTabChange(tab);
                  }}
                />
              );
            });

            // 2. Render non-emergency alerts (grouped if there are 2 or more)
            if (nonEmergencies.length >= 2) {
              renderedElements.push(
                <NotificationGroupCard
                  key="non-emergency-group"
                  toasts={nonEmergencies}
                  onDismissToast={(id) => {
                    playSubtleTapSound();
                    setToasts(prev => prev.filter(t => t.id !== id));
                  }}
                  onNavigateToTab={(tab) => {
                    playSubtleTapSound();
                    handleTabChange(tab);
                  }}
                />
              );
            } else if (nonEmergencies.length === 1) {
              const singleToast = nonEmergencies[0];
              renderedElements.push(
                <MaternalToast
                  key={singleToast.id}
                  toast={singleToast}
                  conversations={conversations}
                  onFastTrack={handleFastTrack}
                  onDismiss={() => {
                    playSubtleTapSound();
                    setToasts(prev => prev.filter(t => t.id !== singleToast.id));
                  }}
                  onNavigateToTab={(tab) => {
                    playSubtleTapSound();
                    handleTabChange(tab);
                  }}
                />
              );
            }

            return renderedElements;
          })()}
        </AnimatePresence>

        {toasts.length > 0 && (
          <motion.div layout id="toast-volume-summary" className="pointer-events-auto flex flex-col gap-2.5 bg-zinc-950/95 p-3 border border-white/10 shadow-xl rounded-none">
            {/* 'Daily Alert Volume' Mini-Chart Visual Summary */}
            <div className="border-b border-white/5 pb-2.5 text-left">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[8px] font-black uppercase text-zinc-400 tracking-wider flex items-center gap-1">
                  <Activity size={10} className="text-emerald-500 animate-pulse" />
                  Daily Alert Volume
                </span>
                <span className="text-[8px] font-mono text-zinc-500 uppercase">
                  Weekly Total: {getDailyAlertVolume().reduce((sum, d) => sum + d.count, 0)}
                </span>
              </div>
              
              <div className="flex items-end justify-between h-[38px] px-1.5 gap-2 bg-zinc-900/40 border border-white/5 p-1 rounded-none">
                {getDailyAlertVolume().map((day, idx) => {
                  const maxCount = Math.max(...getDailyAlertVolume().map(d => d.count), 1);
                  const heightPercent = Math.min(100, Math.max(15, (day.count / maxCount) * 100));
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center group relative cursor-pointer">
                      {/* Interactive Tooltip on Hover */}
                      <div className="absolute bottom-full mb-1 bg-zinc-950 border border-white/10 text-[8px] font-bold text-emerald-400 px-1 py-0.5 rounded-none opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg">
                        {day.fullName}: {day.count} alerts
                      </div>
                      
                      {/* Visual bar graph column */}
                      <div className="w-full bg-zinc-950/60 rounded-none h-[22px] flex items-end">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${heightPercent}%` }}
                          transition={{ type: 'spring', stiffness: 100, damping: 15 }}
                          className={`w-full ${
                            day.count > 6 
                              ? 'bg-rose-500/80 group-hover:bg-rose-400' 
                              : day.count > 4 
                              ? 'bg-amber-500/80 group-hover:bg-amber-400' 
                              : 'bg-emerald-500/80 group-hover:bg-emerald-400'
                          } transition-colors`}
                        />
                      </div>
                      
                      {/* Day Label */}
                      <span className="text-[7px] font-black text-zinc-500 uppercase tracking-tighter mt-1">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              {toasts.length > 3 ? (
                <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider">
                  {stackCollapsed ? `+${toasts.length - 3} collapsed alerts` : 'All alerts expanded'}
                </span>
              ) : (
                <span className="text-[8px] font-bold text-zinc-600 uppercase tracking-wider">
                  Monitor active
                </span>
              )}
              <div className="ml-auto">
                <button
                  id="dismiss-all-toasts-btn"
                  onClick={() => {
                    playSubtleTapSound();
                    setToasts([]);
                  }}
                  className="px-3 py-1 bg-zinc-950 hover:bg-zinc-900 text-rose-500 border border-white/10 text-[8px] uppercase tracking-widest font-black rounded-none cursor-pointer hover:border-rose-500/40 transition-colors"
                >
                  Dismiss All ({toasts.length})
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>

    </div>
  );
}

// Subtle low-frequency 'tap' audio feedback effect using the Web Audio API
const playSubtleTapSound = () => {
  if (typeof window === 'undefined') return;
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    // Low-frequency 'tap' sound (130 Hz dropping down to 40 Hz)
    osc.frequency.setValueAtTime(130, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.08);
    
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
    
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.08);
  } catch (e) {
    console.log("Tap audio feedback deferred:", e);
  }
};

// Interactive Individual Maternal Toast Notification Component
interface MaternalToastProps {
  key?: any;
  toast: any;
  onDismiss: () => void;
  onNavigateToTab: (tab: string) => void;
  isGrouped?: boolean;
  onFastTrack?: (toast: any) => Promise<void> | void;
  conversations?: ConversationState[];
}

function MaternalToast({ 
  toast, 
  onDismiss, 
  onNavigateToTab, 
  isGrouped = false,
  onFastTrack,
  conversations = []
}: MaternalToastProps) {
  const [dismissMode, setDismissMode] = useState<'10S' | '30S' | 'MANUAL'>('10S');
  const [timeLeft, setTimeLeft] = useState(10000); // Dynamic total lifetime
  const [isHovered, setIsHovered] = useState(false);
  const [isPeekOpen, setIsPeekOpen] = useState(false);
  const [isFastTracking, setIsFastTracking] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isCalling, setIsCalling] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  useEffect(() => {
    if (isHovered || isPeekOpen || dismissMode === 'MANUAL') return;

    const interval = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 100));
    }, 100);

    return () => clearInterval(interval);
  }, [isHovered, isPeekOpen, dismissMode]);

  useEffect(() => {
    if (dismissMode === 'MANUAL') return;
    if (timeLeft <= 0) {
      onDismiss();
    }
  }, [timeLeft, dismissMode, onDismiss]);

  const handleDismissModeChange = (mode: '10S' | '30S' | 'MANUAL') => {
    setDismissMode(mode);
    if (mode === '10S') {
      setTimeLeft(10000);
    } else if (mode === '30S') {
      setTimeLeft(30000);
    } else {
      setTimeLeft(9999999); // infinite placeholder
    }
  };

  const totalDuration = dismissMode === '10S' ? 10000 : dismissMode === '30S' ? 30000 : 1;
  const progress = dismissMode === 'MANUAL' ? 100 : (timeLeft / totalDuration) * 100;

  // Priority Level mapping based on safety attributes and keyword metrics
  const getPriority = (t: any) => {
    if (t.isEmergency) {
      return { level: 'High', color: 'bg-rose-950/80 text-rose-400 border-rose-500/40' };
    }
    const concernLower = t.concern.toLowerCase();
    if (
      concernLower.includes('rupture') || 
      concernLower.includes('pain') || 
      concernLower.includes('contraction') || 
      concernLower.includes('fever') ||
      concernLower.includes('cramp')
    ) {
      return { level: 'Medium', color: 'bg-amber-950/80 text-amber-400 border-amber-500/30' };
    }
    return { level: 'Routine', color: 'bg-emerald-950/80 text-emerald-400 border-emerald-500/30' };
  };

  const priority = getPriority(toast);

  const getPatientVitals = () => {
    const pName = (toast.patient || '').toLowerCase();
    if (pName.includes('bisi')) {
      return {
        gestation: '34 Weeks (Pre-term)',
        bp: '142/91 mmHg (Mild Hypertension)',
        hr: '98 bpm (Mild Tachycardia)',
        critical: 'Heavy active bleeding with lightheadedness and severe dizziness.'
      };
    }
    if (pName.includes('chioma')) {
      return {
        gestation: '38 Weeks (Term)',
        bp: '168/108 mmHg (Critical Hypertension/Preeclampsia!)',
        hr: '88 bpm (Normal)',
        critical: 'Severe bilateral headaches, sudden blurry vision, and pedal edema.'
      };
    }
    if (pName.includes('amina')) {
      return {
        gestation: '29 Weeks (Very Pre-term)',
        bp: '118/76 mmHg (Normal)',
        hr: '112 bpm (Sinus Tachycardia)',
        critical: 'Sudden premature rupture of membranes (PROM) with contractions every 4 min.'
      };
    }
    if (pName.includes('fatima')) {
      return {
        gestation: '32 Weeks (Pre-term)',
        bp: '120/80 mmHg (Normal)',
        hr: '82 bpm (Normal)',
        critical: 'Decreased fetal activity for >12 hours with worsening lower uterine cramping.'
      };
    }
    return {
      gestation: toast.gestation || '30 Weeks',
      bp: '125/82 mmHg (Stable)',
      hr: '90 bpm',
      critical: `Active obstetric monitoring needed for logged symptom: "${toast.concern}"`
    };
  };

  const patientVitals = getPatientVitals();

  const handleSaveClinicianNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setIsSavingNote(true);
    playSubtleTapSound();
    try {
      const res = await fetch(`/api/conversations/${toast.conversationId || 'CONV-DEMO-001'}/note`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: noteText })
      });
      if (res.ok) {
        if (!toast.relevantContext) {
          toast.relevantContext = [];
        }
        toast.relevantContext.push(`Clinician Note: ${noteText}`);
        setNoteText('');
        const badge = document.getElementById(`saved-note-badge-${toast.id}`);
        if (badge) {
          badge.classList.remove('opacity-0');
          setTimeout(() => badge.classList.add('opacity-0'), 2500);
        }
      }
    } catch (err) {
      console.error('Failed to save clinician note:', err);
    } finally {
      setIsSavingNote(false);
    }
  };

  const getPulsePriorityClass = () => {
    if (priority.level === 'High') {
      return 'pulse-priority-high border-rose-600 shadow-[0_0_15px_rgba(225,29,72,0.4)]';
    } else if (priority.level === 'Medium') {
      return 'pulse-priority-medium border-amber-500/60 shadow-lg';
    } else {
      return 'pulse-priority-routine border-emerald-500/60 shadow-md';
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsPeekOpen(prev => !prev);
  };

  const pressTimerRef = React.useRef<any>(null);

  const handleTouchStart = () => {
    pressTimerRef.current = setTimeout(() => {
      setIsPeekOpen(prev => !prev);
    }, 600);
  };

  const handleTouchEnd = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
    }
  };

  const handleFastTrackClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsFastTracking(true);
    if (onFastTrack) {
      await onFastTrack(toast);
    }
    setIsFastTracking(false);
  };

  // Find matching conversation or generate realistic ones for a robust simulation fallback
  const getPeekMessages = () => {
    const matchedConv = conversations?.find((c: any) => 
      c.id === toast.conversationId || 
      (toast.patient && c.messages?.some((m: any) => m.content?.toLowerCase().includes(toast.patient.toLowerCase())))
    );

    if (matchedConv && matchedConv.messages && matchedConv.messages.length > 0) {
      return matchedConv.messages.slice(-3);
    }

    const patientNameLower = (toast.patient || '').toLowerCase();
    if (patientNameLower.includes('bisi')) {
      return [
        { role: 'user', content: 'Please help, my wife Bisi Adeleke is 34 weeks pregnant and bleeding heavily.' },
        { role: 'assistant', content: 'I understand this is very critical. Is she experiencing abdominal pain or dizziness?' },
        { role: 'user', content: 'Yes, she is extremely dizzy and cannot stand up. The bleeding is active.' }
      ];
    }
    if (patientNameLower.includes('chioma')) {
      return [
        { role: 'user', content: 'My wife Chioma has a very severe headache and swollen legs.' },
        { role: 'assistant', content: 'A persistent severe headache and leg swelling at 38 weeks can be a sign of preeclampsia. Any blurred vision?' },
        { role: 'user', content: 'Yes, she said her eyes are a bit blurry. Her BP was high last week too.' }
      ];
    }
    if (patientNameLower.includes('amina')) {
      return [
        { role: 'user', content: 'Amina Yusuf is 29 weeks pregnant and her water broke suddenly. Painful contractions started.' },
        { role: 'assistant', content: 'Rupture of membranes at 29 weeks is premature. How frequent are the contractions?' },
        { role: 'user', content: 'They are coming every 4 minutes and are extremely painful.' }
      ];
    }
    if (patientNameLower.includes('fatima')) {
      return [
        { role: 'user', content: 'Fatima Bello is 32 weeks pregnant and hasn\'t felt the baby move since morning.' },
        { role: 'assistant', content: 'Decreased fetal movement with severe cramping requires immediate monitoring. Is there bleeding?' },
        { role: 'user', content: 'No bleeding yet, but the abdominal cramping is getting worse.' }
      ];
    }

    return [
      { role: 'user', content: `Intake records requested for patient ${toast.patient}.` },
      { role: 'assistant', content: 'MAMA system has processed the obstetric emergency alert.' },
      { role: 'user', content: `Active symptoms logged: ${toast.concern}` }
    ];
  };

  const peekMessages = getPeekMessages();

  return (
    <motion.div
      layout
      initial={isGrouped ? { opacity: 0, y: 10 } : { opacity: 0, x: 80 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: 80 }}
      transition={{ type: 'spring', damping: 25, stiffness: 220 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onContextMenu={handleContextMenu}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      id={`toast-card-${toast.id}`}
      style={{ 
        zIndex: toast.isEmergency ? 160 : 140,
        opacity: (!toast.isEmergency && timeLeft < 7000 && !isHovered && !isPeekOpen) ? 0.45 : 1,
        filter: (!toast.isEmergency && timeLeft < 7000 && !isHovered && !isPeekOpen) ? 'grayscale(40%)' : 'none',
        transition: 'opacity 0.6s ease-in-out, filter 0.6s ease-in-out, transform 0.3s'
      }}
      className={`pointer-events-auto relative flex flex-col gap-1.5 transition-all duration-300 cursor-help select-none ${
        isGrouped 
          ? 'bg-zinc-950/60 border border-white/5 hover:border-white/10 p-3 rounded-xl' 
          : `bg-[#140c0c] border-2 p-4 pl-6 text-left rounded-none ${getPulsePriorityClass()}`
      } focus-within:ring-2 focus-within:ring-emerald-500/80 focus-within:border-emerald-500 focus-within:shadow-[0_0_25px_rgba(16,185,129,0.5)] focus-within:scale-[1.015]`}
    >
      {/* Dynamic Vertical Progress Bar on the absolute left edge. Animation pauses completely on hover or peek */}
      <div className="absolute left-0 top-0 bottom-0 w-[4px] bg-zinc-900/60">
        <div
          className={`absolute left-0 bottom-0 w-full origin-bottom ${
            (isHovered || isPeekOpen) ? 'opacity-70' : 'transition-all duration-100'
          } ${
            priority.level === 'High' ? 'bg-rose-500' : priority.level === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'
          }`}
          style={{ height: `${progress}%` }}
        />
      </div>

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap text-left">
          <AlertTriangle className={priority.level === 'High' ? 'text-rose-500 animate-pulse' : priority.level === 'Medium' ? 'text-amber-500' : 'text-emerald-500'} size={14} />
          <span className="text-[9px] font-black uppercase tracking-[0.15em] text-white">
            {priority.level === 'High' ? 'Emergency Override' : 'Maternal Alert'}
          </span>
          
          {/* Risk Score Trend Indicator */}
          <div className="inline-flex items-center gap-0.5 bg-rose-950/40 px-1.5 py-0.5 border border-rose-500/20 rounded">
            <TrendingUp size={10} className="text-rose-400 animate-bounce" />
            <span className="text-[8px] font-extrabold text-rose-400 uppercase tracking-tight">
              {priority.level === 'High' ? '↑ Risk +5' : priority.level === 'Medium' ? '↑ Risk +2' : '↑ Risk +1'}
            </span>
          </div>

          {/* Auto-Dismiss Delay Control inside toast header */}
          <select
            value={dismissMode}
            onChange={(e) => {
              e.stopPropagation();
              playSubtleTapSound();
              handleDismissModeChange(e.target.value as any);
            }}
            className="bg-zinc-900 border border-white/10 hover:border-white/20 text-zinc-400 text-[7px] font-black uppercase tracking-tight px-1 py-0.5 outline-none cursor-pointer rounded"
            title="Auto-Dismiss Mode Delay"
          >
            <option value="10S">10s Auto</option>
            <option value="30S">30s Auto</option>
            <option value="MANUAL">Manual</option>
          </select>

          {isHovered && (
            <span className="text-[7px] font-extrabold bg-zinc-850 text-amber-500 border border-amber-500/30 px-1 py-0.5 tracking-wider uppercase rounded">
              ⏸ Paused
            </span>
          )}
        </div>
        
        {/* Dynamic 'Priority Level' Tag mapped to risk status */}
        <span className={`text-[8px] font-black px-1.5 py-0.5 border tracking-wider uppercase rounded-md shrink-0 ${priority.color}`}>
          {priority.level}
        </span>
      </div>

      <div className="space-y-1 text-left">
        <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-1 mb-1 flex-wrap">
          <h4 className="text-xs font-black text-white uppercase tracking-wide">
            Patient: {toast.patient} ({toast.gestation})
          </h4>
          <div className="flex items-center gap-1.5">
            {/* Call Patient Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                playSubtleTapSound();
                setIsCalling(!isCalling);
              }}
              className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 shrink-0 border cursor-pointer ${
                isCalling 
                  ? 'bg-rose-950/40 text-rose-400 border-rose-500/30'
                  : 'bg-emerald-950/40 text-emerald-400 border-emerald-500/20 hover:bg-emerald-900/40'
              }`}
              title="Initiate Immediate VoIP Connection"
            >
              <Phone size={8} className={isCalling ? 'animate-bounce' : ''} />
              <span>{isCalling ? 'Ringing...' : 'Call'}</span>
            </button>

            {/* Clinical Summary Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                playSubtleTapSound();
                setIsSummaryOpen(!isSummaryOpen);
              }}
              className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 shrink-0 border cursor-pointer ${
                isSummaryOpen
                  ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/30'
                  : 'bg-zinc-900 text-zinc-400 border-white/10 hover:bg-zinc-800'
              }`}
              title="Expand LLM Clinical Summary"
            >
              <Sparkles size={8} />
              <span>Summary</span>
            </button>
          </div>
        </div>

        {/* Ringing Connection Active Overlay */}
        {isCalling && (
          <div className="mt-1 p-2 bg-emerald-950/80 border border-emerald-500/30 rounded-none text-left flex items-center justify-between animate-pulse">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
              <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1">
                <Phone size={8} className="animate-bounce" /> Connection Active...
              </span>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setIsCalling(false); }}
              className="text-[8px] font-black text-rose-400 hover:text-rose-300 uppercase underline cursor-pointer"
            >
              Hang Up
            </button>
          </div>
        )}

        {/* LLM Patient Summary Panel */}
        {isSummaryOpen && (
          <div className="mt-1 p-2.5 bg-zinc-950 border border-emerald-500/30 rounded-none text-left space-y-1.5 animate-slide-in">
            <div className="text-[7.5px] font-black text-emerald-400 uppercase tracking-widest border-b border-white/5 pb-0.5 mb-1 flex items-center gap-1">
              <Sparkles size={8} /> MAMA-LLM Patient Summary Extract
            </div>
            <ul className="list-disc list-inside text-[8.5px] text-zinc-300 space-y-1 uppercase font-semibold leading-relaxed">
              <li><span className="text-zinc-500">Gestation:</span> {patientVitals.gestation}</li>
              <li><span className="text-zinc-500">Blood Pressure:</span> {patientVitals.bp}</li>
              <li><span className="text-zinc-500">Heart Rate:</span> {patientVitals.hr}</li>
              <li><span className="text-zinc-500">Obstetric Vitals Extract:</span> <span className="text-amber-400 font-black">{patientVitals.critical}</span></li>
            </ul>
          </div>
        )}

        <p className="text-[10px] text-zinc-300 leading-normal uppercase">
          {toast.concern}
        </p>
        <span className="text-[7px] font-bold text-zinc-500 uppercase tracking-wider block">
          💡 Right-click / Long-press to Peek Session history
        </span>
      </div>

      {/* Peek View Component Expansion */}
      {isPeekOpen && (
        <div className="mt-2.5 p-3 bg-zinc-950/90 border border-emerald-500/30 rounded-none space-y-2 text-left animate-slide-in">
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-1.5">
            <span className="text-[9px] font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1">
              <Sparkles size={10} className="text-emerald-400" />
              Intake Session Peek (Last 3)
            </span>
            <button 
              onClick={(e) => { e.stopPropagation(); setIsPeekOpen(false); }}
              className="text-[9px] text-zinc-400 hover:text-white uppercase font-black cursor-pointer"
            >
              Hide
            </button>
          </div>
          <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
            {peekMessages.map((m: any, idx: number) => (
              <div key={idx} className="text-[10px] space-y-0.5">
                <span className={`font-black uppercase tracking-wider text-[8px] ${m.role === 'user' ? 'text-zinc-400' : 'text-emerald-400'}`}>
                  {m.role === 'user' ? 'Patient' : 'MAMA Assistant'}:
                </span>
                <p className="text-zinc-300 italic font-light leading-snug">"{m.content}"</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Notes Input Form */}
      <form onSubmit={handleSaveClinicianNote} className="mt-2 pt-2 border-t border-white/5 space-y-1.5 text-left">
        <div className="flex items-center justify-between">
          <span className="text-[8px] font-black text-zinc-400 uppercase tracking-widest">
            Clinician Quick Notes
          </span>
          <span 
            id={`saved-note-badge-${toast.id}`} 
            className="text-[7.5px] font-black text-emerald-400 uppercase tracking-wider opacity-0 transition-opacity duration-300"
          >
            ✓ Saved to Database
          </span>
        </div>
        <div className="flex gap-1.5">
          <input
            type="text"
            placeholder="Log observations, advice or dispatch notes..."
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 bg-zinc-950 border border-white/10 hover:border-white/20 focus:border-emerald-500 text-[9px] text-zinc-200 px-2 py-1 outline-none rounded-none uppercase font-semibold"
          />
          <button
            type="submit"
            disabled={isSavingNote || !noteText.trim()}
            className="px-2.5 py-1 bg-emerald-950 text-emerald-400 border border-emerald-500/30 text-[8.5px] font-black uppercase tracking-wider rounded-none hover:bg-emerald-900/40 disabled:opacity-50 disabled:pointer-events-none shrink-0 cursor-pointer"
          >
            {isSavingNote ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>

      <div className="flex items-center justify-between border-t border-white/5 pt-2 mt-1">
        <span className="text-[8px] font-mono text-zinc-500">
          Logged: {toast.timestamp}
        </span>
        <div className="flex items-center gap-3">
          <button
            onClick={onDismiss}
            className="text-zinc-500 hover:text-white uppercase font-black text-[9px] cursor-pointer"
            title="Dismiss Alert"
          >
            Dismiss
          </button>
          
          {/* Fast Track Action Button */}
          <button
            onClick={handleFastTrackClick}
            disabled={isFastTracking}
            className="text-[9px] font-black uppercase text-amber-400 hover:text-amber-300 tracking-wider flex items-center gap-1 cursor-pointer bg-amber-950/40 border border-amber-500/30 px-2 py-0.5 hover:bg-amber-900/40 transition-colors"
            title="Fast Track Patient to Top of Queue"
          >
            <Zap size={10} className={`${isFastTracking ? 'animate-spin' : 'animate-pulse text-amber-400'}`} />
            <span>{isFastTracking ? 'Fast-Tracking...' : 'Fast Track'}</span>
          </button>

          <button
            onClick={() => {
              onNavigateToTab('health-worker');
            }}
            className="text-[9px] font-black uppercase text-emerald-400 hover:text-emerald-300 tracking-wider flex items-center gap-1 cursor-pointer"
          >
            <span>Triage Queue</span>
            <span>→</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// Expandable Unified Notification Group Card Component
interface NotificationGroupCardProps {
  key?: any;
  toasts: any[];
  onDismissToast: (id: string) => void;
  onNavigateToTab: (tab: string) => void;
}

function NotificationGroupCard({ toasts, onDismissToast, onNavigateToTab }: NotificationGroupCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div
      layout
      className="pointer-events-auto bg-[#140c0c] border-2 border-amber-500/40 shadow-xl rounded-none p-4 flex flex-col gap-3 transition-all duration-300 text-left relative"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center justify-center text-amber-500">
            <Layers size={16} />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-500">
              Notification Group
            </span>
            <span className="text-[8px] font-extrabold text-zinc-500 uppercase tracking-wide">
              {toasts.length} Active Alerts Joined
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              playSubtleTapSound();
              setIsExpanded(!isExpanded);
            }}
            className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-white text-[9px] font-black uppercase tracking-wider rounded border border-white/10 cursor-pointer transition-colors"
          >
            {isExpanded ? 'Collapse' : `Expand (${toasts.length})`}
          </button>
          <button
            onClick={() => {
              playSubtleTapSound();
              toasts.forEach(t => onDismissToast(t.id));
            }}
            className="text-zinc-500 hover:text-white uppercase font-black text-[9px] cursor-pointer ml-1"
            title="Dismiss All Grouped Notifications"
          >
            Dismiss All
          </button>
        </div>
      </div>

      {!isExpanded ? (
        <div className="bg-zinc-950/40 p-2.5 rounded border border-white/5 text-[9px] text-zinc-400 uppercase tracking-wide leading-relaxed">
          <span className="font-extrabold text-zinc-500">Grouping: </span>
          {toasts.map(t => t.patient).join(', ')}
        </div>
      ) : (
        <div className="space-y-3 pt-2 border-t border-white/5">
          {toasts.map((toast) => (
            <MaternalToast
              key={toast.id}
              toast={toast}
              isGrouped={true}
              onDismiss={() => onDismissToast(toast.id)}
              onNavigateToTab={onNavigateToTab}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}
