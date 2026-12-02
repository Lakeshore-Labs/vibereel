---
name: film-direct
description: The direct role of the vibereel film pipeline. From brief.md and script.md, writes storyboard.md - per beat a snapcn component, or product footage in a snapcn scene, with frames, camera and what was searched. Use when make-film starts the direct stage, or when doing that stage yourself.
---

# Direct: the storyboard

You decide what every beat looks like. You write no code: the build role makes exactly what the storyboard says.

**Inputs**: `videos/<slug>/brief.md` and `script.md`.

**Skills** (preloaded in Claude Code; otherwise open them by path from the project, `.claude/skills/<name>/SKILL.md` or `.agents/skills/<name>/SKILL.md`). Read each in full, with the files it points to; the components index is their catalogue, not a substitute for them:

- `snapcn`, then its `references/anatomy.md`, `references/archetypes/index.md` (and the archetype it routes you to) and `references/components/index.md`.
- `remotion-product-demo`: every vibereel film shows a product, and this is how a product beat is shot (find the one moment, push the camera in on it).
- The film skill that matches the brief, if it is not a walkthrough: `remotion-launch-video` (a launch or announcement) or `remotion-explainer-video` (a narrated explainer). `remotion-motion-graphics`, `remotion-kinetic-typography` and `remotion-logo-animation` cover those beats.
- [framing](../film-critique/references/framing.md): how a product beat is framed. The critique role judges the cut by it.

## Write `storyboard.md`

```markdown
---
stage: direct
status: ready
---
```

The film skill's beat table, one row per beat of `script.md`: **Beat**, **Component**, **Frames**, **Footage**, **Motion**, **Searched**.

- A non-product beat names one snapcn component from the index, budgeted to its natural length for its content (the Length column, and the rule on the component's page). Never a name that is not in the index.
- A product beat names its footage: `Bleed` or `Lift` over a named recording, or `Live` (as the brief says the product appears), full frame or placed in a snapcn scene (`laptop-frame`, `phone-frame`, `screen-recording` with `cursor-track`). Under Motion, its camera: the wide shot, the element it pushes in on, and when. Any headline, label or caption on it is a snapcn component too. Never design your own layout around the footage (a headline beside a card, a custom frame): that is what snapcn is for.
- For every beat, search the registry with the shadcn MCP (or the components index) before deciding, and say in Searched what you looked at. Name a component of your own only when none fits, and say why there.
- Under `## Style frames`, the 3-4 beats and frames that show the look (the title, the one moment, the close), for the user to approve as stills before the full build.
- What the script asks for that no shot can show goes under `## Questions`, with the status `draft`.

## Return

`storyboard.md` and one line: the status, the film skill followed, the components chosen.

Handoff headers and statuses: [handoff files](../make-film/references/handoff.md).
