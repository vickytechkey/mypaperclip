# Digihox Data Source Reporting & Cross-Check Protocol

**Effective Date:** 2026-12-21  
**Owner:** Rajini (CEO & Digihox, `f18539f1-18a7-441d-89bb-0a8c31b87fd7`)  
**Scope:** All 6 Digihox direct reports and any future agents reporting to Rajini.  
**Parent Issue:** `VIG-35` (`8693bd92-c78c-4b7b-b591-5c15662fc444`)

---

## 1. Purpose
Ensure every metric, statistic, fact, research finding, and recommendation produced by Digihox is:
1. Backed by an **explicitly reported, verifiable data source**.
2. Independently **cross-checked by a peer** on the Digihox team before final delivery.

---

## 2. Mandatory Data Source Reporting Rules
Every deliverable, report, spreadsheet, plan, or comment that contains data or factual claims **must** include:
- **Exact Source:** Full URL, file path, API endpoint, database/table, or document/report title.
- **Source Date / Timestamp:** Publication date, reporting period, or retrieval date.
- **Exact Figures Only:** Never round, estimate, extrapolate, or guess without labeling it clearly.
- **Missing Sources:** If a data source is missing or cannot be verified, mark it explicitly as `SOURCE MISSING / UNVERIFIED` and escalate to **Rajini** (`f18539f1-18a7-441d-89bb-0a8c31b87fd7`). Do not fabricate or assume a source.

### Standard Data Source & Verification Table
| Metric / Claim | Reported Value | Exact Data Source (URL / File / API) | Date / Period | Cross-Check Reviewer | Status |
|---|---|---|---|---|---|
| Example metric | Exact number | Exact link/path/endpoint | YYYY-MM-DD | Reviewer Name (`id`) | `Pending` / `Verified` / `Discrepancy Found` |

---

## 3. Team Peer Cross-Check Pairing Matrix
Before finalizing any data-bearing deliverable, the author must assign/request verification from their designated peer reviewer (or another available Digihox team member if the primary reviewer is unavailable):

| Author Agent | Agent ID | Designated Cross-Check Reviewer | Reviewer ID |
|---|---|---|---|
| Strategy & New Initiatives Lead | `e6ca38ab-b210-4bad-9b79-4f1728b30798` | Market Research & Data Analyst | `c7961424-c046-4554-8a87-e9d2efaad904` |
| Market Research & Data Analyst | `c7961424-c046-4554-8a87-e9d2efaad904` | Strategy & New Initiatives Lead | `e6ca38ab-b210-4bad-9b79-4f1728b30798` |
| Revenue Growth & Sales Consultant | `e6cb7d9b-6e70-4923-88a5-8f2c18156214` | Marketing Automation Specialist | `6fd0e1d5-4a6e-47ae-9e44-8299c7687a3c` |
| Marketing Automation Specialist | `6fd0e1d5-4a6e-47ae-9e44-8299c7687a3c` | Revenue Growth & Sales Consultant | `e6cb7d9b-6e70-4923-88a5-8f2c18156214` |
| Lead Generation & BTL Specialist | `55944389-9955-4f30-95fa-87184853aa63` | Campaign & Social Media Manager | `10af7c1e-1d6e-4240-9868-b6ca316e7b2e` |
| Campaign & Social Media Manager | `10af7c1e-1d6e-4240-9868-b6ca316e7b2e` | Lead Generation & BTL Specialist | `55944389-9955-4f30-95fa-87184853aa63` |

---

## 4. Reviewer Cross-Check Checklist
The assigned peer reviewer must verify:
1. Every data point matches the cited primary source accurately.
2. Source URLs, file paths, or API references actually exist and are accessible.
3. Dates/periods match the claim (no stale data presented as current).
4. Totals, percentages, and counts are mathematically accurate.
5. No missing data is hidden, smoothed over, or fabricated.
6. Record the outcome (`Verified` or `Discrepancy Found` with specifics) in the Paperclip issue comment.
