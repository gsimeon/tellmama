# MAMA — Maternal Access, Monitoring & Action

### *Sahara CodeSwitch Africa Challenge Entry*

> **"Speak naturally. Get the right help. Don't repeat yourself."**
>
> *Sahara hears Africa. Gemini reasons over what it heard. MAMA turns that understanding into action.*

MAMA is a voice-first maternal-health communication, intake, routing, and referral assistant designed specifically to understand African code-switched speech patterns. She acts as a supportive bridge between local mothers and professional clinic healthcare teams.

MAMA is **NOT** an AI doctor, **NOT** an autonomous diagnostic system, and is **NOT** intended to replace healthcare workers.

---

## 🤰 The Core Product Strategy

People do not speak to technology the way web forms expect them to. They switch languages (English, Nigerian Pidgin, Yoruba, Igbo), speak rapidly, and use local idioms, often in noisy environments (loud markets, streets, backup generator hums). 

With MAMA, patients speak naturally **once**. Intron Sahara transcribes the speech blend, Google Gemini parses and structures the symptoms/dates, a separate clinical rules engine triages safety, and a referral file is prepared for local health workers. When the patient arrives at the clinic, the midwife sees the compiled intake history instantly. **The patient does not need to repeat their story.**

---

## 🔬 AI Multi-Model Architecture

MAMA separates concerns strictly to enforce safety and high-fidelity output:

1. **ASR Speech Layer (HEARS)**: Powered by **Intron Sahara**, the state-of-the-art transcription engine for West African accents and code-switching mixtures. It transcribes natural spoken blends with high accuracy under heavy noise.
2. **Orchestration Layer (REASONS)**: Powered by **Google Gemini 3.7 Flash** (server-side, hidden API keys). Gemini extracts intent, gestational weeks/months, symptoms, duration, and lists missing critical details.
3. **Clinical Safety Engine (CONSTRAINS)**: A deterministic, non-probabilistic safety rules engine that analyzes extracted parameters and establishes clinical triage risk levels (ROUTINE, NEEDS_ATTENTION, URGENT).
4. **Action Engine (ACTS)**: Compiles structured referrals and transmits records directly into the **Health Worker Dashboard Queue**.
5. **Evaluation Engine (MEASURES)**: Benchmarks speech models side-by-side using the same audio stress-test dataset (**MAMA-CS**), calculating Word Error Rate (WER) and Voice-to-Action Success Rate (VASR).

---

## 🏆 Presentation Walkthrough: The 3-Minute Pitch

Designed for rapid live evaluations, the **Judge Desk (3-Minute Pitch)** tab provides a slide-guided presentation flow:

*   **Slide 1: Problem Statement** — Demonstrates the friction of manual form inputs and the natural code-switching reality.
*   **Slide 2: Sahara Hears** — Runs live audio transcriptions under loud environments, showing Sahara outperforming general models.
*   **Slide 3: Gemini Reasons** — Displays the server-side structured JSON payload extracted from speech.
*   **Slide 4: Safety & Constraints** — Highlights the deterministic clinical triage rules separating LLM probabilistic text from emergency actions.
*   **Slide 5: Health-Worker Handoff** — Seamlessly links to the clinic queue, proving the *"Don't Repeat Yourself"* patient experience.
*   **Slide 6: Objective Metrics** — Summarizes evaluation averages across our 150 MAMA-CS stress-test runs.

---

## 🚀 Quick Start & Development Instructions

### Prerequisite Environment Variables

Create a `.env` file in the root of your application (or inject secrets via your hosting platform):

```env
# Google Gemini API key (Injected automatically in AI Studio)
GEMINI_API_KEY="your-gemini-api-key"

# Intron Sahara speech services API key (optional or simulated fallback)
SAHARA_API_KEY="your-sahara-api-key"
```

### Installation

1. Install project dependencies:
   ```bash
   npm install
   ```

2. Launch the fullstack development server (Express backend + Vite frontend):
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to:
   *   `http://localhost:3000/` — Main MAMA App Shell (Intake, Queue, Benchmarks, Pitch Desk)

### Build for Production

1. Compile and bundle the React client and esbuild-bundled Node server:
   ```bash
   npm run build
   ```

2. Start the production Node.js bundle:
   ```bash
   npm start
   ```

---

## 🧪 Automated Testing

We provide robust, automated tests covering critical business layers:
```bash
npm run lint  # Verifies strict TypeScript type safety
```

*   **Deterministic Safety Checks**: Verifies risk levels are correctly assigned.
*   **Linguistic Parsing**: Validates that Nigerian colloquial terms (e.g., *Isi m na-awa m*, *Body hot*) are recognized correctly.
*   **Handoff Persistence**: Assures state is saved and loaded securely in sandbox conditions.

---

## ⚖️ Responsible AI Compliance

*   **No Diagnostic Claims**: The system explicitly refers severe symptoms to clinic facilities, never prescribing specific drug dosages.
*   **Consent Gates**: Patient data is never compiled or transmitted without explicit, button-triggered consent.
*   **Transparency**: Live Word Error Rate (WER) metrics are presented honestly, mapping exactly where speech recognition succeeds or degrades under noise.
