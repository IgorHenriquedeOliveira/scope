/**
 * Deterministic parser for raw meeting transcripts (.vtt, .srt, .txt)
 * exported from Microsoft Teams, Google Meet, and Zoom.
 */

const VTT_TIMESTAMP_LINE_RE =
  /^\s*(?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{3}\s*-->\s*(?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{3}(?:.*)?$/
const STANDALONE_CUE_INDEX_RE = /^\s*\d+\s*$/
const VTT_HEADER_LINE_RE = /^(?:WEBVTT(?:\s.*)?|Kind:\s.*|Language:\s.*|STYLE|REGION)$/i
const INLINE_BRACKET_TIME_RE = /^\s*[\[(](?:\d{1,2}:)?\d{2}:\d{2}(?:[.,]\d{1,3})?[\])]\s*[-–—:]?\s*/
const LEADING_TIME_PREFIX_RE = /^\s*(?:\d{1,2}:)?\d{2}:\d{2}(?:[.,]\d{1,3})?\s*[-–—|]\s*/
const VTT_VOICE_TAG_RE = /<v(?:\.[^>]*)?\s+([^>]+)>/gi
const HTML_TAG_RE = /<\/?[^>]+>/g

function cleanCueText(rawLine) {
  let line = rawLine.replace(/\uFEFF/g, '')

  // Convert WebVTT <v Speaker>Text</v> into "Speaker: Text"
  line = line.replace(VTT_VOICE_TAG_RE, (_, speaker) => `${speaker.trim()}: `)

  // Strip remaining VTT/HTML tags (<c>, <b>, <i>, </v>, etc.)
  line = line.replace(HTML_TAG_RE, '')

  // Strip inline timestamps such as [00:12:04] or 00:12:04 -
  line = line.replace(INLINE_BRACKET_TIME_RE, '')
  line = line.replace(LEADING_TIME_PREFIX_RE, '')

  return line.replace(/\s+/g, ' ').trim()
}

export function parseTranscript(rawContent, fileName = '') {
  if (!rawContent || typeof rawContent !== 'string') {
    return { text: '', linesCount: 0, speakers: [], speakerCount: 0 }
  }

  const normalized = rawContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const rawLines = normalized.split('\n')

  const cleanedEntries = []
  const speakerSet = new Set()
  let skipNoteBlock = false
  let lastSpeaker = null

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim()

    if (line === '') {
      skipNoteBlock = false
      continue
    }

    if (VTT_HEADER_LINE_RE.test(line)) {
      skipNoteBlock = /^STYLE|REGION$/i.test(line)
      continue
    }

    if (/^NOTE(?:\s|$)/i.test(line)) {
      skipNoteBlock = true
      continue
    }

    if (skipNoteBlock) {
      continue
    }

    if (VTT_TIMESTAMP_LINE_RE.test(line)) {
      continue
    }

    if (STANDALONE_CUE_INDEX_RE.test(line)) {
      const nextLine = rawLines[i + 1]?.trim() || ''
      if (
        VTT_TIMESTAMP_LINE_RE.test(nextLine) ||
        fileName.toLowerCase().endsWith('.srt') ||
        fileName.toLowerCase().endsWith('.vtt')
      ) {
        continue
      }
    }

    const cleaned = cleanCueText(line)
    if (!cleaned) continue

    // Detect "Speaker Name: Utterance" pattern
    const speakerMatch = cleaned.match(/^([^:]{2,48}):\s+(.+)$/)
    if (speakerMatch) {
      const speaker = speakerMatch[1].trim()
      const utterance = speakerMatch[2].trim()

      if (!speaker.includes('http') && !/^\d+$/.test(speaker)) {
        speakerSet.add(speaker)
        if (lastSpeaker === speaker && cleanedEntries.length > 0) {
          cleanedEntries[cleanedEntries.length - 1] += ` ${utterance}`
        } else {
          cleanedEntries.push(`${speaker}: ${utterance}`)
          lastSpeaker = speaker
        }
        continue
      }
    }

    if (
      cleanedEntries.length > 0 &&
      lastSpeaker &&
      cleanedEntries[cleanedEntries.length - 1] === `${lastSpeaker}:`
    ) {
      cleanedEntries[cleanedEntries.length - 1] = `${lastSpeaker}: ${cleaned}`
      continue
    }

    if (cleanedEntries[cleanedEntries.length - 1] !== cleaned) {
      cleanedEntries.push(cleaned)
      lastSpeaker = null
    }
  }

  const speakers = Array.from(speakerSet)
  return {
    text: cleanedEntries.join('\n'),
    linesCount: cleanedEntries.length,
    speakers,
    speakerCount: speakers.length,
  }
}
