> **Canonical for:** grade-band module catalog and class assignments. Last verified against code: 2026-12-08.

# Upper-Elementary MVP — Grade 3-5 Expansion

## Architecture Summary

The upper-elementary expansion adds a **grade band** dimension to the existing module system without breaking K-2 flows. It introduces three new database models and a set of backend routes that together enable:

1. Teachers to set a class's grade band (`k2` or `g3_5`)
2. A module catalog organized by family + band variants
3. Teacher assignment of band-appropriate modules to classes
4. Student visibility filtered by class enrollment + band

### Key Concepts

- **Module Family** — stable concept identity (e.g. "Sequencing & Debugging", "Forces & Motion")
- **Module Variant** — family + band + version = specific content config (e.g. the g3_5 version of sequencing)
- **Class Module Assignment** — teacher-assigned variant for a specific class, with ordering and lock/unlock

## Data Model

### Schema Changes

```
Course
  + gradeBand: String @default("k2")  // "k2" or "g3_5"
  + moduleAssignments: ClassModuleAssignment[]

ModuleFamily (NEW)
  - id, key (unique), title, iconEmoji
  - variants: ModuleVariant[]

ModuleVariant (NEW)
  - id, familyId, band, version, title, subtitle, status
  - moduleSlug: optional link to existing Module for backward compat
  - contentConfig: JSON (reading, questions, game, supports, UI metadata)
  - @@unique([familyId, band, version])

ClassModuleAssignment (NEW)
  - id, courseId, moduleVariantId, orderIndex, isLocked, dueAt
  - @@unique([courseId, moduleVariantId])
```

### Module Families Seeded

| Family key      | Catalog family           | Playable foundation game (both bands) | Upper-elementary lab                        |
| --------------- | ------------------------ | ------------------------------------- | ------------------------------------------- |
| sorting         | Sorting & Classification | Bounce & Buds                         | Data Dash: Sort & Discover (playable)       |
| plant_variables | Plants & Fair Tests      | Gotcha Gears                          | Variable Quest: Fair Test Lab (planned)     |
| motion          | Forces & Motion          | Rhyme & Ride                          | Motion Mission: Force Lab (planned)         |
| bridge          | Engineering & Design     | Tank Trek                             | Design Under Pressure: Bridge Lab (planned) |
| quantum_quest   | Quantum Foundations      | Quantum Quest                         | Quantum Mission: Pattern Lab (planned)      |

### G3-5 Content Config Shape

Each lab specification stores a `contentConfig` JSON with:

- `theme` — UI tone (lab, blueprint, dashboard, mission)
- `reading` — word count target, topic, vocabulary list
- `questions` — count, question types
- `game` — rounds, phases, mechanics list
- `supports` — hint ladder, glossary, read-aloud, recap flags
- `ui` — progress display type (ring/bar)

## API Routes

| Method | Path                                                    | Auth    | Description                                  |
| ------ | ------------------------------------------------------- | ------- | -------------------------------------------- |
| GET    | `/api/module-catalog/families`                          | any     | List all module families with their variants |
| GET    | `/api/module-catalog/variants?band=g3_5`                | any     | List variants filtered by band               |
| PUT    | `/api/teacher/courses/:id/band`                         | teacher | Update class grade band                      |
| GET    | `/api/teacher/courses/:id/module-assignments`           | teacher | List assignments for a class                 |
| POST   | `/api/teacher/courses/:id/module-assignments`           | teacher | Assign a variant to a class                  |
| PUT    | `/api/teacher/courses/:id/module-assignments/:aid`      | teacher | Update assignment (order, lock, due)         |
| DELETE | `/api/teacher/courses/:id/module-assignments/:aid`      | teacher | Remove assignment                            |
| POST   | `/api/teacher/courses/:id/module-assignments/:aid/move` | teacher | Move an item up or down atomically           |
| GET    | `/api/student/assigned-modules`                         | student | Get modules from all enrolled classes        |

## Assignment / Access Rules

1. A class has exactly one `gradeBand` (default: `k2`)
2. Only active variants linked to a published module and matching the class band can be assigned
3. Students see modules from all enrolled classes, grouped by class
4. Locked assignments (`isLocked: true`) are hidden from students
5. K-2 students continue to see the existing flat module list unchanged
6. The assigned panel links only to modules available to that learner in the regular catalog.
7. A teacher can delete a class with unused benchmark assignments. A class with any benchmark attempt or student creation, including a private draft, is kept with its records; the teacher sees why.

## Key Files Changed

### Schema

