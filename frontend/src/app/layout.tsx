import type { Metadata, Viewport } from 'next'
import { Poppins } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { FlaskConical, TriangleAlert } from 'lucide-react'
import { ThemeProvider } from '@/components/theme-provider'
import { AppProviders } from '@/src/components/providers/app-providers'
import './globals.css'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-poppins',
  display: 'swap',
})

// Vercel builds previews with NODE_ENV=production too. Check the API target
// before labelling a preview as safe for development.
const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '')
const local = process.env.NODE_ENV === 'development'
const devApi = api === 'https://chess-n-mates-dev.onrender.com'
const localApi = local && (!api || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(api))
const showIndicator = process.env.VERCEL_ENV !== 'production' &&
  (process.env.VERCEL_ENV === 'preview' || local || devApi)
const warning = !devApi && !localApi
const label = warning
  ? api === 'https://chess-n-mates.onrender.com' ? 'Production API connected' : 'Check API before testing'
  : 'Development environment'

export const metadata: Metadata = {
  title: showIndicator ? `[${warning ? 'CHECK API' : 'DEV'}] Chess Tournament Platform` : 'Chess Tournament Platform',
  description: 'Chess tournament management platform',
  generator: 'v0.app',
  manifest: '/favicons/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicons/favicon.ico', type: 'image/x-icon' },
      { url: '/favicons/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicons/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: { url: '/favicons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${poppins.variable} bg-bg-page`} data-indicator={showIndicator || undefined} suppressHydrationWarning>
      <body className="font-sans antialiased">
        {showIndicator && (
          <div className={`environment-indicator ${warning ? 'bg-red-800 text-white' : 'bg-amber-300 text-zinc-950'}`}>
            {warning ? <TriangleAlert size={16} aria-hidden /> : <FlaskConical size={16} aria-hidden />}
            {label}
          </div>
        )}
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <AppProviders>{children}</AppProviders>
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
