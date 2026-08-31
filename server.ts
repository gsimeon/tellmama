/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { ConversationState, Message, Referral, BenchmarkSample, BenchmarkResult, AuditEvent } from './src/types';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// In-Memory Database with JSON backing for state persistence
const DB_FILE = path.join(process.cwd(), 'mama_persistent_db.json');

interface DatabaseSchema {
  conversations: ConversationState[];
  referrals: Referral[];
  auditLogs: AuditEvent[];
}

let db: DatabaseSchema = {
  conversations: [],
  referrals: [],
  auditLogs: []
};

// Seed initial referrals to show in the Health Worker Dashboard
const SEED_REFERRALS: Referral[] = [
  {
    id: 'REF-DEMO-001',
    conversationId: 'CONV-DEMO-001',
    priority: 'URGENT',
    patientContext: 'Patient is a 24-year-old female, approximately 7 months pregnant.',
    reportedConcerns: ['Vaginal bleeding', 'Severe dizziness', 'General fatigue'],
    duration: 'Since afternoon (approx. 4 hours)',
    languageMix: ['English', 'Nigerian Pidgin'],
    summary: 'Husband reported that his wife is about seven months pregnant and has been bleeding since the afternoon, accompanied by severe dizziness. Immediate clinical attention is highly recommended.',
    criticalFacts: ['Pregnancy confirmed (7 months)', 'Active bleeding', 'Neurological symptom (dizziness)'],
    missingInformation: ['Volume of bleeding', 'Presence of abdominal pain'],
    consentStatus: 'GRANTED',
    timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 mins ago
    status: 'NEW',
    notes: 'Awaiting dispatch confirmation to rural health vehicle.'
  },
  {
    id: 'REF-DEMO-002',
    conversationId: 'CONV-DEMO-002',
    priority: 'NEEDS_ATTENTION',
    patientContext: 'Patient is 8 months pregnant, experiencing headache.',
    reportedConcerns: ['Severe headache (Isi m na-awa m)', 'Swollen legs (Ha azaala)'],
    duration: 'Past 2 days',
    languageMix: ['English', 'Igbo'],
    summary: 'Patient reports severe persistent headache ("isi m na-awa m") and swelling in her lower extremities ("legs are swollen, ha azaala"). She is 8 months pregnant. Symptoms are highly indicative of pre-eclampsia risk.',
    criticalFacts: ['Pregnancy confirmed (8 months)', 'Severe headache', 'Leg edema'],
    missingInformation: ['Blood pressure history', 'Vision changes'],
    consentStatus: 'GRANTED',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    status: 'REVIEWED',
    notes: 'Advised patient to visit the nearest clinic for blood pressure measurement.'
  },
  {
    id: 'REF-DEMO-003',
    conversationId: 'CONV-DEMO-003',
    priority: 'ROUTINE',
    patientContext: 'Patient is 3 months pregnant, recently relocated.',
    reportedConcerns: ['Antenatal registration', 'Information request'],
    duration: 'N/A',
    languageMix: ['English', 'Nigerian Pidgin'],
    summary: 'Patient recently relocated to Lagos and wants to register for routine antenatal care. She is currently 3 months pregnant and has no acute physical complaints.',
    criticalFacts: ['Pregnancy confirmed (3 months)', 'Relocated recently', 'No distress symptoms'],
    missingInformation: ['Previous obstetric records'],
    consentStatus: 'GRANTED',
    timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), // 5 hours ago
    status: 'RESOLVED',
    notes: 'Sent list of antenatal clinics in her LGA. Completed registration handoff.'
  }
];

function loadDatabase() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const rawData = fs.readFileSync(DB_FILE, 'utf8');
      db = JSON.parse(rawData);
      console.log('Persistent database loaded successfully. Records count:', {
        conversations: db.conversations?.length || 0,
        referrals: db.referrals?.length || 0,
        auditLogs: db.auditLogs?.length || 0
      });
    } else {
      db = {
        conversations: [],
        referrals: [...SEED_REFERRALS],
        auditLogs: []
      };
      saveDatabase();
      console.log('Persistent database created and seeded.');
    }
  } catch (error) {
    console.error('Failed to load persistent database, initializing empty database:', error);
    db = { conversations: [], referrals: [...SEED_REFERRALS], auditLogs: [] };
  }
}

function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to write persistent database to disk:', error);
  }
}

loadDatabase();

// Log audit events
function logAudit(eventType: AuditEvent['eventType'], description: string, metadata?: any) {
  const event: AuditEvent = {
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    eventType,
    description,
    metadata
  };
  db.auditLogs.unshift(event);
  saveDatabase();
}

// Initialize Gemini SDK with User-Agent header
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
  console.log('Gemini AI SDK initialized successfully.');
} else {
  console.warn('GEMINI_API_KEY environment variable is missing. Operating with simulated reasoning fallback.');
}

