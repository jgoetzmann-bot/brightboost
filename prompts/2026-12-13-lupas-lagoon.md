# Lupa's Lagoon

**Author** Claude · **Date** 2026-12-13 · **Pod** Experience

## Intent

Build the second Quantum specialty game after Qubit Cove. Keep the 15 core games, the five specialty games and the Data Dash retirement as they are.

## Prompt summary

Rank the 20 curriculum games on the December 12 dimensions and propose upgrades for the two weakest. Then design, build and test an original companion adventure with the feeling of exploring alongside a familiar partner, where the science is part of the action and credit never depends on a lucky reading.

## Implementation

See [the design and learning contract](../docs/games/lupas-lagoon.md). The one-qubit model and the completion check live in `shared/progression/lagoon.ts` and are used by the game and by the progress route. The mission registers as a separate Quantum activity with Qubit Cove as its prerequisite.

## Checks that could not run in the authoring workspace

Prisma engine downloads were blocked, so `prisma migrate deploy`, the seed and the `*.db.test.ts` suites did not run. The migration SQL from both trees was applied to an empty local PostgreSQL 16 with `psql` instead. The workspace had no IPv6 and no Playwright browser, so the Storybook project, the CI shell gate and the cold-route check did not run. No classroom trial has taken place.

## Follow-up

Run the database suites and `npm run verify` in CI. Review the Spanish copy and the Vietnamese and Chinese hub strings with native speakers. Observe children before treating enjoyment or learning as established.
