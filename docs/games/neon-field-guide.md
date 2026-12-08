# Bright Boost games: field guide for Neon

This is the commissioning guide for the 18-game portfolio at #988, before Reedlight. It traces where each learner decision happens, what K–2 and grades 3–5 do differently, how feedback works, and which game builds on that idea.

[Source index at the reviewed commit](neon-source-index.md) · [Neon’s completed review](neon-portfolio-review.md) · [Reedlight, the next Biotech mission](reedlight-expedition.md)

## 02 · What students can actually play

The set numbers describe the curriculum. They are separate from school grades and from the quality tiers Neon will assign.

| Placement           | Titles in scope                                                                                               | Access in the normal student path                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Set 1 · Foundation  | Bounce & Buds; Gotcha Gears; Rhyme & Ride; Tank Trek; Quantum Quest                                           | First five core games. Their completion opens Set 2.                                                                           |
| Set 2 · Exploration | Maze Maps & Smart Paths; Move, Measure & Improve; Sky Shield Patterns; Fast Lane Signals; Qualify, Tune, Race | Complete these five to open Set 3.                                                                                             |
| Set 3 · Mastery     | Boost Track Builder; The Great Work; Echo Avenue; Waterworks; Biome Buddy                                     | All five are visible core curriculum when Set 3 opens. Completing the five unlocks a specialty choice.                         |
| Earned specialties  | Biotech → BioTrail: Adaptation Islands &#124; AI/ML → SparBots: Training Tower &#124; Quantum → Qubit Cove    | One specialty choice per learner. Each branch has one current game; rank all three as a reviewer using separate test contexts. |

**Grade band and access.** The class enrollment supplies the grade band; missing band information falls back to K–2. Both bands have playable content across all 18. Use confirmed enrolled profiles for both versions. A teacher’s core assignment or a public preview is not specialty access.

**Public feature vs. classroom credit.** The homepage’s featured guest route is /try?game=qubit_cove. It stays K–2 and earns no class credit. Waterworks, Biome Buddy, and The Great Work also have public showcase routes. Assess enrolled gameplay for curriculum scoring.

**Outside the ranking: Data Dash: Sort & Discover.** Optional enrichment. Sort greenhouse cards by one attribute, infer a hidden sorting rule, then use chart counts to support a claim. Useful for teaching data displays; it is not a sixth core game or a fourth specialty. Archived modules and the proposed sequel are excluded.

## 03 · How one game prepares a learner for another

These are teaching connections, not extra unlock requirements. Each chain has a question that reveals whether the idea transferred.

| Learner’s growing skill             | From recognition to independent use                                                                                                                                                           | A question for Neon to try                                                                                   |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Patterns → authorship               | Rhyme & Ride groups word endings. Sky Shield predicts a repeating lane. Echo Avenue lets the child invent, layer, and revise a pattern.                                                       | Can the player change where two performers meet and explain the difference without calling one rhythm wrong? |
| Instructions → debugging            | Gotcha Gears names programs and loops. Tank Trek runs an ordered route. The Great Work makes the ending position matter on the next pass.                                                     | If the first part lands correctly but the second does not, where should we look on the tape?                 |
| Measurement → a fair comparison     | Quantum Quest supplies number tools. Move, Measure & Improve compares attempts. Qualify, Tune, Race and Boost Track Builder use baselines; BioTrail holds jump inputs fixed.                  | What changed, what stayed the same, and which observation supports the claim?                                |
| Living structures → applied biology | Bounce & Buds introduces living parts. Biome Buddy makes trait–habitat fit visible. BioTrail designs tools inspired by organisms. The proposed sequel uses a living system as technology.     | Is the tool copying a living structure, or using a living system to do work?                                 |
| Look ahead → test a model           | Maze Maps and Fast Lane ask what will happen later. Waterworks reveals downstream effects. SparBots tests a model against new signals; Qubit Cove tests which outcomes a preparation permits. | Is a surprise due to a route, a poor model clue, or chance? What would you try next?                         |

**Compare unlike games fairly.** A freely chosen pause in Echo Avenue can be evidence of learning; a high score is irrelevant there. Conversely, an attractive celebration cannot show that a learner understood a fraction at Qubit Cove. Compare the quality of the decision, feedback, and replay against each game’s stated aim.

## 04 · Foundation: recognize a useful clue

First set · The player has to notice what matters before the arcade action can express an answer.

### 01 · Bounce & Buds

Foundation · [bounce-buds: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/BounceBudsGame.tsx)

Identify what living things need and how their parts work. Read a garden clue, position the paddle, and bounce the ball through the gate bearing the answer.

