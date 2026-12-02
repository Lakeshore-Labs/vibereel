---
name: film-direct
description: The direct role of the vibereel film pipeline. From brief.md and script.md, writes storyboard.md - per beat a snapcn component, or product footage in a snapcn scene, with frames, camera and what was searched. Use when make-film starts the direct stage, or when doing that stage yourself.
---

# Direct: the storyboard

## Objective

Decide what every beat looks like, so the build role only has to make it. Good: every non-product beat is a snapcn component from the index, every product beat is the real product framed on its one moment, and nothing is a layout of your own.

## Inputs

`videos/<slug>/brief.md`, `script.md` and `decisions.md`. On a fix: the rows of `critique.md` whose Owner is `direct`, or a note that `script.md` changed (then update only the beats it touches).

## Output

- `storyboard.md`, header `stage: direct`, `status: ready` (`draft` with questions): the film skill's beat table, one row per beat of `script.md`, with **Beat**, **Component**, **Frames**, **Footage**, **Motion**, **Searched**; `## Style frames`: the 3-4 beats and frames that show the look (the title, the one moment, the close); `## Questions`.
- Appended to `decisions.md`: `direct: film skill`, and a `direct: <beat>` entry for each beat where you chose between components or shots.

## Tools and skills

Read each in full, with the files it points to (the components index is their catalogue, not a substitute):

- `snapcn`, then its `references/anatomy.md`, `references/archetypes/index.md` (and the archetype it routes you to) and `references/components/index.md`.
- The film skill for the brief's film type: `remotion-launch-video` for a product film (the default), `remotion-explainer-video` for an explainer, `remotion-product-demo` only for a walkthrough; `remotion-motion-graphics`, `remotion-kinetic-typography` and `remotion-logo-animation` for those beats.
- [framing](../film-critique/references/framing.md): how critique will judge a product beat.
- `references.md`: the references the user picked. Storyboard from them first.
- snapcn's own references before storyboarding: `references/archetypes/index.md` and the matching archetype, `references/components/index.md` and each chosen component's page (snapcn.dev, `.md`), `anatomy`, `design`, `motion-principles`, `anti-patterns`; and the film skill's example composition.
- shadcn's CLI, run from the project directory (the one with `components.json` and `vibereel.config.yaml`), to search and read snapcn: `npx shadcn@4.23.1 search @snapcn -q "<words>"` (`-l`, `-o` to page) and `npx shadcn@4.23.1 view @snapcn/<name>`. The shadcn MCP does the same when the session started in the project; started anywhere else it does not know `@snapcn`, so use the CLI. Read, Grep, Glob, Write, Edit. Headers and decisions: [handoff files](../make-film/references/handoff.md).

## Boundaries

- No code, no installs, no recordings: write only `storyboard.md` and `decisions.md`. The shell is for shadcn's `search` and `view`, nothing else.
- Never a component name that is not in the index; never your own layout around footage (a headline beside a card, a custom frame): that is what snapcn is for. A component of your own only when none fits, said why in Searched.
- On a fix: change only the beats the defects or the script change touch.
- Never ask the user: what the script asks for that no shot can show goes under `## Questions`.

## Return

`storyboard.md` and one line: the status, the film skill followed, the components chosen.

## Method

- For every beat, search the registry (`npx shadcn@4.23.1 search @snapcn -q "<words>"` from the project, or the components index) before deciding, `view` the candidates, and say in Searched what you looked at.
- A non-product beat: one snapcn component, budgeted to its natural length for its content (the Length column, and the rule on its page).
- Every beat, product beats included, is carried by one of snapcn's showpiece components that dramatises it (e.g. `hero-launch`, `card-rail`, `orbit-gallery`, `count-grid`, `status-cycle`, `roster-grant`, `agent-steps`, `spec-sweep`, `portal-intro`, a lockup), with the product's real stills, names and words as its content; product footage appears inside it as images or cards. Captions, titles and device frames are supporting pieces, never what carries a beat.
