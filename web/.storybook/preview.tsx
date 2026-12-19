import '../src/styles.css'

import type { ReactNode } from 'react'
import { useEffect } from 'react'

import type { Preview } from '@storybook/react-vite'

type ThemeMode = 'light' | 'dark'

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light'

  const stored = window.localStorage.getItem('theme')
  if (stored === 'light' || stored === 'dark') return stored

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  return prefersDark ? 'dark' : 'light'
}

function applyTheme(theme: ThemeMode) {
  document.documentElement.classList.remove('dark')
  if (theme === 'dark') {
    document.documentElement.classList.add('dark')
  }

  // Keep parity with your existing ThemeToggle behavior.
  document.documentElement.setAttribute('data-theme', theme)
  document.documentElement.style.colorScheme = theme

  // Persist selection so the toolbar + refresh stay in sync.
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('theme', theme)
  }
}

function ThemeDecorator({ theme, children }: { theme: ThemeMode; children: ReactNode }) {
  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  return children
}

const initialTheme = getInitialTheme()

export const globalTypes = {
  theme: {
    name: 'Theme',
    description: 'Toggle Storybook theme',
    defaultValue: initialTheme,
    toolbar: {
      icon: 'mirror',
      items: [
        { value: 'light', title: 'Light' },
        { value: 'dark', title: 'Dark' },
      ],
      showName: true,
    },
  },
}

const preview: Preview = {
  decorators: [
    (Story, context) => {
      const theme = (context.globals.theme ?? initialTheme) as ThemeMode

      return (
        <ThemeDecorator theme={theme}>
          <Story />
        </ThemeDecorator>
      )
    },
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
}

export default preview
