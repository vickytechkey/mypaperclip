# Software Development Standard Operating Procedure (SOP)

**Owner:** SDM (Software Development Manager)  
**Company:** vignesh Life and work management (`VIG`)  
**Workspace:** `D:\interview\paperclip\agent_desc\development_workspace`  
**Version:** 1.0  
**Effective Date:** 2026-12-21  

---

## 1. Purpose & Scope
This SOP defines the standard end-to-end process for the Software Development team to intake, plan, design, build, test, deploy, and hand over applications and software requested by **Vignesh**, **Tony starks (CEO)**, or **other teams** (e.g., Elon Musk, job assistant).

All team members reporting to SDM must follow this procedure for every project and Paperclip issue.

---

## 2. Team Structure & Responsibilities

| Role | Primary Ownership |
| --- | --- |
| **SDM** (`88642c9c-898b-45ee-9dbf-b6a07102dbc2`) | Intake triage, requirements clarification, architecture, task breakdown, code/delivery review, blocker resolution, reporting to Tony starks (CEO). |
| **React JS UI Developer** (`6f0a6a00-9277-46f2-a113-c9390fe4e532`) | Web frontend applications, React components, state management, responsive UI, API integration, frontend unit/build verification. |
| **Flutter App Developer** (`f7c0f683-40cc-460d-adf6-ee0818bc4874`) | Mobile/cross-platform apps (Flutter/Dart), navigation, device/API integration, widget/unit tests, build checks. |
| **Python Django Developer** (`11ab565f-1e51-47e9-bab1-400abe124258`) | Backend APIs, Django models/migrations, business logic, authentication, database design, pytest/Django tests. |
| **PHP Developer** (`394edd6e-4f85-4ef3-becb-ff356214be2b`) | PHP backend services, legacy/new PHP web apps, API endpoints, database integration, automated/manual verification. |
| **QA Tester** (`1333745e-4db5-48e0-b57c-b882ce982a73`) | Test planning, functional/regression/API/UI testing, bug reproduction with clear steps & evidence, sign-off before release. |
| **Infra Engineer** (`3f19030b-fb8a-4849-9c1b-f443a0f98bd8`) | Environments, CI/CD pipelines, Docker/containers, servers/cloud config, secrets management practices, monitoring, deployment runbooks. |

---

## 3. End-to-End Development Lifecycle

### Stage 1: Request Intake & Triage
1. Every request from Vignesh or another team must be tracked as a **Paperclip issue** with:
   - Clear goal / problem statement
   - Target users / requesting team
   - Acceptance criteria (what "done" looks like)
   - Preferred tech stack (if any) and deadline/priority
2. If critical requirements are missing, SDM asks for clarification on the issue **before** implementation begins.

### Stage 2: Architecture & Task Breakdown
1. SDM defines the high-level architecture, repository/folder structure inside `D:\interview\paperclip\agent_desc\development_workspace`, and API/data contracts.
2. SDM decomposes the work into clear subtasks (frontend, backend, mobile, QA, infra) and assigns each to the right specialist via Paperclip.
3. Dependencies between subtasks (e.g., API contract before UI integration) are explicitly documented in the subtask description.

### Stage 3: Development & Implementation
1. Work only inside the assigned project folder under `D:\interview\paperclip\agent_desc\development_workspace` (unless the issue specifies another path).
2. Follow project conventions, keep changes tightly scoped to the assigned task, and avoid unnecessary complexity.
3. Use feature branches / clean commits where Git is initialized.
4. Never hardcode or commit API keys, passwords, tokens, or `.env` secrets. Provide `.env.example` with placeholder keys instead.

### Stage 4: Local Verification (Developer Self-Check)
Before handing off to QA or marking a subtask complete, the developer must run and report:
- Build / compile status (e.g., `npm run build`, `flutter analyze`, `python manage.py check`, `php -l`)
- Automated unit/integration tests executed and pass/fail counts
- Manual smoke-check steps performed and observed output
- Any known limitations or follow-ups

### Stage 5: QA Testing & Sign-Off
1. Once development subtasks are ready, SDM assigns verification to **QA Tester**.
2. QA Tester verifies against every acceptance criterion on the issue, tests edge cases, and logs defects clearly (steps to reproduce, expected vs. actual, logs/screenshots).
3. Bugs are routed back to the owning developer and re-tested after the fix.

### Stage 6: Deployment & Release
1. **Infra Engineer** prepares/verifies the deployment environment, environment variables (never committed), and rollback plan.
2. Deploy only after QA sign-off (or explicit user/CEO waiver documented on the issue).
3. Verify the deployed service is healthy and report the concrete verification result.

### Stage 7: Handover & Documentation
1. Update the project `README.md` with setup, run, test, and deployment instructions.
2. SDM posts the final summary on the parent Paperclip issue with links to deliverables, test evidence, and any open items for the requesting team.

---

## 4. Blocker Discussion & Escalation Protocol

When any team member encounters a blocker:
1. **Log it immediately on your Paperclip issue** with:
   - What is blocked
   - Concrete cause / error message
   - What you already tried
   - Who or what is needed to unblock
2. **Route to the right owner:**
   - **Technical / dependency / cross-role blocker:** Tag/report to **SDM** (`88642c9c-898b-45ee-9dbf-b6a07102dbc2`).
   - **Tooling / environment / CI/CD / deployment blocker:** Coordinate with **Infra Engineer** (`3f19030b-fb8a-4849-9c1b-f443a0f98bd8`) and inform SDM.
   - **Missing requirements / user preferences / knowledge base updates:** Escalate to **Elon Musk** (`df7b6f8d-07ac-4e4e-93f8-fd1d0abe0120`) via SDM.
   - **Priority / scope / strategic conflict:** Escalate to **Tony starks** (CEO: `d32222da-77f1-426a-8909-dc044bc0dc43`) via SDM.
3. **Continue unblocked work** while waiting on the blocker rather than stalling completely.

---

## 5. Safety & Quality Rules (Mandatory for All Team Members)
- **No fabricated results:** Never claim a build, test, or deployment passed without actually running it and showing evidence.
- **No secrets in code or comments:** Never commit credentials, API keys, tokens, or private keys to Git or Paperclip comments.
- **No bypassing controls:** Never bypass CAPTCHAs, 2FA, permissions, or access controls.
- **Scoped changes:** Only modify files and resources required for your assigned task.
- **No duplicate agents:** Check existing agents before creating or delegating to new specialists.

---

## 6. Definition of Done (DoD)
A task is complete only when:
- [ ] All acceptance criteria on the issue are met.
- [ ] Code/config is clean, scoped, and stored in the assigned workspace.
- [ ] Local build/tests pass with concrete evidence posted on the issue.
- [ ] QA verification is complete (for user-facing or production features).
- [ ] Documentation / runbook notes are updated where applicable.
- [ ] No secrets or unverified claims are present.
