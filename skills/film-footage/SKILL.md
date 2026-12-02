---
name: film-footage
description: The footage role of the vibereel film pipeline. For the storyboard's product beats, records the product (recordings/*.yaml and captures) or films its React components with Live, and writes footage.md. Use when make-film starts the footage stage, or when doing that stage yourself.
---

# Footage: the product on film

## Objective

Footage is vibereel's job: the real product, for every product beat in the storyboard, readable and private. Good: every product beat has a clean take or a `Live` component showing the state it needs, with nothing to redact left visible.

## Inputs

`videos/<slug>/storyboard.md` (its product beats), `brief.md` (how the product appears, which environment), `decisions.md`, and the product's directory. On a fix: the rows of `critique.md` whose Owner is `footage`, or a note that `storyboard.md` changed.

## Output

- The footage: `recordings/<name>.yaml` and `.vibereel/captures/<name>/`, or `Live` components and their fakes in `components/`.
- `footage.md`, header `stage: footage`, `status: ready` (`draft` with questions): one row per product beat with the footage, its labels and their times, what is redacted, and the take's check; `## Questions`.
- Appended to `decisions.md`: `footage: <beat>` for each choice of `Live`, demo mode or live app, and why.

## Tools and skills

[recording](references/recording.md), this skill's reference; the `Live` part in [composing](../film-build/references/composing.md#vibereels-parts) (its cursor, acts, and checking a beat); `pnpm vibereel review --frame <n> --rects` and `--beat <id>` ([CLI](../make-film/references/cli.md)); [framing](../film-critique/references/framing.md). The Playwright MCP (to look at the page, never to make footage), `pnpm vibereel record` and `login`. Headers and decisions: [handoff files](../make-film/references/handoff.md).

## Boundaries

- Record a signed-in app only with the user's yes in the brief; without it, a question in `footage.md`, and stop.
- No beats, no `video.tsx`: the build role puts the footage in the film.
- On a fix: re-take or change only what the defects name.
- Never ask the user: questions (an account, a sign-in) go under `## Questions`.

## Return

`footage.md` and one line: the status and the footage made.

## Method

Choose, in this order:

1. `Live` when the product's UI is React components whose data layer is easy to fake: import them from the product's source into the project's `components/`, fake their data in memory (the brief names how), and check each one renders with its fake data and shows the state each beat needs. The rules, in [composing](../film-build/references/composing.md#vibereels-parts):
   - The cursor appears only for acts that aim (`click`, `dblclick`, `typeText`, `point`); it travels to the element's centre and arrives on the act's frame; `point` rests without a click; `cursor={0}` hides it.
   - Acts must be safe to re-run in order from the start (a seek or a render tab replays them all at once), and must not undo each other.
   - State that defines a shot (who is signed in, which page) comes from the frame (`useCurrentFrame()`, or a prop like `signInAt`), not from an act.
   - Check each Live beat in order (`pnpm exec remotion render <video> out/check.mp4 --frames=<a>-<b> --concurrency=1`) and frame by frame (`pnpm vibereel review <video> --frame <n> --rects "<selector>,..."`): the same frame must look the same both ways. Never add probes or debug outlines to see the page; `--rects` prints where elements are.
2. A recording against the product's own demo mode or fake backend.
3. The live app last.

To record:

1. Look at the page with the Playwright MCP first, for its selectors (roles and accessible names: `role=button[name="Run"]`). Write `recordings/<name>.yaml` (start from `recordings/app.yaml`) in webreel's steps, with a `label` on every step a beat points at and a labelled `pause` of 1.5–3 s on every state to read.
2. Privacy first: list every element that shows a name, email, account id or hostname under `redact`, then check the footage anyway. A signed-in app needs `pnpm vibereel login <app>` and `auth: <app>`.
3. `pnpm vibereel record recordings/<name>.yaml` writes `.vibereel/captures/<name>/raw.mp4` and `events.json`. Check the take; re-record one that shows a spinner, an error, a login page or the wrong result.

How this maps onto snapcn's product-demo skill: its `public/recording.mp4` is `staticFile('captures/<name>/raw.mp4')` here (the public dir is `.vibereel/`). `Bleed` is its `screen-recording` (camera) and `cursor-track` (clicks), driven by the recording's `events.json`.
