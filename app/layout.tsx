import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Montserrat, Montserrat_Alternates } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-montserrat',
})
const montserratAlt = Montserrat_Alternates({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-montserrat-alt',
})

export const metadata: Metadata = {
  title: 'Mithi WMS — Inventory & Warehouse System',
  description:
    'Manage stock levels, storage bins, movements, reservations and low stock alerts across every Mithi warehouse. Tara na, Sis!',
  generator: 'v0.app',
  icons: {
    icon: '/mithi-circlelogo.png',
    shortcut: '/mithi-circlelogo.png',
    apple: '/mithi-circlelogo.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#3B4F66',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${montserrat.variable} ${montserratAlt.variable} bg-background`}
    >
      <body className="font-sans antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