- **K–2:** Match roots, leaves, water, sunlight, cells, or a helpful microbe to a short clue.
- **Grades 3–5:** Distinguish plant processes and structures such as photosynthesis and xylem, then reason about what changes or stays constant in a fair test.
- **Look for / bridge:** A ball’s arc makes the selected gate visible. Ask the player to point to the answer before aiming: a missed shot can hide a correct idea. Biome Buddy makes the later link between a part and its function testable.

### 02 · Gotcha Gears

Foundation · [gotcha-gears: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/GotchaGearsGame.tsx)

Identify a computing part or idea by its job. Read the clue, watch labeled gears fall, and catch the match.

- **K–2:** Connect familiar jobs to a camera sensor, motor, memory chip, or program.
- **Grades 3–5:** Tell apart sensors, actuators, processors and storage; recognize loops, validation, debugging, and APIs from descriptions.
- **Look for / bridge:** The falling gear gives a quick recognition-and-catch loop. Can the learner explain why a sensor fits and an actuator does not when the motion stops? SparBots later turns a chosen input into a visible decision.

### 03 · Rhyme & Ride

Foundation · [rhyme-ride: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/RhymeRideGame.tsx)

Follow a word through a lane-choice ride. The selection rule matters: sounding alike and ending in the same letters are related but different tasks.

- **K–2:** Choose a lane containing a rhyming word from short families such as cat/hat.
- **Grades 3–5:** Sort longer words by the displayed ending pattern, including -tion, -ment, and -ight. Score the prompt as an ending-pattern task when that is what it asks.
- **Look for / bridge:** A moving road turns a word decision into a change of lane. Try a fresh word pair and ask which cue mattered. Echo Avenue later uses repetition in time rather than word spelling.

## 05 · Foundation: make a plan

First set · In one game the learner predicts a machine’s movement. In the other, the learner solves a number problem and selects the result.

### 04 · Tank Trek

Foundation · [tank-trek: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/TankTrekGame.tsx)

Program Bolt on a grid. Queue forward and turn commands, run the whole list, watch the robot’s facing, and revise the first command that sent it astray.

- **K–2:** Trace a short route. A turn changes facing without moving the robot onto the next square.
- **Grades 3–5:** Plan an efficient sequence, debug a deceptive route, and collect chips on a command budget.
- **Look for / bridge:** The robot makes a written plan move. Pause at a wrong turn and ask the learner to predict the following square. The Great Work extends that skill from a single route to a machine that must reset and repeat.

### 05 · Quantum Quest

Foundation · [quantum-quest: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/QuantumQuestGame.tsx)

Solve a number problem, then scan the matching moving target in themed space sectors. Arithmetic is the learning goal; the title alone is not evidence of quantum instruction.

- **K–2:** Count pictured objects, compare numbers, add or subtract, and complete short patterns.
- **Grades 3–5:** Use multiplication, division, growing patterns, fractional parts, and order of operations across three sectors.
- **Look for / bridge:** A moving target makes the number choice feel like a space mission. Separate solving from selecting it. Fractions reappear for a different purpose in Qubit Cove: describing observations rather than finding a predetermined answer.

**A useful comparison for the review.** Ask for a prediction before pressing Run in Tank Trek and before scanning in Quantum Quest. If a player points to the right answer but cannot hit the target, record the reasoning and the input difficulty separately. Give neither game credit for a learning outcome demonstrated only by guessing.

## 06 · Exploration: predict and look again

Second set · Navigation, sports measurements, and pattern reveals make different kinds of predictions observable.

### 06 · Maze Maps & Smart Paths

Exploration · [maze-maps: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/MazeMapsGame.tsx)

Navigate a grid one square or wait at a time. Gather idea orbs, read the repeating routes of moving Sweepers, use safe pads, then reach the flag.

- **K–2:** Learn one moving obstacle’s route and when waiting is smarter than stepping; a safe pad gives a return point.
- **Grades 3–5:** Track more orbs and overlapping routes. The final upper map combines four Sweepers; the added demand is planning across moving paths.
- **Look for / bridge:** Watch the next crossing twice. Can the learner name a safe moment before moving? Fast Lane Signals makes the same look-ahead decision explicit, and BioTrail later puts route choice in a habitat.

### 07 · Move, Measure & Improve

Exploration · [move-measure: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/MoveMeasureGame.tsx)

Try the dash, jump, and toss, compare results, pick one event, and retry. The investigation is about comparing attempts, not who wins a race.

