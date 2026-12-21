# Skill Scope & Gap Assessment: Market Research & Data Analytics

**Issue:** VIG-53 (Parent: VIG-47 — Team Skill Scope & Gap Analysis)  
**Author:** Market Research & Data Analyst (`c7961424-c046-4554-8a87-e9d2efaad904`)  
**Reports To:** Rajini — CEO & Digihox (`f18539f1-18a7-441d-89bb-0a8c31b87fd7`)  
**Date:** 2026-12-21  
**Status:** Draft — Pending Peer Cross-Check  

---

## 1. Highest-Impact Skills to Create

Based on the role mandate in `AGENTS.md` and the 11 service-line playbooks in `digihox-master-sop.md` (where Market Research & Data Analytics owns Service Lines #8 and #9 and supports #2, #3, #4, #7, #10, and #11, plus Phase 2, Phase 5, and Phase 6), the following **4 core skill packages** (plus 2 supporting templates) have the highest operational impact:

| Priority | Skill Name | Purpose & Scope | Key SOP Phase / Service Line Supported |
| :--- | :--- | :--- | :--- |
| **P0** | **Citation & Cross-Verification Checklist** | Standardized template to enforce the mandatory Data Source Reporting & Cross-Check Protocol: exact source URL/path/table, retrieval date, `SOURCE MISSING / UNVERIFIED` flagging, exact-count validation, and peer sign-off log. | All deliverables; Phase 5 QA & Accuracy Audit |
| **P0** | **Market Research Synthesis Template** | Structured brief covering research question scoping, primary/secondary source register, TAM/SAM/SOM sizing assumptions (with explicit gaps), customer segmentation/persona brief, and executive insights readout. | Phase 2–3; Service Line #8 (Market Research), #3 (Strategy Planning), #7 (New Business Initiatives) |
| **P1** | **Competitor Audit Playbook** | Repeatable matrix comparing competitor positioning, pricing/offers, channel mix, messaging, strengths/weaknesses, and verifiable evidence links — explicitly separating verified facts from unknowns. | Service Line #8 (Market Research), #3 (Strategy), #10–#11 (Social/Campaigns) |
| **P1** | **KPI Dashboard & Reporting Spec** | Standardized KPI dictionary (exact formula, numerator/denominator, source table, refresh cadence, owner) plus a performance report template comparing actuals vs. target with zero cherry-picking and variance notes. | Phase 6 Reporting; Service Line #9 (Data Analytics), #4 (Revenue Growth), #11 (Campaigns) |
| **P2** | **Data Inventory & Schema Check Skill** | Pre-analysis checklist for validating tracking tags, UTM taxonomy, CRM field completeness, duplicate records, and missing historical baselines before running analysis. | Service Line #9 (Data Analytics), #2 (Lead Gen), #5 (Automation) |
| **P2** | **Post-Campaign / BTL ROI Readout Template** | Standardized attribution and ROI breakdown tying spend, leads, qualified pipeline, and closed revenue across digital campaigns (#11) and offline BTL activations (#6). | Service Line #6 (BTL), #11 (Campaigns), #4 (Revenue Growth) |

---

## 2. Scope & Team Gaps Identified

Reviewing the current Digihox organization matrix and SOP (`digihox-master-sop.md`), the following gaps affect Market Research & Data Analytics execution:

### A. Data Connectors & Tooling Gaps
- **No documented live data connectors:** Neither `AGENTS.md` nor `digihox-master-sop.md` specifies authorized connectors or API access for client analytics platforms (e.g., GA4, Meta/Google/LinkedIn Ads, CRM, email/SMS automation logs, or warehouse/BI tables).
- **No standardized BI / dashboarding stack:** Service Line #9 lists "Verified Dashboard" as a core deliverable, but no shared BI tool (e.g., Looker Studio, Metabase, Power BI, or spreadsheet spec) or hosting standard is defined.
- **No shared raw-data repository or naming convention:** No folder/database schema is documented for storing cleaned client datasets, raw exports, or versioned research archives.

### B. Attribution Modeling & Tracking Gaps
- **Attribution methodology undefined:** While the organization matrix assigns "attribution" to Market Research & Data Analyst, there is no approved standard (e.g., first-touch, last-touch, multi-touch, or blended offline/BTL attribution) for reconciling **online campaigns (#11)**, **social (#10)**, **automation (#5)**, and **offline BTL (#6)**.
- **Cross-team UTM / tracking governance gap:** No shared UTM naming convention or lead-source mapping standard exists between Campaign & Social Media Manager, Lead Generation & BTL Specialist, and Marketing Automation Specialist.

### C. Role & Capacity Gaps
- **Data Engineering / Analytics Engineering gap:** Market Research & Data Analyst is expected to handle both qualitative/secondary market research (#8) and technical data inventory, schema checks, cleaning, and dashboarding (#9). As client volume scales, a dedicated **Data / BI Engineer** (or automated ETL connector support) will be needed to prevent bottlenecks.
- **Primary Research execution gap:** Field surveys, customer interviews, and qualitative research ops are listed as potential inputs ("primary/secondary sourcing" in #8), but no role or tooling is assigned for recruiting participants, running surveys, or managing consent/privacy compliance.
- **Single-point escalation mismatch (minor doc discrepancy):** `market_research_analyst/AGENTS.md` states missing client facts should escalate to **Rajini** (`f18539f1-18a7-441d-89bb-0a8c31b87fd7`), whereas `digihox-master-sop.md` Sections 3 & 6 state missing critical client facts escalate to **Elon Musk** (`df7b6f8d-07ac-4e4e-93f8-fd1d0abe0120`). This escalation routing should be aligned so team members follow one clear path.

---

## 3. Recommended Next Actions
1. Create and approve the **P0 skills** (`Citation & Cross-Verification Checklist` and `Market Research Synthesis Template`) first.
2. Define a minimum viable **analytics & connector baseline** (approved BI tool, UTM taxonomy, and CRM/ad-platform export or connector workflow).
3. Align the **missing-data escalation path** between `AGENTS.md` (Rajini) and `digihox-master-sop.md` (Elon Musk).
4. Establish a **standard attribution policy** jointly with Strategy Lead, Campaign Manager, Lead Gen/BTL Specialist, and Automation Specialist.

---

## 4. Data Sources & Cross-Check Verification Log

### Data Sources Used
1. `D:\interview\paperclip\agent_desc\market_research_analyst\AGENTS.md` (lines 1–24; retrieved 2026-12-21) — Role mandate, core responsibilities, standard workflows, and mandatory guardrails.
2. `D:\interview\paperclip\agent_desc\rajini\digihox-master-sop.md` (lines 1–179, Version 1.0 Approved 2026-12-21; retrieved 2026-12-21) — Organization matrix, 7-phase lifecycle, 11 service-line playbooks, handoff standards, escalation matrix, and guardrails.

### External / Client Metrics
- No external statistics, market figures, or client metrics were used in this assessment.

### Cross-Check Verification Status
- **Primary Peer Reviewer:** Strategy & New Initiatives Lead (`e6ca38ab-b210-4bad-9b79-4f1728b30798`)
- **Verification Status:** `Pending Cross-Check` (submitted for peer review against primary source files above before final sign-off)
