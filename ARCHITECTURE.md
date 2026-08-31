# System Architecture: MAMA (Maternal Access, Monitoring & Action)

This document provides a technical walkthrough of MAMA's multi-model fullstack system architecture.

---

## 1. Visual Flow of Communication

### Primary Triage & intake Pipeline
```
       USER (Mother / Caregiver)
                   ↓ [Voice input / Code-switched Speech]
             VOICE CLIENT
                   ↓ [WAV/Base64 Audio payload]
           INTRON SAHARA (ASR)
                   ↓ [High-confidence Transcript]
       GOOGLE GEMINI (Reasoning)
                   ↓ [Structured Extraction: symptoms, weeks, severity]
         VALIDATED SCHEMAS
                   ↓
      DETERMINISTIC SAFETY RULES  ← [Separated Clinical Constraints]
                   ↓
             ACTION ENGINE
                   ↓ [Triage Level assigned]
          CONSENT VERIFICATION
                   ↓ [Granted by user]
         CLINIC REFERRAL DISPATCH
                   ↓ [Transmitted to database]
        HEALTH WORKER DASHBOARD
```

### Comparative Benchmark Pipeline
```
             BENCHMARK AUDIO
                   ↓
      ┌────────────┼────────────┐
      ↓            ↓            ↓
    SAHARA      MODEL B      MODEL C
   (Primary)   (Whisper)    (NVIDIA)
      ↓            ↓            ↓
      └────────────┼────────────┘
                   ↓ [Parallel transcripts]
        COMMON EVALUATION ENGINE
                   ↓ [WER / Latency / Accuracy math]
          VISUAL RECHARTS CHART
```

---

## 2. Separation of Concerns Matrix

MAMA utilizes distinct model architectures to enforce security and safety bounds. No single LLM has full downstream authority.

| Layer | Technology | Key Responsibility | Reasoning & Intent |
| :--- | :--- | :--- | :--- |
| **HEARS** | **Intron Sahara ASR** | Dialect transcription, Nigerian code-switching parsing, background noise filtering. | Speech-to-text accuracy under street, market, and generator noise. |
| **REASONS** | **Google Gemini 3.7 Flash** | Entity extraction, contextual symptom grouping, missing critical records mapping. | Structures fuzzy colloquial conversational stories into a schema. |
| **CONSTRAINS** | **Deterministic Safety Rules** | Triage classification (URGENT, NEEDS_ATTENTION, ROUTINE) based on factual symptoms. | Enforces strict medical boundaries. Will never prescribe drug doses. |
| **ACTS** | **Action Engine & Express API** | Case queue persistence, referrals creation, consent status preservation. | Drives downstream clinical workflow once permission is authorized. |
| **MEASURES** | **Levenshtein Metric Engine** | Word Error Rate (WER) arithmetic, Latency tracking, intent accuracy comparisons. | Provides objective research and transparency graphs. |

---

## 3. Tech Stack Deep-Dive

*   **Frontend Shell**: Single Page Application built with React 19, Tailwind CSS, Recharts (dynamic graphing), and Lucide-React icons.
*   **Backend Server**: Node.js and Express 4 serving static client files, routing secure proxy endpoints (`/api/*`), and protecting Gemini credentials server-side.
*   **Reasoning SDK**: Modern `@google/genai` TypeScript client initialized with telemetry tracking (`User-Agent: 'aistudio-build'`).
*   **State Database**: Structured JSON file backing (`mama_persistent_db.json`) enabling state persistence between developer hot reloads.
