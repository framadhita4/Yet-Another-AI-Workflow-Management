import * as carbonColors from '@carbon/colors'

const {
  blue10,
  blue20,
  blue60,
  gray10,
  gray20,
  gray30,
  gray40,
  gray60,
  gray70,
  gray80,
  gray90,
  gray100,
  green40,
  green50,
  red50,
  red60,
  teal30,
  teal50,
  white,
  yellow30,
  yellow40,
} = carbonColors as unknown as Record<string, string>

const warningLight = yellow40
const warningDark = yellow30

function hexToRgb(hex: string) {
  const normalized = hex.replace('#', '').trim()
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((c) => c + c)
          .join('')
      : normalized

  const value = Number.parseInt(full, 16)

  const r = (value >> 16) & 255

  const g = (value >> 8) & 255

  const b = value & 255
  return { r, g, b }
}

function rgba(hex: string, alpha: number) {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function rule(selector: string, vars: Record<string, string>) {
  const body = Object.entries(vars)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')
  return `${selector} {\n${body}\n}`
}

export default function CarbonThemeStyle() {
  const css = [
    rule(':root', {
      '--sea-ink': gray100,
      '--sea-ink-soft': gray70,

      '--border': gray20,
      '--line': gray20,
      '--header-bg': gray10,

      '--background': white,
      '--background-soft': gray10,
      '--foreground': gray100,

      '--paper': gray10,
      '--paper-soft': gray20,

      '--primary': blue60,
      '--primary-foreground': white,
      '--primary-08': rgba(blue60, 0.08),

      '--secondary': gray80,
      '--secondary-foreground': white,

      '--muted': gray10,
      '--muted-foreground': gray70,

      '--accent': gray10,

      '--destructive': red60,
      '--destructive-foreground': white,

      '--success': green50,
      '--success-foreground': white,

      '--warning': warningLight,

      '--input': gray20,

      '--chip-bg': gray10,
      '--chip-line': gray20,
      '--link-bg-hover': blue10,

      '--selection-bg': rgba(blue20, 0.35),

      '--workflow-connection-stroke': gray100,
      '--brand-dot': `linear-gradient(90deg, ${teal50}, ${teal30})`,

      '--gray-10': gray10,
      '--gray-20': gray20,
      '--gray-30': gray30,
      '--gray-40': gray40,
      '--gray-60': gray60,
      '--gray-70': gray70,
      '--gray-80': gray80,
      '--gray-90': gray90,
      '--gray-100': gray100,
    }),
    rule('.dark', {
      '--sea-ink': gray10,
      '--sea-ink-soft': gray40,

      '--border': gray80,
      '--line': gray80,
      '--header-bg': gray100,

      '--background': gray100,
      '--background-soft': gray90,
      '--foreground': gray10,

      '--paper': gray90,
      '--paper-soft': gray80,

      '--primary': blue60,
      '--primary-foreground': white,
      '--primary-08': rgba(blue60, 0.1),

      '--secondary': gray40,
      '--secondary-foreground': gray10,

      '--muted': gray90,
      '--muted-foreground': gray30,

      '--accent': gray90,

      '--destructive': red50,
      '--destructive-foreground': gray10,

      '--success': green40,
      '--success-foreground': white,

      '--warning': warningDark,

      '--input': gray80,

      '--chip-bg': gray90,
      '--chip-line': gray80,
      '--link-bg-hover': gray80,

      '--selection-bg': rgba(blue60, 0.3),

      '--workflow-connection-stroke': gray20,
      '--brand-dot': `linear-gradient(90deg, ${teal50}, ${teal30})`,

      '--gray-10': gray10,
      '--gray-20': gray20,
      '--gray-30': gray30,
      '--gray-40': gray40,
      '--gray-60': gray60,
      '--gray-70': gray70,
      '--gray-80': gray80,
      '--gray-90': gray90,
      '--gray-100': gray100,
    }),
  ].join('\n\n')

  return <style dangerouslySetInnerHTML={{ __html: css }} />
}
