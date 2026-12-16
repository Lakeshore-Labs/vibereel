<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/vibereel-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/vibereel-logo-light.svg">
    <img alt="vibereel" src=".github/assets/vibereel-logo-light.svg" height="72">
  </picture>
</p>

<p align="center">
  <strong>Narrated product videos of your web app, made by your coding agent.</strong>
</p>

<p align="center">
  <a href="https://github.com/Lakeshore-Labs/vibereel/tags"><img alt="Release" src="https://img.shields.io/github/v/tag/Lakeshore-Labs/vibereel?label=release&color=F0388C"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/Lakeshore-Labs/vibereel?color=7A3CF0"></a>
  <img alt="Node 22.18+" src="https://img.shields.io/badge/node-%E2%89%A522.18-FF7A45">
  <a href="https://www.remotion.dev"><img alt="Built on Remotion" src="https://img.shields.io/badge/built%20on-Remotion-0B84F3"></a>
</p>

<p align="center">
  <a href="skills/make-film/references/getting-started.md">Getting started</a> ·
  <a href="skills/film-footage/references/recording.md">Recording</a> ·
  <a href="skills/film-finish/references/narration.md">Narration</a> ·
  <a href="skills/film-build/references/composing.md">Composing</a> ·
  <a href="skills/make-film/references/cli.md">CLI</a> ·
  <a href="skills/film-build/references/library.md">Library</a>
</p>

<p align="center">
  <img alt="A few seconds of a product film made with vibereel: a title over floating storage icons, which fly into the product's file browser." src=".github/assets/hero.gif" width="800">
  <br>
  <sub>Seven seconds of the databox launch film, made with vibereel.</sub>
</p>

## What is vibereel?

vibereel turns your web app into a narrated product film. Playwright records the real app (or films your React components directly), ElevenLabs voices the narration, and the video itself is a [Remotion](https://www.remotion.dev) composition in TSX, so every frame is code you can review, edit and render again.

It ships as a plugin for **Claude Code** and **Codex**: ask your agent for a film and the `make-film` skill walks your product, films it, cuts it to the voice and improves it from what you say. Ask for the staged pipeline instead and each stage (research, script, direct, footage, build, critique, finish) is a fresh agent with its own skills, handing over files you approve in a review board.

## Quickstart

You need a Mac with Node 22.18+, pnpm 10+, Google Chrome and FFmpeg.

**1. Install the plugin**

```sh
# Claude Code
claude plugin marketplace add Lakeshore-Labs/vibereel && claude plugin install vibereel@vibereel

# Codex
codex plugin marketplace add Lakeshore-Labs/vibereel && codex plugin add vibereel@vibereel
```

Using another agent? `npx skills add Lakeshore-Labs/vibereel -g`, then add the [MCP servers](skills/make-film/references/getting-started.md#start-agents-in-the-project).

**2. Ask for a film**, from your product's folder, in a new session:

```text
Make a 60-second launch video of this app.
```

The agent sets up a vibereel project, writes a brief for you to confirm and a script, storyboard and style frames for you to approve, records the app, voices the lines, checks the cut as stills and renders `out/<video>.mp4`.

Prefer to drive it yourself? [Try it by hand in 10 minutes](skills/make-film/references/getting-started.md#try-it-by-hand-10-minutes): no app, no recording and no API key needed.

## Features

- **Real footage, not mockups.** Record your live app with Playwright, with redaction, sign-ins and an auto camera that zooms on the clicks. Or film your React components with `Live`, frame-exact.
- **Narration drives the timing.** Each beat lasts as long as its line, and visuals change on the spoken words.
- **Pay once per line.** Voice takes are cached by content: unchanged lines are never voiced (or billed) again. Draft for free with the macOS voice.
- **Plain Remotion.** A video is a TSX composition: use vibereel's parts, [snapcn](https://snapcn.dev) and shadcn components, or anything React renders. Preview in Remotion Studio.
- **Built for agents to review.** `vibereel review` turns a cut into labelled contact sheets of the frames that changed, so an agent (or you) can check a film without watching it.
- **A review board for you.** `vibereel board` shows the brief, every beat's lines and frames, and the current cut in one page; edit any line in place, leave a note on any frame, and send it all at once to whoever made that part.
- **Typed end to end.** Every file has a zod schema and a JSON Schema for editor autocomplete.

## How it works

A vibereel project is a folder of plain files, each run by the tool that understands it:

```text
recordings/*.yaml  --record-->  footage + click events  --+
narration.yaml     --voice--->  voice takes + timings   --+-->  video.tsx  --render-->  mp4
```

| File | Run by | Makes |
| --- | --- | --- |
| `recordings/<name>.yaml` | `vibereel record` (Playwright) | footage and click events |
| `videos/<slug>/narration.yaml` | `vibereel voice` (ElevenLabs, or macOS `say`) | voice takes with word timings |
| `videos/<slug>/video.tsx` | Remotion Studio, `vibereel render` | the film, `out/<video>.mp4` |
| `vibereel.config.yaml` | the videos and the tools | theme, voice and defaults |

Recordings use [webreel](https://github.com/vercel-labs/webreel)'s step vocabulary. Generated media lives in `.vibereel/` and `out/`, out of Git.

## Documentation

- **[Getting started](skills/make-film/references/getting-started.md)**: install, try it by hand, record your own app, the project layout, agent setup
- **[Script](skills/film-script/references/script.md)**: writing a film's narration and on-screen copy: the one moment, the hook, word budgets, claims
- **[Recording](skills/film-footage/references/recording.md)**: recording files, steps, sign-ins, redaction and expects
- **[Narration](skills/film-finish/references/narration.md)**: voicing lines, shared takes, pronunciations and captions
- **[Composing](skills/film-build/references/composing.md)**: beats, versions and the parts (`Bleed`, `Lift`, `Live`, `Title` and more)
- **[Command line](skills/make-film/references/cli.md)**: every `vibereel` command, and how review, render and master work
- **[Library](skills/film-build/references/library.md)**: the package's entry points and the open source projects vibereel builds on
- **[Pipeline](docs/pipeline.md)**: the optional staged pipeline: its roles, handoff files and gates
- **[Design](docs/design.md)**: why vibereel works the way it does, and what comes next

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) to build and test the library.

## License

[MIT](LICENSE) © Lakeshore Labs. vibereel renders with [Remotion](https://www.remotion.dev), which has its own [license](https://www.remotion.dev/docs/license): free for individuals and companies of up to 3 people, with a [company license](https://www.remotion.dev/docs/license/pricing) above that.
