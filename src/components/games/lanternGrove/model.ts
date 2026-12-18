import { z } from "zod";
export const lamps = ["sun", "moon"] as const;
export type Lamp = (typeof lamps)[number];
export type Clue = "crown" | "coat";
export type Shape = {
  crown: "leaf" | "gem" | "star";
  coat: "spots" | "stripes" | "plain";
};
export type Friend = Shape & { id: number; name: string; lamp: Lamp };
const friend = (
  id: number,
  name: string,
  crown: Shape["crown"],
  coat: Shape["coat"],
  lamp: Lamp,
): Friend => ({ id, name, crown, coat, lamp });
export const animals = [
  friend(0, "Momo", "leaf", "spots", "sun"),
  friend(1, "Kiri", "gem", "stripes", "moon"),
  friend(2, "Tuli", "leaf", "stripes", "sun"),
  friend(3, "Bim", "gem", "spots", "moon"),
  friend(4, "Zuzu", "leaf", "stripes", "sun"),
  friend(5, "Nori", "gem", "spots", "moon"),
  friend(6, "Oona", "star", "spots", "moon"),
  friend(7, "Fig", "leaf", "spots", "sun"),
  friend(8, "Soli", "star", "stripes", "moon"),
  friend(9, "Luma", "star", "plain", "moon"),
];
// Only labeled cards vote. Guide entries for tests never silently become examples.
export function classify(
  ids: readonly number[],
  target: Shape & { id?: number },
  clue: Clue,
) {
  const matches = [...new Set(ids)].filter(
    (i) => i !== target.id && animals[i]?.[clue] === target[clue],
  );
  const balance = matches.reduce(
    (s, i) => s + (animals[i].lamp === "sun" ? 1 : -1),
    0,
  );
  const lamp: Lamp | null = balance === 0 ? null : balance > 0 ? "sun" : "moon";
  return { matches, lamp };
}
export const isExample = (id: number) => [0, 1, 7, 8].includes(id);
const index = z
  .number()
  .int()
  .min(0)
  .max(animals.length - 1);
const schema = z
  .object({
    v: z.literal(1),
    found: z.array(index).max(10),
    asked: z.boolean(),
    follower: index.nullable(),
    revisions: z.number().int().min(0).max(10000),
    reflection: z.enum(["crown", "examples"]).nullable(),
    stamp: z.number().int().min(0).max(2),
  })
  .strict();
export type Draft = z.infer<typeof schema>;
export const fresh = (): Draft => ({
  v: 1,
  found: [],
  asked: false,
  follower: null,
  revisions: 0,
  reflection: null,
  stamp: 0,
});
export const examples = (d: Draft) => d.found.filter(isExample);
export const route = ({ found }: Draft) =>
  found.length < 3 ? 0 : found.length < 6 ? 1 : 2;
export function available(d: Draft): number[] {
  const { found: f, asked } = d;
  const left = (...ns: number[]) => ns.filter((i) => !f.includes(i));
  if (f.length < 2) return left(0, 1);
  if (f.length === 2) return [2];
  if (f.length === 3) return [3];
  if (f.length < 6) return left(4, 5);
  if (!asked) return [6];
  if (!f.includes(8)) return left(7, 8);
  if (f.length < 9) return left(6, 7);
  return left(9);
}
export function keep(s: Draft, id: number): Draft {
  if (!available(s).includes(id) || (id === 6 && !s.found.includes(8)))
    return s;
  return { ...s, found: [...s.found, id], follower: s.follower ?? id };
}
export function parse(raw: string | null): Draft | null {
  if (!raw || raw.length > 4096) return null;
  try {
    const d = schema.parse(JSON.parse(raw));
    if (
      (d.asked && d.found.length < 6) ||
      (d.reflection && d.found.length !== 10) ||
      (d.follower !== null && !d.found.includes(d.follower))
    )
      return null;
    let replay = fresh();
    for (const id of d.found) {
      if (replay.found.length === 6) replay.asked = d.asked;
      const next = keep(replay, id);
      if (next === replay) return null;
      replay = next;
    }
    return d;
  } catch {
    return null;
  }
}
export function storageKey(scope: string, upper: boolean) {
  return (
    "brightboost:lantern:v1:" +
    (upper ? "g35:" : "k2:") +
    encodeURIComponent(scope)
  );
}
export const finishResult = (s: Draft) => ({
  gameKey: "lantern_grove",
  score: 1,
  total: 1,
  streakMax: 0,
  roundsCompleted: 3,
  gameSpecific: {
    examples: examples(s).length,
    revisions: s.revisions,
    reflection: s.reflection,
  },
});

export function practicePair(found: readonly number[], target: Friend) {
  return found.some(
    (i) => animals[i].coat === target.coat && animals[i].crown === target.crown,
  );
}

/** Only test encounters count. Revisiting an unsolved friend never adds a case. */
export function pairCounts(ids: readonly number[]) {
  const tested = [...new Set(ids)].filter((i) => !isExample(i));
  const distinct = new Set(
    tested.map((i) => animals[i].crown + "/" + animals[i].coat),
  ).size;
  return { distinct, repeated: tested.length - distinct };
}