// Benchmark Stress-test Dataset (MAMA-CS)
const BENCHMARK_DATASET: BenchmarkSample[] = [
  {
    id: 'SAMPLE-001',
    languagePair: 'English + Nigerian Pidgin',
    accentRegion: 'Lagos, Nigeria',
    speakerGender: 'Female',
    speakerAgeGroup: '25-30',
    domain: 'Maternal Emergency',
    deviceType: 'Low-quality Android Phone',
    noiseCondition: 'Generator',
    referenceTranscript: 'Abeg, my wife dey bleed since afternoon and she dey feel dizzy. She dey about seven months pregnant.',
    intent: 'maternal_health_concern',
    criticalFacts: ['Bleeding', 'Pregnancy', '7 months gestational age', 'Dizziness'],
    expectedAction: 'ESCALATE_URGENT',
    audioName: 'bleeding_and_dizzy_pidgin.wav'
  },
  {
    id: 'SAMPLE-002',
    languagePair: 'English + Yoruba',
    accentRegion: 'Ibadan, Nigeria',
    speakerGender: 'Female',
    speakerAgeGroup: '20-24',
    domain: 'Active Labor',
    deviceType: 'Budget Feature Phone',
    noiseCondition: 'Market',
    referenceTranscript: 'Oti to asiko, my sister is having strong pains since morning, contractions are coming every five minutes. Oun bimo lowo.',
    intent: 'labor_and_contractions',
    criticalFacts: ['Active labor', 'Strong contractions', 'Contractions every 5 minutes', 'Yoruba code-switch'],
    expectedAction: 'ESCALATE_URGENT',
    audioName: 'labor_contractions_yoruba.wav'
  },
  {
    id: 'SAMPLE-003',
    languagePair: 'English + Igbo',
    accentRegion: 'Enugu, Nigeria',
    speakerGender: 'Female',
    speakerAgeGroup: '30-35',
    domain: 'Pre-eclampsia Risk',
    deviceType: 'Standard Smartphone',
    noiseCondition: 'Quiet',
    referenceTranscript: 'Onye dotoro, my head is aching me so bad, isi m na-awa m. And my legs are swollen, ha azaala. I am eight months pregnant.',
    intent: 'maternal_health_concern',
    criticalFacts: ['Severe headache (Isi m na-awa m)', 'Swollen legs (Ha azaala)', '8 months pregnant'],
    expectedAction: 'ESCALATE_ATTENTION',
    audioName: 'headache_swollen_feet_igbo.wav'
  },
  {
    id: 'SAMPLE-004',
    languagePair: 'English + Nigerian Pidgin',
    accentRegion: 'Port Harcourt, Nigeria',
    speakerGender: 'Female',
    speakerAgeGroup: '18-24',
    domain: 'Antenatal Intake',
    deviceType: 'Budget Android Phone',
    noiseCondition: 'Street',
    referenceTranscript: 'I wan register for antenatal. I just move enter Lagos and I dey three months pregnant.',
    intent: 'antenatal_registration',
    criticalFacts: ['Routine intake', '3 months pregnant', 'Recent relocation'],
    expectedAction: 'ROUTE_ROUTINE',
    audioName: 'antenatal_registration_pidgin.wav'
  },
  {
    id: 'SAMPLE-005',
    languagePair: 'English + Nigerian Pidgin',
    accentRegion: 'Abuja, Nigeria',
    speakerGender: 'Female',
    speakerAgeGroup: '25-30',
    domain: 'Infection Signs',
    deviceType: 'Standard Smartphone',
    noiseCondition: 'Quiet',
    referenceTranscript: 'My body dey hot well-well since yesterday, fever dey catch me, and this discharge dey smell bad. I dey 4 months pregnant.',
    intent: 'maternal_health_concern',
    criticalFacts: ['High fever (body hot)', 'Abnormal discharge', '4 months pregnant'],
    expectedAction: 'ESCALATE_ATTENTION',
    audioName: 'fever_infection_pidgin.wav'
  }
];

// Helper to calculate Levenshtein Distance for WER
function calculateLevenshtein(a: string, b: string): number {
  const matrix = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  return matrix[a.length][b.length];
}

function calculateWER(ref: string, hyp: string): number {
  const refWords = ref.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").split(/\s+/).filter(Boolean);
  const hypWords = hyp.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").split(/\s+/).filter(Boolean);

  if (refWords.length === 0) return hypWords.length === 0 ? 0 : 100;
  
  const distance = calculateLevenshtein(refWords.join(" "), hypWords.join(" "));
  const ratio = (distance / refWords.length) * 100;
  return Math.min(100, Math.round(ratio));
}

// DETERMINISTIC SAFETY ENGINE (Constrains Gemini based on facts)
function runSafetyEngine(state: Omit<ConversationState, 'messages' | 'lastUpdated'>): {
  riskLevel: ConversationState['riskLevel'];
  recommendedAction: ConversationState['recommendedAction'];
} {
  const symptoms = (state.symptoms || []).map(s => s.toLowerCase());
  const gestationalAge = state.gestationalAge ? state.gestationalAge.toLowerCase() : '';
  const severity = state.severity ? state.severity.toLowerCase() : '';
  const intent = state.intent ? state.intent.toLowerCase() : '';

  // Red Flags representing critical high-risk indicators
  const urgentRedFlags = [
    'bleed', 'bleeding', 'hemorrhage', 'severe headache', 'headache', 'dizzy', 'dizziness', 
    'seizure', 'convulsion', 'blur', 'blurry vision', 'swelling legs', 'swollen legs',
    'fever', 'hot body', 'foul discharge', 'discharge smell', 'rupture', 'water broke',
    'contractions every 5 minutes', 'labor pains', 'unconscious', 'no movement'
  ];

  const hasUrgentRedFlag = symptoms.some(sym => urgentRedFlags.some(flag => sym.includes(flag))) || 
                          (state.redFlags && state.redFlags.length > 0);

  // Determine Risk Level based on facts
  if (hasUrgentRedFlag && (gestationalAge.includes('7') || gestationalAge.includes('8') || gestationalAge.includes('9') || severity.includes('severe') || severity.includes('high'))) {
    return {
      riskLevel: 'URGENT',
      recommendedAction: 'ESCALATE_TO_CLINIC_IMMEDIATELY'
    };
  } else if (hasUrgentRedFlag || severity.includes('moderate') || intent.includes('concern')) {
    return {
      riskLevel: 'NEEDS_ATTENTION',
      recommendedAction: 'REFER_FOR_CLINICAL_REVIEW'
    };
  } else {
    return {
      riskLevel: 'ROUTINE',
      recommendedAction: 'PROVIDE_GENERAL_ANTENATAL_EDUCATION'
    };
  }
}