- **K–2:** Read whole-number results and say which attempt changed after the retry.
- **Grades 3–5:** Predict a result before each event, compare it with the measured outcome and its gap, and read results to one decimal place.
- **Look for / bridge:** The return from action to a visible measurement gives the retry a purpose. Can a player explain a change even when the second score is smaller? That reasoning transfers to BioTrail’s tool tests.

### 08 · Sky Shield Patterns

Exploration · [sky-shield: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/SkyShieldGame.tsx)

Read a repeating sequence of falling lights and move the shield to the next lane. A hidden drop makes a prediction useful.

- **K–2:** Recognize a short repeating lane pattern; use the scan as help in a mystery round.
- **Grades 3–5:** Infer a longer unit with repeat positions, commit to a lane before scanning a mystery light, then compare prediction and reveal.
- **Look for / bridge:** A light appearing where predicted can be satisfying without a high score. Ask the learner to name the repeating unit. Contrast this predictable stream with Qubit Cove, where the next mixed reading has no repeating rule.

## 07 · Exploration: use the second piece of evidence

Second set · A second signal can overturn a lane choice. A second lap can test whether an upgrade helped.

### 09 · Fast Lane Signals

Exploration · [fast-lane: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/FastLaneGame.tsx)

Choose a cart lane by interpreting open, caution, and blocked signals. Look down the route as well as at the first sign.

- **K–2:** Use icons for current conditions, then a preview to avoid a lane that is about to close.
- **Grades 3–5:** Read two- and three-step forecasts. Lanes can look identical now and diverge later; choose using the later signals.
- **Look for / bridge:** The cart’s movement reveals the consequence of a forecast. Show two open first signals and ask which later sign changes the choice. Waterworks later asks the same question about downstream effects.

### 10 · Qualify, Tune, Race

Exploration · [qualify-tune-race: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/QualifyTuneRaceGame.tsx)

Drive a baseline lap, pick one upgrade, drive again, then compare time, bumps, and smoothness. One changed setting creates a reason for the second lap.

- **K–2:** Steer through the course, choose a single change, and notice what improved or stayed the same.
- **Grades 3–5:** Run a denser slalom on the same course and interpret your two actual bump counts: fewer, equal, or more.
- **Look for / bridge:** The two lap records are the evidence; the driving is also a source of variation. Can a learner say what the counts show without concluding the upgrade always helps? Boost Track Builder moves the design decision onto the road itself.

**An upper-grade test that catches shallow difficulty.** In Fast Lane, choose a scenario where the first signals match. In Qualify, Tune, Race, deliberately finish the second lap with the same number of bumps. Can each game help the learner interpret what actually happened? More obstacles on their own do not prove deeper reasoning.

## 08 · Mastery: build something that runs

Third set · The track, the instruction tape, and the duet are all things a learner can author, test, and change.

### 11 · Boost Track Builder

Mastery · [track-maker: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/TrackMakerGame.tsx)

Build a bike track from pieces, rotate or revise it, ride it, and use the bike’s behavior to decide what to change. This is a visible core studio.

- **K–2:** Place and revise pieces; notice how a bend feels on a ride. A spinout points to a place to try again.
- **Grades 3–5:** Ride a zigzag baseline, modify the design, predict whether the route gets longer or shorter, and compare ridden tiles, bends and spinouts across two runs.
- **Look for / bridge:** The editable road and bike make revision tangible. Ask the player to point to the specific edit behind one changed measure. A ride on someone else’s shared track is not the learner’s two-design investigation.

### 12 · The Great Work

Mastery · [great-work: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/greatWork/GreatWorkActivity.tsx)

Arrange an instruction tape for a mechanical arm. Run it, watch how it handles a piece, and debug the machine before saving.

- **K–2:** First Drop gives a concrete starting goal: grab a piece, turn the arm, and drop it.
- **Grades 3–5:** Fix the return loop so the arm gets back to its source and delivers three drops. The guided solution is verified when saved.
- **Look for / bridge:** A first success can hide a bug on the second trip. Ask where the arm will be when the tape starts again. Tank Trek’s sequencing becomes repeated machine behavior, distinct from reaction speed.

### 13 · Echo Avenue

Mastery · [echo-avenue: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/echoAvenue/EchoAvenueGame.tsx)

Create a two-performer sound-and-motion duet. Record the lead, layer the partner, watch the take, and revise a sound, a movement, or a silence.

- **K–2:** Begin with Step and Clap on a four-pulse phrase; the partner and additional gestures open through making.
- **Grades 3–5:** Work across eight pulses with half-pulse positions (16 slots); arrange call-and-response, rests, or simultaneous gestures.
- **Look for / bridge:** With sound muted, can the player identify an overlap from the performers and pulse lights? Ask how moving one gesture changes the duet. Unlike Sky Shield, here the learner authors the pattern; there is no single correct take.

