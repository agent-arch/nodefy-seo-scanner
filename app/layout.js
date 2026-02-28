import './globals.css'
export const metadata = {
  title: 'SEO Quick Scan | Nodefy',
  description: 'Gratis SEO analyse van je website. Ontvang direct een score en verbeterpunten.',
}
export default function RootLayout({ children }) {
  return (
    <html lang="nl">
      <head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" /></head>
      <body>{children}</body>
    </html>
  )
}