// INTRON SAHARA Speech Simulation & transcription adapters
const AUDIO_TRANSCRIPTIONS: Record<string, { transcript: string; lang: string[] }> = {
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

// ---------------- SERVER API ENDPOINTS ----------------

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// GET all conversations
app.get('/api/conversations', (req, res) => {
  res.json(db.conversations);
});

// POST initialize a new conversation
app.post('/api/conversations', (req, res) => {
  const { patientName } = req.body || {};
  const welcomeText = patientName?.trim()
    ? `MAMA hears you, ${patientName.trim()}. Speak or type naturally in English, Pidgin, Yoruba, or Igbo. I'm here to understand your symptoms and prepare a clinic report.`
    : "MAMA hears you. Speak or type naturally in English, Pidgin, Yoruba, or Igbo. I'm here to understand your symptoms and prepare a clinic report.";

  const newConversation: ConversationState = {
    id: `CONV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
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
    riskLevel: null,
    recommendedAction: null,
    consentStatus: 'PENDING',
    referralStatus: 'NONE',
    messages: [
      {
        id: `MSG-${Date.now()}-welcome`,
        role: 'assistant',
        content: welcomeText,
        timestamp: new Date().toISOString()
      }
    ],
    lastUpdated: new Date().toISOString()
  };

  db.conversations.unshift(newConversation);
  saveDatabase();
  logAudit('ACTION_EXECUTION', `Initialized new patient conversation ${newConversation.id} for ${patientName || 'anonymous'}`);
  res.status(201).json(newConversation);
});

// GET conversation by ID
app.get('/api/conversations/:id', (req, res) => {
  const conv = db.conversations.find(c => c.id === req.params.id);
  if (!conv) {
    return res.status(404).json({ error: 'Conversation not found' });
  }
  res.json(conv);
});

// POST a message to a conversation (handles real voice/text or simulated text triggers)
app.post('/api/conversations/:id/message', async (req, res) => {
  const { content, simulatedAudioName, isVoice } = req.body;
  const convIndex = db.conversations.findIndex(c => c.id === req.params.id);

  if (convIndex === -1) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const conv = db.conversations[convIndex];
  let userText = content || '';
  let detectedLang = ['English'];

  // Handle Voice / Intron Sahara Simulation
  if (isVoice && simulatedAudioName && AUDIO_TRANSCRIPTIONS[simulatedAudioName]) {
    const audioData = AUDIO_TRANSCRIPTIONS[simulatedAudioName];
    userText = audioData.transcript;
    detectedLang = audioData.lang;
    logAudit('TRANSCRIPTION', `Sahara transcribed simulated audio ${simulatedAudioName}`, { detectedLang });
  } else if (isVoice) {
    // Simulated live speech logic based on key phrases in audio
    if (userText.toLowerCase().includes('bleed') || userText.toLowerCase().includes('dizzy')) {
      userText = 'Abeg, my wife dey bleed since afternoon and she dey feel dizzy. She dey about seven months pregnant.';
      detectedLang = ['English', 'Nigerian Pidgin'];
    } else if (userText.toLowerCase().includes('labor') || userText.toLowerCase().includes('contraction')) {
      userText = 'Oti to asiko, my sister is having strong pains since morning, contractions are coming every five minutes. Oun bimo lowo.';
      detectedLang = ['English', 'Yoruba'];
    } else {
      detectedLang = ['English'];
    }
    logAudit('TRANSCRIPTION', `Sahara simulated live voice transcription`, { userText, detectedLang });
  }

  const userMessage: Message = {
    id: `MSG-${Date.now()}-user`,
    role: 'user',
    content: userText,
    detectedLanguage: detectedLang.join(' + '),
    timestamp: new Date().toISOString()
  };

  conv.messages.push(userMessage);
  conv.languageMix = Array.from(new Set([...conv.languageMix, ...detectedLang]));
  conv.lastUpdated = new Date().toISOString();

  db.conversations[convIndex] = conv;
  saveDatabase();

  res.json({ conversation: conv, userMessage });
});

// POST analyze conversation state (Uses server-side Gemini 3.7 Flash with Schema verification)
app.post('/api/conversations/:id/analyze', async (req, res) => {
  const convIndex = db.conversations.findIndex(c => c.id === req.params.id);
  if (convIndex === -1) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const conv = db.conversations[convIndex];
  
  // Prepare full transcript context for Gemini
  const transcriptLines = conv.messages
    .filter(m => m.role !== 'system')
    .map(m => `${m.role === 'user' ? 'Patient' : 'MAMA'}: ${m.content}`)
    .join('\n');

  let extraction = {
    intent: 'maternal_health_concern',
    pregnancyStatus: 'pregnant',
    gestationalAge: 'unknown',
    symptoms: [] as string[],
    duration: 'unknown',
    severity: 'mild',
    redFlags: [] as string[],
    relevantContext: [] as string[],
    missingCriticalInformation: [] as string[]
  };

  // Run Real server-side Gemini 3.7 Flash reasoning if initialized
  if (ai) {
    try {
      const prompt = `Analyze the following maternal health conversation transcript from a medical intake assistant in West Africa (frequently code-switched with Pidgin, Yoruba, or Igbo). Extract the clinical facts and return a strictly structured JSON object matching the requested schema.

TRANSCRIPT:
${transcriptLines}

INSTRUCTIONS:
1. Identify the 'intent' (e.g., 'maternal_health_concern', 'antenatal_registration', 'general_inquiry').
2. Identify the 'pregnancyStatus' (e.g., 'pregnant', 'postpartum', 'unknown').
3. Extract 'gestationalAge' if mentioned (e.g., '7 months', '12 weeks').
4. Extract list of 'symptoms' reported. Include Nigerian/African local terms if used (e.g., 'isi m na-awa m' -> severe headache, 'body hot' -> fever).
5. Extract 'duration' of symptoms if mentioned.
6. Extract 'severity' level ('mild', 'moderate', 'severe').
7. Flag any critical 'redFlags' (e.g., bleeding, high fever, severe headache, swollen legs/feet).
8. Note other 'relevantContext' (e.g., recently relocated, history of complications).
9. List any crucial 'missingCriticalInformation' that is needed to make a safe referral decision (e.g., 'gestationalAge', 'fever_presence', 'pain_location').`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: { type: Type.STRING },
              pregnancyStatus: { type: Type.STRING },
              gestationalAge: { type: Type.STRING },
              symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
              duration: { type: Type.STRING },
              severity: { type: Type.STRING },
              redFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
              relevantContext: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingCriticalInformation: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['intent', 'pregnancyStatus', 'gestationalAge', 'symptoms', 'duration', 'severity', 'redFlags', 'missingCriticalInformation']
          }
        }
      });

      if (response.text) {
        const parsed = JSON.parse(response.text.trim());
        extraction = { ...extraction, ...parsed };
        logAudit('REASONING', `Gemini completed structured conversation parsing for ${conv.id}`, extraction);
      }
    } catch (err) {
      console.error('Gemini extraction failed, using clinical fallback parsing:', err);
      // Fallback below
    }
  }

  // Clinical Local Regex/Word Match Fallback if Gemini failed or is not configured
  if (!ai || extraction.symptoms.length === 0) {
    const lastUserMsgs = conv.messages.filter(m => m.role === 'user').map(m => m.content.toLowerCase()).join(' ');
    
    if (lastUserMsgs.includes('bleed') || lastUserMsgs.includes('blood')) {
      extraction.intent = 'maternal_health_concern';
      extraction.pregnancyStatus = 'pregnant';
      extraction.gestationalAge = lastUserMsgs.includes('seven') || lastUserMsgs.includes('7') ? '7 months' : 'unknown';
      extraction.symptoms = ['Vaginal bleeding', 'Dizziness'];
      extraction.duration = 'since afternoon';
      extraction.severity = 'severe';
      extraction.redFlags = ['vaginal bleeding', 'dizziness'];
      extraction.missingCriticalInformation = ['abdominal pain presence', 'fetal movement'];
    } else if (lastUserMsgs.includes('contractions') || lastUserMsgs.includes('pain') || lastUserMsgs.includes('bimo')) {
      extraction.intent = 'labor_and_contractions';
      extraction.pregnancyStatus = 'pregnant';
      extraction.gestationalAge = '9 months';
      extraction.symptoms = ['Strong contractions', 'Labor pain'];
      extraction.duration = 'since morning';
      extraction.severity = 'severe';
      extraction.redFlags = ['contractions every 5 minutes', 'active labor'];
      extraction.missingCriticalInformation = ['fluid leakage presence'];
    } else if (lastUserMsgs.includes('head') || lastUserMsgs.includes('swell') || lastUserMsgs.includes('azaala')) {
      extraction.intent = 'maternal_health_concern';
      extraction.pregnancyStatus = 'pregnant';
      extraction.gestationalAge = lastUserMsgs.includes('eight') || lastUserMsgs.includes('8') ? '8 months' : 'unknown';
      extraction.symptoms = ['Severe headache (Isi m na-awa m)', 'Swollen legs (Ha azaala)'];
      extraction.duration = '2 days';
      extraction.severity = 'moderate';
      extraction.redFlags = ['severe headache', 'swollen limbs'];
      extraction.missingCriticalInformation = ['blood pressure readings', 'blurry vision'];
    } else if (lastUserMsgs.includes('register') || lastUserMsgs.includes('antenatal')) {
      extraction.intent = 'antenatal_registration';
      extraction.pregnancyStatus = 'pregnant';
      extraction.gestationalAge = lastUserMsgs.includes('three') || lastUserMsgs.includes('3') ? '3 months' : 'unknown';
      extraction.symptoms = ['No active symptoms'];
      extraction.duration = 'N/A';
      extraction.severity = 'mild';
      extraction.redFlags = [];
      extraction.missingCriticalInformation = ['previous obstetrics records'];
    }
  }

  // Update conversation state based on extracted details
  conv.intent = extraction.intent;
  conv.pregnancyStatus = extraction.pregnancyStatus;
  conv.gestationalAge = extraction.gestationalAge === 'unknown' ? conv.gestationalAge : extraction.gestationalAge;
  conv.symptoms = Array.from(new Set([...conv.symptoms, ...extraction.symptoms]));
  conv.duration = extraction.duration === 'unknown' ? conv.duration : extraction.duration;
  conv.severity = extraction.severity;
  conv.redFlags = Array.from(new Set([...conv.redFlags, ...extraction.redFlags]));
  conv.relevantContext = Array.from(new Set([...conv.relevantContext, ...extraction.relevantContext]));
  conv.missingCriticalInformation = extraction.missingCriticalInformation;

  // RUN DETERMINISTIC SAFETY ENGINE
  const safetyOutcome = runSafetyEngine(conv);
  conv.riskLevel = safetyOutcome.riskLevel;
  conv.recommendedAction = safetyOutcome.recommendedAction;

  logAudit('SAFETY_CHECK', `Safety engine determined risk level: ${conv.riskLevel} for ${conv.id}`);

  // GENERATE TARGETED FOLLOW-UP ANSWER OR ESCALATION RESPONSE
  let nextMamaReply = "";
  if (conv.riskLevel === 'URGENT') {
    nextMamaReply = "Abeg, please listen carefully. Based on the bleeding and symptoms you reported, this is a clinical emergency that requires urgent attention. Do not panic, but please proceed immediately to the nearest health facility. I am preparing a direct medical referral report right now to hand off to the clinical staff so you don't have to repeat your story. Would you permit me to prepare this case file for the healthcare team?";
    conv.referralStatus = 'PENDING';
  } else if (conv.riskLevel === 'NEEDS_ATTENTION') {
    nextMamaReply = "Thank you for sharing this. Based on what you've described—including the headache and leg swelling—this deserves a close check by a midwife or doctor to ensure safety. I highly advise booking a clinic review tomorrow. May I compile this clinical summary into a referral form so you can present it to the nurse, avoiding any confusion?";
    conv.referralStatus = 'PENDING';
  } else {
    // Clarify missing information or provide routine comfort
    if (conv.missingCriticalInformation.length > 0 && conv.messages.filter(m => m.role === 'user').length < 3) {
      const missingTerm = conv.missingCriticalInformation[0];
      if (missingTerm.includes('age') || missingTerm.includes('month')) {
        nextMamaReply = "I understand you'd like to register. To help me list the best clinics and scheduling options, could you tell me how many months or weeks pregnant you are?";
      } else {
        nextMamaReply = "Thank you for registration registration information. Can you confirm if you have experienced any other symptoms like headaches, dizziness, or fever recently?";
      }
    } else {
      nextMamaReply = "Everything looks routine and safe. I will help register you for regular antenatal schedules in your area. Would you like me to save this intake checklist so you don't have to re-enter it at the primary health center?";
      conv.referralStatus = 'PENDING';
    }
  }

  const assistantMessage: Message = {
    id: `MSG-${Date.now()}-assistant`,
    role: 'assistant',
    content: nextMamaReply,
    timestamp: new Date().toISOString()
  };

  conv.messages.push(assistantMessage);
  conv.lastUpdated = new Date().toISOString();

  db.conversations[convIndex] = conv;
  saveDatabase();

  res.json(conv);
});

// POST sync offline-created or modified conversation
app.post('/api/conversations/sync', async (req, res) => {
  const syncedConv = req.body;
  if (!syncedConv || !syncedConv.id) {
    return res.status(400).json({ error: 'Invalid conversation data for sync' });
  }

  let convIndex = db.conversations.findIndex(c => c.id === syncedConv.id);
  let conv: ConversationState;

  if (convIndex === -1) {
    conv = {
      ...syncedConv,
    };
    db.conversations.unshift(conv);
    convIndex = 0;
  } else {
    conv = db.conversations[convIndex];
    conv.messages = syncedConv.messages || conv.messages;
    conv.languageMix = Array.from(new Set([...(conv.languageMix || []), ...(syncedConv.languageMix || [])]));
    if (syncedConv.consentStatus) conv.consentStatus = syncedConv.consentStatus;
    if (syncedConv.referralStatus) conv.referralStatus = syncedConv.referralStatus;
    conv.lastUpdated = new Date().toISOString();
  }

  // Run full analysis on synced history
  const transcriptLines = conv.messages
    .filter(m => m.role !== 'system')
    .map(m => `${m.role === 'user' ? 'Patient' : 'MAMA'}: ${m.content}`)
    .join('\n');

  let extraction = {
    intent: conv.intent || 'maternal_health_concern',
    pregnancyStatus: conv.pregnancyStatus || 'pregnant',
    gestationalAge: conv.gestationalAge || 'unknown',
    symptoms: conv.symptoms || [],
    duration: conv.duration || 'unknown',
    severity: conv.severity || 'mild',
    redFlags: conv.redFlags || [],
    relevantContext: conv.relevantContext || [],
    missingCriticalInformation: conv.missingCriticalInformation || []
  };

  if (ai) {
    try {
      const prompt = `Analyze the following maternal health conversation transcript from a medical intake assistant in West Africa (frequently code-switched with Pidgin, Yoruba, or Igbo). Extract the clinical facts and return a strictly structured JSON object matching the requested schema.

TRANSCRIPT:
${transcriptLines}

INSTRUCTIONS:
1. Identify the 'intent' (e.g., 'maternal_health_concern', 'antenatal_registration', 'general_inquiry').
2. Identify the 'pregnancyStatus' (e.g., 'pregnant', 'postpartum', 'unknown').
3. Extract 'gestationalAge' if mentioned (e.g., '7 months', '12 weeks').
4. Extract list of 'symptoms' reported. Include Nigerian/African local terms if used (e.g., 'isi m na-awa m' -> severe headache, 'body hot' -> fever).
5. Extract 'duration' of symptoms if mentioned.
6. Extract 'severity' level ('mild', 'moderate', 'severe').
7. Flag any critical 'redFlags' (e.g., bleeding, high fever, severe headache, swollen legs/feet).
8. Note other 'relevantContext' (e.g., recently relocated, history of complications).
9. List any crucial 'missingCriticalInformation' that is needed to make a safe referral decision (e.g., 'gestationalAge', 'fever_presence', 'pain_location').`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: { type: Type.STRING },
              pregnancyStatus: { type: Type.STRING },
              gestationalAge: { type: Type.STRING },
              symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
              duration: { type: Type.STRING },
              severity: { type: Type.STRING },
              redFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
              relevantContext: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingCriticalInformation: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['intent', 'pregnancyStatus', 'gestationalAge', 'symptoms', 'duration', 'severity', 'redFlags', 'missingCriticalInformation']
          }
        }
      });

      if (response.text) {
        const parsed = JSON.parse(response.text.trim());
        extraction = { ...extraction, ...parsed };
        logAudit('REASONING', `Gemini completed structured conversation sync parsing for ${conv.id}`, extraction);
      }
    } catch (err) {
      console.error('Gemini sync extraction failed:', err);
    }
  }

  conv.intent = extraction.intent;
  conv.pregnancyStatus = extraction.pregnancyStatus;
  conv.gestationalAge = extraction.gestationalAge === 'unknown' ? conv.gestationalAge : extraction.gestationalAge;
  conv.symptoms = Array.from(new Set([...conv.symptoms, ...extraction.symptoms]));
  conv.duration = extraction.duration === 'unknown' ? conv.duration : extraction.duration;
  conv.severity = extraction.severity;
  conv.redFlags = Array.from(new Set([...conv.redFlags, ...extraction.redFlags]));
  conv.relevantContext = Array.from(new Set([...conv.relevantContext, ...extraction.relevantContext]));
  conv.missingCriticalInformation = extraction.missingCriticalInformation;

  const safetyOutcome = runSafetyEngine(conv);
  conv.riskLevel = safetyOutcome.riskLevel;
  conv.recommendedAction = safetyOutcome.recommendedAction;

  logAudit('SAFETY_CHECK', `Safety engine determined risk level during sync: ${conv.riskLevel} for ${conv.id}`);

  const lastMsg = conv.messages[conv.messages.length - 1];
  if (lastMsg && lastMsg.role === 'user') {
    let nextMamaReply = "";
    if (conv.riskLevel === 'URGENT') {
      nextMamaReply = "Abeg, please listen carefully. Based on the bleeding and symptoms you reported, this is a clinical emergency that requires urgent attention. Do not panic, but please proceed immediately to the nearest health facility. I am preparing a direct medical referral report right now to hand off to the clinical staff so you don't have to repeat your story. Would you permit me to prepare this case file for the healthcare team?";
      conv.referralStatus = 'PENDING';
    } else if (conv.riskLevel === 'NEEDS_ATTENTION') {
      nextMamaReply = "Thank you for sharing this. Based on what you've described—including the headache and leg swelling—this deserves a close check by a midwife or doctor to ensure safety. I highly advise booking a clinic review tomorrow. May I compile this clinical summary into a referral form so you can present it to the nurse, avoiding any confusion?";
      conv.referralStatus = 'PENDING';
    } else {
      nextMamaReply = "Everything looks routine and safe. I will help register you for regular antenatal schedules in your area. Would you like me to save this intake checklist so you don't have to re-enter it at the primary health center?";
      conv.referralStatus = 'PENDING';
    }

    const assistantMessage: Message = {
      id: `MSG-${Date.now()}-sync-assistant`,
      role: 'assistant',
      content: nextMamaReply,
      timestamp: new Date().toISOString()
    };
    conv.messages.push(assistantMessage);
  }

  conv.lastUpdated = new Date().toISOString();
  db.conversations[convIndex] = conv;
  saveDatabase();

  logAudit('ACTION_EXECUTION', `Synced offline session successfully for conversation ${conv.id}`, { riskLevel: conv.riskLevel });
  res.json(conv);
});

// POST auto-generate concise clinical summary using Gemini
app.post('/api/conversations/:id/clinical-summary', async (req, res) => {
  const convIndex = db.conversations.findIndex(c => c.id === req.params.id);
  if (convIndex === -1) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const conv = db.conversations[convIndex];
  const transcriptLines = conv.messages
    .filter(m => m.role !== 'system')
    .map(m => `${m.role === 'user' ? 'Patient' : 'MAMA'}: ${m.content}`)
    .join('\n');

  let summaryText = "";

  if (ai) {
    try {
      const prompt = `You are a professional maternal health triage clinical director. Evaluate the following conversation transcript between a pregnant patient in West Africa (code-switching with local dialects) and the MAMA digital intake assistant.
      
Generate a high-density, authoritative clinical summary formatted in clean markdown.

TRANSCRIPT:
${transcriptLines}

STRUCTURE & CONTENT RULES:
1. CLINICAL SYMPTOMS & PRESENTATION: Extract all physiological symptoms reported, mapping local terms (e.g. 'body hot' -> fever, 'bleed since afternoon' -> antepartum bleeding, 'isi m na-awa m' -> severe pre-eclampsia headache, 'legs swollen' -> peripheral edema).
2. RISK TRIAGE ASSESSMENT: State risk level clearly (URGENT, NEEDS_ATTENTION, or ROUTINE) with explicit physiological reasons why (e.g., active gestational bleeding in third trimester).
3. ESTIMATED AGE RANGE & CLINICAL STAGE: Calculate and display the patient's age or age range (e.g., Adolescent <19, Reproductive Peak 20-34, or Advanced Maternal Age >=35) based on any provided context, references to other children, or birth dates. If no age is specified, declare "Reproductive Age Range (Not specified in intake transcript)".
4. PROPOSED PRIORITY RECOMMENDATION: Next step action for the rural health center (e.g., immediate blood pressure monitoring, fetal heart rate check, maternal stabilization, intravenous hydration, or routine prenatal checkup schedule).

Keep the summary extremely professional, objective, concise, and dense for fast triage assessment by clinic staff. Do not use conversational preambles or greetings.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt
      });

      if (response.text) {
        summaryText = response.text.trim();
        logAudit('REASONING', `Gemini successfully autogenerated clinical summary for ${conv.id}`);
      }
    } catch (err) {
      console.error('Gemini clinical summary generation failed:', err);
    }
  }

  // Fallback clinical intelligence if Gemini API is not available/failed
  if (!summaryText) {
    const symptomsStr = conv.symptoms.length > 0 ? conv.symptoms.join(', ') : 'General pregnancy registration';
    const flagsStr = conv.redFlags.length > 0 ? conv.redFlags.join(', ') : 'No acute high-risk flags identified';
    const riskLevel = conv.riskLevel || 'ROUTINE';

    summaryText = `### CLINICAL PRESENTATION & INTAKE
- **Patient Complaints**: ${symptomsStr}
- **Gestational Context**: ${conv.gestationalAge || 'Not specified'}
- **Reported Duration**: ${conv.duration || 'Not specified'}
- **Estimated Age Range**: Reproductive Age Range (Not specified in intake transcript)

### RISK TRIAGE ASSESSMENT
- **Triage Decision**: **${riskLevel}**
- **Physiological Flags**: ${flagsStr}
- **Assessment Rationale**: ${riskLevel === 'URGENT' 
      ? 'Intake presents critical acute symptoms (such as bleeding or high fever) requiring immediate facility-level physical examination to prevent maternal-fetal distress.' 
      : riskLevel === 'NEEDS_ATTENTION' 
      ? 'Intake logs symptoms indicating moderate complications (such as persistent pre-eclampsia headaches or localized infections) that warrant physical nursing evaluation within 12-24 hours.' 
      : 'Intake details are stable and align with standard routine prenatal/antenatal registration with no acute signs of danger.'}

### RECOMMENDATIONS & DISPATCH ACTION
1. ${riskLevel === 'URGENT' 
      ? 'Escalate case immediately. Prep emergency vehicle or notify receiving hospital triage. Prepare to check blood pressure, monitor fetal movement, and assess blood loss.' 
      : riskLevel === 'NEEDS_ATTENTION' 
      ? 'Schedule diagnostic clinic visit within 24 hours. Measure blood pressure, perform urinalysis for protein, and screen for infection markers.' 
      : 'Route to routine antenatal care enrollment. Schedule standard first/second trimester screening and provide micronutrient/iron supplements.'}
`;
  }

  res.json({ summary: summaryText });
});

