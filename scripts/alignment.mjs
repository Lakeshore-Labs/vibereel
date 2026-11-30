// Word timings from ElevenLabs' character alignment (POST /v1/text-to-speech/{voice}/with-timestamps).
// `alignment` is keyed to the characters of the text as sent, so "99" stays "99" even though the voice says
// "ninety-nine"; `normalized_alignment` (the spoken form) is only a fallback. A run of non-space characters is a
// word; a run with no letter or digit (a dash) joins the word before it.
export function wordsFromAlignment(response) {
  const a = response?.alignment ?? response?.normalized_alignment
  const chars = a?.characters
  if (!Array.isArray(chars) || !chars.length) throw new Error('ElevenLabs returned no character alignment.')
  const starts = a.character_start_times_seconds
  const ends = a.character_end_times_seconds
  const words = []
  let word = null
  chars.forEach((c, i) => {
    if (/^\s*$/.test(c)) {
      word = null
      return
    }
    if (!word) {
      word = {text: '', start: starts[i], end: ends[i], type: 'word'}
      words.push(word)
    }
    word.text += c
    word.end = ends[i]
  })
  return words.reduce((out, w) => {
    const prev = out[out.length - 1]
    if (prev && !/[\p{L}\p{N}]/u.test(w.text)) {
      prev.text += ' ' + w.text
      prev.end = w.end
    } else out.push(w)
    return out
  }, [])
}
