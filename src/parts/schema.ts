// zod schemas for the full-bleed shot list. They type Bleed's and Lift's props, and give Studio's props panel a form
// for a shot (BleedStudio and LiftStudio, from ./composition): clips, page, camera moves, covers and markers as
// fields, colours with @remotion/zod-types' colour picker. Everything is in recording coordinates and seconds, or frames of the part, as in Bleed.tsx.
import { zColor } from '@remotion/zod-types'
import { z } from 'zod'

export const rectSchema = z.object({
  x: z.number().describe('Left, recording px'), y: z.number().describe('Top, recording px'),
  w: z.number().min(0).describe('Width'), h: z.number().min(0).describe('Height'),
})

// A cover or blur over footage (Redact).
export const regionSchema = rectSchema.extend({
  from: z.number().exactOptional().describe('From recording second'),
  to: z.number().exactOptional().describe('To recording second'),
  mode: z.enum(['cover', 'blur']).exactOptional(),
  color: zColor().exactOptional().describe('Cover colour'),
})

// [from, to] in recording seconds.
export const clipSchema = z.tuple([z.number().min(0), z.number().min(0)])

// snapcn screen-recording's CameraMove, with the focus (x, y) in recording coordinates instead of 0–1.
export const bleedMoveSchema = z.object({
  at: z.number().int().min(0).describe('Part frame'),
  duration: z.number().int().min(0).exactOptional().describe('Frames'),
  zoom: z.number().min(0.1).exactOptional(),
  x: z.number().exactOptional().describe('Focus x, recording px'),
  y: z.number().exactOptional().describe('Focus y, recording px'),
})

// A highlight over footage: an accent wash drawn left to right at frame `at`, released at `to`.
export const markSchema = rectSchema.extend({
  at: z.number().int().min(0).describe('Drawn from part frame'),
  to: z.number().int().min(0).exactOptional().describe('Released at part frame'),
})

// A piece of one frame of a recording: the region (x, y, w, h), placed at (px, py) on the card.
export const pieceSchema = rectSchema.extend({ px: z.number().exactOptional(), py: z.number().exactOptional() })

export const bleedSchema = z.object({
  src: z.string().describe('Recording id (.video-vibe/captures/<id>/raw.mp4), a still in the public dir, or an imported still’s URL'),
  clips: z.array(clipSchema).exactOptional().describe('Recording seconds, back to back; the last holds'),
  from: z.number().exactOptional().describe('One clip from (default: the first mark)'),
  to: z.number().exactOptional().describe('One clip to (default: the end)'),
  page: rectSchema.exactOptional().describe('The part of the recording to show'),
  scale: z.number().positive().exactOptional().describe('Footage px per coordinate'),
  fill: zColor().exactOptional().describe('Below a short page'),
  camera: z.union([z.array(bleedMoveSchema), z.literal('auto')]).exactOptional(),
  redact: z.array(regionSchema).exactOptional(),
  marks: z.array(markSchema).exactOptional(),
  cursor: z.boolean().exactOptional().describe('Click cursor from events.json'),
  background: zColor().exactOptional(),
})

export const liftSchema = z.object({
  src: z.string().describe('Recording id'),
  t: z.number().min(0).describe('Recording second it is frozen on'),
  pieces: z.union([pieceSchema, z.array(pieceSchema)]),
  box: z.object({ x: z.number(), y: z.number(), w: z.number().positive() }).describe('Card position and width, frame px'),
  scale: z.number().positive().exactOptional(),
  label: z.string().exactOptional(),
  at: z.number().int().min(0).exactOptional().describe('Part frame the card arrives'),
  ring: z.boolean().exactOptional(),
  redact: z.array(regionSchema).exactOptional(),
  rise: z.tuple([z.number(), z.number()]).exactOptional().describe('Arrives from this offset, px'),
  background: zColor().exactOptional(),
})

export type Rect = z.infer<typeof rectSchema>
export type BleedMove = z.infer<typeof bleedMoveSchema>
export type Mark = z.infer<typeof markSchema>
export type Piece = z.infer<typeof pieceSchema>
