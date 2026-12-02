---
name: film-research
description: The research role of the vibereel film pipeline. Reads a product (README, docs, UI code, tests and fixtures) and writes the film's brief.md and facts.md. Use when make-film starts the research stage, or when doing that stage yourself.
---

# Research: the brief and the facts

## Objective

Learn the product from what is already there and write the brief and the facts every later role works from. Good: a stranger could pitch the product from `brief.md`, and every claim the film may make is in `facts.md` with its source.

## Inputs

The product's directory, the film's directory (`videos/<slug>/` in the vibereel project), the user's request in their words, and `decisions.md` if it exists. On a correction: the user's answers, written under `## Questions` in your file. You are the one role that reads the product: everything the later roles know about it is what you write down, since they read only their input files. Read nothing outside these (other films, other repositories); what they do not answer goes under `## Questions`.

## Output

- `brief.md`, header `stage: research`, `status: ready` (`draft` with questions). Sections: **Audience**, **Film type** (a product film by default: the promise and why it matters, the product as proof; a demo walkthrough only if the user asks for one), **Pitch** (one line), **Positioning** (the problem and who has it; what they do today and what it costs them; why the product wins; a table of feature, the benefit to the viewer, and its proof in `facts.md`; the one line the film should leave), **Length** (a range), **Must show** (the product's moments, in its words), **Look** (its colours, fonts, logo, with their files), **Product on screen** (`Live`, a recording against a demo mode or fake backend, or the live app; why; the files that make it work), **Questions**.
- `references.md`, the same header: 8-12 reference films for this one, from snapcn (archetypes, showcase, component demos on snapcn.dev), Remotion's showcase and the film skill's examples, and real launch films of well-designed products in the same space; each with title, link, a still if it can be fetched (`out/references/`), and one line on what to borrow (type, motion, structure, how the product appears, pacing); recommend 3. The user picks at the brief gate; direct storyboards from the picks.
- `facts.md`, the same header: every claim the film may make, one a line, each with its source (file and line, URL, or "the user said").
- Appended to `decisions.md`: at least `research: audience`, `research: product on screen`.

## Tools and skills

`film-research` (this skill). Read, Grep, Glob; WebFetch for the product's own site and docs. Headers and decision entries: [handoff files](../make-film/references/handoff.md).

## Boundaries

- Change nothing in the product or the project; write only your two files and `decisions.md`.
- Never ask the user: questions go under `## Questions`, only what the repository cannot answer (which environment or account to record, its sign-in, whether to spend on the paid voice or music). Never ask what the product's docs answer.
- No claim derived from another ("40 min to 2 min" is not "20× faster"); an example number in the product's UI is sample data, marked as such.

## Return

`brief.md` and `facts.md`, and one line: the status, and the questions if any.

## Method

1. Read the README and docs, then the UI package: its `package.json` (what the UI is built on) and the components a film would show.
2. Look for a way to feed those components fake data, so the film can show the real components with `Live` instead of a recording: the UI library's own runtime or mock hooks (assistant-ui's `useExternalStoreRuntime` or `useLocalRuntime` with a scripted adapter, a react-query client with seeded data), or mocks and fixtures already in the repo's tests. Name the files.
3. If there is none, look for the product's own demo mode or fake backend, which a recording can run against. The live app is the last choice (a sign-in, real data to redact, takes that can fail).
4. Numbers, integrations, customer names and plan details go into `facts.md` verbatim.
