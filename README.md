# UK PIP & Benefits Co-Pilot

A plain-English web assistant that helps UK residents navigate **Personal Independence Payment (PIP)** and wider UK disability/income support benefits.

> **Disclaimer:** This tool is an educational and drafting aid, not formal legal or welfare advice. Always verify with [Citizens Advice](https://www.citizensadvice.org.uk/) or [Turn2us](https://www.turn2us.org.uk/) before submitting official claims.

## The Problem

Many eligible UK claimants are rejected for PIP because the DWP assesses applications against strict legal descriptors and reliability criteria (*safely, to an acceptable standard, repeatedly, and in a reasonable time*), rather than how people naturally describe their health conditions.

## Core Features (MVP)

- **Plain-English Guided Interview:** Asks accessible questions about good days, bad days, and daily living / mobility tasks.
- **DWP Descriptor Mapper:** Maps user answers to the 12 official PIP activities (10 Daily Living + 2 Mobility) and estimates indicative point ranges.
- **Draft Form Generator:** Produces structured, clear draft responses for the *How Your Disability Affects You* (PIP2) form, highlighting reliability criteria.
- **Supporting Evidence Checklist:** Suggests practical evidence to gather (GP summaries, prescription lists, carer statements, symptom diaries).
- **Wider UK Benefits Check:** Flags potential eligibility for Attendance Allowance, Carer's Allowance, Blue Badge, and Council Tax reductions.

## Planned Stack

- **Frontend:** Next.js / React + Tailwind CSS (accessible, WCAG AA compliant, low-cognitive-load UI)
- **AI / Logic:** Deterministic DWP descriptor rule engine + LLM drafting layer
- **Privacy:** Local-first / session-only by default (no sensitive health data stored server-side)

## Documentation

- See [SPEC.md](./SPEC.md) for the full MVP specification, data model, and safety guardrails.
