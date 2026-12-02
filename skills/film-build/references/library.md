# The library

[README](../../../README.md) · [Getting started](../../make-film/references/getting-started.md) · [Recording](../../film-footage/references/recording.md) · [Narration](../../film-finish/references/narration.md) · [Composing](composing.md) · [CLI](../../make-film/references/cli.md) · [Library](library.md)

vibereel is one package, `@lakeshore-labs/vibereel`, with subpath exports. Projects made with `vibereel init` depend on it from Git.

| Entry | Contains | Runs in |
| --- | --- | --- |
| `@lakeshore-labs/vibereel` | where the generated files are and their types (`events.json`, voice takes); the config and narration schemas (zod/mini) | browser and Node |
| `/parts`, `/composition`, `/film`, `/style`, `/timeline`, `/theme`, `/components/<name>` | parts, compositions, cue timing, style | browser and Node |
| `/studio` | `BleedStudio`, `LiftStudio` and their shot schemas, for Studio's props panel | browser (Studio) |
| `@lakeshore-labs/vibereel/node` | the recorder and step runner, sign-in, voice, captions, render, review, master, `readRecording`, the CLI; the schemas of recording files, `events.json` and voice takes | Node |

The browser entries reach no Node built-in, Playwright or ElevenLabs, and read no `process.env`. `tests/boundary.test.mjs` bundles them with esbuild for the browser to enforce it, and checks that what a Player bundles (all but `/studio`) has no Mediabunny or full zod. `tsconfig.json` type-checks them without Node's types. The build writes JSON Schemas for the config, recordings, includes and narration to `dist/`, for editor autocomplete.

## Files and schemas

Every file has a zod schema. The tools parse each file they read or write, and a bad file is named with its issue. A video reads the files the tools wrote as their types, and parses the config and narration with zod/mini, so a Player bundles no full zod.

## What we adopted

| Upstream | Used for | Licence |
| --- | --- | --- |
| [Remotion](https://www.remotion.dev) (`remotion`, `captions`, `google-fonts`, `layout-utils`, `mac-cursors`, `sfx`, `zod-types`) | Composition, rendering, Studio, footage playback, captions, fitted titles, cursor, click sound | [Remotion License](https://www.remotion.dev/docs/license): free for individuals and companies of up to 3 people; a larger company needs a [company licence](https://www.remotion.dev/docs/license/pricing). |
| [Playwright](https://playwright.dev) | Recording (`page.screencast`), masking, sign-ins | Apache-2.0 |
| [webreel](https://github.com/vercel-labs/webreel) | The recording step vocabulary (`click`, `type`, … `text`/`selector`/`within`, `label`, `include`) | Apache-2.0 |
| [zod](https://zod.dev), [yaml](https://eemeli.org/yaml) | Every file's schema and JSON Schema; reading YAML | MIT, ISC |
| [ElevenLabs SDK](https://github.com/elevenlabs/elevenlabs-js) | Speech with character timings, pronunciation dictionaries, history downloads | MIT; the API is paid per character |
| [snapcn](https://snapcn.dev) (`screen-recording`, `cursor-track`, `word-captions`, `phone-frame`, `pulsing-border`, vendored in `src/components/snap-cn` with `src/lib/snap-cn-ui`) | Camera track, cursor, captions, phone frame, pulsing border | MIT (free components) |
| [OpenScreen](https://github.com/getopenscreen/openscreen) zoom planner, ported to `src/auto-camera.ts` | `camera="auto"`, `autoCamera` | MIT, © 2025 Siddharth Vaddem, © 2025–2026 OpenScreen contributors (notice kept in the file) |
| [Paper Shaders](https://github.com/paper-design/shaders), [culori](https://culorijs.org), [Lucide](https://lucide.dev) | `pulsing-border`, snapcn colours, the address bar icon | Apache-2.0, MIT, ISC |
