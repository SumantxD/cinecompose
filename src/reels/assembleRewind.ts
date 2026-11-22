/// <reference types="node" />
import path from 'node:path'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

type Run = (command: string, args: string[]) => Promise<{ out: string; error: string }>
type Segment = { video: string; frames: number; speed?: number; rewind?: boolean; label?: string }

/** Compiles real captured scene excerpts. The reverse path is an editorial event, not a game rewind. */
export async function assembleRewind(job: string, input: Record<string, unknown>, run: Run) {
  assert(job.startsWith('house-rewind-'), 'Use a House decision-Reel job.')
  const plan = input.plan as Record<string, unknown> | undefined
  assert(plan?.schemaVersion === 1 && plan?.episodeId === 'house-in-rain', 'Only the House decision plan is accepted.')
  assert(Array.isArray(input.report) && input.report.some((item: { realChoice?: number }) => item.realChoice === 0) && input.report.some((item: { realChoice?: number }) => item.realChoice === 1), 'Both real choice branches must be recorded.')
  assert(input.fullDeathSequenceIncluded === false && input.rewindUsesMutedDialogue === true)
  const chunks = input.chunks as Segment[]
  assert(Array.isArray(chunks) && chunks.length === 5, 'Expected warning, reverse, correct choice, decision and end clips.')
  const sources = chunks.map(chunk => {
    const file = path.basename(String(chunk.video))
    assert(/^house-rewind-[\w-]+\.mp4$/.test(file) && existsSync(path.resolve('exports', file)), 'A captured source clip is missing.')
    assert(Number.isInteger(chunk.frames) && chunk.frames >= 1 && chunk.frames <= 1800)
    return { ...chunk, frames: chunk.frames, file: path.resolve('exports', file), speed: chunk.rewind ? chunk.speed : 1 }
  })
  assert(sources.filter(chunk => chunk.speed === 2).length === 1, 'The Reel needs one two-times reverse segment.')
  const decode = async (file: string) => {
    const probe = JSON.parse((await run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file])).out)
    const video = probe.streams.find((stream: { codec_type: string }) => stream.codec_type === 'video'), audio = probe.streams.find((stream: { codec_type: string }) => stream.codec_type === 'audio')
    assert(video?.width === 720 && video.height === 1280 && video.r_frame_rate === '30/1')
    assert(audio?.codec_name === 'aac' && audio.channels === 2)
    return { video, audio, probe }
  }
  let expectedFrames = 0
  for (const source of sources) {
    const probe = await decode(source.file)
    assert.equal(Number(probe.video.nb_frames), source.frames, 'Source frame count changed before assembly.')
    expectedFrames += source.speed === 2 ? Math.floor(source.frames / 2) : source.frames
  }
  assert(expectedFrames <= 1800, 'Keep the decision Reel within sixty seconds.')
  const filters = sources.map((source, index) => {
    const frames = source.speed === 2 ? Math.floor(source.frames / 2) : source.frames
    const video = source.speed === 2
      ? `reverse,setpts=PTS-STARTPTS,setpts=0.5*PTS,fps=30`
      : 'setpts=PTS-STARTPTS,fps=30'
    const audio = source.speed === 2 ? `areverse,atrim=duration=${frames / 30},asetpts=PTS-STARTPTS` : `atrim=duration=${frames / 30},asetpts=PTS-STARTPTS`
    return `[${index}:v:0]${video}[v${index}];[${index}:a:0]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,${audio}[a${index}]`
  }).join(';')
  const chain = filters + ';' + sources.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${sources.length}:v=1:a=1[v][a]`
  const output = path.resolve('exports', `${job}.mp4`)
  assert(!existsSync(output), 'Preserve the existing Reel; choose a new output name.')
  await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-threads', '2', ...sources.flatMap(source => ['-i', source.file]), '-filter_complex_threads', '1', '-filter_complex', chain, '-map', '[v]', '-map', '[a]', '-r', '30', '-c:v', 'libx264', '-preset', 'fast', '-crf', '19', '-maxrate', '6M', '-bufsize', '12M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-frames:v', String(expectedFrames), '-movflags', '+faststart', '-metadata', 'title=THE HOUSE THAT CHOOSES: Listen this time', '-metadata', 'comment=Family House by vinish.dev, CC BY 4.0. Real wrong/right choice branches; two-times visual rewind with dialogue suppressed in reversal. House detail SFX await listening review.', output])
  const finalProbe = await decode(output), video = finalProbe.video
  assert.equal(Number(video.nb_frames), expectedFrames, 'Assembled Reel has a frame-count mismatch.')
  await run('ffmpeg', ['-v', 'error', '-i', output, '-f', 'null', '-'])
  return { url: `/__reel/file?job=${job}.mp4`, file: `exports/${job}.mp4`, frames: expectedFrames, duration: expectedFrames / 30, probe: finalProbe.probe, plan, report: input.report, sourceChunks: sources.map(({ file, ...source }) => ({ ...source, file: path.relative(process.cwd(), file) })), noDeathSequence: true, speechMutedDuringReversal: true, candidateVoiceAssignment: false, listeningApproved: false }
}
