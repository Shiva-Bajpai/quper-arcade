import type { Metadata, Viewport } from 'next'
import { Inter_Tight, Space_Mono } from 'next/font/google'
import './globals.css'

const body = Inter_Tight({ subsets: ['latin'], variable: '--x-body', weight: ['300', '400', '500', '600', '700', '800'] })
const mono = Space_Mono({ subsets: ['latin'], variable: '--x-mono', weight: ['400', '700'] })

export const metadata: Metadata = {
  title: 'Spin the Cloud · Quper FinOps Arcade',
  description: 'Spin the FinOps wheel, discover a cloud cost scenario and enter the Quper lucky draw.',
  icons: { icon: '/brand/quper-mark-navy.png' },
}
export const viewport: Viewport = { themeColor: '#0A2370', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${mono.variable}`}>
      <body className="x3">{children}</body>
    </html>
  )
}