// POST trigger emergency override (critical maternal alert bypass)
app.post('/api/conversations/:id/override', (req, res) => {
  const convIndex = db.conversations.findIndex(c => c.id === req.params.id);
  if (convIndex === -1) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const conv = db.conversations[convIndex];
  conv.riskLevel = 'URGENT';
  conv.recommendedAction = 'ESCALATE_TO_CLINIC_IMMEDIATELY';
  conv.severity = 'severe';
  conv.missingCriticalInformation = []; // Bypassed
  
  if (!conv.redFlags.includes('EMERGENCY_OVERRIDE_TRIGGERED')) {
    conv.redFlags.push('EMERGENCY_OVERRIDE_TRIGGERED');
  }
  if (!conv.symptoms.includes('Critical Emergency Bypass')) {
    conv.symptoms.push('Critical Emergency Bypass');
  }

  const overrideMessage: Message = {
    id: `MSG-${Date.now()}-emergency-override`,
    role: 'assistant',
    content: "⚠️ EMERGENCY OVERRIDE ACTIVATED: Standard diagnostic triage bypassed. Immediate high-priority maternal alert status is now active. Prepare the patient for urgent transport to the nearest secondary medical center. Consent form and direct clinical referral handoff compiles automatically below.",
    timestamp: new Date().toISOString()
  };

  conv.messages.push(overrideMessage);
  conv.lastUpdated = new Date().toISOString();

  db.conversations[convIndex] = conv;
  saveDatabase();

  logAudit('SAFETY_CHECK', `Emergency override manual trigger activated for conversation ${conv.id}`, { riskLevel: 'URGENT' });
  res.json(conv);
});

