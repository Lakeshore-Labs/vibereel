// Every connection's real logo, one lookup for the video and the host: Simple Icons' marks (CC0) by
// path and brand colour, and for vendors Simple Icons no longer carries, their official GitHub avatars.
import { siClaudecode, siDeepseek, siHuggingface, siMeta, siMistralai, siOllama, siQwen, siVllm, siAirtable, siAnthropic, siAsana, siAtlassian, siCircleci, siClaude, siCloudflare, siConfluence, siDatadog, siFigma, siGithub, siGitlab, siGmail, siGooglecalendar, siGrafana, siHubspot, siIntercom, siJira, siLinear, siMiro, siNeon, siNetdata, siNotion, siPagerduty, siPaypal, siPosthog, siPostman, siPrisma, siSentry, siShopify, siStripe, siSupabase, siTodoist, siVercel, siWebflow, siZapier, siZoom, siDocker, siKubernetes, siPostgresql, siLinux, siFacebook, siInstagram, siGoogle, siMessenger, siWhatsapp, siTiktok, siX, siThreads, siGooglemaps, siTrustpilot, siYelp, siRaspberrypi, siGo, siGit, siReact, type SimpleIcon } from 'simple-icons'
import type { ComponentType, CSSProperties } from 'react'
import avalara from './avalara.png'
import aws from './aws.png'
import azure from './azure.png'
import openai from './openai.png'
import canva from './canva.png'
import composio from './composio.png'
import deepwiki from './deepwiki.png'
import gemini from './gemini.png'
import googlecloud from './googlecloud.png'
import googleworkspace from './googleworkspace.png'
import linkedin from './linkedin.png'
import monday from './monday.png'
import salesforce from './salesforce.png'
import slack from './slack.png'
import microsoft from './microsoft.png'
import okta from './okta.jpg'

export type Brand = { name: string; color: string; path?: string; image?: string }

const mark = (name: string, i: SimpleIcon): Brand => ({ name, color: `#${i.hex}`, path: i.path })
const avatar = (name: string, color: string, image: string): Brand => ({ name, color, image })

export const brands: Record<string, Brand> = Object.fromEntries([
  mark('Stripe', siStripe), mark('Jira', siJira), mark('Sentry', siSentry), mark('Notion', siNotion), mark('Linear', siLinear),
  mark('Zapier', siZapier), mark('Figma', siFigma), mark('Grafana', siGrafana), mark('PayPal', siPaypal), mark('Airtable', siAirtable),
  mark('Miro', siMiro), mark('GitLab', siGitlab), mark('Webflow', siWebflow), mark('Confluence', siConfluence), mark('Atlassian', siAtlassian),
  mark('HubSpot', siHubspot), mark('GitHub', siGithub), mark('Gmail', siGmail), mark('Google Calendar', siGooglecalendar), mark('Todoist', siTodoist),
  mark('CircleCI', siCircleci), mark('Netdata', siNetdata), mark('Neon', siNeon), mark('Prisma', siPrisma), mark('Vercel', siVercel),
  mark('Cloudflare', siCloudflare), mark('Zoom', siZoom), mark('Supabase', siSupabase), mark('Postman', siPostman), mark('Asana', siAsana),
  mark('Intercom', siIntercom), mark('Datadog', siDatadog), mark('PagerDuty', siPagerduty), mark('PostHog', siPosthog), mark('Shopify', siShopify),
  mark('Anthropic', siAnthropic), mark('Claude', siClaude),
  mark('Mistral', siMistralai), mark('Meta', siMeta), mark('DeepSeek', siDeepseek), mark('Qwen', siQwen),
  mark('Ollama', siOllama), mark('Hugging Face', siHuggingface), mark('vLLM', siVllm), mark('Claude Code', siClaudecode),
  mark('Docker', siDocker), mark('Kubernetes', siKubernetes), mark('PostgreSQL', siPostgresql), mark('Linux', siLinux), mark('Raspberry Pi', siRaspberrypi), mark('Go', siGo), mark('Git', siGit), mark('React', siReact),
  mark('Facebook', siFacebook), mark('Instagram', siInstagram), mark('Google', siGoogle), mark('Messenger', siMessenger), mark('WhatsApp', siWhatsapp),
  mark('TikTok', siTiktok), mark('X', siX), mark('Threads', siThreads), mark('Google Maps', siGooglemaps), mark('Trustpilot', siTrustpilot), mark('Yelp', siYelp),
  avatar('AWS', '#232F3E', aws), avatar('Azure', '#0078D4', azure), avatar('OpenAI', '#000000', openai), avatar('Okta', '#000000', okta),
  avatar('Slack', '#4A154B', slack), avatar('Canva', '#00C4CC', canva), avatar('Salesforce', '#00A1E0', salesforce),
  avatar('Google Workspace', '#4285F4', googleworkspace), avatar('Monday', '#FF3D57', monday), avatar('Avalara', '#FF6600', avalara),
  avatar('Composio', '#111111', composio), avatar('DeepWiki', '#111111', deepwiki),
  avatar('Gemini', '#4285F4', gemini), avatar('Google Cloud', '#4285F4', googlecloud), avatar('LinkedIn', '#0A66C2', linkedin), avatar('Microsoft', '#FFFFFF', microsoft),
].map((b) => [b.name, b]))

export const brand = (name: string): Brand => {
  const b = brands[name]
  if (!b) throw new Error(`no logo for ${name}: add it to logos/index.tsx`)
  return b
}

// A brand's tile: its mark in white on its colour, or its own avatar filling the tile.
// `img` lets Remotion pass its <Img>, which waits for the image before a frame is captured.
export function Logo({ name, size = 40, radius = 0.22, style, img: Image = 'img' }: { name: string; size?: number; radius?: number; style?: CSSProperties; img?: ComponentType<{ src: string; alt?: string; style?: CSSProperties }> | 'img' }) {
  const b = brand(name)
  const box: CSSProperties = { width: size, height: size, borderRadius: size * radius, overflow: 'hidden', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', ...style }
  if (b.image) return <span style={{ ...box, background: '#fff' }}><Image src={b.image} alt={b.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></span>
  return (
    <span style={{ ...box, background: b.color }}>
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="#fff" role="img" aria-label={b.name}><path d={b.path} /></svg>
    </span>
  )
}

// A brand's tile as an image source, for scenes that take image URLs (snapcn's count-grid, logo-assemble): its own
// avatar, or its mark in white on its colour as an SVG data URL.
// `ink`: the mark in white on that colour instead of the brand's (a quieter wall of tiles).
export const logoSrc = (name: string, ink?: string): string => {
  const b = brand(name)
  if (b.image && !(ink && b.path)) return b.image
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-7 -7 38 38"><rect x="-7" y="-7" width="38" height="38" fill="${ink ?? b.color}"/><path fill="#fff" d="${b.path}"/></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
