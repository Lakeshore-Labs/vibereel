// Default takes keep their original names so existing recordings can be used without generating speech again.
export function voiceFiles(id, variant) {
  const suffix = variant ? `.${variant}` : ''
  return {
    audio: `${id}/vo${suffix}.mp3`,
    transcript: `${id}/transcript${suffix}.json`,
    metadata: `${id}/vo${suffix}.json`,
    captions: `${id}/captions${suffix}.vtt`,
  }
}