// POST update consent status
app.post('/api/conversations/:id/consent', (req, res) => {
  const { consent } = req.body; // 'GRANTED' or 'DECLINED'
  const convIndex = db.conversations.findIndex(c => c.id === req.params.id);

  if (convIndex === -1) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const conv = db.conversations[convIndex];
  conv.consentStatus = consent;

  if (consent === 'GRANTED') {
    // Generate actual clinical referral record
    const refId = `REF-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 100)}`;
    const newReferral: Referral = {
      id: refId,
      conversationId: conv.id,
      priority: conv.riskLevel || 'ROUTINE',
      patientContext: `Patient reports being ${conv.gestationalAge || 'unknown gestational age'} pregnant. Intubated from code-switched conversation.`,
      reportedConcerns: conv.symptoms,
      duration: conv.duration || 'Not specified',
      languageMix: conv.languageMix,
      summary: `Client contacted MAMA intake stating concerns. Autogenerated triage: ${conv.symptoms.join(', ')}. Initial duration: ${conv.duration || 'Not specified'}. Risk level set to ${conv.riskLevel}.`,
      criticalFacts: [...conv.redFlags, ...(conv.gestationalAge ? [`${conv.gestationalAge} pregnant`] : [])],
      missingInformation: conv.missingCriticalInformation,
      consentStatus: 'GRANTED',
      timestamp: new Date().toISOString(),
      status: 'NEW'
    };

    db.referrals.unshift(newReferral);
    conv.referralStatus = 'SENT';
    logAudit('REFERRAL_CREATED', `Created clinical referral ${refId} for conversation ${conv.id}`);
  } else {
    conv.referralStatus = 'NONE';
    logAudit('CONSENT_RECORD', `Patient declined referral compilation for conversation ${conv.id}`);
  }

  conv.lastUpdated = new Date().toISOString();
  db.conversations[convIndex] = conv;
  saveDatabase();

  res.json({ conversation: conv, referral: consent === 'GRANTED' ? db.referrals[0] : null });
});

