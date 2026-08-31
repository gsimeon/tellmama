# Responsible AI & Ethical Guidelines

MAMA is engineered around transparency, clinical safety, user autonomy, and privacy. This document details our design choices and strict operational boundaries.

---

## 1. Safety Boundaries (Non-Clinical System)

MAMA is **NOT** an autonomous clinic or diagnostic doctor. She serves as a friendly digital receptionist and triage intake clerk. To maintain safety:

*   **No Diagnosis**: MAMA does not claim clinical certainty. She lists symptoms identified, but never attributes them to a definitive medical diagnosis.
*   **No Medication / Dosage Prescriptions**: MAMA never recommends specific drug treatments or specifies dosage amounts. All medical therapy decisions are left strictly to human clinicians.
*   **Prompt Warning Disclaimers**: If symptoms appear severe (e.g., active bleeding or labor contractions), MAMA urges patients to proceed immediately to the nearest health facility, warning that she is a supportive prototype, not an emergency dispatcher.

---

## 2. Detached Safety Rules Engine

We actively reject the practice of letting probabilistic Large Language Models (LLMs) make clinical routing decisions. Probabilistic systems can suffer from hallucinations, resulting in high-risk triage assignments.

Instead, MAMA separates concerns:
1.  **Linguistic Extraction**: Google Gemini handles semantic parsing, converting unstructured conversation into structured facts.
2.  **Deterministic Triage**: A separate, written code rules engine analyzes the extracted facts against explicit clinical logic (e.g., if active bleeding is present during the third trimester, assign URGENT). No LLM has direct authority to change these rules, ensuring complete stability.

---

## 3. Explicit User Consent Gateways

MAMA enforces strict patient autonomy:
*   **Zero Silent Shares**: Patient records are never compiled, formatted into clinical summaries, or transmitted to the Health Worker Queue without explicit authorization.
*   **Manual Consent Checks**: A highly visible, button-triggered gateway asks: *"Would you permit me to prepare this case file for the healthcare team?"* Only upon clicking "Yes, Prepare Referral" are the structured records dispatched.
*   **Erasure Rights**: If a patient clicks "No, Skip", the state remains strictly client-local and is discarded upon resetting the session.

---

## 4. Privacy & Data Minimization

*   **PII Reduction**: MAMA does not request names, home addresses, or private financial records during intake. Triage is centered entirely on symptoms and gestational timelines.
*   **No API Key Exposure**: All credentials and model keys are kept securely server-side. No API keys are bundled into frontend bundles, preventing malicious sniffing or security exploits.
*   **Secure Audit Trail**: An internal logs registry tracks audit events (e.g., TRANSCRIPTION completed, SAFETY_CHECK triggered, CONSENT_GRANTED logged) to provide accountability, but never logs raw sensitive medical summaries.
