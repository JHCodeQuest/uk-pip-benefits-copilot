# MVP Specification — UK PIP & Benefits Co-Pilot

## 1. Goal

Help UK disabled people, carers, and support workers translate lived experience into clear, structured PIP application drafts and surface related UK entitlements—without storing sensitive health data.

## 2. Target Users

- First-time PIP applicants overwhelmed by the PIP2 form
- Claimants preparing for a Mandatory Reconsideration or appeal
- Family members, carers, and local mutual-aid volunteers helping someone apply

## 3. Core User Flows

1. **Quick Eligibility Triage:** Age (16 to State Pension age), UK residency, 3-month history + 9-month expectation check. If State Pension age, route to Attendance Allowance guidance.
2. **Activity-by-Activity Wizard:** Step through the 10 Daily Living and 2 Mobility activities using plain-English prompts:
   - *Can you do this safely?*
   - *Does it take more than twice as long as someone without a condition?*
   - *Can you repeat it as often as needed across the day?*
   - *What happens on bad days vs. good days (more than 50% of days rule)?*
3. **Descriptor Mapping & Review:** Show the exact DWP descriptor matched, indicative points, and why.
4. **Draft Export:** Export a clean Markdown / printable PDF summary grouped by PIP2 form section, plus a personalised evidence checklist.
5. **Related Benefits Signposting:** Surface relevant UK entitlements (Carer's Allowance, Blue Badge, Access to Work, Council Tax support) with official GOV.UK links.

## 4. Data Model (Client-Side JSON)

- `AssessmentSession`: `{ id, createdAt, mode: 'new' | 'renewal' | 'reconsideration', activities: ActivityResponse[] }`
- `ActivityResponse`: `{ activityId, frequencyOverHalfDays, safetyNotes, reliabilityNotes, aidsUsed, helpNeeded, matchedDescriptorId, draftText }`
- `DescriptorRule`: Official DWP activity definitions, point values, and reliability prompt templates (versioned JSON).

## 5. Privacy & Safety Guardrails

- **No server-side PII/health storage** in MVP—all session state stays in browser `localStorage` (with a one-click "Wipe all data" button) and optional encrypted JSON export/import.
- **No hallucinated medical claims:** The drafting prompt must strictly reformat and clarify the user's own stated facts, never invent symptoms.
- **Clear legal disclaimer** and direct links to Citizens Advice, Scope, and Turn2us on every screen.

## 6. Out of Scope for v1

- Direct submission to DWP
- User accounts / cloud sync
- Formal legal representation or tribunal filing