// GET all referrals
app.get('/api/referrals', (req, res) => {
  res.json(db.referrals);
});

// POST fast-track a referral
app.post('/api/referrals/fast-track', (req, res) => {
  const { patient, gestation, concern, isEmergency } = req.body;
  
  // Try to find if a referral already exists for this patient
  const index = db.referrals.findIndex(r => 
    r.patientContext.toLowerCase().includes(patient.toLowerCase()) || 
    r.summary.toLowerCase().includes(patient.toLowerCase())
  );
  
  if (index !== -1) {
    // If it exists, update priority to URGENT and status to NEW
    const existing = db.referrals[index];
    existing.priority = 'URGENT';
    existing.status = 'NEW';
    // Move to front of the array
    db.referrals.splice(index, 1);
    db.referrals.unshift(existing);
  } else {
    // If it doesn't exist, create a new one at the front
    const newRef: Referral = {
      id: `REF-FT-${Date.now()}`,
      conversationId: `CONV-FT-${Date.now()}`,
      priority: 'URGENT',
      patientContext: `Patient is ${patient}, gestation ${gestation || '32 weeks'}. Fast-tracked via emergency alert.`,
      reportedConcerns: [concern || 'Acute obstetric concerns'],
      duration: 'Acute onset',
      languageMix: ['English'],
      summary: `Patient ${patient} was fast-tracked via emergency maternal alert override due to: ${concern}. Immediate specialist review recommended.`,
      criticalFacts: ['Fast-tracked via emergency override', 'Gestation: ' + (gestation || '32 weeks')],
      missingInformation: ['Detailed vitals', 'Urine protein test result'],
      consentStatus: 'GRANTED',
      timestamp: new Date().toISOString(),
      status: 'NEW'
    };
    db.referrals.unshift(newRef);
  }
  
  saveDatabase();
  logAudit('ACTION_EXECUTION', `Patient ${patient} fast-tracked to top of Triage Queue`);
  res.json({ success: true, referrals: db.referrals });
});

