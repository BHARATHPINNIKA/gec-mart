import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Navbar from './navbar'
import Footer from './footer'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'GEC Mart — Engineering Tools Marketplace',
  description:
    'Buy and sell calculators, drafting kits, textbooks, and lab gear with verified students on your campus.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'GEC Mart',
    statusBarStyle: 'black-translucent',
  },
  themeColor: '#8b5cf6',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={inter.className}>
        <Navbar />
        <main className="min-h-screen">{children}</main>
        <Footer />
      </body>
    </html>
  )
}