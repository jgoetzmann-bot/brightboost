import {
  createSimState,
  key,
  step,
  type SimState,
} from "@shared/greatwork-engine";
import {
  createTickFrame,
  inputPhase,
  instructionPhase,
} from "@shared/greatwork-engine/tick";

/** Only inspect a completed collision. Never seek or publish through the live controller. */
export function inspectCollision(end: SimState | null) {
  if (end?.error?.kind !== "collision") return null;
  const frames = [createSimState(end.level, end.program)];
  for (let i = 0; i < end.tick; i++) frames.push(step(frames[i]));
  const f = createTickFrame(frames[end.tick - 1]);
  inputPhase(f);
  instructionPhase(f);
  const at = key(end.error.at);
  const parts = new Set<number>();
  const atoms = new Set<number>();
  for (const atom of f.atoms.values()) {
    if (key(atom.at) !== at) continue;
    atoms.add(atom.id);
    const id = f.motionOwners.get(atom.id);
    if (id !== undefined) parts.add(id);
  }
  // Two arms can pull one piece in different directions. Show both proposals.
  for (const c of f.candidates) if (key(c.at) === at) atoms.add(c.atomId);
  for (const c of f.candidates) if (atoms.has(c.atomId)) parts.add(c.partId);
  return { frames, parts, atoms };
}