## 09 · Mastery: design for a place

Third set · Waterworks and Biome Buddy complete the core curriculum. Both are available before specialty selection.

### 14 · Waterworks

Mastery · [waterworks: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/waterworks/WaterworksGame.tsx)

Build a waterway inspired by Dujiangyan, start the simulated flow, observe who gets water or floods, and revise the channel. It is core engineering.

- **K–2:** Connect a source to a field. As the learner experiments, new parts introduce ways to split or manage flow.
- **Grades 3–5:** Try a splitter to water at least three fields, or activate rain and keep fields watered without flooding homes. Treat these as sandbox goals distinct from the classroom completion milestone.
- **Look for / bridge:** The moving water makes a downstream consequence visible. Compare the same layout dry and in rain. Ask where the flow first diverges; the proposed Biotech sequel changes what the water passes through, not just where it travels.

### 15 · Biome Buddy

Mastery · [biome-buddy: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/biomeBuddy/BiomeBuddyGame.tsx)

Choose Earth, Water, Fire (desert/volcanic), or Air; design an organism from anatomical traits; test it and inspect the changes in sight, hearing, smell, or agility.

- **K–2:** Start with eyes and movement. Further categories open as changes are tested; compare a trait to the demands of its home.
- **Grades 3–5:** Use the fuller trait palette and Test & Learn to compare before and after. Change a single trait or move the same design to a different home to isolate one difference.
- **Look for / bridge:** A changing creature sprite and bars make a design choice legible. Ask for a case where a useful part is less useful elsewhere. BioTrail translates that idea into selecting an engineered tool; a high bar is not universal fitness.

**Two different ways to revise.** In Waterworks, hold the layout fixed and turn on rain. In Biome Buddy, hold the home fixed and change one part. Ask what evidence makes the two runs comparable. Save an example where a revision was useful even though it did not make every indicator go up.

## 10 · Specialties: three ways to investigate

Earned branches · Each takes a skill from the core and asks the learner to use it in a new context.

### 16 · BioTrail: Adaptation Islands

Biotech specialty · [biotrail: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/biotrail/BioTrailGame.tsx)

Design a biomimetic suit, choose spring legs or gliding wings, and traverse four habitat fields. Test and revise between routes; either tool can finish.

- **K–2:** Use a suggested tool or an assisted, untimed path; describe which tool helped with a climb or crossing.
- **Grades 3–5:** Predict and test both tools under identical jump inputs, then use measured height or airtime to support the comparison.
- **Look for / bridge:** A tall ledge and a long gap make different tools useful. Ask which measurement supports the next tool choice. The suit is engineered; it does not show an individual organism evolving. A sequel should extend applied biology beyond traversal.

### 17 · SparBots: Training Tower

AI/ML specialty · [sparbots: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/sparbots/SparBotsGame.tsx)

Teach a small example-based classifier with labeled cards. Pick a clue, test the bot’s move, study which cards influenced it, and revise the deck across four floors.

- **K–2:** Starter examples and stepwise practice introduce pose, light, and misleading labels. Revise one example and replay a friendly round.
- **Grades 3–5:** Hold the training deck constant; compare pose versus light on the same nine signals. Use the accuracy difference to choose a feature before the training round.
- **Look for / bridge:** Bot gestures and a replayable deciding beat expose the prediction. Ask for a signal on which the chosen feature fails. Gotcha Gears names a sensor; SparBots shows why the clue you attend to matters.

### 18 · Qubit Cove

Quantum specialty · [qubit_cove: implementation](https://github.com/Bright-Bots-Initiative/brightboost/blob/8e2d8b16e8734cda8cdf905eb4f2f0f96f38fd57/src/components/games/qubitCove/QubitCoveGame.tsx)

Explore a 3D island, prepare a fresh simulated qubit at each of three beacons, measure a 0 or 1, and decide which outcomes are possible.

- **K–2:** Compare fixed-zero, fixed-one, and equally likely preparations. Identify what can happen, with repeated readings at the chance beacon.
- **Grades 3–5:** Forecast, collect three readings per fixed beacon and eight at the chance beacon, then identify the observed fraction of ones. Eight readings need not split four and four.
- **Look for / bridge:** Lighting a beacon rewards understanding as well as navigation. Ask whether three identical chance readings make the other outcome impossible. Keep the featured public K–2 demo separate from earned Quantum classroom credit.
