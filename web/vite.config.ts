import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import tailwindcss from '@tailwindcss/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

const config = defineConfig({
  plugins: [
    devtools(),
    tsconfigPaths({ projects: ['./tsconfig.json'] }),
    tailwindcss(),
    tanstackStart(),
    viteReact({
      // `@vitejs/plugin-react` types for this version don't expose `babel` in Options.
      // Keep the runtime config, but cast to avoid TS noise.
      ...({
        babel: { plugins: ['babel-plugin-react-compiler'] },
      } as unknown as Record<string, unknown>),
    }),
  ],
  server: {
    allowedHosts: ['swift-cedar-84ac6591.tunnl.gg'],
  },
})

export default config