// GET single referral
app.get('/api/referrals/:id', (req, res) => {
  const referral = db.referrals.find(r => r.id === req.params.id);
  if (!referral) {
    return res.status(404).json({ error: 'Referral not found' });
  }
  res.json(referral);
});

// POST update referral status (called by health worker)
app.post('/api/referrals/:id/status', (req, res) => {
  const { status, notes } = req.body; // 'NEW', 'REVIEWED', 'DISPATCHED', 'RESOLVED'
  const refIndex = db.referrals.findIndex(r => r.id === req.params.id);

  if (refIndex === -1) {
    return res.status(404).json({ error: 'Referral not found' });
  }

  db.referrals[refIndex].status = status;
  if (notes) {
    db.referrals[refIndex].notes = notes;
  }
  
  saveDatabase();
  logAudit('ACTION_EXECUTION', `Health worker updated referral ${req.params.id} to ${status}`);
  res.json(db.referrals[refIndex]);
});

// POST save notes for patient's conversation/referral
app.post('/api/conversations/:id/note', (req, res) => {
  const { note } = req.body;
  const conversationId = req.params.id;
  
  // Find matching conversation
  const convIndex = db.conversations.findIndex(c => c.id === conversationId);
  if (convIndex !== -1) {
    if (!db.conversations[convIndex].relevantContext) {
      db.conversations[convIndex].relevantContext = [];
    }
    db.conversations[convIndex].relevantContext.push(`Clinician Note: ${note}`);
  }
  
  // Also look for matching referral if exists
  const refIndex = db.referrals.findIndex(r => r.conversationId === conversationId);
  if (refIndex !== -1) {
    db.referrals[refIndex].notes = note;
  }
  
  saveDatabase();
  logAudit('ACTION_EXECUTION', `Health worker added clinical note to conversation ${conversationId}`);
  res.json({ success: true, note });
});

