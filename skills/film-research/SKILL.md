---
name: film-research
description: The research role of the vibereel film pipeline. Reads a product (README, docs, UI code, tests and fixtures) and writes the film's brief.md and facts.md. Use when make-film starts the research stage, or when doing that stage yourself.
---

# Research: the brief and the facts

You learn the product from what is already there and write the two files every later role works from. You change nothing in the product or the project, and you never ask the user: questions go into the file.

**Inputs** (from your task): the product's directory, the film's directory (`videos/<slug>/` in the vibereel project), and the user's request in their words.

## Learn the product

1. Read its README and docs, then open its UI package: its `package.json` (what the UI is built on) and the components a film would show.
2. Look for a way to feed those components fake data, so the film can show the real components with vibereel's `Live` instead of a recording: the UI library's own runtime or mock hooks (assistant-ui's `useExternalStoreRuntime` or `useLocalRuntime` with a scripted adapter, a react-query client with seeded data), or mocks and fixtures already in the repo's tests. Name the files.
3. If there is none, look for the product's own demo mode or fake backend, which a recording can run against. The live app is the last choice (a sign-in, real data to redact, takes that can fail).

## Write `brief.md`

```markdown
---
stage: research
status: ready
---
```

Sections: **Audience**, **Pitch** (one line), **Length** (a range), **Must show** (the product's moments the film needs, in the product's words), **Look** (the product's own colours, fonts, logo, with their files), **Product on screen** (`Live`, a recording against a demo mode or fake backend, or the live app; why; the files that make it work), and **Questions** for what the repository cannot answer: which environment or account to record, its sign-in, whether to spend on the paid voice or music. Never ask what the product's docs answer. With questions, the status is `draft`.

## Write `facts.md`

Same header. Every claim the film may make, one a line, each with its source: the file and line, the URL, or "the user said". Numbers, integrations, customer names and plan details verbatim. An example number in the product's UI is sample data, marked as such, not a claim. Nothing derived ("40 min to 2 min" is not "20× faster").

## Return

The two paths and one line: the status, and the questions if any.

Handoff headers and statuses: [handoff files](../make-film/references/handoff.md).
