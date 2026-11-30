// The parts library: every piece a beat is made of. Each owns its layout and motion, read from src/theme.ts;
// a beat is its copy and a list of these.
export { Shot, PhoneShot, AddressBar, barHeight, shotLen, atRec, cameraOf, type Box, type Cam, type ShotProps } from './Shot'
export { Panel, ClientCard, client, type View, type PanelProps } from './Panel'
export { Eyebrow, Headline, Title, Wheel } from './Type'
export { Pop, Chip, Button, Count, CountBand, Inset, SwapLabel, Terminal, card } from './Callout'
export { Diagram, type DNode, type Edge, type Packet } from './Diagram'
export { AppHub, type HubApp } from './Hub'
export { Binary, Assemble, Target, Boundary, Node, Struck } from './Infra'
export { Gallery, type Tile } from './Gallery'
export { LogoWall } from './LogoWall'
export { Music } from './Sound'
export { EmailStack, Sheet, type Email } from './Artefacts'
// The engine's pieces a beat also names: captions and transitions.
export { Captions, Transit, OV, type Part, type BeatProps, type Kind } from '../Scene'
