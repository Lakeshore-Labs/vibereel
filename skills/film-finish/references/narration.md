# Narration

[README](../../../README.md) · [Getting started](../../make-film/references/getting-started.md) · [Recording](../../film-footage/references/recording.md) · [Narration](narration.md) · [Composing](../../film-build/references/composing.md) · [CLI](../../make-film/references/cli.md) · [Library](../../film-build/references/library.md)

`videos/<slug>/narration.yaml` holds each beat's line, by beat id (`<beat>.<variant>` for a variant line):

```yaml
intro: Every gold table traces back to the raw files it came from.
```

`vibereel voice [video ...]` voices every line, or only the named videos' lines. It first reports every line, `unchanged` or `to voice` (once, however many videos say it), with the characters it will cost; without `ELEVENLABS_API_KEY` it stops there, having spent nothing. Each line becomes `.vibereel/tts/<hash8>.mp3` and `.json`. The JSON holds the text, word timings, provider, voice, model and ElevenLabs history item. `tts/<video>/takes.json` names each of the video's lines' take for the current config; the video plays that take and no other.

- `<hash8>` is from sha256 of the line after pronunciations, plus the provider, voice, model and settings (`takeName` in `/node`). Takes are shared across the project: a line several videos say (an intro in every audience cut) is voiced and paid once. An unchanged line is never voiced again, and reverting the config names the earlier take again for free.
- Takes from before they were shared, `tts/<video>/<key>-<hash8>.*`, have the same hash: `voice` moves them to `tts/<hash8>.*` and renames them in `takes.json`, for free.
- `--draft` uses macOS `say` (`SAY_VOICE`, `SAY_RATE`) for free. A draft is not made for a line whose named take is a paid take of the same text.
- `--preflight` checks the voice and plan without spending credits.
- `--restore <video>/<key>` downloads the current paid take's audio again from its history item, for 0 credits.

Configure the voice in `vibereel.config.yaml`:

```yaml
voice:
  id: $ELEVENLABS_VOICE_ID
  model: eleven_multilingual_v2
  settings: { stability: 0.5, similarity_boost: 0.8 }   # the API's names
  pronunciations: [{ string_to_replace: SQL, alias: sequel }]
```

Pronunciations become an ElevenLabs pronunciation dictionary, cached in `.vibereel/tts/pronunciation.json`. Only lines that contain a changed word are voiced again.

`vibereel captions [video ...]` writes a WebVTT file beside each current take, paged with `@remotion/captions`. Cue times are seconds of the take.
