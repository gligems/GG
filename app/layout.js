import './globals.css'

export const metadata = {
  title: 'GLI Gems — Stones with a story',
  description: 'A modern gemstone house for stones with a story.',
}

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>
}