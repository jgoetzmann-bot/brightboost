import type { PrepGuide } from "./teacherPrepTypes";

export const MODULE_PREP_DATA: Record<string, PrepGuide> = {
  // Archived modules (see HIDDEN_MODULE_SLUGS in src/constants/stemSets.ts)
  // must not have entries here: this catalog drives both /teacher/prep/:slug
  // and the availability list the launch dialog uses to show "Prepare Session".
  "k2-stem-rhyme-ride": {
    title: "Module 1 — Rhyme & Ride",
    instructions:
      "Listen to the target word, say it aloud if you like, and move to the lane with the word that ends the same way.",
    setup:
      "Open the first ride and find the target and the lane choices. Pick two familiar rhyming words for a warm-up.",
    rephrase:
      "Say, “Listen to the last part of ‘cat’ and ‘hat.’ Which lane sounds like the end of our word?”",
    whenStuck:
      "Read all choices in the same voice. Allow pointing or repeating the endings, then let the child choose a lane.",
    prepMinutes: 3,
    objectives: [
      "Students will identify words that rhyme (have the same ending sound).",
      "Students will practice phonemic awareness by matching rhyming word pairs.",
      "Students will connect rhyming to reading fluency and word patterns.",
    ],
    vocabulary: [
      {
        term: "Rhyme",
        definition: "Words that have the same ending sound, like cat and hat.",
      },
      {
        term: "Sound",
        definition: "What we hear when we say a word out loud.",
      },
      {
        term: "Pattern",
        definition: "Something that repeats in a regular way.",
      },
      {
        term: "Word family",
        definition:
          "A group of words that end with the same letters and sound.",
      },
    ],
    prerequisites: [
      "Ability to hear and identify individual sounds in words.",
      "Familiarity with common CVC (consonant-vowel-consonant) words.",
      "Basic understanding of beginning and ending sounds.",
    ],
    estimatedMinutes: 45,
    misconceptions: [
      "Students may confuse words that start with the same sound with words that rhyme.",
      "Students might think words must be spelled similarly to rhyme (e.g., 'blue' and 'shoe').",
      "Some students may focus on meaning rather than sound when looking for rhymes.",
    ],
    discussionBefore: [
      "Can you think of two words that sound alike at the end? Like 'cat' and 'hat'?",
      "Why do you think songs and poems use rhyming words?",
      "If I say 'sun,' can you think of a word that rhymes with it?",
    ],
    discussionAfter: [
      "What was one amazing thing you noticed about how words sound?",
      "Which rhyme would you like to put in a silly song?",
      "Where else might you listen for rhymes?",
    ],
    turnAndTalk: [
      "Say a word to your partner. Can they think of a word that rhymes?",
      "Think of your favorite animal. Can you and your partner find a word that rhymes with it?",
    ],
    materials: [
      "Tablets or computers with internet access (one per student or pair)",
      "Optional: rhyming word cards for unplugged warm-up activity",
      "Optional: chart paper for class rhyming word wall",
    ],
    pacingGuide: [
      { label: "Warm-up: Rhyming word clap game", minutes: 5 },
      { label: "Teacher intro: What makes words rhyme?", minutes: 5 },
      { label: "Students on BrightBoost platform", minutes: 20 },
      { label: "Group debrief (use After questions)", minutes: 10 },
      { label: "Exit ticket: Write or draw 2 rhyming pairs", minutes: 5 },
    ],
  },
  "k2-stem-bounce-buds": {
    title: "Module 2 — Bounce & Buds",
    instructions:
      "Read the clue above the garden. Move the paddle so the ball bounces into the gate that matches the clue.",
    setup:
      "Open the garden and find the clue, paddle, and gates. Practice moving the paddle side to side together before aiming.",
    rephrase:
      "Say, “Show me the gate you want to aim for. Where could your paddle meet the ball?”",
    whenStuck:
      "Separate deciding from aiming: invite the child to point to a gate first and try the bounce on the next pass. Keep the paddle in their hands.",
    prepMinutes: 4,
    objectives: [
      "Students will learn that all living things are made of tiny parts called cells.",
      "Students will identify that some tiny living things (microbes) can be helpful.",
      "Students will connect biology to everyday health habits like handwashing.",
    ],
    vocabulary: [
      {
        term: "Cell",
        definition: "The smallest building block of all living things.",
      },
      {
        term: "Microbe",
        definition:
          "A tiny living thing too small to see without a microscope.",
      },
      {
        term: "Microscope",
        definition:
          "A tool that makes tiny things look big so we can see them.",
      },
      {
        term: "Healthy",
        definition: "When your body is working well and feeling good.",
      },
    ],
    prerequisites: [
      "Understanding that plants, animals, and people are living things.",
      "Basic concept of 'big' and 'small.'",
      "Awareness of personal hygiene habits (washing hands, brushing teeth).",
    ],
    estimatedMinutes: 45,
    misconceptions: [
      "Students may think all germs and microbes are bad — explain that some help us (e.g., gut bacteria).",
      "Students might think cells are only in humans — all living things have cells.",
      "Some students may think you can see cells with your eyes if you look closely enough.",
    ],
    discussionBefore: [
      "What is the smallest living thing you can think of? Can something be alive even if you can't see it?",
      "Why do we wash our hands before eating? What are we trying to wash away?",
      "Have you ever looked at something through a magnifying glass? What did you see?",
    ],
    discussionAfter: [
      "What amazing thing did you discover in the garden today?",
      "Which gate or clue made you curious?",
      "What tiny thing would you like to look at more closely?",
    ],
    turnAndTalk: [
      "Tell your partner one thing you learned about cells. What are they?",
      "What is one way you keep your body healthy? Share with your partner.",
    ],
    materials: [
      "Tablets or computers with internet access (one per student or pair)",
      "Optional: magnifying glasses for hands-on exploration activity",
      "Optional: pictures of cells under a microscope (printed or displayed)",
    ],
    pacingGuide: [
      { label: "Warm-up: What is the smallest thing you know?", minutes: 5 },
      { label: "Teacher intro: Meet the tiny world of cells", minutes: 5 },
      { label: "Students on BrightBoost platform", minutes: 20 },
      { label: "Group debrief (use After questions)", minutes: 10 },
      { label: "Exit ticket: Draw a cell and label it", minutes: 5 },
    ],
  },
  "k2-stem-gotcha-gears": {
    title: "Module 3 — Gotcha Gears",
    instructions:
      "Read the clue and catch the falling gear that fits it. Look at the next clue before choosing again.",
    setup:
      "Open the first round. Point to the clue and the falling choices so partners know where to look.",
    rephrase:
      "Say, “What are we looking for this time? Point to a gear that fits what you heard.”",
    whenStuck:
      "Read the clue aloud without pointing to its match. A missed gear can pass; ask the child what they want to look for next and let them make the catch.",
    prepMinutes: 3,
    objectives: [
      "Students will understand that robots and AI follow instructions made by people.",
      "Students will practice planning ahead and making decisions (strategic thinking).",
      "Students will learn that debugging means finding and fixing mistakes in a plan.",
    ],
    vocabulary: [
      {
        term: "Robot",
        definition: "A machine that follows instructions to do a job.",
      },
      {
        term: "AI (Artificial Intelligence)",
        definition:
          "When a computer can learn and make decisions, like a smart helper.",
      },
      {
        term: "Plan",
        definition: "Thinking about what to do before you do it.",
      },
      {
        term: "Debug",
        definition: "Finding and fixing a mistake in your plan or code.",
      },
    ],
    prerequisites: [
      "Basic understanding that machines and computers are built by people.",
      "Ability to follow simple game rules.",
      "Understanding of cause and effect (if I do this, then that happens).",
    ],
    estimatedMinutes: 45,
    misconceptions: [
      "Students may think robots can think and feel like people — they only follow instructions.",
      "Students might believe AI is magic — explain it's patterns and instructions made by people.",
      "Some students may think debugging means something is broken forever — it's just finding the fix!",
    ],
    discussionBefore: [
      "Have you ever seen a robot? What did it do? Who do you think told it what to do?",
      "What would you do if you were building a robot helper? What job would it have?",
      "When you make a mistake on a drawing, what do you do? That's like debugging!",
    ],
    discussionAfter: [
      "What amazing thing did you notice while helping Gearbot?",
      "Which clue would you like to turn into a new game?",
      "If Gearbot visited your class, what would you want to teach it?",
    ],
    turnAndTalk: [
      "Tell your partner: What is one job a robot could do at your house?",
      "Think about the game you just played. What was your strategy? Share with your partner.",
    ],
    materials: [
      "Tablets or computers with internet access (one per student or pair)",
      "Optional: toy robot or pictures of different robots for discussion",
      "Optional: paper and crayons for 'Design Your Robot' extension activity",
    ],
    pacingGuide: [
      { label: "Warm-up: What do you know about robots?", minutes: 5 },
      {
        label: "Teacher intro: How do robots follow instructions?",
        minutes: 5,
      },
      { label: "Students on BrightBoost platform", minutes: 20 },
      { label: "Group debrief (use After questions)", minutes: 10 },
      { label: "Exit ticket: Draw your own robot helper", minutes: 5 },
    ],
  },

  "k2-stem-tank-trek": {
    title: "Tank Trek",
    instructions:
      "Build a list of moves for Bolt, then run it to reach the goal. A turn changes which way Bolt faces; a forward move travels one square.",
    setup:
      "Open the first maze and find Bolt and the goal. Make room on the table for a finger to trace a route.",
    rephrase:
      "Say, “Point the way Bolt is facing. What is one move you want to put in the list?”",
    whenStuck:
      "Pause before Run. Let the child trace the first unexpected move, choose one block to change, and press Run themselves.",
    objectives: ["Plan and revise an ordered sequence of moves."],
    vocabulary: [
      {
        term: "Sequence",
        definition: "Steps that happen in order.",
      },
      {
        term: "Turn",
        definition: "Face a new direction without moving forward.",
      },
    ],
    prerequisites: ["Notice which way a character faces."],
    misconceptions: [
      "A turn changes direction but does not travel to the next square.",
    ],
    materials: ["A device for one child or a pair; optional paper arrow."],
    discussionBefore: ["Where might Bolt go if it takes one step forward?"],
    turnAndTalk: [
      "Trace your plan for a partner. Where would you like to pause and look?",
    ],
    discussionAfter: [
      "What was one amazing thing you discovered about giving Bolt directions?",
      "Which part of your route would you show a friend?",
      "What other path would you like to try?",
    ],
    prepMinutes: 4,
    estimatedMinutes: 20,
    pacingGuide: [
      {
        label: "Trace a route",
        minutes: 3,
      },
      {
        label: "Build and revise a program",
        minutes: 12,
      },
      {
        label: "Share a route",
        minutes: 5,
      },
    ],
  },
  "k2-stem-quantum-quest": {
    title: "Quantum Quest",
    instructions:
      "Read or listen to the space puzzle. Work out a number and choose the target that shows it.",
    setup:
      "Open the first sector. Set out a few counters or leave space for children to use their fingers.",
    rephrase:
      "Say, “Let’s listen to the puzzle once more. Show the number you are thinking of before you choose a target.”",
    whenStuck:
      "Read the prompt without naming an answer. Offer counters and time to regroup after a missed target; let the child make the next selection.",
    objectives: ["Represent a number problem and choose the matching answer."],
    vocabulary: [
      {
        term: "Target",
        definition: "A choice on the game screen.",
      },
      {
        term: "Count on",
        definition: "Start at a number and count forward.",
      },
    ],
    prerequisites: ["Count a small group and recognize numerals."],
    misconceptions: [
      "A fast target is not a clue to the answer; use the number in the puzzle.",
    ],
    materials: ["A device and optional counters or scrap paper."],
    discussionBefore: ["How do you like to keep track when you count?"],
    turnAndTalk: [
      "Show a partner how you pictured that puzzle with fingers, marks, or counters.",
    ],
    discussionAfter: [
      "What was one amazing thing you noticed about numbers in space today?",
      "Which puzzle would you like to tell someone about?",
      "What might your own space puzzle sound like?",
    ],
    prepMinutes: 3,
    estimatedMinutes: 20,
    pacingGuide: [
      {
        label: "Explore a number puzzle",
        minutes: 3,
      },
      {
        label: "Play a sector and try a strategy",
        minutes: 12,
      },
      {
        label: "Share a discovery",
        minutes: 5,
      },
    ],
  },
  "k2-stem-maze-maps": {
    title: "Maze Maps & Smart Paths",
    instructions:
      "Move one square at a time, collect the idea orbs, and reach the flag. Watch the Sweeper’s route. A pin saves a place to return to if caught.",
    setup:
      "Find an orb, the checkpoint pin, and the finish flag on the map. Give pairs a chance to point to each.",
    rephrase:
      "Say, “Watch where the Sweeper goes. Where would you like your next step to land?”",
    whenStuck:
      "If a Sweeper catches the child, point to the orbs they kept. Invite them to trace one possible next step from the checkpoint without moving for them.",
    objectives: ["Use a repeating route to plan a path through a maze."],
    vocabulary: [
      {
        term: "Checkpoint",
        definition: "A saved spot where you return if caught.",
      },
      {
        term: "Route",
        definition: "A path from one place to another.",
      },
    ],
    prerequisites: ["Move one square using a direction."],
    misconceptions: [
      "The pin saves a place; the Sweeper can still catch the player there.",
    ],
    materials: [
      "A device with the maze open; optional scrap paper for tracing.",
    ],
    discussionBefore: [
      "Which places do you notice between the start and the flag?",
    ],
    turnAndTalk: [
      "Point to a place where you might wait and tell a partner what you are watching.",
    ],
    discussionAfter: [
      "What amazing thing did you notice about the Sweeper’s path?",
      "Which part of the maze would you show a friend?",
      "What route might you try another time?",
    ],
    prepMinutes: 3,
    estimatedMinutes: 20,
    pacingGuide: [
      {
        label: "Find the map symbols",
        minutes: 3,
      },
      {
        label: "Watch and try routes",
        minutes: 12,
      },
      {
        label: "Talk about a path",
        minutes: 5,
      },
    ],
  },
  "k2-stem-move-measure": {
    title: "Move, Measure & Improve",
    instructions:
      "Try the dash, jump, and toss. Compare the three scores, pick one event to retry, and look at both attempts.",
    setup:
      "Open the event controls. Let children practice pressing and releasing without a score to beat. Have two spaces on paper for before and after.",
    rephrase:
      "Say, “Pick one event. What little change would you like to try next time?”",
    whenStuck:
      "If timing is frustrating, trace the target zone together while the child watches. They choose when to press or release. Matching a first score is a useful result too.",
    objectives: [
      "Compare two measurements and describe a change between attempts.",
    ],
    vocabulary: [
      {
        term: "Retry",
        definition: "Try an event again.",
      },
      {
        term: "Compare",
        definition: "Look at two results side by side.",
      },
    ],
    prerequisites: ["Notice when one number is larger, smaller, or the same."],
    misconceptions: [
      "Trying something new may give the same or a lower score; it still gives you something to compare.",
    ],
    materials: ["A device and optional paper for two scores."],
    discussionBefore: [
      "How could you tell if two tries turned out differently?",
    ],
    turnAndTalk: [
      "Point to your first result. What would you like to keep the same on your retry?",
    ],
    discussionAfter: [
      "What amazing thing did you learn from trying an event twice?",
      "Which movement felt different the second time?",
      "What experiment would you try if you had one more turn?",
    ],
    prepMinutes: 4,
    estimatedMinutes: 21,
    pacingGuide: [
      {
        label: "Explore the controls",
        minutes: 4,
      },
      {
        label: "Try each event and retry one",
        minutes: 12,
      },
      {
        label: "Compare two results",
        minutes: 5,
      },
    ],
  },
  "k2-stem-sky-shield": {
    title: "Sky Shield Patterns",
    instructions:
      "Watch which lanes the lights fall in. Look for a repeating part and place the shield where you think the next light will fall.",
    setup:
      "Point out the lanes and the shield. Practice tapping out a short repeating rhythm together.",
    rephrase:
      "Say, “Show me the bit you saw happen again. Where might the next light land?”",
    whenStuck:
      "Slow down off-screen: point to the lanes in the order the child noticed. Invite them to make a guess and move their own shield.",
    objectives: [
      "Notice a repeating sequence and use it to predict the next lane.",
    ],
    vocabulary: [
      {
        term: "Pattern",
        definition: "A part that repeats in order.",
      },
      {
        term: "Predict",
        definition: "Make a guess from what you noticed.",
      },
    ],
    prerequisites: ["Follow a short order of sounds or places."],
    misconceptions: [
      "The last light is only one clue; the repeating part can include several lights.",
    ],
    materials: ["A device; optional counters for marking lanes."],
    discussionBefore: ["What pattern could you make with two claps and a tap?"],
    turnAndTalk: [
      "Point or tap along as the lights fall. Which part would you like to watch again?",
    ],
    discussionAfter: [
      "What amazing thing did you notice in the falling lights?",
      "Which pattern would you like to act out for a friend?",
      "What pattern would you invent for the sky?",
    ],
    prepMinutes: 3,
    estimatedMinutes: 20,
    pacingGuide: [
      {
        label: "Make a pattern",
        minutes: 3,
      },
      {
        label: "Watch, predict, and place the shield",
        minutes: 12,
      },
      {
        label: "Share a pattern",
        minutes: 5,
      },
    ],
  },
  "k2-stem-fast-lane": {
    title: "Fast Lane Signals",
    instructions:
      "Look at the signals, then pick a lane for the cart. A check means open, a cross means blocked, and a warning means it may close. When a preview appears, look ahead.",
    setup:
      "Find the three lanes and their symbols. Name or point to each symbol before starting.",
    rephrase:
      "Say, “Show a lane the cart can use now. What does the next signal make you wonder?”",
    whenStuck:
      "Cover the preview briefly if there is too much to look at. Let the child compare two current symbols, uncover the preview, and choose the lane themselves.",
    objectives: ["Use signs and a preview to make a route choice."],
    vocabulary: [
      {
        term: "Signal",
        definition: "A sign that tells you about a lane.",
      },
      {
        term: "Caution",
        definition: "A warning that a lane may close.",
      },
    ],
    prerequisites: ["Match a symbol in the legend to one in a lane."],
    misconceptions: [
      "A warning is different from a blocked lane. An open lane now can change on the next turn.",
    ],
    materials: [
      "A device; optional paper with a check, cross, and warning symbol.",
    ],
    discussionBefore: [
      "Where have you seen a sign that helped you choose a way to go?",
    ],
    turnAndTalk: [
      "Show a partner a lane you are thinking about. What caught your eye?",
    ],
    discussionAfter: [
      "What amazing thing did you notice when you looked ahead?",
      "Which signal would you like to redesign?",
      "Where else might looking ahead help your cart?",
    ],
    prepMinutes: 3,
    estimatedMinutes: 18,
    pacingGuide: [
      {
        label: "Look at the signs",
        minutes: 3,
      },
      {
        label: "Choose lanes and preview changes",
        minutes: 10,
      },
      {
        label: "Share a choice",
        minutes: 5,
      },
    ],
  },
  "k2-stem-qualify-tune-race": {
    title: "Qualify, Tune, Race",
    instructions:
      "Steer through a first run, choose one upgrade, then drive again and compare the results.",
    setup:
      "Open the steering controls. Make a space for each run on a scrap of paper and let partners choose who steers first.",
    rephrase:
      "Say, “What one thing would you like to change? Let’s see what happens when you drive again.”",
    whenStuck:
      "If the second run feels harder, point to one part the child wants to revisit. Invite them to tell or show what they might try; leave the steering and upgrade choice to them.",
    objectives: [
      "Change one feature and compare observations across two runs.",
    ],
    vocabulary: [
      {
        term: "Upgrade",
        definition: "A change you can try on the racer.",
      },
      {
        term: "Test",
        definition: "Try something and notice what happens.",
      },
    ],
    prerequisites: ["Steer left and right and notice a change."],
    misconceptions: [
      "An upgrade does not guarantee a better result; driving choices can change the run too.",
    ],
    materials: ["A device and optional paper to sketch two runs."],
    discussionBefore: [
      "What might you notice on the first run before changing anything?",
    ],
    turnAndTalk: [
      "Tell or show a partner what you want to watch on your second run.",
    ],
    discussionAfter: [
      "What amazing thing did you notice when you changed the racer?",
      "Which part of the two runs would you show someone?",
      "What would you like to change in a future race?",
    ],
    prepMinutes: 4,
    estimatedMinutes: 21,
    pacingGuide: [
      {
        label: "Try steering and make a prediction",
        minutes: 4,
      },
      {
        label: "Drive, choose one upgrade, and drive again",
        minutes: 12,
      },
      {
        label: "Compare observations",
        minutes: 5,
      },
    ],
  },

  "k2-stem-track-maker": {
    title: "Boost Track Builder",
    instructions:
      "Place track pieces, ride the track, and change a piece after watching what the bike does.",
    setup:
      "Open the builder and point out a straight and a bend. Leave room to trace a route with a finger.",
    rephrase:
      "Say, “Make a turn you want to try. What happens when the bike reaches it?”",
    whenStuck:
      "Let the child trace the bend where the ride changed. Offer to read the piece names; let the child edit and ride again.",
    objectives: ["Design and revise a track using observations from a ride."],
    vocabulary: [
      {
        term: "Curve",
        definition: "A bend in a path.",
      },
    ],
    prerequisites: ["Notice straight and curved paths."],
    misconceptions: [
      "A wobble is feedback about the track; it does not mean the whole track must be rebuilt.",
    ],
    materials: [
      "One device per child or pair; optional paper for a track sketch.",
    ],
    discussionBefore: ["What kind of ride would you like to make?"],
    turnAndTalk: [
      "Show your partner one spot you want to watch on the next ride.",
    ],
    discussionAfter: [
      "What amazing thing did you notice on your track?",
      "Which bend would you show a friend?",
      "What might you change for another ride?",
    ],
    prepMinutes: 4,
    estimatedMinutes: 20,
    pacingGuide: [
      {
        label: "Explore the pieces",
        minutes: 4,
      },
      {
        label: "Build, ride, and revise",
        minutes: 12,
      },
      {
        label: "Share a track idea",
        minutes: 4,
      },
    ],
  },
  "k2-stem-great-work": {
    title: "The Great Work",
    instructions:
      "Build a machine, arrange its instructions, run it, then revise and save a version.",
    setup:
      "Open the studio and locate the parts, instructions, and Run control.",
    rephrase:
      "Say, “Show me a part you want to move. What should it do first?”",
    whenStuck:
      "Follow one part for one step together. Let the child pick an instruction to change and keep control of the next run.",
    objectives: [
      "Use an ordered set of instructions to test and revise a machine.",
    ],
    vocabulary: [
      {
        term: "Instruction",
        definition: "One action a machine is asked to take.",
      },
    ],
    prerequisites: ["Recognize first and next."],
    misconceptions: [
      "A machine follows the steps it was given even when the result is unexpected.",
    ],
    materials: ["A device with the studio open; optional paper arrows."],
    discussionBefore: ["What would you like your machine to do?"],
    turnAndTalk: [
      "Point to one instruction and show your partner what you notice on the next run.",
    ],
    discussionAfter: [
      "What amazing thing did your machine do today?",
      "Which version would you like someone to see?",
      "What might your next machine do differently?",
    ],
    prepMinutes: 4,
    estimatedMinutes: 20,
    pacingGuide: [
      {
        label: "Meet the parts",
        minutes: 4,
      },
      {
        label: "Build, run, and save a version",
        minutes: 12,
      },
      {
        label: "Discuss a change",
        minutes: 4,
      },
    ],
  },
  "k2-stem-echo-avenue": {
    title: "Echo Avenue",
    instructions:
      "Give two performers sounds and movements, play their duet, then revise something you heard or saw.",
    setup:
      "Open the duet editor and check the volume. Partners can follow the movements if they prefer to play quietly.",
    rephrase:
      "Say, “Show what the first performer will do. When would you like the second to join?”",
    whenStuck:
      "Try one performer and one beat first. Read the choices aloud and invite the child to pick the next sound or movement.",
    objectives: [
      "Arrange actions in time and describe how changing one affects a duet.",
    ],
    vocabulary: [
      {
        term: "Duet",
        definition: "A piece made by two performers together.",
      },
    ],
    prerequisites: ["Follow a short rhythm by tapping or pointing."],
    misconceptions: [
      "The performers do not have to do the same thing on every beat.",
    ],
    materials: ["A device; a quiet volume setting or headphones if preferred."],
    discussionBefore: ["What could two performers do together?"],
    turnAndTalk: [
      "Tap or point when each performer joins. What would you like to change?",
    ],
    discussionAfter: [
      "What amazing thing did you notice about your duet?",
      "Which moment would you like to play again?",
      "What would a different ending look or sound like?",
    ],
    prepMinutes: 3,
    estimatedMinutes: 20,
    pacingGuide: [
      {
        label: "Try a beat",
        minutes: 4,
      },
      {
        label: "Build and revise a duet",
        minutes: 11,
      },
      {
        label: "Play or describe a favorite part",
        minutes: 5,
      },
    ],
  },
  "k2-stem-waterworks": {
    title: "Waterworks",
    instructions:
      "Build a route from the water source to a field. Run the water, watch where it goes, and revise the channel.",
    setup:
      "Find the source, channel tool, field tool, and flow button. Let the child trace a possible path before building.",
    rephrase:
      "Say, “Where does the water start? Show a path you want it to take to your field.”",
    whenStuck:
      "Follow the water to the last wet square. Ask where the child wants to place the next piece and let them try it.",
    objectives: ["Design and test a channel that waters a field."],
    vocabulary: [
      {
        term: "Channel",
        definition: "A path that carries water.",
      },
    ],
    prerequisites: ["Follow a route between neighboring squares."],
    misconceptions: [
      "Putting a field on the board does not connect it to the water source.",
    ],
    materials: ["One device; optional paper for drawing the route."],
    discussionBefore: [
      "Where would you put a field if you wanted water to reach it?",
    ],
    turnAndTalk: [
      "Point to where the water goes first. Where would you like it to go next?",
    ],
    discussionAfter: [
      "What amazing thing did you notice when the water flowed?",
      "Which part of your waterway would you show someone?",
      "What other route might you try?",
    ],
    prepMinutes: 3,
    estimatedMinutes: 20,
    pacingGuide: [
      {
        label: "Find the source and field",
        minutes: 3,
      },
      {
        label: "Build, run, and change a waterway",
        minutes: 12,
      },
      {
        label: "Share a discovery",
        minutes: 5,
      },
    ],
  },
  "k2-stem-biome-buddy": {
    title: "Biome Buddy",
    instructions:
      "Choose a home, build a creature, and test it. Change a trait or its home and review what the test shows.",
    setup:
      "Open the creature builder. Locate the home choices, body parts, and Test control.",
    rephrase:
      "Say, “What is one thing you want to change? Let’s look at what happens in this home.”",
    whenStuck:
      "Invite the child to point to one part and one result. Offer to read the explanation while they choose the next change.",
    objectives: [
      "Compare how a change in a creature or its environment affects its fit.",
    ],
    vocabulary: [
      {
        term: "Trait",
        definition: "A feature of a creature, such as fins or ears.",
      },
    ],
    prerequisites: ["Notice a difference between two creatures or homes."],
    misconceptions: [
      "There is no single best creature for every home; the results describe a fit.",
    ],
    materials: ["A device; optional paper for sketching a creature."],
    discussionBefore: ["What might help a creature move in water?"],
    turnAndTalk: [
      "Point to one thing that stayed the same and one thing you changed.",
    ],
    discussionAfter: [
      "What amazing thing did you notice about your buddy?",
      "Which trait would you like to tell someone about?",
      "What other home would you like to try?",
    ],
    prepMinutes: 3,
    estimatedMinutes: 20,
    pacingGuide: [
      {
        label: "Choose a home",
        minutes: 3,
      },
      {
        label: "Build, test, and compare",
        minutes: 12,
      },
      {
        label: "Share a creature idea",
        minutes: 5,
      },
    ],
  },
};
