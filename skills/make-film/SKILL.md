---
name: make-film
description: Makes product films with vibereel, from a real app or its components, with snapcn and Remotion. Use when asked to make or change a product video, demo or launch film, or its recordings, narration, voice, music or render.
---

# Make a film

Make the whole film yourself, in one context: what you see in a render decides the next change. The user judges moving pictures, so get to a full cut fast and improve it from what they say.

## 1. Find or make the project

The project is the directory with `vibereel.config.yaml`. If there is none, make one where the user wants it (`video/` in the product's repository, or ask):

1. `pnpm dlx https://github.com/Lakeshore-Labs/vibereel/releases/download/v0.3.0/lakeshore-labs-vibereel-0.3.0.tgz init <dir>`, or `node scripts/cli.mjs init <dir>` in a vibereel checkout. [Getting started](references/getting-started.md) has the requirements.
2. `cd <dir> && pnpm install`.
3. With a snapcn Pro key in `.env` as `SNAPCN_API_KEY`: `pnpm vibereel init --pro .`. Keep that project in a private repository, since Pro's source is licensed.

Run every command from the project ([CLI](references/cli.md)).

## 2. Walk the product, then write

Open **every page of the real app** and screenshot it before writing a line. Know what the product is for, who the film is for, and which pages have something worth seeing.

Write the film as one job done from start to finish, in the order the product does it. Every line says something the viewer does not know yet: what happens, and why it matters. Open on the job itself.

Show the user the list of scenes, each with its page and its line, and settle the length, the voice and the music with them.

Done when every page is either in the film or left out for a reason you can name.

## 3. Film the product

- **The real app, whole, full frame, at the size people use it** (a 1440×810 viewport fills a 16:9 frame), navigation open. Leave out `Bleed`'s `camera`, which keeps it still; move it only when the user asks.
- [Record](../film-footage/references/recording.md) with `pnpm vibereel record a.yaml b.yaml ...`: all of them in one command use one browser. Put `expect` on every recording, `speed` on long waits, `moveTo` on what the voice is talking about, and `redact` on names, emails and hostnames.
- A state the app cannot show right now: run the product's own components with `Live` ([composing](../film-build/references/composing.md#vibereels-parts)) and sample data, and tell the user which scenes are staged.
- snapcn carries what is not the product: the title, the close, a number, a comparison. Fill its props and leave its motion as it comes.

Watch each take's footage before using it. Done when every scene shows its page loaded, with the thing its line is about on screen.

## 4. Cut it to the voice

Each scene is a beat in `videos/<slug>/video.tsx` with its line in `narration.yaml` ([composing](../film-build/references/composing.md)). Beats take their length from the voice. `pnpm vibereel voice --draft` is free and good enough to time the cut; a real voice reads at its own pace, so check the timing again after it.

## 5. Look, then show

`pnpm vibereel review <video>` renders a preview and lays its changes out as sheets; `--beat <id>` does one beat. Read them, and ask of each scene: is it loaded, readable, uncropped, and on the thing being said? Preview is half size: render full size (`pnpm vibereel render <video>`) for any cut the user will judge.

Open the cut for them and say what is staged, what is still a placeholder, and what you would fix next. When they name a problem, fix it then, and answer every question they asked.

## Ask first

Get a clear yes before spending (`voice` without `--draft` prints the characters first; music), recording with someone's sign-in, changing data in a live system, or publishing. Delete what you made in a live system when the film is done, with the user's yes.

Music: you cannot hear it. Ask for a track they like, make a short sample, and let them approve it by itself before it goes under the film ([narration](../film-finish/references/narration.md) has the voice settings).

Finish with `pnpm vibereel render <video> --master`.

## With a team of agents

Only when the user asks for the staged pipeline (research, script, direct, footage, build, critique, finish, each a fresh agent, reviewed in `vibereel board`), follow [the pipeline](references/pipeline.md) instead.
