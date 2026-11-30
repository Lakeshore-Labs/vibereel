# Video Vibe

Video Vibe makes product films from reusable scenes. A project supplies its browser actions, scene compositions, brand, narration, and audience cuts. Shared code records the browser with Playwright, generates narration and word timings, and assembles the cuts for Remotion Studio, MP4 export, or an embedded player.

[Appbox](projects/appbox/README.md) is the first project. Its existing film includes seven audience cuts, individual scenes, and the hero loop. The media from the shipped site is included so you can render it from a fresh clone.

## Start a film

From the Video Vibe checkout, scaffold a project and open its first cut in Remotion Studio.

```sh
pnpm new atlas
pnpm install
pnpm --dir projects/atlas studio
pnpm --dir projects/atlas render tour out/tour.mp4
```

The new directory contains the [starter project](projects/_template). Its example beat renders immediately with a system font. Edit `brand.json`, add beats in `src/beats.tsx`, and choose their order in `src/versions.ts`. To add real footage, set `HOST_ORIGIN` and run `pnpm --dir projects/atlas record demo`. To generate the included line, add your ElevenLabs voice settings to `brand.json` and run `pnpm --dir projects/atlas voice demo`. When moving the generated project to another repository, replace the workspace dependency with the private package build below.

## Use Video Vibe in another repository

Use Node 22.18 or newer and pnpm 10. To install a private build from a checkout, run `pnpm install --frozen-lockfile` and `pnpm pack --pack-destination /tmp` in Video Vibe. In the film project's directory, run:

```sh
pnpm add /tmp/lakeshore-labs-video-vibe-0.1.0.tgz react@19.3.0 react-dom@19.3.0 remotion@4.0.535
pnpm add -D @remotion/cli@4.0.535
```

Create `src/index.tsx` in the film project. This example uses a system font and runs without footage or voice credentials.

```tsx
import { registerRoot } from 'remotion'
import { beat } from '@lakeshore-labs/video-vibe/film'
import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { Headline } from '@lakeshore-labs/video-vibe/parts'
import { createFilmStyle } from '@lakeshore-labs/video-vibe/style'

const style = createFilmStyle({ fps: 24, palette: { accent: '#2764ca' } })
const intro = beat('intro', 'Introduction', '', () => [{
  len: style.sec(3),
  el: <Headline lines={['Meet *Atlas*']} x={96} y={250} />,
}], [])
const { Compositions } = createComposition({ beats: { intro }, versions: { tour: ['intro'] }, style })
registerRoot(Compositions)
```

Run `pnpm exec remotion studio src/index.tsx` to preview or `pnpm exec remotion render src/index.tsx tour out/tour.mp4` to encode the cut. An embedded Remotion Player can use `Video` and `metadata` from the same `createComposition` result. The project owns its media directory, cut IDs, and any additional compositions.

For actual footage, place a default async function in `beats/<id>/record.mjs` and call `pnpm exec video-vibe-record . <id>`. It receives `{ page, origin, click, mark, type, wait }`. Set `HOST_ORIGIN` to the target or configure `"videoVibe": { "origin": "https://your-app.example" }` in the film project's package.json. The environment takes precedence. Supply a Playwright storage state for authenticated screens. Use `Shot` for the recording, `Panel` to crop a region, and `style.atRec` or `style.shotLen` to place a cue or time the shot.

For voice, supply `brand.json` with the ElevenLabs `voice` settings, write the script in `beats/<id>/vo.txt`, and run `pnpm exec video-vibe-voice . <id>`. A part's `say` phrase places that audio on the timeline. Set `caption: true` to show the timed words. Once recorded, MP4 rendering and the Player use the saved assets.

## Work on the library and the Appbox film

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm --dir projects/appbox studio
pnpm --dir projects/appbox render beat-intro out/intro.mp4
```

Run `pnpm build` after editing library code to refresh the JavaScript and types used by workspace projects. The tests need Playwright's Chromium and FFmpeg. `CHROME_PATH` selects an installed Chromium executable for capture and the external-project render. Appbox uses Google Fonts. Its desktop checkout is needed only when recording new footage against its own host.

## Project layout

- `projects/appbox/` contains the original film, browser recording host, raw narration text, brand, recordings, and ordered lists of scenes for each audience.
- `scripts/record.mjs` reads a project's `beats/<id>/record.mjs`. Its default export receives Playwright's page, the target origin, and helpers for timed events. It writes footage and events under `public/<id>/`. Set `HOST_ORIGIN` for a running app, `PLAYWRIGHT_STORAGE_STATE` for a saved browser session, or `CHROME_CHANNEL=chrome` to use installed Chrome.
- `scripts/voice.mjs` reads `beats/<id>/vo.txt` or `vo.<variant>.txt` and the project's voice settings in `brand.json`. It stores each MP3, transcript, and generation metadata beside the footage. Capturing video or rendering a film does not call the voice service.
- `src/film.ts` resolves named beats and their narration for each audience cut. `src/timeline.ts` times each phrase against the composition. `src/components/` holds the shared visual components.

Both production commands take a project directory. For example, `pnpm record projects/appbox ask` records a single scene and `pnpm voice projects/appbox ask:standalone` generates its alternate line. Recording uses FFmpeg. New voice generation uses the project's ElevenLabs voice and the API key supplied through the environment.

## Inputs and outputs

| Operation | Project supplies | Video Vibe produces |
| --- | --- | --- |
| Record a scene | Target URL, Playwright actions, optional saved session | `public/<id>/footage.mp4` and `events.json` with times and click positions |
| Narrate a scene | Text, voice settings, and an API key for new takes | MP3, word-timed transcript, and cache metadata per scene and line variant |
| Assemble a cut | Named scenes with React visuals and phrase cues, ordered scene IDs, frame rate and timing settings | Resolved footage events, narration, music and duration for a Remotion composition |
| Deliver the film | A project composition and its assets | An MP4 via Remotion, or a project-specific module and media for a web player |

A project can live in this workspace or supply its path to the recording and voice commands. Projects import `beat` and `createFilm` from `@lakeshore-labs/video-vibe/film`, and `createTimeline` from `@lakeshore-labs/video-vibe/timeline`. A beat names its footage sources and returns its visual parts. An audience cut is an ordered list of beat IDs with an optional narration variant, such as `ask:standalone`. The [external test film](tests/fixtures/film.tsx) shows a complete recording-backed composition. The [Appbox composition](projects/appbox/src/Root.tsx) adds its branded backdrop, fonts, and site hero.

The application owns login, demo data, and the screens being filmed. The film project owns what the viewer sees and hears, including branding, camera choices, and which scenes belong in each cut. The website owns playback controls and deployment. A site that consumes the Appbox distribution needs its runtime dependencies and web media. It can build and play the film without the recording host or voice credentials.
