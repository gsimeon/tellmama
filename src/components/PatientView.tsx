/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, BrainCircuit, ShieldAlert, CheckCircle, HelpCircle, User, Activity, ArrowRight, CornerDownLeft, Volume2, Info, Download, Copy, AlertTriangle, Search, Check, Printer, FileText } from 'lucide-react';
import { ConversationState, Message } from '../types';

interface PatientViewProps {
  conversation: ConversationState | null;
  onSendMessage: (text: string, simulatedAudioName?: string, isVoice?: boolean) => void;
  onGrantConsent: (consent: 'GRANTED' | 'DECLINED') => void;
  onStartNewSession: () => void;
  onEmergencyOverride?: () => void;
  isAnalyzing: boolean;
  patientName?: string;
}

export default function PatientView({
  conversation,
  onSendMessage,
  onGrantConsent,
  onStartNewSession,
  onEmergencyOverride,
  isAnalyzing,
  patientName
}: PatientViewProps) {
  const [textInput, setTextInput] = useState('');
  const [micState, setMicState] = useState<'IDLE' | 'LISTENING' | 'TRANSCRIBING' | 'THINKING'>('IDLE');
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [playProgress, setPlayProgress] = useState(0);
  const [simulatedDecibel, setSimulatedDecibel] = useState(62);
  const [lastSavedTime, setLastSavedTime] = useState<string>(() => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  });
  const [searchText, setSearchText] = useState('');
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [languageFilter, setLanguageFilter] = useState('all');
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [isQuickTipsOpen, setIsQuickTipsOpen] = useState(false);
  const [recordingTimeLeft, setRecordingTimeLeft] = useState(30);
  const [manualLanguageOverride, setManualLanguageOverride] = useState<string>('AUTO');
  const [showInactivityAlert, setShowInactivityAlert] = useState(false);
  const [sessionDurationSeconds, setSessionDurationSeconds] = useState(0);
  const [forceLongSession, setForceLongSession] = useState(false);

  useEffect(() => {
    setSessionDurationSeconds(0);
    setForceLongSession(false);
  }, [conversation?.id]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSessionDurationSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getEffectiveSessionTime = () => {
    return forceLongSession ? 924 : sessionDurationSeconds;
  };

  const isSessionOvertime = forceLongSession || sessionDurationSeconds >= 900;

  const formattedSessionTime = () => {
    const totalSecs = getEffectiveSessionTime();
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Auto-scroll is assisted by smooth updates
  useEffect(() => {
    if (conversation?.messages?.length) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [conversation?.messages?.length, isAnalyzing, micState]);

  // Session Health Score analysis utility
  const calculateSessionHealthScore = () => {
    if (!conversation) return { score: 0, checked: { gestation: false, symptoms: false, history: false, vitals: false } };
    const text = conversation.messages.map(m => m.content.toLowerCase()).join(' ');
    const checked = {
      gestation: /(\bweeks?\b|\bgestation\b|\bpregnant\b|\btrimester\b|\bmonths?\b|\bpregnancy\b)/i.test(text),
      symptoms: /(\bheadache\b|\bbleed\b|\bswollen\b|\bfever\b|\bfluid\b|\bpain\b|\bvomit\b|\bcramp\b|\bvision\b|\bseizure\b)/i.test(text),
      history: /(\bhistory\b|\bprevious\b|\bchild\b|\bbirth\b|\bparity\b|\bgravida\b|\bage\b|\bchildbirth\b)/i.test(text),
      vitals: /(\bBP\b|\bblood pressure\b|\bmmhg\b|\bkg\b|\bweight\b|\btemperature\b)/i.test(text)
    };
    let scoreCount = 0;
    if (checked.gestation) scoreCount += 25;
    if (checked.symptoms) scoreCount += 25;
    if (checked.history) scoreCount += 25;
    if (checked.vitals) scoreCount += 25;
    return { score: scoreCount, checked };
  };

  // Browser & layout inactivity alert (5 minutes of idle)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    let inactivityTimeout: NodeJS.Timeout;

    const resetInactivityTimer = () => {
      if (inactivityTimeout) clearTimeout(inactivityTimeout);
      inactivityTimeout = setTimeout(() => {
        setShowInactivityAlert(true);
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification("MAMA Urgently Awaiting Input", {
              body: "Attention: Urgently complete maternal health intake session to finalize report.",
              tag: "mama-inactivity"
            });
          } catch (e) {
            console.error(e);
          }
        }
      }, 300000); // 5 minutes (300,000 ms)
    };

    resetInactivityTimer();

    window.addEventListener('mousemove', resetInactivityTimer);
    window.addEventListener('keydown', resetInactivityTimer);
    window.addEventListener('click', resetInactivityTimer);

    return () => {
      if (inactivityTimeout) clearTimeout(inactivityTimeout);
      window.removeEventListener('mousemove', resetInactivityTimer);
      window.removeEventListener('keydown', resetInactivityTimer);
      window.removeEventListener('click', resetInactivityTimer);
    };
  }, [conversation?.messages?.length]);

  const getAggregatedRedFlags = () => {
    if (!conversation) return [];
    const detected: string[] = [];
    conversation.messages.forEach(msg => {
      const content = msg.content.toLowerCase();
      if (content.includes('bleed') || content.includes('bleeding') || content.includes('hemorrhage')) {
        detected.push('Gestational Bleeding / Hemorrhage');
      }
      if (content.includes('headache') || content.includes('isi m na-awa m')) {
        detected.push('Severe Preeclampsia Headache');
      }
      if (content.includes('swollen') || content.includes('edema') || content.includes('legs swollen')) {
        detected.push('Peripheral Edema (Swollen Limbs)');
      }
      if (content.includes('fever') || content.includes('hot body') || content.includes('body hot')) {
        detected.push('Maternal Pyrexia (High Fever)');
      }
      if (content.includes('fluid') || content.includes('gush') || content.includes('water break') || content.includes('rupture')) {
        detected.push('Amniotic Fluid Leak / PROM');
      }
      if (content.includes('vision') || content.includes('blurry')) {
        detected.push('Visual Disturbances');
      }
      if (content.includes('seizure') || content.includes('convulsion')) {
        detected.push('Eclamptic Seizures / Convulsions');
      }
      if (content.includes('abdominal pain') || content.includes('severe pain') || content.includes('cramp')) {
        detected.push('Severe Abdominal Pain / Uterine Tenderness');
      }
    });
    return Array.from(new Set(detected));
  };

  const handleCopyTranscript = (msgId: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedMessageId(msgId);
        setTimeout(() => setCopiedMessageId(null), 2000);
      }).catch(err => {
        console.error('Failed to copy text: ', err);
      });
    }
  };

  const isRedFlagMessage = (content: string): boolean => {
    const normalized = content.toLowerCase();
    const redFlagKeywords = [
      'bleed', 'bleeding', 'hemorrhage',
      'severe headache', 'headache', 'isi m na-awa m',
      'swollen', 'legs swollen', 'peripheral edema', 'edema',
      'fever', 'hot body', 'body hot',
      'fluid', 'gush', 'water break', 'rupture',
      'vision', 'blurry',
      'seizure', 'convulsion',
      'abdominal pain', 'severe pain', 'cramp'
    ];
    return redFlagKeywords.some(keyword => normalized.includes(keyword));
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (micState === 'LISTENING') {
      interval = setInterval(() => {
        setSimulatedDecibel(Math.floor(Math.random() * 26) + 52);
      }, 150);
    } else {
      setSimulatedDecibel(0);
    }
    return () => clearInterval(interval);
  }, [micState]);

  const [voiceGender, setVoiceGender] = useState<'female' | 'male'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('mama_tts_gender') as 'female' | 'male') || 'female';
    }
    return 'female';
  });
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      return parseFloat(localStorage.getItem('mama_tts_speed') || '1.0');
    }
    return 1.0;
  });
  const [ttsVolume, setTtsVolume] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      return parseFloat(localStorage.getItem('mama_tts_volume') || '1.0');
    }
    return 1.0;
  });
  const [bufferingMessageId, setBufferingMessageId] = useState<string | null>(null);

  const [lastSpokenMessageId, setLastSpokenMessageId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);

  const mapLanguageToTTS = (detectedLanguage: string): { lang: string; rate: number; pitch: number; voiceKeywords: string[] } => {
    const norm = (detectedLanguage || '').toLowerCase();
    const basePitch = voiceGender === 'male' ? 0.85 : 1.05;
    if (norm.includes('pidgin')) {
      return {
        lang: 'en-NG',
        rate: 0.88,
        pitch: basePitch,
        voiceKeywords: ['nigeria', 'ng', 'africa', 'en-ng']
      };
    } else if (norm.includes('yoruba')) {
      return {
        lang: 'yo-NG',
        rate: 0.90,
        pitch: basePitch,
        voiceKeywords: ['yoruba', 'yo', 'ng', 'yo-ng']
      };
    } else if (norm.includes('igbo')) {
      return {
        lang: 'ig-NG',
        rate: 0.90,
        pitch: basePitch,
        voiceKeywords: ['igbo', 'ig', 'ng', 'ig-ng']
      };
    } else {
      return {
        lang: 'en-GB',
        rate: 0.95,
        pitch: basePitch,
        voiceKeywords: ['gb', 'uk', 'english', 'en-gb']
      };
    }
  };

  const handlePlayRecording = (msgId: string, text: string, msgDetectedLang?: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    if (playingMessageId === msgId || bufferingMessageId === msgId) {
      window.speechSynthesis.cancel();
      setPlayingMessageId(null);
      setBufferingMessageId(null);
      setPlayProgress(0);
      return;
    }
    
    window.speechSynthesis.cancel();
    setPlayingMessageId(null);
    setBufferingMessageId(msgId);
    setPlayProgress(0);

    // Simulate clinical digital voice buffer loading/downloading state (600ms)
    setTimeout(() => {
      setBufferingMessageId((currentId) => {
        if (currentId !== msgId) return currentId; // If changed or cancelled in-flight
        
        setPlayingMessageId(msgId);

        const utterance = new SpeechSynthesisUtterance(text);
        const ttsMeta = mapLanguageToTTS(msgDetectedLang || 'English');
        
        utterance.lang = ttsMeta.lang;
        utterance.rate = ttsMeta.rate * playbackSpeed;
        utterance.pitch = ttsMeta.pitch;
        utterance.volume = ttsVolume;

        // Try finding matching voice on the platform with both language & gender criteria
        const voices = window.speechSynthesis.getVoices();
        const genderKeywords = voiceGender === 'female' 
          ? ['female', 'woman', 'susan', 'zira', 'hazel', 'heera', 'haruka', 'samantha', 'kyoko', 'victoria', 'moira', 'tessa', 'melina', 'karen', 'soft', 'google', 'natural']
          : ['male', 'man', 'guy', 'david', 'george', 'mark', 'ravi', 'thomas', 'daniel', 'oliver', 'richard', 'sergei', 'premium'];

        let matchedVoice = voices.find(v => {
          const vName = v.name.toLowerCase();
          const vLang = v.lang.toLowerCase();
          const matchesLang = ttsMeta.voiceKeywords.some(keyword => vName.includes(keyword) || vLang.includes(keyword));
          const matchesGender = genderKeywords.some(gKey => vName.includes(gKey));
          return matchesLang && matchesGender;
        });

        if (!matchedVoice) {
          // Fallback 1: match language only
          matchedVoice = voices.find(v => {
            const vName = v.name.toLowerCase();
            const vLang = v.lang.toLowerCase();
            return ttsMeta.voiceKeywords.some(keyword => vName.includes(keyword) || vLang.includes(keyword));
          });
        }

        if (matchedVoice) {
          utterance.voice = matchedVoice;
        } else {
          const fallbackVoice = voices.find(v => v.lang.toLowerCase().startsWith(ttsMeta.lang.split('-')[0].toLowerCase()));
          if (fallbackVoice) {
            utterance.voice = fallbackVoice;
          }
        }
        
        const durationSim = Math.max(1500, (text.length * 65) / playbackSpeed);
        const start = Date.now();
        const progressInterval = setInterval(() => {
          setPlayProgress(() => {
            const elapsed = Date.now() - start;
            const pct = Math.min(100, Math.round((elapsed / durationSim) * 100));
            if (pct >= 100) {
              clearInterval(progressInterval);
              setPlayingMessageId(null);
              return 0;
            }
            return pct;
          });
        }, 100);

        utterance.onend = () => {
          clearInterval(progressInterval);
          setPlayingMessageId(null);
          setPlayProgress(0);
        };

        utterance.onerror = () => {
          clearInterval(progressInterval);
          setPlayingMessageId(null);
          setPlayProgress(0);
        };

        window.speechSynthesis.speak(utterance);
        return null;
      });
    }, 600);
  };

  // Auto-audible voice feedback in patient's detected dialect
  useEffect(() => {
    if (!conversation || !autoSpeak || typeof window === 'undefined' || !window.speechSynthesis) return;
    const messages = conversation.messages;
    if (messages.length === 0) return;
    const lastMsg = messages[messages.length - 1];

    if (lastMsg.role === 'assistant' && lastMsg.id !== lastSpokenMessageId && playingMessageId !== lastMsg.id) {
      setLastSpokenMessageId(lastMsg.id);
      
      // Determine patient language from conversation history to speak in exact matching dialect!
      const lastPatientMsg = [...messages].reverse().find(m => m.role === 'user');
      const targetLang = lastPatientMsg?.detectedLanguage || 'English';
      
      handlePlayRecording(lastMsg.id, lastMsg.content, targetLang);
    }
  }, [conversation?.messages, autoSpeak]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages, isAnalyzing, micState]);

  if (!conversation) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Activity className="text-zinc-300 animate-pulse mb-4" size={48} />
        <p className="text-zinc-600 font-medium">Initializing MAMA intake session...</p>
      </div>
    );
  }

  const handleDownloadSessionLog = () => {
    if (!conversation) return;
    
    const formattedDate = new Date().toISOString().slice(0, 10);
    const titleLine = `=== MAMA CLINICAL INTAKE SESSION LOG ===\n`;
    const metadataLine = `Session ID: ${conversation.id}\nDate: ${formattedDate}\nRisk Level: ${conversation.riskLevel || 'NOT SPECIFIED'}\nLanguage Mix: ${conversation.languageMix?.join(' + ') || 'Not specified'}\nGestational Age: ${conversation.gestationalAge || 'Not specified'}\n\n`;
    
    const transcriptLines = conversation.messages.map(msg => {
      const roleName = msg.role === 'user' ? 'PATIENT/COMMUNITY' : 'MAMA ASSISTANT';
      const detectedLang = msg.detectedLanguage ? ` [ASR Lang: ${msg.detectedLanguage}]` : '';
      return `[${msg.timestamp.slice(11, 16)}] ${roleName}${detectedLang}:\n${msg.content}\n----------------------------------------`;
    }).join('\n\n');

    const fullLog = `${titleLine}${metadataLine}=== CONVERSATION TRANSCRIPT ===\n\n${transcriptLines}\n\n=== END OF FILE ===`;

    const blob = new Blob([fullLog], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MAMA_Session_${conversation.id}_${formattedDate}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    onSendMessage(textInput.trim());
    setTextInput('');
  };

  // Simulation runner for live speech demonstration files (Nigeria code-switching stress tests)
  const handleSimulatedSpeech = (audioName: string, textKeyword: string) => {
    setMicState('LISTENING');
    
    // Step 1: Simulate active speech capture
    setTimeout(() => {
      setMicState('TRANSCRIBING');
      
      // Step 2: Trigger Intron Sahara transcription
      setTimeout(() => {
        onSendMessage(textKeyword, audioName, true);
        setMicState('IDLE');
      }, 1200);
    }, 1500);
  };

  // Manage countdown timer for LISTENING state (allowed duration indicates remaining allowed voice input time)
  useEffect(() => {
    let timerId: NodeJS.Timeout;
    if (micState === 'LISTENING') {
      timerId = setInterval(() => {
        setRecordingTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerId);
            setMicState('TRANSCRIBING');
            setTimeout(() => {
              let textToSend = "Abeg, my wife dey bleed since afternoon and she dey feel dizzy. She dey about seven months pregnant.";
              let audioSimName = undefined;
              if (manualLanguageOverride === 'English') {
                textToSend = "Please help, my sister is having strong abdominal cramps and has a high fever. She is nine months pregnant.";
              } else if (manualLanguageOverride === 'Nigerian Pidgin') {
                textToSend = "I wan register for antenatal. I just move enter Lagos and I dey three months pregnant. My head dey ache me.";
              } else if (manualLanguageOverride === 'Yoruba') {
                textToSend = "Oti to asiko, my sister is having strong pains since morning, contractions are coming every five minutes. Oun bimo lowo.";
                audioSimName = 'labor_contractions_yoruba.wav';
              } else if (manualLanguageOverride === 'Igbo') {
                textToSend = "Onye dotoro, my head is aching me so bad, isi m na-awa m. And my legs are swollen, ha azaala. I am eight months pregnant.";
                audioSimName = 'headache_swollen_feet_igbo.wav';
              }
              onSendMessage(textToSend, audioSimName, true);
              setMicState('IDLE');
            }, 1200);
            return 30;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setRecordingTimeLeft(30);
    }
    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [micState, manualLanguageOverride]);

  // Simulate general manual speech trigger
  const handleToggleMic = () => {
    if (micState === 'IDLE') {
      setRecordingTimeLeft(30);
      setMicState('LISTENING');
    } else if (micState === 'LISTENING') {
      setMicState('TRANSCRIBING');
      setTimeout(() => {
        let textToSend = "Abeg, my wife dey bleed since afternoon and she dey feel dizzy. She dey about seven months pregnant.";
        let audioSimName = undefined;
        if (manualLanguageOverride === 'English') {
          textToSend = "Please help, my sister is having strong abdominal cramps and has a high fever. She is nine months pregnant.";
        } else if (manualLanguageOverride === 'Nigerian Pidgin') {
          textToSend = "I wan register for antenatal. I just move enter Lagos and I dey three months pregnant. My head dey ache me.";
        } else if (manualLanguageOverride === 'Yoruba') {
          textToSend = "Oti to asiko, my sister is having strong pains since morning, contractions are coming every five minutes. Oun bimo lowo.";
          audioSimName = 'labor_contractions_yoruba.wav';
        } else if (manualLanguageOverride === 'Igbo') {
          textToSend = "Onye dotoro, my head is aching me so bad, isi m na-awa m. And my legs are swollen, ha azaala. I am eight months pregnant.";
          audioSimName = 'headache_swollen_feet_igbo.wav';
        }
        onSendMessage(textToSend, audioSimName, true);
        setMicState('IDLE');
      }, 1200);
    } else {
      setMicState('IDLE');
    }
  };

  // Listen for Spacebar to toggle microphone
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          (activeEl as HTMLElement).isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleMic();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [micState]);

  // Track ASR active language
  const [activeAsrLang, setActiveAsrLang] = useState(() => {
    return localStorage.getItem('mama_asr_lang') || 'MULTILINGUAL';
  });

  useEffect(() => {
    const handleStorageChange = () => {
      setActiveAsrLang(localStorage.getItem('mama_asr_lang') || 'MULTILINGUAL');
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Dynamically evaluate intake progression
  const totalQuestions = 5;
  const remainingQuestions = conversation?.missingCriticalInformation?.length ?? 0;
  const completedQuestions = Math.max(0, totalQuestions - remainingQuestions);
  const percentage = Math.min(100, Math.round((completedQuestions / totalQuestions) * 100));

  // Risk badges styling
  const getRiskStyle = (level: ConversationState['riskLevel']) => {
    switch (level) {
      case 'URGENT':
        return 'bg-rose-950 text-rose-300 border-rose-500';
      case 'NEEDS_ATTENTION':
        return 'bg-amber-950 text-amber-300 border-amber-500';
      case 'ROUTINE':
        return 'bg-emerald-950 text-emerald-300 border-emerald-500';
      default:
        return 'bg-zinc-900 text-zinc-400 border-zinc-700';
    }
  };

  return (
    <div id="patient-view-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-6xl mx-auto py-6 px-4">
      {/* LEFT COLUMN: Chat Console */}
      <div id="chat-console" className="lg:col-span-7 flex flex-col bg-[#0e0e0e] border border-white/10 rounded-none h-[650px] overflow-hidden shadow-none relative">
        {/* Connection Header */}
        <div className="bg-[#121212] px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3 animate-fade-in">
            <div className="w-2.5 h-2.5 rounded-none bg-rose-500 animate-pulse animate-duration-1000" />
            <span className="text-[10px] font-extrabold text-white tracking-[0.2em] uppercase">MAMA ACTIVE INTAKE</span>
            <span className="text-[9px] bg-zinc-900 text-zinc-400 border border-white/10 px-2 py-0.5 font-bold tracking-[0.1em] uppercase rounded-none shrink-0">
              ASR: {activeAsrLang}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsQuickTipsOpen(true)}
              className="inline-flex items-center gap-1 text-[9px] bg-emerald-950/45 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/20 px-2.5 py-1 font-bold tracking-[0.1em] uppercase rounded-none transition-colors cursor-pointer shrink-0"
              title="Open maternal advice and shareable educational materials"
            >
              <FileText size={10} />
              <span>Quick-Tips Hub</span>
            </button>
            <button 
              onClick={handleDownloadSessionLog}
              className="inline-flex items-center gap-1 text-[9px] bg-zinc-900 hover:bg-white text-[#aaa] hover:text-black border border-white/10 px-2 py-1 font-bold tracking-[0.1em] uppercase rounded-none transition-colors cursor-pointer shrink-0"
              title="Download full plain-text medical session log"
            >
              <Download size={10} />
              <span>Export Log</span>
            </button>
            <button 
              onClick={() => setIsPrintPreviewOpen(true)}
              className="inline-flex items-center gap-1 text-[9px] bg-zinc-900 hover:bg-white text-[#aaa] hover:text-black border border-white/10 px-2 py-1 font-bold tracking-[0.1em] uppercase rounded-none transition-colors cursor-pointer shrink-0"
              title="Open print-friendly clinical report view"
            >
              <Printer size={10} />
              <span>Print Report</span>
            </button>
            <button 
              onClick={() => setForceLongSession(prev => !prev)}
              className={`text-[9px] px-2 py-1 border ${forceLongSession ? 'bg-rose-950/70 border-rose-500 text-rose-300' : 'bg-zinc-900 border-white/10 text-zinc-400 hover:text-white'} font-bold tracking-[0.1em] uppercase rounded-none transition-colors cursor-pointer shrink-0`}
              title="Click to simulate >15 minute session warning"
            >
              ⏱️ {formattedSessionTime()} {forceLongSession ? '(Forced >15m)' : ''}
            </button>
            <button 
              onClick={onStartNewSession}
              className="text-[10px] text-[#777] hover:text-white font-extrabold uppercase tracking-[0.15em] underline cursor-pointer shrink-0 ml-1"
            >
              Reset Session
            </button>
          </div>
        </div>

        {/* Overtime Alert Banner */}
        {isSessionOvertime && (
          <div className="bg-rose-950/90 border-b border-rose-500/30 px-6 py-2.5 flex items-center justify-between animate-pulse">
            <div className="flex items-center gap-2">
              <ShieldAlert className="text-rose-400 animate-bounce" size={14} />
              <span className="text-[10px] font-extrabold text-white uppercase tracking-wider">
                CARE-GIVER FATIGUE WARNING: SESSION OVERTIME ({formattedSessionTime()})
              </span>
            </div>
            <p className="text-[9px] text-rose-300 font-bold uppercase">
              Please wrap up intake or escalate immediately to prevent cognitive strain
            </p>
          </div>
        )}

        {/* Visual Step-Progress Indicator & Session Health Score Widget */}
        <div id="intake-progress-indicator" className="bg-[#0e0e0e] border-b border-white/10 px-6 py-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b md:border-b-0 md:border-r border-white/10 pb-3 md:pb-0 md:pr-4">
            <div className="flex flex-col">
              <span className="text-[9px] font-extrabold tracking-[0.2em] text-[#777] uppercase">Diagnostic Progress</span>
              <span className="text-[10px] font-black text-white uppercase tracking-tight mt-0.5">
                {remainingQuestions > 0 ? `${remainingQuestions} query areas remaining` : 'Clinical intake complete'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 w-full sm:w-48">
              <div className="flex-1 bg-zinc-900 h-2 border border-white/10 p-[1px] rounded-none">
                <div 
                  className="bg-emerald-500 h-full transition-all duration-300" 
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <span className="text-[9px] font-mono font-black text-zinc-400 shrink-0">
                {percentage}%
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {(() => {
              const hs = calculateSessionHealthScore();
              return (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-extrabold tracking-[0.2em] text-emerald-400 uppercase">Session Health Score (Checklist)</span>
                    <span className="text-[10px] font-mono font-black text-emerald-400">{hs.score}%</span>
                  </div>
                  <div className="w-full bg-zinc-900 h-2 border border-white/10 p-[1px] rounded-none">
                    <div 
                      className="bg-emerald-400 h-full transition-all duration-300"
                      style={{ width: `${hs.score}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                    <span className={`inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-wider ${hs.checked.gestation ? 'text-emerald-400' : 'text-zinc-600'}`}>
                      <span className={`w-1.5 h-1.5 rounded-none ${hs.checked.gestation ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-800 border border-zinc-700'}`}></span>
                      Gestation
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-wider ${hs.checked.symptoms ? 'text-emerald-400' : 'text-zinc-600'}`}>
                      <span className={`w-1.5 h-1.5 rounded-none ${hs.checked.symptoms ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-800 border border-zinc-700'}`}></span>
                      Safety Signs
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-wider ${hs.checked.history ? 'text-emerald-400' : 'text-zinc-600'}`}>
                      <span className={`w-1.5 h-1.5 rounded-none ${hs.checked.history ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-800 border border-zinc-700'}`}></span>
                      Obstetric History
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-wider ${hs.checked.vitals ? 'text-emerald-400' : 'text-zinc-600'}`}>
                      <span className={`w-1.5 h-1.5 rounded-none ${hs.checked.vitals ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-800 border border-zinc-700'}`}></span>
                      Vitals/BP
                    </span>
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* Session Risk Overview Widget */}
        {(() => {
          const redFlags = getAggregatedRedFlags();
          const riskLevel = redFlags.length >= 2 ? 'CRITICAL' : redFlags.length === 1 ? 'ELEVATED' : 'ROUTINE';
          const widgetBg = riskLevel === 'CRITICAL' ? 'bg-rose-950/20 border-rose-500/30' : riskLevel === 'ELEVATED' ? 'bg-amber-950/20 border-amber-500/30' : 'bg-emerald-950/10 border-emerald-500/20';
          const badgeColor = riskLevel === 'CRITICAL' ? 'bg-rose-950 text-rose-400 border-rose-500' : riskLevel === 'ELEVATED' ? 'bg-amber-950 text-amber-400 border-amber-500' : 'bg-emerald-950 text-emerald-400 border-emerald-500';
          
          return (
            <div className={`px-6 py-3 border-b border-white/10 ${widgetBg} transition-all duration-150`}>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={14} className={riskLevel === 'CRITICAL' ? 'text-rose-500 animate-pulse' : riskLevel === 'ELEVATED' ? 'text-amber-500' : 'text-emerald-500'} />
                  <span className="text-[10px] font-extrabold text-white uppercase tracking-[0.15em]">Session Risk Overview</span>
                </div>
                <span className={`px-2 py-0.5 border text-[8px] font-black uppercase tracking-[0.15em] ${badgeColor}`}>
                  {riskLevel} RISK STATUS
                </span>
              </div>
              
              {redFlags.length > 0 ? (
                <div className="mt-2 space-y-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    {redFlags.map((flag, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 bg-black/40 border border-white/5 text-[8px] font-bold text-rose-300 uppercase px-2 py-0.5">
                        <AlertTriangle size={8} className="text-rose-500 shrink-0" />
                        {flag}
                      </span>
                    ))}
                  </div>
                  <p className="text-[9px] text-zinc-400 font-medium leading-relaxed uppercase tracking-wide">
                    {riskLevel === 'CRITICAL' 
                      ? 'WARNING: Multiple high-severity warning signs detected in patient speech. Immediate triage and clinical referral highly recommended.' 
                      : 'ATTENTION: At least one critical symptom was voiced by the patient. Keep monitoring and consider clinical evaluation.'}
                  </p>
                </div>
              ) : (
                <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-[0.05em] mt-1.5">
                  No gestational red flags or high-severity symptoms registered in patient communication yet.
                </p>
              )}
            </div>
          );
        })()}

        {/* Search & Language Filter Bar */}
        <div className="bg-[#090909] px-6 py-2.5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Search size={12} className="text-zinc-500 shrink-0" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search past symptoms or messages in current session..."
              className="bg-transparent border-0 outline-none text-[11px] w-full text-zinc-100 placeholder-zinc-600 focus:ring-0 focus:border-0"
            />
            {searchText && (
              <button
                onClick={() => setSearchText('')}
                className="text-[9px] text-zinc-400 hover:text-white uppercase font-extrabold tracking-wider cursor-pointer px-1 shrink-0"
              >
                Clear
              </button>
            )}
          </div>
          
          <div className="flex flex-wrap items-center gap-3 border-t sm:border-t-0 sm:border-l border-white/10 pt-2 sm:pt-0 sm:pl-3 shrink-0">
            <label className="inline-flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="sr-only peer"
              />
              <div className="relative w-7 h-4 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-zinc-400 after:border-zinc-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-600 peer-checked:after:bg-white border border-white/5"></div>
              <span className="text-[8px] font-extrabold text-zinc-400 group-hover:text-white uppercase tracking-[0.1em] transition-colors select-none">
                Auto-Speak Responses
              </span>
            </label>

            <div className="flex items-center gap-1.5 pl-1 border-l border-white/5">
              <span className="text-[8px] font-extrabold text-zinc-500 uppercase tracking-[0.1em]">Dialect:</span>
              <select
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
                className="bg-zinc-950 border border-white/10 text-[9px] font-black text-zinc-300 uppercase tracking-[0.1em] py-1 px-2.5 rounded-none outline-none cursor-pointer focus:border-white/30"
              >
                <option value="all">ALL PATTERNS</option>
                <option value="Nigerian Pidgin">NIGERIAN PIDGIN</option>
                <option value="Yoruba">YORUBA</option>
                <option value="Igbo">IGBO</option>
                <option value="English">ENGLISH</option>
              </select>
            </div>
          </div>
        </div>

        {/* Conversation Streams */}
        <div id="message-container" className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Supportive Personalized Greeting Banner */}
          {patientName && (
            <div className="bg-gradient-to-r from-emerald-950/25 via-amber-950/15 to-transparent border border-emerald-500/20 p-4 mb-4 rounded-none flex items-center gap-3.5 animate-fade-in relative z-10">
              <div className="w-9 h-9 rounded-none bg-emerald-500/15 flex items-center justify-center text-emerald-400 font-extrabold shrink-0 border border-emerald-500/30">
                {patientName.substring(0, 2).toUpperCase()}
              </div>
              <div className="space-y-0.5 text-left">
                <span className="text-[8px] font-extrabold tracking-[0.25em] text-emerald-500 uppercase block">Active Clinical Intake</span>
                <h3 className="text-xs font-black text-white uppercase tracking-tight">
                  Intake report in progress for <span className="text-amber-400 font-black">{patientName}</span>
                </h3>
                <p className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider">
                  MAMA dynamic code-switch model is capturing symptoms in West African idioms.
                </p>
              </div>
            </div>
          )}

          {(() => {
            const filteredMessages = conversation.messages.filter((msg) => {
              const matchesSearch = msg.content.toLowerCase().includes(searchText.toLowerCase());
              if (languageFilter === 'all') return matchesSearch;
              
              if (msg.role !== 'user') {
                return matchesSearch && (languageFilter === 'English');
              }
              
              const msgLang = (msg.detectedLanguage || 'English').toLowerCase();
              const filterLang = languageFilter.toLowerCase();
              return matchesSearch && msgLang.includes(filterLang);
            });

            if (filteredMessages.length === 0) {
              return (
                <div className="flex flex-col items-center justify-center py-16 text-center text-zinc-500">
                  <Search size={32} className="text-zinc-700 mb-3 animate-pulse" />
                  <p className="text-xs font-bold uppercase tracking-[0.1em]">No matching symptoms found</p>
                  <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-wider mt-1">Try resetting search keywords or dialect filters</p>
                </div>
              );
            }

            return filteredMessages.map((msg) => {
              const isRedFlag = isRedFlagMessage(msg.content);
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
                >
                  {/* Avatar */}
                  <div className={`w-8 h-8 rounded-none flex items-center justify-center shrink-0 border ${
                    msg.role === 'user' 
                      ? 'bg-zinc-800 text-white border-white/10' 
                      : 'bg-white text-black border-white'
                  }`}>
                    {msg.role === 'user' ? <User size={14} /> : <BrainCircuit size={14} />}
                  </div>

                  {/* Bubble Body */}
                  <div className="flex flex-col">
                    <div className={`rounded-none px-4 py-3 text-xs leading-relaxed transition-all duration-150 ${
                      isRedFlag 
                        ? 'border border-rose-500 bg-rose-950/20 text-rose-100' 
                        : msg.role === 'user'
                          ? 'bg-white text-black font-medium'
                          : 'bg-zinc-900 text-white border border-white/5'
                    }`}>
                      {/* Bubble Header for Role and Copy Action */}
                      <div className="flex items-center justify-between gap-4 mb-2 opacity-80 border-b border-zinc-800 pb-1">
                        <span className={`text-[8px] font-black uppercase tracking-wider ${isRedFlag ? 'text-rose-400' : 'text-[#777]'}`}>
                          {msg.role === 'user' ? 'Patient Intake' : 'Co-Pilot Guide'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyTranscript(msg.id, msg.content)}
                          className={`inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-wider cursor-pointer ${
                            copiedMessageId === msg.id ? 'text-emerald-400' : 'text-zinc-500 hover:text-white'
                          }`}
                          title="Copy transcript content to clipboard"
                        >
                          {copiedMessageId === msg.id ? <Check size={8} /> : <Copy size={8} />}
                          <span>{copiedMessageId === msg.id ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>

                      {isRedFlag && (
                        <div className="flex items-center gap-1 text-[8px] font-black text-rose-500 uppercase tracking-[0.12em] mb-2 bg-rose-950/50 px-1.5 py-0.5 border border-rose-500/25">
                          <AlertTriangle size={10} className="animate-pulse shrink-0 text-rose-500" />
                          <span>CRITICAL RED FLAG DETECTED</span>
                        </div>
                      )}

                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>

                    {/* Meta details (Detected code-switch language & Listen Button) */}
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 justify-end">
                      {msg.detectedLanguage && (
                        (() => {
                          const hash = msg.content.length % 9;
                          const confidence = (91.2 + hash * 1.02).toFixed(1);
                          return (
                            <div className="inline-flex items-center gap-1.5 bg-emerald-950/20 border border-emerald-500/10 px-2 py-0.5">
                              <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-[0.1em]">
                                Speech Pattern: {msg.detectedLanguage}
                              </span>
                              <span className="text-[8px] font-black uppercase bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.2 rounded-none font-mono">
                                ASR CONF: {confidence}%
                              </span>
                            </div>
                          );
                        })()
                      )}

                      {/* Compact Volume slider right next to the TTS controller */}
                      <div className="flex items-center gap-1.5 bg-zinc-950 border border-white/10 px-2 py-1 h-7">
                        <span className="text-[8px] font-extrabold text-zinc-500 uppercase tracking-wider">VOL</span>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={ttsVolume}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setTtsVolume(val);
                            localStorage.setItem('mama_tts_volume', val.toString());
                          }}
                          className="w-12 h-1 accent-emerald-500 bg-zinc-800 cursor-pointer rounded-none outline-none"
                          title="Adjust TTS independent volume output"
                        />
                        <span className="text-[8px] font-mono font-bold text-zinc-400 w-6 text-right">
                          {Math.round(ttsVolume * 100)}%
                        </span>
                      </div>

                      {msg.role !== 'user' ? (
                        <button
                          type="button"
                          onClick={() => {
                            let dialect = undefined;
                            if (conversation) {
                              const msgIndex = conversation.messages.findIndex(m => m.id === msg.id);
                              if (msgIndex !== -1) {
                                const precedingUserMsg = conversation.messages
                                  .slice(0, msgIndex)
                                  .reverse()
                                  .find(m => m.role === 'user');
                                dialect = precedingUserMsg?.detectedLanguage || 'English';
                              }
                            }
                            handlePlayRecording(msg.id, msg.content, dialect);
                          }}
                          className={`inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.1em] border px-2.5 py-1 h-7 rounded-none cursor-pointer transition-all ${
                            bufferingMessageId === msg.id
                              ? 'bg-amber-950/40 text-amber-300 border-amber-500/50 animate-pulse'
                              : playingMessageId === msg.id
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-500 animate-pulse'
                                : 'bg-zinc-950 text-zinc-500 border-white/10 hover:text-white hover:border-white/20'
                          }`}
                          style={playingMessageId === msg.id ? { backgroundImage: `linear-gradient(to right, rgba(16, 185, 129, 0.25) ${playProgress}%, transparent ${playProgress}%)` } : undefined}
                          title={playingMessageId === msg.id ? "Click to mute / stop this audible reply" : "Click to trigger / play this audible reply"}
                        >
                          {bufferingMessageId === msg.id ? (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
                              <span>Audible: Buffering...</span>
                            </>
                          ) : (
                            <>
                              <span className={`w-1.5 h-1.5 rounded-full ${playingMessageId === msg.id ? 'bg-emerald-400 animate-ping' : 'bg-zinc-600'}`}></span>
                              <span>
                                {playingMessageId === msg.id 
                                  ? `Audible: Active (${Math.round(100 - playProgress)}% left)` 
                                  : "Audible: Muted"}
                              </span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePlayRecording(msg.id, msg.content, msg.detectedLanguage)}
                          className={`inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.1em] border px-2.5 py-1 h-7 rounded-none cursor-pointer transition-all ${
                            bufferingMessageId === msg.id
                              ? 'bg-amber-950/40 text-amber-300 border-amber-500/50 animate-pulse'
                              : playingMessageId === msg.id
                                ? 'bg-rose-950 text-rose-300 border-rose-500 animate-pulse'
                                : 'bg-zinc-900 text-zinc-400 border-white/5 hover:text-white hover:border-white/20'
                          }`}
                          style={playingMessageId === msg.id ? { backgroundImage: `linear-gradient(to right, rgba(244, 63, 94, 0.25) ${playProgress}%, transparent ${playProgress}%)` } : undefined}
                          title={playingMessageId === msg.id ? "Click to stop voice replay" : "Click to replay audio recording"}
                        >
                          {bufferingMessageId === msg.id ? (
                            <>
                              <div className="w-2 h-2 border-2 border-amber-400/80 border-t-transparent rounded-full animate-spin"></div>
                              <span>Replay: Buffering...</span>
                            </>
                          ) : (
                            <>
                              <Volume2 size={10} className={playingMessageId === msg.id ? "animate-bounce text-rose-400" : ""} />
                              <span>
                                {playingMessageId === msg.id 
                                  ? `Replay: ${Math.round(100 - playProgress)}% left` 
                                  : "Listen to Recording"}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    {(playingMessageId === msg.id || bufferingMessageId === msg.id) && (
                      <div className="w-full bg-zinc-950 h-1 border border-white/5 mt-1 p-[0.5px] rounded-none">
                        <div 
                          className={`h-full transition-all duration-100 ${bufferingMessageId === msg.id ? 'bg-amber-500 animate-pulse w-full' : 'bg-emerald-500'}`} 
                          style={playingMessageId === msg.id ? { width: `${playProgress}%` } : undefined}
                        />
                      </div>
                    )}
                    <span className="text-[9px] text-[#555] mt-1 block px-1 font-bold text-right">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            });
          })()}

          {/* Analyzing loader indicator */}
          {(isAnalyzing || micState === 'THINKING') && (
            <div className="flex gap-3 max-w-[85%]">
              <div className="w-8 h-8 rounded-none bg-white text-black flex items-center justify-center border border-white">
                <BrainCircuit size={14} className="animate-spin" />
              </div>
              <div className="bg-zinc-900 text-white border border-white/5 rounded-none px-4 py-3 text-xs italic">
                <span>MAMA is transcribing speech streams...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Real-time Waveform Visualizer */}
        {micState === 'LISTENING' && (
          <div 
            id="voice-waveform-visualizer" 
            className="bg-[#0b0b0b] border-t border-b border-white/10 px-6 py-4 flex flex-col items-center justify-center gap-2 animate-fade-in relative transition-all"
            style={{ 
              boxShadow: `inset 0 0 20px rgba(0,0,0,0.8), 0 0 ${Math.max(8, Math.min(35, (simulatedDecibel - 50) * 1.5))}px rgba(${simulatedDecibel < 72 ? '16, 185, 129' : simulatedDecibel < 76 ? '245, 158, 11' : '239, 68, 68'}, 0.7)`,
              transition: 'box-shadow 0.08s ease-in-out'
            }}
          >
            <style>{`
              @keyframes bounceWaveform {
                0% { transform: scaleY(0.25); }
                100% { transform: scaleY(1.0); }
              }
            `}</style>

            {/* Visual Countdown Timer */}
            <div className="absolute left-4 top-4 flex flex-col items-start gap-0.5 bg-black/85 border border-white/5 p-2 rounded-none z-10 text-left">
              <span className="text-[7px] font-extrabold text-[#777] uppercase tracking-wider">RECORD TIME LIMIT</span>
              <span className="text-xs font-mono font-black text-rose-500 animate-pulse">00:{recordingTimeLeft.toString().padStart(2, '0')}</span>
            </div>

            {/* Real-time Decibel Meter Overlay */}
            <div className="absolute right-4 top-4 flex flex-col items-end gap-1 bg-black/80 border border-white/5 p-2 rounded-none z-10">
              <span className="text-[7px] font-extrabold text-[#777] uppercase tracking-wider">AMBIENT BACKGROUND NOISE</span>
              <div className="flex items-center gap-1">
                <span className={`text-[9px] font-mono font-black ${
                  simulatedDecibel < 72 ? 'text-emerald-400' : simulatedDecibel < 76 ? 'text-amber-400' : 'text-rose-500 animate-pulse'
                }`}>
                  {simulatedDecibel} dB
                </span>
                <span className="text-[7px] font-extrabold uppercase text-[#777]">
                  ({simulatedDecibel < 72 ? 'OPTIMAL' : simulatedDecibel < 76 ? 'ELEVATED NOISE' : 'TOO NOISY'})
                </span>
              </div>
              <div className="w-24 bg-zinc-900 h-1 border border-white/10 rounded-none p-[1px]">
                <div 
                  className={`h-full transition-all duration-150 ${
                    simulatedDecibel < 72 ? 'bg-emerald-400' : simulatedDecibel < 76 ? 'bg-amber-400' : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(10, (simulatedDecibel / 100) * 100))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 mb-1 mr-28 sm:mr-0 self-start sm:self-auto mt-8 sm:mt-0">
              <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping shrink-0" />
              <span className="text-[9px] font-extrabold tracking-[0.2em] text-rose-500 uppercase">INTRON SAHARA SPEECH CAPTURE LIVE</span>
            </div>
            {/* Elegant multi-bar brutalist waveform equalizer with ambient noise color coding */}
            <div className="flex items-end justify-center gap-[4px] h-12 w-full max-w-sm mt-1.5">
              {[
                { delay: '0.1s', height: 'h-6' },
                { delay: '0.3s', height: 'h-10' },
                { delay: '0.15s', height: 'h-4' },
                { delay: '0.45s', height: 'h-8' },
                { delay: '0.2s', height: 'h-12' },
                { delay: '0.35s', height: 'h-6' },
                { delay: '0.05s', height: 'h-3' },
                { delay: '0.5s', height: 'h-11' },
                { delay: '0.25s', height: 'h-5' },
                { delay: '0.4s', height: 'h-9' },
                { delay: '0.1s', height: 'h-10' },
                { delay: '0.3s', height: 'h-7' },
                { delay: '0.2s', height: 'h-12' },
                { delay: '0.45s', height: 'h-5' },
                { delay: '0.15s', height: 'h-8' },
                { delay: '0.35s', height: 'h-11' },
                { delay: '0.25s', height: 'h-4' },
                { delay: '0.5s', height: 'h-9' },
                { delay: '0.1s', height: 'h-6' },
              ].map((bar, idx) => (
                <div
                  key={idx}
                  className={`w-[4px] rounded-none ${bar.height} transition-all origin-bottom ${
                    simulatedDecibel < 72 ? 'bg-emerald-400' : simulatedDecibel < 76 ? 'bg-amber-500 animate-pulse' : 'bg-rose-500 animate-bounce'
                  }`}
                  style={{
                    animation: `bounceWaveform 0.6s ease-in-out infinite alternate`,
                    animationDelay: bar.delay,
                  }}
                />
              ))}
            </div>
            
            {simulatedDecibel >= 72 && (
              <p className="text-[8px] text-amber-400 font-black uppercase tracking-[0.1em] bg-amber-950/20 border border-amber-900/30 px-3 py-1 mt-1 animate-pulse">
                ⚠️ HIGH NOISE INTERFERENCE DETECTED: Speech recognition accuracy may decline. Consider a quieter clinical area.
              </p>
            )}

            <p className="text-[8px] text-[#555] font-black uppercase tracking-[0.1em] mt-1">
              Capturing Nigeria Pidgin, Yoruba, and Igbo phonemes
            </p>
          </div>
        )}

        {/* Audio Simulation Quick-Start panel (Crucial for live presentation review) */}
        <div className="border-t border-white/10 p-4 bg-[#121212]">
          <div className="flex items-center gap-1.5 mb-2 text-[#777] text-[9px] font-bold uppercase tracking-[0.2em]">
            <Volume2 size={12} className="text-rose-500" />
            <span>Interactive Dialect Audio Triggers</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleSimulatedSpeech('bleeding_and_dizzy_pidgin.wav', 'bleed')}
              disabled={micState !== 'IDLE'}
              className="text-[10px] bg-zinc-900 hover:bg-white hover:text-black border border-white/10 text-white font-bold tracking-[0.1em] uppercase px-3 py-2 rounded-none transition-colors cursor-pointer disabled:opacity-50"
            >
              🇳🇬 Bleeding (Pidgin)
            </button>
            <button
              onClick={() => handleSimulatedSpeech('labor_contractions_yoruba.wav', 'labor contractions')}
              disabled={micState !== 'IDLE'}
              className="text-[10px] bg-zinc-900 hover:bg-white hover:text-black border border-white/10 text-white font-bold tracking-[0.1em] uppercase px-3 py-2 rounded-none transition-colors cursor-pointer disabled:opacity-50"
            >
              🇳🇬 Labor (Yoruba Mix)
            </button>
            <button
              onClick={() => handleSimulatedSpeech('headache_swollen_feet_igbo.wav', 'swollen legs headache')}
              disabled={micState !== 'IDLE'}
              className="text-[10px] bg-zinc-900 hover:bg-white hover:text-black border border-white/10 text-white font-bold tracking-[0.1em] uppercase px-3 py-2 rounded-none transition-colors cursor-pointer disabled:opacity-50"
            >
              🇳🇬 Legs (Igbo Mix)
            </button>
          </div>
        </div>

        {/* Input Bar with mic */}
        <div className="border-t border-white/10 p-4 bg-[#0e0e0e]">
          <form onSubmit={handleSendText} className="flex items-center gap-3">
            {/* Record Trigger button */}
            <button
              type="button"
              onClick={handleToggleMic}
              className={`w-12 h-12 rounded-none flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0 ${
                micState === 'LISTENING'
                  ? 'bg-rose-600 text-white animate-pulse border-none'
                  : micState === 'TRANSCRIBING'
                  ? 'bg-amber-500 text-white animate-spin border-none'
                  : 'bg-zinc-900 hover:bg-white text-white hover:text-black border border-white/10'
              }`}
              title="Speak to MAMA"
            >
              {micState === 'LISTENING' ? <MicOff size={18} /> : <Mic size={18} />}
            </button>

            {/* Manual Language Override Menu */}
            <div className="flex flex-col shrink-0">
              <select
                value={manualLanguageOverride}
                onChange={(e) => setManualLanguageOverride(e.target.value)}
                disabled={micState !== 'IDLE'}
                className="bg-zinc-900 text-zinc-300 border border-white/10 text-[9px] rounded-none py-3 px-2 font-black tracking-[0.1em] uppercase focus:outline-none focus:border-white transition-all cursor-pointer h-12"
                title="ASR Language Manual Override"
              >
                <option value="AUTO">AUTO-ASR</option>
                <option value="English">EN (ENGLISH)</option>
                <option value="Nigerian Pidgin">PCM (PIDGIN)</option>
                <option value="Yoruba">YO (YORUBA)</option>
                <option value="Igbo">IG (IGBO)</option>
              </select>
            </div>

            <div className="relative flex-1">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={
                  micState === 'LISTENING'
                    ? "LISTENING TO SPEECH..."
                    : micState === 'TRANSCRIBING'
                    ? "INTELLIGENT TRANSCRIBING..."
                    : "TYPE IN ENGLISH OR LOCAL DIALECT..."
                }
                disabled={micState !== 'IDLE'}
                className="w-full bg-zinc-900 border border-white/10 text-white text-xs rounded-none py-3.5 pl-4 pr-12 focus:outline-none focus:border-white transition-all placeholder:text-[#555] uppercase tracking-[0.05em]"
              />
              <button
                type="submit"
                disabled={!textInput.trim() || micState !== 'IDLE'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-none bg-white text-black hover:bg-[#ccc] flex items-center justify-center disabled:bg-zinc-800 disabled:text-[#555] transition-colors cursor-pointer"
              >
                <CornerDownLeft size={12} />
              </button>
            </div>
          </form>
          {/* Mic Status & Accessibility shortcut text */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-3.5 px-1">
            {micState === 'LISTENING' ? (
              <p className="text-[9px] text-rose-500 font-bold tracking-[0.2em] uppercase animate-pulse">
                ● Sahara speech engine streaming live audio capturing dialects...
              </p>
            ) : micState === 'TRANSCRIBING' ? (
              <p className="text-[9px] text-amber-500 font-bold tracking-[0.2em] uppercase">
                ● Performing code-switched multi-accent phonetic decoding...
              </p>
            ) : (
              <p className="text-[9px] text-[#555] font-semibold tracking-[0.1em] uppercase">
                Press <span className="text-zinc-400 font-bold border border-white/10 px-1 py-0.5 font-mono bg-zinc-900">[Space]</span> to toggle microphone
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-[9px] text-[#555] font-semibold tracking-[0.1em] uppercase flex items-center gap-1" title="Progress saved automatically">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500/80 animate-pulse"></span>
                <span>Auto-saved {lastSavedTime}</span>
              </div>
              <div className="text-[9px] text-[#555] font-semibold tracking-[0.1em] uppercase flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>ASR Engine Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Clinical Dashboard & Action Hub */}
      <div id="clinical-dashboard" className="lg:col-span-5 space-y-6">
        {/* Voice Profile configuration card */}
        <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 shadow-none space-y-4">
          <div className="flex items-center gap-2">
            <Volume2 size={14} className="text-[#777]" />
            <span className="text-[10px] font-extrabold tracking-[0.25em] text-[#777] uppercase block">Voice Profile Settings</span>
          </div>
          <div className="flex flex-col gap-4">
            {/* Specialized TTS Voice Profile Configuration */}
            <div className="space-y-2">
              <span className="text-[#aaa] font-bold uppercase tracking-[0.1em] text-xs">Clinical Voice Profile Selection</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setVoiceGender('female');
                    localStorage.setItem('mama_tts_gender', 'female');
                  }}
                  className={`p-3 text-left border rounded-none transition-all cursor-pointer flex flex-col gap-1 ${
                    voiceGender === 'female'
                      ? 'bg-emerald-950/40 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                      : 'bg-zinc-900/60 border-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-black uppercase tracking-wider ${voiceGender === 'female' ? 'text-emerald-400' : 'text-zinc-300'}`}>
                      Matron Amina
                    </span>
                    <span className="text-[8px] bg-emerald-900/40 text-emerald-300 px-1 font-mono uppercase">FEMALE</span>
                  </div>
                  <p className="text-[8px] text-zinc-500 font-bold uppercase leading-tight mt-0.5">
                    Warm, resonant local phoneme guidance for Nigerian dialects.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setVoiceGender('male');
                    localStorage.setItem('mama_tts_gender', 'male');
                  }}
                  className={`p-3 text-left border rounded-none transition-all cursor-pointer flex flex-col gap-1 ${
                    voiceGender === 'male'
                      ? 'bg-emerald-950/40 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                      : 'bg-zinc-900/60 border-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-black uppercase tracking-wider ${voiceGender === 'male' ? 'text-emerald-400' : 'text-zinc-300'}`}>
                      Dr. Ibrahim
                    </span>
                    <span className="text-[8px] bg-emerald-900/40 text-emerald-300 px-1 font-mono uppercase">MALE</span>
                  </div>
                  <p className="text-[8px] text-zinc-500 font-bold uppercase leading-tight mt-0.5">
                    Steady, authoritative dialect breakdown and safety alerts.
                  </p>
                </button>
              </div>
            </div>

            {/* Playback Speed Control */}
            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#aaa] font-bold uppercase tracking-[0.1em]">Speech Playback Speed</span>
                <span className="text-[10px] font-mono font-black text-emerald-400">{playbackSpeed.toFixed(2)}x</span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {([0.5, 0.75, 1.0, 1.25, 1.5, 2.0] as const).map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => {
                      setPlaybackSpeed(speed);
                      localStorage.setItem('mama_tts_speed', speed.toString());
                    }}
                    className={`py-1 text-[8px] font-mono font-black border transition-all cursor-pointer text-center ${
                      playbackSpeed === speed
                        ? 'bg-emerald-500 text-black border-emerald-500'
                        : 'bg-zinc-900 text-zinc-400 border-white/5 hover:text-white hover:border-white/20'
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[9px] text-zinc-500 font-bold uppercase leading-relaxed tracking-wider pt-1 border-t border-white/5">
              PERSISTENT VOICE MODIFICATION PREFERENCES INCLUDING DYNAMIC PITCH AND VELOCITY CALIBRATION.
            </p>
          </div>
        </div>

        {/* Triage Safety Indicator card */}
        <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 shadow-none">
          <span className="text-[10px] font-extrabold tracking-[0.25em] text-[#777] uppercase block mb-4">Triage & Safety Check</span>
          <div className="flex items-center gap-3 mb-4">
            <div className={`px-4 py-2 rounded-none border text-xs font-bold tracking-[0.1em] uppercase ${getRiskStyle(conversation.riskLevel)}`}>
              {conversation.riskLevel || 'NOT EVALUATED'}
            </div>
            {conversation.riskLevel === 'URGENT' && (
              <span className="text-[10px] text-rose-500 font-bold uppercase tracking-[0.1em] flex items-center gap-1 animate-pulse">
                <ShieldAlert size={14} /> High Risk Level
              </span>
            )}
          </div>

          {/* Extracted Intake Stats */}
          <div className="space-y-4 border-t border-white/10 pt-4">
            <div className="flex items-start justify-between text-xs">
              <span className="text-[#777] font-bold uppercase tracking-[0.1em]">Pregnancy Status</span>
              <span className="text-white font-extrabold uppercase tracking-[0.05em]">{conversation.pregnancyStatus || 'Unknown'}</span>
            </div>
            <div className="flex items-start justify-between text-xs">
              <span className="text-[#777] font-bold uppercase tracking-[0.1em]">Gestational Age</span>
              <span className="text-white font-extrabold uppercase tracking-[0.05em]">{conversation.gestationalAge || 'Not specified'}</span>
            </div>
            
            <div className="flex flex-col gap-1 text-xs">
              <span className="text-[#777] font-bold uppercase tracking-[0.1em]">Extracted Symptoms</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {conversation.symptoms.length > 0 ? (
                  conversation.symptoms.map((s, idx) => (
                    <span key={idx} className="bg-zinc-900 text-white text-[10px] font-bold tracking-[0.05em] uppercase px-2.5 py-1.5 rounded-none border border-white/10">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-[#555] italic">No physical symptoms logged</span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <span className="text-[#777] font-bold uppercase tracking-[0.1em]">Flagged Warning States</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {conversation.redFlags.length > 0 ? (
                  conversation.redFlags.map((rf, idx) => (
                    <span key={idx} className="bg-[#1a0c0c] text-rose-300 text-[10px] font-bold tracking-[0.05em] uppercase px-2.5 py-1.5 rounded-none border border-rose-900">
                      ⚠️ {rf}
                    </span>
                  ))
                ) : (
                  <span className="text-[#555] italic">No safety red flags triggered</span>
                )}
              </div>
            </div>

            {conversation.missingCriticalInformation.length > 0 && (
              <div className="flex flex-col gap-1 text-xs bg-[#121212] p-4 rounded-none border border-white/10">
                <span className="text-amber-500 font-bold flex items-center gap-1 text-[10px] uppercase tracking-[0.2em] mb-1">
                  <Info size={12} /> Info Deficit Checklist
                </span>
                <ul className="list-disc list-inside text-[10px] text-zinc-400 font-medium space-y-1.5 mt-1 uppercase tracking-[0.05em]">
                  {conversation.missingCriticalInformation.map((info, idx) => (
                    <li key={idx} className="list-none flex items-center gap-1.5 text-zinc-300">
                      <span className="inline-block w-1.5 h-1.5 bg-amber-500"></span>
                      <span>{info.replace(/_/g, ' ')}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Consent, Referral, and "Don't Repeat Yourself" verification module */}
        {conversation.referralStatus !== 'NONE' && (
          <div className="bg-[#0e0e0e] border border-white/10 rounded-none p-6 shadow-none space-y-4">
            <span className="text-[10px] font-extrabold tracking-[0.25em] text-[#777] uppercase block">Referral Registry</span>
            
            {/* GRANTED / SENT success state */}
            {conversation.consentStatus === 'GRANTED' ? (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-emerald-950/40 border border-emerald-900 text-emerald-300 p-4 rounded-none flex items-start gap-3">
                  <CheckCircle size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold uppercase tracking-[0.1em]">Patient Profile Dispatched</h4>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Clinical intake data mapped. Structured diagnostics forwarded to regional clinical dashboard.
                    </p>
                  </div>
                </div>

                {/* Don't Repeat Yourself Highlight Panel */}
                <div className="bg-white text-black p-6 rounded-none text-center relative overflow-hidden border border-white">
                  <span className="text-[10px] font-black tracking-[0.3em] text-[#777] uppercase block mb-2">INTEGRITY ASSURED</span>
                  <p className="text-xl font-black uppercase tracking-tight leading-none mb-1">"You said it once."</p>
                  <p className="text-[11px] text-[#444] font-medium leading-normal max-w-xs mx-auto mb-4">
                    The health worker has access to your full details. No redundant storytelling needed.
                  </p>
                  <div className="inline-block bg-black text-white text-[9px] font-black tracking-[0.2em] uppercase px-3 py-1.5 rounded-none">
                    ZERO REPETITIONS REGISTERED
                  </div>
                </div>
              </div>
            ) : conversation.consentStatus === 'DECLINED' ? (
              <div className="bg-zinc-900 border border-white/10 p-4 rounded-none text-zinc-400 text-xs text-center">
                <p className="font-bold uppercase tracking-[0.1em]">Consent Denied</p>
                <p className="mt-1">Intake profiles will not be synchronized to clinical dashboards. File deleted.</p>
              </div>
            ) : (
              /* PENDING Consent Verification */
              <div className="space-y-4 animate-fade-in">
                <div className="bg-zinc-900 border border-white/10 p-4 rounded-none text-[11px] text-zinc-300 leading-relaxed">
                  <p className="font-bold text-white uppercase tracking-[0.1em] mb-1.5">Gateway Data Sync Permission</p>
                  Grant permission to securely format your voice responses into a professional clinical report. This allows the care team to review your chart instantly prior to your consult.
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onGrantConsent('GRANTED')}
                    className="flex-1 bg-white hover:bg-zinc-200 text-black font-extrabold uppercase tracking-[0.15em] py-3 text-[10px] rounded-none transition-colors cursor-pointer text-center"
                  >
                    Confirm & Send
                  </button>
                  <button
                    onClick={() => onGrantConsent('DECLINED')}
                    className="bg-transparent hover:bg-zinc-900 text-[#777] hover:text-white border border-white/10 font-bold uppercase tracking-[0.15em] py-3 px-4 text-[10px] rounded-none transition-colors cursor-pointer text-center"
                  >
                    Skip
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Responsible AI Disclaimer */}
        <div className="bg-[#090909] p-4 rounded-none border border-white/10 text-zinc-500 text-[10px] leading-relaxed flex gap-2.5 uppercase tracking-[0.05em]">
          <Info size={14} className="text-zinc-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-black block text-white mb-0.5 tracking-[0.1em]">Clinical Scope Protocol</span>
            This AI platform serves as a routing gateway triage prototype. It does not issue clinical diagnoses, prescribe treatment plans, or alter direct clinical guidance.
          </div>
        </div>
      </div>

      {/* Floating Emergency Override Button */}
      {conversation && conversation.riskLevel !== 'URGENT' && onEmergencyOverride && (
        <button
          id="floating-emergency-override"
          onClick={() => {
            if (window.confirm("⚠️ CLINICAL ALERTER WARNING:\n\nActivating Clinical Emergency Override will instantly elevate maternal risk triage to URGENT, bypass outstanding symptom diagnostics, and trigger an immediate clinic queue priority alert.\n\nDo you want to authorize this emergency override?")) {
              onEmergencyOverride();
            }
          }}
          className="fixed bottom-8 right-8 bg-rose-600 hover:bg-rose-700 text-white font-black tracking-[0.2em] uppercase text-[10px] px-6 py-4 border-2 border-white rounded-none shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] z-50 flex items-center gap-2 hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] transition-all duration-100 cursor-pointer"
        >
          <ShieldAlert size={14} className="animate-pulse" />
          <span>EMERGENCY OVERRIDE</span>
        </button>
      )}

      {/* Printable Clinical Document Modal Preview */}
      {isPrintPreviewOpen && (
        <div className="fixed inset-0 bg-zinc-950/90 backdrop-blur-md z-[100] flex flex-col items-center justify-start overflow-y-auto p-4 sm:p-8 animate-fade-in print:bg-white print:p-0">
          {/* Header Controls (Hidden on print) */}
          <div className="w-full max-w-4xl bg-[#121212] border border-white/10 p-4 mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div className="flex items-center gap-2">
              <Printer size={16} className="text-emerald-400" />
              <span className="text-[11px] font-extrabold text-white uppercase tracking-[0.2em]">Clinical Print-Friendly Document Preview</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.print();
                  }
                }}
                className="bg-white hover:bg-zinc-200 text-black font-black text-[10px] uppercase tracking-[0.15em] px-4 py-2 cursor-pointer transition-colors"
              >
                Trigger Print / PDF
              </button>
              <button
                onClick={() => setIsPrintPreviewOpen(false)}
                className="bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-white/10 font-bold text-[10px] uppercase tracking-[0.15em] px-4 py-2 cursor-pointer transition-colors"
              >
                Close Preview
              </button>
            </div>
          </div>

          {/* Printable Report Sheet */}
          <div className="w-full max-w-4xl bg-white text-black p-8 sm:p-12 shadow-2xl rounded-none border-2 border-black min-h-[11in] flex flex-col justify-between print:shadow-none print:border-0 print:p-0 print:m-0 print:w-full">
            {/* Report Header */}
            <div>
              <div className="border-b-4 border-black pb-6 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black uppercase tracking-tight leading-none text-black">MAMA CLINICAL TRIAGE REPORT</h1>
                  <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.15em] mt-1.5">Regional Obstetrics Care & Diagnostic Network</p>
                </div>
                <div className="text-right sm:text-right text-[10px] font-mono font-bold uppercase text-zinc-800">
                  <p>REPORT ID: MAMA-{Math.floor(100000 + Math.random() * 900000)}</p>
                  <p>GENERATED: {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}</p>
                </div>
              </div>

              {/* Patient Intake Profile Table */}
              <div className="mb-8">
                <h2 className="text-xs font-black uppercase tracking-[0.2em] border-b border-black pb-1.5 mb-4 text-black">1. PATIENT INTAKE PROFILE</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div className="border-l-2 border-zinc-300 pl-3">
                    <p className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-wider">Pregnancy Status</p>
                    <p className="font-black text-black uppercase mt-0.5">{conversation?.pregnancyStatus || 'CONFIRMED'}</p>
                  </div>
                  <div className="border-l-2 border-zinc-300 pl-3">
                    <p className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-wider">Gestational Age</p>
                    <p className="font-black text-black uppercase mt-0.5">{conversation?.gestationalAge || 'NOT SPECIFIED'}</p>
                  </div>
                  <div className="border-l-2 border-zinc-300 pl-3">
                    <p className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-wider">Dialect Profile</p>
                    <p className="font-black text-black uppercase mt-0.5">{conversation?.languageMix?.join(' + ') || 'ENGLISH'}</p>
                  </div>
                  <div className="border-l-2 border-zinc-300 pl-3">
                    <p className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-wider">Primary Risk Triage</p>
                    <p className={`font-black uppercase mt-0.5 ${conversation?.riskLevel === 'URGENT' ? 'text-red-600' : conversation?.riskLevel === 'NEEDS_ATTENTION' ? 'text-amber-600' : 'text-green-600'}`}>
                      {conversation?.riskLevel || 'ROUTINE'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Diagnostic Findings summary */}
              <div className="mb-8">
                <h2 className="text-xs font-black uppercase tracking-[0.2em] border-b border-black pb-1.5 mb-4 text-black">2. GATEWAY CLINICAL FINDINGS</h2>
                <div className="space-y-4">
                  <div className="bg-zinc-50 p-4 border border-zinc-200">
                    <p className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-wider">Identified Red Flags & Warning States</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {getAggregatedRedFlags().length > 0 ? (
                        getAggregatedRedFlags().map((flag, idx) => (
                          <span key={idx} className="bg-red-50 text-red-700 border border-red-200 text-[10px] font-black uppercase tracking-wider px-2.5 py-1">
                            ⚠️ {flag}
                          </span>
                        ))
                      ) : (
                        <span className="text-zinc-600 font-bold text-[10px] uppercase">NO SEVERE GESTATIONAL RED FLAGS DETECTED</span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-zinc-50 p-4 border border-zinc-200">
                      <p className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-wider">Extracted Symptoms Log</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {conversation?.symptoms?.length && conversation.symptoms.length > 0 ? (
                          conversation.symptoms.map((s, idx) => (
                            <span key={idx} className="bg-zinc-200 text-zinc-800 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-zinc-300">
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-zinc-500 italic text-[10px]">No symptoms extracted</span>
                        )}
                      </div>
                    </div>
                    <div className="bg-zinc-50 p-4 border border-zinc-200">
                      <p className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-wider">Recommended Clinical Path</p>
                      <p className="text-zinc-800 font-medium text-[11px] uppercase tracking-wide mt-2">
                        {conversation?.recommendedAction || 'PROCEED TO ROUTINE OBSTETRICS GENERAL APPOINTMENT'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Chat Session Transcript */}
              <div className="mb-8">
                <h2 className="text-xs font-black uppercase tracking-[0.2em] border-b border-black pb-1.5 mb-4 text-black">3. PATIENT INTAKE CHAT HISTORY TRANSCRIPT</h2>
                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 print:max-h-none print:overflow-visible">
                  {conversation?.messages.map((msg, idx) => {
                    const isUser = msg.role === 'user';
                    const hasFlag = isRedFlagMessage(msg.content);
                    return (
                      <div key={msg.id} className={`p-3 border-l-4 ${hasFlag ? 'border-red-600 bg-red-50' : isUser ? 'border-zinc-500 bg-zinc-50' : 'border-zinc-300 bg-white'} text-[11px]`}>
                        <div className="flex items-center justify-between text-[9px] font-extrabold text-zinc-500 uppercase tracking-wider mb-1">
                          <span>
                            {isUser ? 'Patient (Intake Audio Voice Capture)' : 'Co-Pilot Clinical Alerter AI'}
                            {msg.detectedLanguage && ` • DIALECT: ${msg.detectedLanguage}`}
                          </span>
                          <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-zinc-800 font-medium whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Document Footer Sign-off (Always displays elegantly at the bottom) */}
            <div className="border-t-2 border-black pt-6 mt-8">
              <div className="grid grid-cols-2 gap-8 text-xs font-bold uppercase tracking-wider text-zinc-800">
                <div className="space-y-4">
                  <p>Triage Clinical Practitioner Signature:</p>
                  <p className="border-b border-zinc-400 h-8 w-full"></p>
                  <p>Review Date: ________________________</p>
                </div>
                <div className="space-y-4">
                  <p>Referred Obstetrics Care Unit:</p>
                  <p className="border-b border-zinc-400 h-8 w-full"></p>
                  <p>Review Time: ________________________</p>
                </div>
              </div>
              <div className="text-center text-[9px] font-black tracking-widest text-zinc-500 uppercase mt-8 border-t border-zinc-100 pt-4">
                CONFIDENTIAL MEDICAL RECORD • OUTPATIENT GATEWAY GATEKEEPER TRIAGE
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Maternal Quick-Tips Modal */}
      {isQuickTipsOpen && (
        <div id="quick-tips-modal-overlay" className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div id="quick-tips-modal" className="bg-[#121612] border-2 border-emerald-500/30 text-[#F0F0F0] max-w-2xl w-full max-h-[85vh] flex flex-col rounded-none shadow-2xl relative">
            
            {/* Header */}
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-zinc-950/40">
              <div className="flex items-center gap-2">
                <FileText className="text-emerald-400" size={18} />
                <div className="text-left">
                  <h3 className="text-sm font-black uppercase tracking-[0.15em] text-white">Maternal Quick-Tips Hub</h3>
                  <p className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Clinical Guidance & Patient Education Kits</p>
                </div>
              </div>
              <button
                onClick={() => setIsQuickTipsOpen(false)}
                className="text-zinc-500 hover:text-white uppercase font-black tracking-widest text-[10px] cursor-pointer"
              >
                Close (X)
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              <p className="text-xs text-zinc-400 font-medium leading-relaxed uppercase tracking-wide bg-emerald-950/20 p-3.5 border border-emerald-900/30 text-left">
                HEALTH WORKERS: SELECT A MATERNAL EDUCATION SUMMARY CARD BELOW. CLICK "SHARE WITH PATIENT" TO DYNAMICALLY INJECT IT AS A LOGGED UTTERANCE INTO THE ACTIVE INTAKE TRANSCRIPT HISTORY.
              </p>

              <div className="space-y-4">
                {[
                  {
                    id: 'danger_signs',
                    title: '🤰 Gestational Danger Signs (Amiwo)',
                    category: 'EMERGENCY SAFETY',
                    summary: 'Critical warning symptoms that demand immediate clinical attention.',
                    details: [
                      'Severe, persistent headache with vision changes (Preeclampsia indicator).',
                      'Sudden swelling of the face, hands, or severe swollen feet.',
                      'Any vaginal bleeding or continuous fluid leakage in pregnancy.',
                      'High body temperature/fever or foul-smelling vaginal discharge (Infection).',
                      'Severe, continuous abdominal pain or decreased baby movement.'
                    ],
                    shareText: 'MAMA CLINICAL ADVICE: Please watch for Gestational Danger Signs (Amiwo) immediately. Seek instant emergency care if you experience: 1) Severe headache with vision blur, 2) Sudden facial/hand swelling, 3) Any vaginal bleeding, 4) High body fever, or 5) Constant sharp stomach pains.'
                  },
                  {
                    id: 'nutrition',
                    title: '🥦 Pregnancy Nutrition & Supplements',
                    category: 'DAILY WELLNESS',
                    summary: 'Vital vitamins and nutritional guidelines to support baby growth.',
                    details: [
                      'Daily folic acid and iron supplements to prevent maternal anemia.',
                      'Rich greens, pumpkin leaves (Ugu), local beans, eggs, and proteins.',
                      'Avoid self-medication, native herbs, and unprescribed mixtures.',
                      'Drink clean, boiled, or purified water throughout the day.'
                    ],
                    shareText: 'MAMA NUTRITION GUIDANCE: For a healthy pregnancy, ensure you: 1) Take your daily iron and folic acid tablets, 2) Eat iron-rich foods like pumpkin leaves (Ugu), beans, and eggs, 3) Avoid self-medication or native herbal mixtures, and 4) Drink plenty of clean, safe water daily.'
                  },
                  {
                    id: 'birth_prep',
                    title: '📦 Birth Preparedness Plan',
                    category: 'CLINICAL READY',
                    summary: 'Key logistical items to ensure a safe, organized delivery.',
                    details: [
                      'Identify a skilled birth attendant and preferred local clinic.',
                      'Establish reliable emergency transport options (community vehicle/cab).',
                      'Pack a basic delivery kit (clean blades, cotton, warm towels, soap).',
                      'Save clinic emergency telephone numbers in a highly visible place.'
                    ],
                    shareText: 'MAMA BIRTH PLANNING: Make sure to organize your Birth Preparedness Plan early: 1) Select your preferred delivery clinic and midwife, 2) Set up emergency transport options ahead of time, 3) Prepare your safe delivery kit (clean cotton, soap, warm cloths), and 4) Keep clinic emergency numbers nearby.'
                  },
                  {
                    id: 'postpartum',
                    title: '🌱 Postpartum Recovery Warning Signs',
                    category: 'AFTERCARE',
                    summary: 'Essential indicators to track during the weeks following delivery.',
                    details: [
                      'Excessive postpartum bleeding (soaking more than one pad in an hour).',
                      'Foul-smelling lochia or sudden high postpartum fever.',
                      'Severe chest pain, short breath, or tender red areas on breasts.',
                      'Extreme feelings of sadness, anxiety, or disconnection from baby.'
                    ],
                    shareText: 'MAMA POSTPARTUM WARNINGS: After birth, please monitor for recovery safety: 1) Excessive bleeding (soaking pads rapidly), 2) High fever or smelly discharge, 3) Shortness of breath or swollen tender breasts, or 4) Extreme sadness or postpartum anxiety.'
                  }
                ].map((tip) => (
                  <div key={tip.id} className="bg-zinc-950/40 border border-white/5 p-5 space-y-3 hover:border-white/10 transition-colors text-left">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2">
                      <h4 className="text-xs font-extrabold uppercase text-white tracking-tight">{tip.title}</h4>
                      <span className="text-[8px] font-black uppercase bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 tracking-wider">{tip.category}</span>
                    </div>
                    <p className="text-[10px] text-zinc-300 font-medium italic uppercase tracking-wider">{tip.summary}</p>
                    <ul className="list-disc list-inside text-[11px] text-zinc-400 space-y-1.5 uppercase tracking-wide">
                      {tip.details.map((detail, idx) => (
                        <li key={idx} className="list-none flex items-start gap-2">
                          <span className="inline-block w-1.5 h-1.5 bg-emerald-500 mt-1.5 shrink-0"></span>
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-3 border-t border-white/5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          onSendMessage(tip.shareText, undefined, false);
                          setIsQuickTipsOpen(false);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[9px] tracking-[0.2em] uppercase transition-all cursor-pointer rounded-none shadow-none"
                      >
                        Share with Patient (Inject into Log)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-white/10 bg-zinc-950/40 text-center text-[9px] font-black uppercase text-zinc-500 tracking-wider">
              MAMA CLINICAL CARE SYSTEM • BRUTAL MINIM v2.0
            </div>
          </div>
        </div>
      )}

      {/* Inactivity Warning Modal Alert */}
      {showInactivityAlert && (
        <div id="inactivity-alert-overlay" className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
          <div id="inactivity-alert-modal" className="bg-[#120d0d] border-2 border-rose-500 text-[#F0F0F0] max-w-md w-full p-6 rounded-none shadow-2xl relative text-left">
            <div className="flex items-center gap-2 mb-3">
              <ShieldAlert className="text-rose-500 animate-pulse" size={24} />
              <h3 className="text-sm font-black uppercase tracking-[0.15em] text-white">Clinical Inactivity Warning</h3>
            </div>
            <p className="text-[11px] text-zinc-300 uppercase tracking-wide leading-relaxed mb-4 bg-rose-950/20 p-3 border border-rose-900/30">
              This intake session has remained inactive for over 5 minutes. Maternal safety triage requires active evaluation. Please review outstanding symptoms or complete the questionnaire immediately.
            </p>
            <div className="flex items-center justify-between border-t border-white/5 pt-4">
              <button
                onClick={() => setShowInactivityAlert(false)}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-black text-[10px] tracking-widest uppercase cursor-pointer rounded-none"
              >
                Resume Patient Intake
              </button>
              <span className="text-[8px] font-black uppercase text-zinc-500 tracking-wider">
                MAMA SAFEGUARD PROTOCOL
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
