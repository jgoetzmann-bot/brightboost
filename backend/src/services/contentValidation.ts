// Imported by validators that also participate in the frontend type check.
// Keep this contract independent of compiled server dependencies.
export type ContentValidation = { ok: true } | { ok: false; error: string };
