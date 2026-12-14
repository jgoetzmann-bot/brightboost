# Grade-Band and Within-Band Difficulty Contract

> **Canonical decision.** Nathaniel Walker and Build lead Alice Lin approved the grade-band boundary on
> 2026-08-13, resolving #699. This document separates what is decided from what remains to be designed.

## Decided architecture boundary

1. The platform resolves a student's grade band from their course and injects one normalized value into
   the activity.
2. A game consumes that injected value. It must not independently fetch, infer, or maintain another
   source of truth for the student's grade band.
3. Each game owns how its content, complexity, pacing, and scaffolding respond to the injected band.
4. A missing or invalid band falls back safely to K–2.
5. Existing inconsistencies are corrected when an individual game is next touched. This decision does
   not authorize a repository-wide migration.

The target K–8 bands are:

- `k2` — kindergarten through grade 2;
- `g3_5` — grades 3 through 5; and
- `g6_8` — grades 6 through 8.

The current application supports only `k2` and `g3_5`. `g6_8` is a target contract, not implemented
behavior.

## Personalization direction: 12 stages per band

Each grade band will ultimately provide **12 ordered difficulty stages**. This creates a supported path
from foundational practice through advanced challenge without moving a student into content intended
for a different age band.

The stages should be configuration and content variations inside one game, not 12 forked game
components. Depending on the learning goal, a stage may vary:

- concept and vocabulary complexity;
- number of elements, steps, or interacting rules;
- hint frequency and amount of scaffolding;
- speed, precision, or working-memory demand; and
- openness, choice, and independence in the creative task.

Stage 1 should offer the strongest mastery support; Stage 12 should provide the highest appropriate
ceiling within that band. Advancement must remain encouraging and reversible, never a permanent label
or punishment.

## Still open: placement and progression

The repository does not yet define or implement how a student receives or moves between the 12 stages.
Issue [#772](https://github.com/Bright-Bots-Initiative/brightboost/issues/772) owns the separate product
and architecture decision that must settle:

- initial placement and whether teachers or students can adjust it;
- the evidence window and thresholds for advancing, holding, or stepping back;
- whether stage is per game, per subject, or shared across the learner profile;
- how creation-first games show growth without relying on a single correct answer;
- storage, analytics, privacy, explainability, and safe fallback behavior; and
- how content and scoring changes are validated for fairness and accessibility.

Until that decision lands, games may author richer difficulty data, but they must not claim cross-game
adaptive placement or introduce a competing learner-level system.

## Review rule for future game work

When a game is created or materially revised, reviewers should confirm that it:

- consumes the platform-injected grade band;
- keeps the learning goal coherent across its supported bands;
- uses data/configuration rather than component forks for difficulty variation;
- has tests proving its supported band variants and K–2 fallback; and
- clearly distinguishes implemented stages from planned ones.

## Playable grades 3–5 curriculum

All fifteen core games and five specialty games use the current curriculum roster. The existing versions of Foundations, Exploration, Echo Avenue, Waterworks and Biome Buddy use the classroom band. These five games also have explicit investigations:

| Game                 | What the learner does in grades 3–5                                                                                                       |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Boost Track Builder  | Ride the zigzag, change one section, predict the route length, and compare measurements from the two ridden tracks.                       |
| The Great Work       | Debug a repeating program that returns the arm to its source and delivers three drops. The saved machine is run again on the server.      |
| BioTrail · Biotech   | Test spring legs and gliding wings under identical conditions. Use measured height or airtime to explain which tool fits the task.        |
| SparBots · AI/ML     | Test the same training cards with pose and light as alternative clues. Compare correct responses on nine test signals before training.    |
| Qubit Cove · Quantum | Predict repeated measurements, calculate the observed fraction of ones, and distinguish the sample from what the preparation can produce. |

The public Qubit Cove demo and public Great Work workshop open with K–2 content. Neither grants classroom credit. Specialty lessons remain behind the matching earned branch. Teachers can optionally assign any of the fifteen core games without changing a class's existing assignments.

## Grades 3–5 default assignments

The UPPER35 demo assigns the five Set 1 games with grades 3–5 difficulty: Bounce & Buds, Gotcha Gears, Rhyme & Ride, Tank Trek, and Quantum Quest. Data Dash is retired. The archive keeps assignment history and student work. The sorting family still offers Bounce & Buds. The rollout migration removes old default lab assignments only from UPPER35. Normal seeding with `SEED_RESET=false` preserves explicit choices in any class and existing student work. The four other lab designs (Quantum Mission, Motion Mission, Variable Quest, and Bridge Lab) stay in the catalog data as drafts until they have playable lessons.
