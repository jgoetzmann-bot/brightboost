# Lupa's Lagoon

Canonical for: the second Quantum specialty game. Last verified against code: 2026-12-13.

## Teaching goal and design

Qubit Cove asks what a freshly prepared qubit can show. Here the learner decides what happens to the qubit before it is measured: which stones lie on its path, in what order, and whether the companion looks part-way. The goal is one idea: **the steps before a measurement, and their order, set which results are possible, and looking early is one of those steps.**

The misunderstanding it answers is "a 0-or-1 qubit is a hidden coin, so nothing I do before looking matters." One Swirl leaves 0 or 1 open. A second Swirl brings back a certain 0, which no coin does. A look between the two Swirls leaves both open again. Qubit Cove has one fixed preparation per beacon and no step between preparing and measuring, so this idea needs a new mechanic: an ordered, editable path that is tried on fresh qubits, kept, compared and restored.

A companion who follows the learner across a small map, and whose manner changes with the learner's choices, takes genre inspiration from Pokémon Yellow (1999). The map, characters, art, rules, names, sound and story are original. There is no collecting, battling, timer or score.

Lantern Grove asks which examples to trust. This game asks where to put the look. Lupa is the one who measures: she reads every qubit at the end of the path and, only if the learner places a Peek stone, part-way along it.

## Science model

| In the game      | In quantum computing              | Behavior checked in `shared/progression/lagoon.ts`                      |
| ---------------- | --------------------------------- | ----------------------------------------------------------------------- |
| A fresh qubit    | A qubit prepared in 0 or 1        | Every bead sent is a new preparation                                    |
| Flip             | The X gate                        | Turns 0 into 1 and 1 into 0; leaves the two swirled states as they were |
| Swirl            | The Hadamard gate                 | 0 ↔ plus, 1 ↔ minus; twice in a row is no change                        |
| Peek, final look | Measurement in the standard basis | 0 or 1 with the Born-rule chance; the qubit is then in the state read   |
| Lupa's count     | Repeated runs of one circuit      | Fresh qubit each run; counts vary, the possible results do not          |

Sources: [IBM Quantum Learning, single systems](https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/single-systems/quantum-information) for the Born rule, X and Hadamard actions, and the two swirled states that measure alike yet are told apart by one more Hadamard. [Mermin, From Cbits to Qbits](https://arxiv.org/pdf/quant-ph/0207118) for the state after a measurement.

Limits to tell teachers:

- The game uses four states and exact one-in-two chances. Real qubits have a continuum of states, complex amplitudes and noise.
- The picture under each stone shows the model's state for the last qubit. A real qubit cannot be inspected that way without measuring it.
- "Looking" is an instrument's measurement. It is not about eyes or attention.
- Swirl does not scramble. It is exact and reversible, which is why two Swirls cancel.
- One qubit only. Nothing here shows entanglement or a speed-up.

## Safe Exploration Contract

| Concern             | Behavior                                                                                                                                                                                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Meaningful unknown  | What can this path show, and what changes if one stone moves or Lupa looks early?                                                                                                                                                                   |
| Learner control     | The stone in each spot, the order of the stones, whether Lupa peeks, how many qubits to send, which path to keep, where to walk.                                                                                                                    |
| Visible consequence | The qubit's state under each stone, the reading in Lupa's lens, a two-row count, and a friend and place that change when a wish is answered.                                                                                                        |
| Safe way back       | Undo the unsent change with its earlier count, trade places with a kept path, or return a place to its pictured start. Nothing is lost by a wrong answer.                                                                                           |
| Variation           | Seeded, version 1. A stored 32-bit seed and the running qubit number fix every reading. At most 24 readings per count. No clock and no unseeded random call.                                                                                        |
| Scaffolding         | K–2: a pictured starting path, one changed spot per try, three qubits, picture answers. Grades 3–5: a forecast before the first qubit, eight qubits, a claim, and a choice of evidence that must be true of the count and the stones.               |
| Final challenge     | The Far Light starts qubits at 1 and offers no ideas from Lupa. K–2 answers two wishes; grades 3–5 answer three, each with a required stone.                                                                                                        |
| Reflection          | Choose what changed the ending most. Then build, name, keep and revise a trail of four spots, and let a partner predict it before the count is shown.                                                                                               |
| Facilitator         | Untimed and step-based. Ask: "Same stones, new order. What will come out? How could we check?" Unplugged twin: a two-sided counter with Flip, Shake and Look cards; discuss why a second Shake differs from a second Swirl.                         |
| Accessibility       | Touch, keyboard and a direct travel list. Shapes and digits carry 0 and 1. Text labels on every control, a live status line, optional local read-aloud, less motion, sound off by default. English and Spanish; other locales fall back to English. |
| Privacy and bounds  | Device-only draft per learner and band, closed fields, 8,192 bytes at most. Names come from a word kit. No typing, camera, microphone or sharing.                                                                                                   |
| Assessment          | A wish is answered by a path that the model shows can do it, plus a true statement of what that path can show. Readings, streaks, speed, sound and movement never decide credit, access or XP.                                                      |

Lupa's five charms record moves the learner has made: Try, Notice, Change, Keep and Go back. Her manner follows the learner's answers when she asks to peek. Neither opens or closes anything.

## Records and access

The mission requires the saved Quantum specialty, all five Set 3 completions and a saved Qubit Cove completion, on the hub, on a direct link and in both progress writers. Completion is fixed at 1 of 1. The server recomputes every submitted path with the shared model and rejects evidence that does not grant its wish, names another band than the request, or carries an unknown field. A repeat submission earns nothing more.

## Testing in Bright Boost

1. Finish the five Set 3 activities, choose Quantum and finish Qubit Cove as an enrolled student. Before Qubit Cove is saved the hub shows a lock and the direct activity link shows the same message.
2. From **Student → Specialty → Quantum**, choose **Play Lupa's Lagoon**. Walk to Tok, send a qubit, place Flip and send again.
3. At Calm Pool try Swirl, Swirl and then Swirl, Flip, Swirl. At Peek Point answer Lupa both ways on separate visits.
4. Leave part-way and return on the same device. Sign in as another student or switch band: each starts a separate trail.
5. For a staff demonstration on a development instance, sign in as a teacher or administrator and open `/dev/advanced?preview=lagoon`. It has its own draft and awards no credit.
