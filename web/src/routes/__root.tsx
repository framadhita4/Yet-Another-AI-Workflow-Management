import { TanStackDevtools } from '@tanstack/react-devtools'
import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, HeadContent, redirect, Scripts } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'

import { GoogleOAuthProvider } from '@react-oauth/google'

import { Toaster } from '#/components/Toaster'
import { env } from '#/env'
import TanStackQueryDevtools from '#/integrations/tanstack-query/devtools'
import TanStackQueryProvider from '#/integrations/tanstack-query/root-provider'
import { getBrowserAuthToken } from '#/lib/auth-cookie'
import StoreDevtools from '#/lib/demo-store-devtools'
import { getServerSession } from '#/lib/server/auth-session'

import appCss from '../styles.css?url'
import CarbonThemeStyle from '../styles/carbon-theme'

interface MyRouterContext {
  queryClient: QueryClient
}

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();`

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'TanStack Start Starter',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  beforeLoad: async ({ location }) => {
    let isAuthenticated = false

    if (typeof document === 'undefined') {
      const session = await getServerSession()
      isAuthenticated = !!session
    } else {
      isAuthenticated = !!getBrowserAuthToken()
    }

    const isAuthRoute =
      location.pathname.startsWith('/login') || location.pathname.startsWith('/onboarding')

    if (!isAuthenticated && !isAuthRoute) {
      throw redirect({
        to: '/login',
        search: {
          redirect: location.pathname,
        },
      })
    }

    if (isAuthenticated && (isAuthRoute || location.pathname === '/')) {
      throw redirect({
        to: '/apps',
        search: {
          category: 'all',
        },
      })
    }
  },
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <CarbonThemeStyle />
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col font-sans wrap-anywhere antialiased selection:bg-(--selection-bg)">
        <GoogleOAuthProvider clientId={env.VITE_GOOGLE_CLIENT_ID}>
          <TanStackQueryProvider>
            {children}
            <Toaster />
            <TanStackDevtools
              config={{
                position: 'bottom-right',
              }}
              plugins={[
                {
                  name: 'Tanstack Router',
                  render: <TanStackRouterDevtoolsPanel />,
                },
                TanStackQueryDevtools,
                StoreDevtools,
              ]}
            />
          </TanStackQueryProvider>
        </GoogleOAuthProvider>
        <Scripts />
      </body>
    </html>
  )
}
