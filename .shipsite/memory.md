# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-26 · Maker chose build: Clear the platform build check gates and return a build result without hanging: (1) sandbox_gate: keep components/AccountArea.tsx mounted in the shared header ( — why: Both blockers are local build/copy defects with explicit repair instructions, not wrong product, pricing or design decisions. The sandbox_gate failure comes from removing or bypassing the AccountArea/checkout pending-state contract instead (from run_9f84e41b-e6e)

## Open issues
_(none yet)_

## Lessons
- 2026-12-26 · The platform h1_missing_keyword check matches the full PRD keyword string "mic test, microphone test" literally in the home h1, and sandbox_gate requires <AccountArea /> plus any checkout link's data-shipsite-checkout/da — why: Both "Mic Test" (copy freeze) and "Mic Test: Free Online Microphone Test" (built) failed h1_missing_keyword; use an h1 like "Mic Test, Microphone Test – Free Online Check" and never delete AccountArea or checkout attributes to pass gates. (from run_9f84e41b-e6e)
- 2026-12-25 · On Mic Test's tool surface, keep one visible label node on Play/Pause whose textContent and aria-label both change, give secondary buttons a 2px #466164 border, and style both .btn-* and .mic-* / ss-* selectors. — why: The render QA probe read 'Play recording' from hidden span text or unchanged aria-label during playback, flagged a 1.2:1 secondary-button edge, and only inspects control classes drawn in the sheet. (from run_29d213f4-7e5-design)
