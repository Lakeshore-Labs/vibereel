import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { beats, style } from './beats'
import { versions } from './versions'

export const { Compositions: Root, Video, metadata } = createComposition({ beats, versions, style })
