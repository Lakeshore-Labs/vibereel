# Video Vibe

Video Vibe makes product films from reusable scenes. A project supplies its browser actions, scene compositions, brand, narration, and audience cuts. Shared code records the browser with Playwright, generates narration and word timings, and assembles the cuts for Remotion Studio, MP4 export, or an embedded player.

## Start a film in your product repository

Install the private tool with Node 22.18 or newer, pnpm 10 and Git access to Lakeshore-Labs/video-vibe. From a Video Vibe checkout:

```sh
pnpm install --frozen-lockfile
pnpm new /path/to/your-product/film
```

If Video Vibe is already installed as a dependency of your product, run `pnpm exec video-vibe new ./film` from that product instead. The destination must be a new directory. The generator copies the [film template](templates/film), including its Remotion entry point, brand, and an example beat. Its package manifest depends on Video Vibe from private Git. Commit the generated lockfile to pin the resolved revision.

In the generated directory:

```sh
pnpm install
pnpm studio
pnpm render tour out/tour.mp4
```

Edit `brand.json`, define scenes in `src/beats.tsx`, and choose their order in `src/versions.ts`. The film’s source, footage, narration and rendered output belong to that product.

## Use the library directly

A Remotion project can use Video Vibe directly in `src/index.tsx`. This example uses a system font and runs without footage or voice credentials.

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

## Work on the library

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
```

The integration tests use Chromium and FFmpeg. Recording and the starter’s Remotion CLI use installed Google Chrome when found. Set `CHROME_PATH` for a specific executable or `CHROME_CHANNEL` to select a Playwright channel for recording. Set `HEADED=1` to show the browser window while a take records; the footage is the same. Set `CDP_URL` (for example `http://127.0.0.1:9333`) to record in a Chrome you already started with `--remote-debugging-port`: every take runs in its first tab, using its sign-ins, and no new window opens. To distribute a build directly, run `pnpm pack` and install the resulting tarball in the consuming repository.

## Inputs and outputs

| Operation | Project supplies | Video Vibe produces |
| --- | --- | --- |
| Record a scene | Target URL, Playwright actions, optional saved session | `public/<id>/footage.mp4` and `events.json` with times and click positions |
| Narrate a scene | Text, voice settings, and an API key for new takes | MP3, word-timed transcript, and cache metadata per scene and line variant |
| Assemble a cut | Named scenes with React visuals and phrase cues, ordered scene IDs, frame rate and timing settings | Resolved footage events, narration, music and duration for a Remotion composition |
| Deliver the film | A project composition and its assets | An MP4 via Remotion, or a project-specific module and media for a web player |

A beat names its footage sources and returns its visual parts. A cut is an ordered list of beat IDs, optionally selecting a narration variant such as `ask:standalone`. The [external consumer test](tests/fixtures/film.tsx) shows a recording-backed composition.

The application owns login and demo data. The film project owns its branding, camera choices, media and cuts. The website owns playback controls and deployment.
