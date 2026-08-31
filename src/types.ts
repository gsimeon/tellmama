/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  transcript?: string;
  detectedLanguage?: string;
  audioUrl?: string;
  timestamp: string;
}

export interface ConversationState {
  id: string;
  languageMix: string[];
  intent: string | null;
  pregnancyStatus: string | null;
  gestationalAge: string | null;
  symptoms: string[];
  duration: string | null;
  severity: string | null;
  redFlags: string[];
  relevantContext: string[];
  missingCriticalInformation: string[];
  riskLevel: 'ROUTINE' | 'NEEDS_ATTENTION' | 'URGENT' | null;
  recommendedAction: string | null;
  consentStatus: 'PENDING' | 'GRANTED' | 'DECLINED' | null;
  referralStatus: 'NONE' | 'PENDING' | 'SENT' | null;
  messages: Message[];
  lastUpdated: string;
  isSynced?: boolean;
}

export interface Referral {
  id: string;
  conversationId: string;
  priority: 'ROUTINE' | 'NEEDS_ATTENTION' | 'URGENT';
  patientContext: string;
  reportedConcerns: string[];
  duration: string;
  languageMix: string[];
  summary: string;
  criticalFacts: string[];
  missingInformation: string[];
  consentStatus: 'GRANTED' | 'PENDING' | 'DECLINED';
  timestamp: string;
  status: 'NEW' | 'REVIEWED' | 'DISPATCHED' | 'RESOLVED';
  notes?: string;
}

export interface BenchmarkSample {
  id: string;
  languagePair: string;
  accentRegion: string;
  speakerGender: 'Female' | 'Male';
  speakerAgeGroup: string;
  domain: string;
  deviceType: string;
  noiseCondition: 'Quiet' | 'Street' | 'Market' | 'Generator' | 'Phone Quality' | 'Fast Speech' | 'Emotional';
  referenceTranscript: string;
  intent: string;
  criticalFacts: string[];
  expectedAction: string;
  audioName?: string;
}

export interface BenchmarkResult {
  sampleId: string;
  modelId: 'sahara' | 'model_b' | 'model_c';
  modelName: string;
  transcription: string;
  wer: number; // Word Error Rate (0 - 100)
  intentAccuracy: number; // 0 or 100
  factAccuracy: number; // 0 - 100
  actionAccuracy: number; // 0 or 100
  latencyMs: number;
  vasrScore: number; // Voice-to-Action Success Rate (0 or 100)
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  eventType: 'TRANSCRIPTION' | 'REASONING' | 'SAFETY_CHECK' | 'ACTION_EXECUTION' | 'CONSENT_RECORD' | 'REFERRAL_CREATED' | 'BENCHMARK_RUN';
  description: string;
  metadata?: any;
}