- `prisma/schema.prisma` — added `gradeBand` to Course, added ModuleFamily, ModuleVariant, ClassModuleAssignment

### Backend

- `backend/src/routes/moduleCatalog.ts` — new route file (catalog + assignment CRUD)
- `backend/src/routes/courses.ts` — accept/return `gradeBand` in create/detail
- `backend/src/server.ts` — mount moduleCatalog router

### Frontend

- `src/services/api.ts` — catalog, grade-band and assignment API calls
- `src/components/teacher/ClassModulePlanner.tsx` — class detail assignment controls
- `src/components/StudentDashboard/ClassModules.tsx` — enrolled learner’s assignments
- `src/locales/{en,es,vi,zh-CN}/common.json` — classroom and grade-band labels

### Seed

- `prisma/seed.cjs` — module families, k2+g3_5 variants, demo g3_5 class with auto-assignments

## How to Seed / Test

```bash
# Generate Prisma client after schema changes
npx prisma generate

# Apply the checked-in migrations to the local development database
npx prisma migrate deploy

# Seed data
npx prisma db seed

# Verify:
# 1. Log in as teacher → go to a class → see grade band dropdown
# 2. Switch class to "Grades 3-5"
# 3. Open Assign class modules: all fifteen core games and the optional Data Dash on a fully seeded database
# 4. API: POST assignment → verify band validation
# 5. Log in as student enrolled in g3_5 class → GET /api/student/assigned-modules
```

## Canonical Set Alignment Notes

- K-2 Set 1 canon is exactly 5 public Foundation games: Bounce & Buds, Gotcha Gears, Rhyme & Ride, Tank Trek, Quantum Quest.
- `Boost's Lost Steps` (`lost-steps` / `k2-stem-sequencing`) is retained only as legacy/archived content and is not part of live canonical gating.
- Set 2 canon is exactly 5 public Exploration games: Maze Maps & Smart Paths, Move, Measure & Improve, Sky Shield Patterns, Fast Lane Signals, Qualify, Tune, Race.
- All fifteen core games have playable grades 3–5 content. The three advanced games use the same grade band after the learner earns the matching specialty.
- The grade-band infrastructure is implemented and seed-ready.
- **First playable G3-5 module is now live:** `Data Dash: Sort & Discover` (`g35-data-dash-sort-discover`) as a concrete Module → Unit → Lesson → Activity experience.
- The four remaining upper-elementary labs are planning-only configs in `ModuleVariant.contentConfig` and are not yet playable React games.
- In class detail, open **Assign class modules** to add, remove or move a playable module. The student dashboard groups **Class assignments** by class in teacher order. A module opens through existing grade, release and specialty gates. All fifteen adaptive core games are selectable by teachers. The UPPER35 demo still assigns only the five foundation games by default; Data Dash is separate enrichment. Config-only labs are not offered.

Fast Lane Signals completes the five grade-adaptive Set 2 games. K–2 uses the original signal choices; grades 3–5 compares two- and three-turn forecasts and picks a lane that stays green throughout.

The teacher dashboard’s weekly class progress card uses the current roster and the later of enrollment time or seven days ago. A saved progress update or dated finish counts as activity. A recorded finish for a game activity counts once per learner and activity, even on replay; quiz completions and checkpoints alone do not count as game finishes. There is no inferred start count or assignment-completion rate.

## Localization Coverage Note

- Set 2 seed narrative/quiz content currently stores `{ en, es }` localized fields in both `prisma/seed.cjs` and `backend/prisma/seed.cjs`.
- Vietnamese (`vi`) and Simplified Chinese (`zh-CN`) users currently receive English fallback for those Set 2 narrative/quiz strings at runtime.
- TODO: complete editorial translation review for Set 2 narrative + quiz content in `vi` and `zh-CN` before claiming full parity.

## Known Follow-Up Items

1. **Remaining G3-5 game implementations** — Four variants are still planning/config-only and need playable React game components (Variable Quest, Motion Mission, Design Under Pressure, Quantum Mission). Data Dash is now playable as the first concrete G3-5 module.
2. **Per-grade tuning** — The `g3_5` band is one shared profile. Future work: separate g3, g4, g5 difficulty curves.
3. **Student-level band override** — Currently band is class-level only. A future `studentBandOverride` field could allow individual differentiation.
4. **More playable labs** — Config-only variants need a published module before teachers can assign them.
5. **Analytics events** — Track `module_assigned`, `module_started`, `module_completed` with band and family metadata.
6. **Progress per variant** — Currently progress tracks by activityId. Variant-aware progress would enable comparing performance across bands.
