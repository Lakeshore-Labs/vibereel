import type { Beat, Word } from '@lakeshore-labs/video-vibe/film'
import { beat } from '@lakeshore-labs/video-vibe/film'
export type { Beat } from '@lakeshore-labs/video-vibe/film'
import { partsLength, timeline } from './Scene'
import branding from '../beats/branding/Beat'
import themes from '../beats/themes/Beat'
import problem from '../beats/problem/Beat'
import built from '../beats/built/Beat'
import intro from './Titles'
import os from '../beats/os/Beat'
import connect from '../beats/connect/Beat'
import ask from '../beats/ask/Beat'
import workflows from '../beats/workflows/Beat'
import people from '../beats/people/Beat'
import assistants from '../beats/assistants/Beat'
import trusted from '../beats/trusted/Beat'
import ship from '../beats/ship/Beat'
import install from '../beats/install/Beat'
import mcp from '../beats/mcp/Beat'
import infra from '../beats/infra/Beat'
import close from '../beats/close/Beat'
import devices from '../beats/devices/Beat'
import social from '../beats/social/Beat'
import combine from '../beats/combine/Beat'
import introLine from '../beats/intro/vo.txt'
import osLine from '../beats/os/vo.txt'
import brandingLine from '../beats/branding/vo.txt'
import themesLine from '../beats/themes/vo.txt'
import problemLine from '../beats/problem/vo.txt'
import builtLine from '../beats/built/vo.txt'
import connectLine from '../beats/connect/vo.txt'
import askLine from '../beats/ask/vo.txt'
import askStandaloneLine from '../beats/ask/vo.standalone.txt'
import workflowsLine from '../beats/workflows/vo.txt'
import peopleLine from '../beats/people/vo.txt'
import assistantsLine from '../beats/assistants/vo.txt'
import trustedLine from '../beats/trusted/vo.txt'
import shipLine from '../beats/ship/vo.txt'
import installLine from '../beats/install/vo.txt'
import mcpLine from '../beats/mcp/vo.txt'
import infraLine from '../beats/infra/vo.txt'
import closeLine from '../beats/close/vo.txt'
import devicesLine from '../beats/devices/vo.txt'
import socialLine from '../beats/social/vo.txt'
import combineLine from '../beats/combine/vo.txt'
import anatomy from '../beats/anatomy/Beat'
import anatomyLine from '../beats/anatomy/vo.txt'
import record from '../beats/record/Beat'
import recordLine from '../beats/record/vo.txt'
import access from '../beats/access/Beat'
import accessLine from '../beats/access/vo.txt'
import signin from '../beats/signin/Beat'
import signinLine from '../beats/signin/vo.txt'
import workspaces from '../beats/workspaces/Beat'
import workspacesLine from '../beats/workspaces/vo.txt'
import developers from '../beats/developers/Beat'
import developersLine from '../beats/developers/vo.txt'
import change from '../beats/change/Beat'
import changeLine from '../beats/change/vo.txt'
import trust from '../beats/trust/Beat'
import trustLine from '../beats/trust/vo.txt'
import yours from '../beats/yours/Beat'
import yoursLine from '../beats/yours/vo.txt'
import closeTeaserLine from '../beats/close/vo.teaser.txt'

export { FPS } from './Scene'

// A beat is its parts: designed shots, each a snapcn scene or a recording framed by one, overlapping into the next.
// `sources`: the recordings (public/<id>/) it draws on; their events reach the beat as `recs[id]`.
// `variants`: other lines for it (beats/<id>/vo.<variant>.txt); a version picks one as `<id>:<variant>`, and the
// beat plays it as `line`, with `variant` set.
export const beats = {
  intro: beat('intro', 'Intro', introLine, intro, ['os', 'workflows']),
  // The OS beat also shows the phone form, recorded on its own at phone size (public/phone/).
  os: beat('os', 'Your OS', osLine, os, ['os', 'phone']),
  branding: beat('branding', 'Your brand', brandingLine, branding),
  themes: beat('themes', 'Shells and skins', themesLine, themes),
  connect: beat('connect', 'Connect', connectLine, connect),
  // The problem has no footage: designed type and mock artefacts.
  problem: beat('problem', 'The problem', problemLine, problem, []),
  ask: beat('ask', 'Ask', askLine, ask, ['ask'], { standalone: askStandaloneLine }),
  built: beat('built', 'Built', builtLine, built),
  workflows: beat('workflows', 'Behind the scenes', workflowsLine, workflows),
  people: beat('people', 'Your people', peopleLine, people),
  assistants: beat('assistants', 'Assistants', assistantsLine, assistants),
  trusted: beat('trusted', 'Trusted assistants', trustedLine, trusted),
  ship: beat('ship', 'Ship it as a product', shipLine, ship),
  install: beat('install', 'Portable', installLine, install),
  mcp: beat('mcp', 'Use it from anywhere', mcpLine, mcp),
  devices: beat('devices', 'Devices', devicesLine, devices),
  social: beat('social', 'Social', socialLine, social),
  combine: beat('combine', 'Combine anything', combineLine, combine),
  infra: beat('infra', 'Where it runs', infraLine, infra, []),
  close: beat('close', 'Close', closeLine, close, ['close'], { teaser: closeTeaserLine }),
  anatomy: beat('anatomy', 'Under the hood', anatomyLine, anatomy),
  record: beat('record', 'On the record', recordLine, record),
  access: beat('access', 'Access', accessLine, access),
  signin: beat('signin', 'Sign-in and keys', signinLine, signin),
  workspaces: beat('workspaces', 'Workspaces', workspacesLine, workspaces, ['workspaces', 'workspaces-phone']),
  developers: beat('developers', 'For developers', developersLine, developers),
  // The teaser's quick beats, cut from the hero recording (public/hero/).
  change: beat('change', 'Change it by asking', changeLine, change, ['hero']),
  trust: beat('trust', 'Assistants you can trust', trustLine, trust, ['hero']),
  yours: beat('yours', 'Yours', yoursLine, yours, ['hero']),
}

// A beat's length is fixed by its design, the theme's pace and its voice-over's phrases, not by its recording.
export const length = (b: Beat, words?: Word[] | null) => partsLength(timeline(b.parts({ beat: b, recs: {} }), b.line, words).parts)
