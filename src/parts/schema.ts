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
  from: z.number().optional().describe('From recording second'),
  to: z.number().optional().describe('To recording second'),
  mode: z.enum(['cover', 'blur']).optional(),
  color: zColor().optional().describe('Cover colour'),
})

// [from, to] in recording seconds.
export const clipSchema = z.tuple([z.number().min(0), z.number().min(0)])

// snapcn screen-recording's CameraMove, with the focus (x, y) in recording coordinates instead of 0–1.
export const bleedMoveSchema = z.object({
  at: z.number().int().min(0).describe('Part frame'),
  duration: z.number().int().min(0).optional().describe('Frames'),
  zoom: z.number().min(0.1).optional(),
  x: z.number().optional().describe('Focus x, recording px'),
  y: z.number().optional().describe('Focus y, recording px'),
})

// A highlight over footage: an accent wash drawn left to right at frame `at`, released at `to`.
export const markSchema = rectSchema.extend({
  at: z.number().int().min(0).describe('Drawn from part frame'),
  to: z.number().int().min(0).optional().describe('Released at part frame'),
})

// A piece of one frame of a recording: the region (x, y, w, h), placed at (px, py) on the card.
export const pieceSchema = rectSchema.extend({ px: z.number().optional(), py: z.number().optional() })

export const bleedSchema = z.object({
  src: z.string().describe('Recording id (public/<id>/footage.mp4) or a still under public/'),
  clips: z.array(clipSchema).optional().describe('Recording seconds, back to back; the last holds'),
  from: z.number().optional().describe('One clip from (default: the first mark)'),
  to: z.number().optional().describe('One clip to (default: the end)'),
  page: rectSchema.optional().describe('The part of the recording to show'),
  scale: z.number().positive().optional().describe('Footage px per coordinate'),
  fill: zColor().optional().describe('Below a short page'),
  camera: z.union([z.array(bleedMoveSchema), z.literal('auto')]).optional(),
  redact: z.array(regionSchema).optional(),
  marks: z.array(markSchema).optional(),
  cursor: z.boolean().optional().describe('Click cursor from events.json'),
  background: zColor().optional(),
})

export const liftSchema = z.object({
  src: z.string().describe('Recording id'),
  t: z.number().min(0).describe('Recording second it is frozen on'),
  pieces: z.union([pieceSchema, z.array(pieceSchema)]),
  box: z.object({ x: z.number(), y: z.number(), w: z.number().positive() }).describe('Card position and width, frame px'),
  scale: z.number().positive().optional(),
  label: z.string().optional(),
  at: z.number().int().min(0).optional().describe('Part frame the card arrives'),
  ring: z.boolean().optional(),
  redact: z.array(regionSchema).optional(),
  rise: z.tuple([z.number(), z.number()]).optional().describe('Arrives from this offset, px'),
  background: zColor().optional(),
})

export type Rect = z.infer<typeof rectSchema>
export type BleedMove = z.infer<typeof bleedMoveSchema>
export type Mark = z.infer<typeof markSchema>
export type Piece = z.infer<typeof pieceSchema>
