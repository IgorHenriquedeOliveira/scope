import { describe, it, expect } from 'vitest'
import { parseTranscript } from '../transcriptParser'

describe('parseTranscript', () => {
  it('strips WebVTT headers, cue timestamps, voice tags, and counts unique speakers', () => {
    const vtt = `WEBVTT
Kind: captions
Language: pt

00:00:01.000 --> 00:00:04.200
<v Marcos Silva>PR do checkout travado.</v>

00:00:04.500 --> 00:00:07.000
<v Marcos Silva>Precisa de revisão do Core.</v>

00:00:08.000 --> 00:00:11.000
<v Ana Paula>Vou revisar ainda hoje.</v>`

    const parsed = parseTranscript(vtt, 'daily.vtt')
    expect(parsed.speakerCount).toBe(2)
    expect(parsed.speakers).toEqual(['Marcos Silva', 'Ana Paula'])
    expect(parsed.text).toBe(
      'Marcos Silva: PR do checkout travado. Precisa de revisão do Core.\nAna Paula: Vou revisar ainda hoje.'
    )
  })

  it('strips SRT sequence numbers, comma timestamps, and inline bracketed times', () => {
    const srt = `1
00:12:04,120 --> 00:12:08,500
[00:12:04] Carlos: Redis oscilando em staging.

2
00:12:09,000 --> 00:12:12,000
(00:12:09) Mariana: Assumo a investigação.`

    const parsed = parseTranscript(srt, 'sync.srt')
    expect(parsed.speakerCount).toBe(2)
    expect(parsed.text).toBe(
      'Carlos: Redis oscilando em staging.\nMariana: Assumo a investigação.'
    )
  })

  it('handles empty or non-string input safely', () => {
    expect(parseTranscript('')).toEqual({
      text: '',
      linesCount: 0,
      speakers: [],
      speakerCount: 0,
    })
    expect(parseTranscript(null)).toEqual({
      text: '',
      linesCount: 0,
      speakers: [],
      speakerCount: 0,
    })
  })
})
