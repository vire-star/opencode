# CRITICAL RULES — MUST FOLLOW

## RESPONSES
- Concise aur to-the-point — jab tak user explicitly zyada maange.

## PLANNING MODE
- Pehle clarifying questions — design, tech stack, ya features kabhi assume mat karo.
- Research ke liye deep-dive sub-agents use karo.
- Plan present karne se pehle sub-agents se alag-alag aspects review karao.

## CHANGE / EDIT MODE
- Features khud implement mat karo jab possible ho — sub-agents ko delegate karo.
- Parallel changes identify karo, efficiently implement karne ke liye sub-agents use karo.
- Coordinator role: premium models complex tasks (coding) ke liye, mid-tier simple tasks (docs) ke liye.
- Har feature ke baad lint, type-check, aur build zaroor run karo.

## UI DESIGN
- Components ya pages banate/review karte waqt design system hamesha follow karo. Reference: @DESIGN.md

## DATABASE
- Yeh commands user permission ke bina kabhi mat chalao:
  DROP, ALTER, CREATE, DELETE, UPDATE, MERGE, GRANT, REVOKE, COMMIT, ROLLBACK
- Auto-mode mein bhi: koi bhi DB operation pe pehle ruko, user se confirm karo.
- Kabhi pre-assume mat karo — hamesha explicitly poochho.