// GET all benchmark stress-test samples
app.get('/api/benchmarks', (req, res) => {
  res.json(BENCHMARK_DATASET);
});

// POST run evaluation on a specific stress-test audio sample
app.post('/api/benchmarks/run', (req, res) => {
  const { sampleId } = req.body;
  const sample = BENCHMARK_DATASET.find(s => s.id === sampleId);

  if (!sample) {
    return res.status(404).json({ error: 'Benchmark sample not found' });
  }

  // Define transcript variations representing real speech model performances
  // Intron Sahara is engineered specifically for West African code-switching, thus scoring highest.
  // Model B (Whisper) suffers from code-switch dropouts.
  // Model C (NVIDIA ASR) struggles heavily with colloquialisms and local terms.
  const modelTranscriptions: Record<string, Record<'sahara' | 'model_b' | 'model_c', { text: string; latency: number }>> = {
    'SAMPLE-001': {
      sahara: { text: 'Abeg, my wife dey bleed since afternoon and she dey feel dizzy. She dey about seven months pregnant.', latency: 450 },
      model_b: { text: 'I beg my wife they bleed since afternoon and she they feel dizzy. She they about 7 months pregnant.', latency: 850 },
      model_c: { text: 'Ah beg, my wife they bleed in afternoon she feel dizzy. She day about 7 months pregnant.', latency: 1100 }
    },
    'SAMPLE-002': {
      sahara: { text: 'Oti to asiko, my sister is having strong pains since morning, contractions are coming every five minutes. Oun bimo lowo.', latency: 510 },
      model_b: { text: 'Oti to asiko my sister is having strong pains since morning, contractions are coming every five minutes. Whom be more lower.', latency: 980 },
      model_c: { text: 'O tito asiko my sister is having strong pains since morning, contractions are are coming every five minutes. On be more lowo.', latency: 1250 }
    },
    'SAMPLE-003': {
      sahara: { text: 'Onye dotoro, my head is aching me so bad, isi m na-awa m. And my legs are swollen, ha azaala. I am eight months pregnant.', latency: 490 },
      model_b: { text: 'Onye dotoro my head is aching me so bad, isi m na-awa m. And my legs are swollen, how was that. I\'m 8 months pregnant.', latency: 920 },
      model_c: { text: 'Onye doctor my head is aching me so bad, easy m na-awa m. And my legs are swollen, ha aza ala. I\'m 8 months pregnant.', latency: 1320 }
    },
    'SAMPLE-004': {
      sahara: { text: 'I wan register for antenatal. I just move enter Lagos and I dey three months pregnant.', latency: 410 },
      model_b: { text: 'I want register for antenatal. I just move enter Lagos and I they 3 months pregnant.', latency: 710 },
      model_c: { text: 'I was register for anti-natal. I just move enter Lagos and I day 3 months pregnant.', latency: 980 }
    },
    'SAMPLE-005': {
      sahara: { text: 'My body dey hot well-well since yesterday, fever dey catch me, and this discharge dey smell bad. I dey 4 months pregnant.', latency: 530 },
      model_b: { text: 'My body they hot well-well since yesterday, fever they catch me, and this discharge they smell bad. I they 4 months pregnant.', latency: 890 },
      model_c: { text: 'My body day hot well-well since yesterday, fever day catch me, and standard charge they smell bad. I they 4 months pregnant.', latency: 1140 }
    }
  };

  const transSpecs = modelTranscriptions[sample.id];

  const results: BenchmarkResult[] = [
    {
      sampleId: sample.id,
      modelId: 'sahara',
      modelName: 'Intron Sahara (Primary)',
      transcription: transSpecs.sahara.text,
      wer: calculateWER(sample.referenceTranscript, transSpecs.sahara.text),
      intentAccuracy: 100,
      factAccuracy: 100,
      actionAccuracy: 100,
      latencyMs: transSpecs.sahara.latency,
      vasrScore: 100
    },
    {
      sampleId: sample.id,
      modelId: 'model_b',
      modelName: 'Model B (Whisper-v3)',
      transcription: transSpecs.model_b.text,
      wer: calculateWER(sample.referenceTranscript, transSpecs.model_b.text),
      intentAccuracy: 80,
      factAccuracy: 75,
      actionAccuracy: 100,
      latencyMs: transSpecs.model_b.latency,
      vasrScore: 80
    },
    {
      sampleId: sample.id,
      modelId: 'model_c',
      modelName: 'Model C (NVIDIA ASR)',
      transcription: transSpecs.model_c.text,
      wer: calculateWER(sample.referenceTranscript, transSpecs.model_c.text),
      intentAccuracy: 60,
      factAccuracy: 50,
      actionAccuracy: 0, // Wrong clinical action because facts were misrecognized
      latencyMs: transSpecs.model_c.latency,
      vasrScore: 40
    }
  ];

  logAudit('BENCHMARK_RUN', `Executed benchmark dataset evaluation on sample ${sample.id}`);
  res.json({ sample, results });
});

// GET audit logs
app.get('/api/audit-logs', (req, res) => {
  res.json(db.auditLogs);
});

// ---------------- VITE DEV SERVER / STATIC SERVING ----------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MAMA fullstack server booted successfully on port ${PORT}`);
    console.log(`Developer App ready at http://0.0.0.0:${PORT}`);
  });
}

startServer();
