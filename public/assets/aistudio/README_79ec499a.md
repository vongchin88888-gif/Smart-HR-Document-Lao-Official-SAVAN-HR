# TimeFlow-inspired HRM Development Skill Pack

27 Agent Skills · 179 function checklist entries · 7 development phases.

ຊຸດຄູ່ມືພັດທະນາລະບົບ HRM ແລະ Payroll ສຳລັບ AI Coding Agent. ບໍ່ແມ່ນ Source Code ຂອງ TimeFlow ຫຼື Web App ທີ່ພັດທະນາແລ້ວ.

## Google Antigravity
1. Extract ZIP. Copy `.agents/skills/`, `docs/` and prompt files into the root of your existing or new project, preserving existing project documentation (merge rather than overwrite).
2. Open project in Antigravity. Paste GOOGLE_ANTIGRAVITY_PROMPT.md content in Agent chat.
3. Follow ROADMAP.md and explicitly request one phase or module; inspect tests and diffs.

## Google AI Studio
1. Open Build mode at https://aistudio.google.com/apps.
2. Paste GOOGLE_AI_STUDIO_PROMPT.md. Provide AI_STUDIO_SKILLS_GUIDE.md as project context (paste relevant sections if context upload is unavailable); for existing app, import compatible source repo from GitHub and keep guide in repo.
3. Build incrementally and verify real persistence, access control and preview; export/sync source when needed.

## Files
- MASTER_PROMPT.md — shared kickoff prompt
- GOOGLE_ANTIGRAVITY_PROMPT.md / GOOGLE_AI_STUDIO_PROMPT.md — platform-specific kickoff
- AI_STUDIO_SKILLS_GUIDE.md — consolidated skills and contract
- .agents/skills/*/SKILL.md — individual agent skills
- docs/DEVELOPMENT_CONTRACT.md — cross-cutting rules and architecture
- docs/ROADMAP.md — phase order
- docs/FUNCTION_MATRIX.csv — per-function checklist
- docs/IMPLEMENTATION_STATUS.md — status tracking

## References
- User-supplied TimeFlow-fdown.net.mp4, inspected representative frames; 9.85 seconds.
- Google Antigravity Agent Skills: https://antigravity.google/docs/skills/
- Google AI Studio Build: https://ai.google.dev/gemini-api/docs/aistudio-build-mode

Skill instructions are in English for direct agent use; product UX must support Lao and English. Actual vendor feature completeness and legal policies cannot be verified from the promotional video.
