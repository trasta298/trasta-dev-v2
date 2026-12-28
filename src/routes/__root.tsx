import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { Header } from '../components/layout/Header'
import { Footer } from '../components/layout/Footer'
import { NotFound } from '../components/layout/NotFound'
import { HOME_OG_IMAGE } from '../lib/og/url'
import { SITE, siteCopy } from '../lib/seo/site'
import { useLocale } from '../lib/i18n/locale'
import globalCss from '../styles/global.css?url'
import fontsCss from '../styles/fonts.css?url'

const THEME_INIT_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem('theme')}catch(e){}if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')})();`

const GA_MEASUREMENT_ID = 'G-60PX17XX9G'
const GA_INIT_SCRIPT = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');`

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: SITE.name },
      { property: 'og:site_name', content: SITE.name },
      {
        property: 'og:image',
        content: new URL(HOME_OG_IMAGE, SITE.url).toString(),
      },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'stylesheet', href: fontsCss },
      { rel: 'stylesheet', href: globalCss },
      { rel: 'icon', type: 'image/png', href: '/images/trasta.png' },
    ],
  }),
  shellComponent: RootDocument,
  component: () => <Outlet />,
  notFoundComponent: () => <NotFound />,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const locale = useLocale()

  return (
    <html lang={siteCopy(locale).htmlLang} suppressHydrationWarning>
      <head>
        {/* HeadContent は同名 meta を dedupe するため media 付きペアはここに直接置く */}
        <meta
          name="theme-color"
          media="(prefers-color-scheme: light)"
          content="#ffffff"
        />
        <meta
          name="theme-color"
          media="(prefers-color-scheme: dark)"
          content="#15171d"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {import.meta.env.PROD ? (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            />
            <script dangerouslySetInnerHTML={{ __html: GA_INIT_SCRIPT }} />
          </>
        ) : null}
        <HeadContent />
      </head>
      <body>
        <a href="#main" className="skip-link">skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        {import.meta.env.DEV ? (
          <TanStackDevtools
            config={{ position: 'bottom-right' }}
            plugins={[
              { name: 'Tanstack Router', render: <TanStackRouterDevtoolsPanel /> },
            ]}
          />
        ) : null}
        <Scripts />
      </body>
    </html>
  )
}
