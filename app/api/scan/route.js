import { NextResponse } from 'next/server'

export async function POST(req) {
  const { url } = await req.json()
  if (!url) return NextResponse.json({ error: 'URL is vereist' }, { status: 400 })

  try {
    const target = url.startsWith('http') ? url : `https://${url}`
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    
    const res = await fetch(target, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Nodefy-SEO-Scanner/1.0' },
      redirect: 'follow',
    })
    clearTimeout(timeout)

    const html = await res.text()
    const results = analyzeHTML(html, target, res)
    return NextResponse.json(results)
  } catch (err) {
    return NextResponse.json({ error: `Kon ${url} niet bereiken: ${err.message}` }, { status: 400 })
  }
}

function analyzeHTML(html, url, response) {
  const checks = []
  let score = 0
  let maxScore = 0

  // Title
  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/is)
  const title = titleMatch ? titleMatch[1].trim() : null
  const titleLen = title ? title.length : 0
  maxScore += 10
  if (title && titleLen >= 30 && titleLen <= 60) {
    checks.push({ cat: 'On-Page', name: 'Title Tag', status: 'pass', score: 10, detail: `"${title}" (${titleLen} tekens) — perfecte lengte` })
    score += 10
  } else if (title) {
    checks.push({ cat: 'On-Page', name: 'Title Tag', status: 'warn', score: 5, detail: `"${title}" (${titleLen} tekens) — ${titleLen < 30 ? 'te kort, minimaal 30 tekens' : 'te lang, maximaal 60 tekens'}` })
    score += 5
  } else {
    checks.push({ cat: 'On-Page', name: 'Title Tag', status: 'fail', score: 0, detail: 'Geen title tag gevonden! Dit is kritiek voor SEO.' })
  }

  // Meta description
  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["'](.*?)["']/is)
  const desc = descMatch ? descMatch[1].trim() : null
  const descLen = desc ? desc.length : 0
  maxScore += 10
  if (desc && descLen >= 120 && descLen <= 160) {
    checks.push({ cat: 'On-Page', name: 'Meta Description', status: 'pass', score: 10, detail: `${descLen} tekens — perfecte lengte` })
    score += 10
  } else if (desc) {
    checks.push({ cat: 'On-Page', name: 'Meta Description', status: 'warn', score: 5, detail: `${descLen} tekens — ${descLen < 120 ? 'te kort, minimaal 120' : 'te lang, maximaal 160'}` })
    score += 5
  } else {
    checks.push({ cat: 'On-Page', name: 'Meta Description', status: 'fail', score: 0, detail: 'Geen meta description! Google toont dan zelf een fragment.' })
  }

  // H1
  const h1Matches = html.match(/<h1[^>]*>(.*?)<\/h1>/gis) || []
  maxScore += 10
  if (h1Matches.length === 1) {
    checks.push({ cat: 'On-Page', name: 'H1 Heading', status: 'pass', score: 10, detail: `1 H1 gevonden — perfect` })
    score += 10
  } else if (h1Matches.length > 1) {
    checks.push({ cat: 'On-Page', name: 'H1 Heading', status: 'warn', score: 5, detail: `${h1Matches.length} H1's gevonden — gebruik slechts 1 H1 per pagina` })
    score += 5
  } else {
    checks.push({ cat: 'On-Page', name: 'H1 Heading', status: 'fail', score: 0, detail: 'Geen H1 heading gevonden!' })
  }

  // H2s
  const h2Matches = html.match(/<h2[^>]*>/gi) || []
  maxScore += 5
  if (h2Matches.length >= 2) {
    checks.push({ cat: 'On-Page', name: 'H2 Subheadings', status: 'pass', score: 5, detail: `${h2Matches.length} H2's gevonden — goede content structuur` })
    score += 5
  } else {
    checks.push({ cat: 'On-Page', name: 'H2 Subheadings', status: 'warn', score: 2, detail: `${h2Matches.length} H2's — voeg meer subheadings toe voor structuur` })
    score += 2
  }

  // Images without alt
  const imgTotal = (html.match(/<img[^>]*>/gi) || []).length
  const imgNoAlt = (html.match(/<img(?![^>]*alt=)[^>]*>/gi) || []).length
  maxScore += 10
  if (imgTotal === 0) {
    checks.push({ cat: 'On-Page', name: 'Afbeeldingen Alt-tekst', status: 'warn', score: 5, detail: 'Geen afbeeldingen gevonden op de pagina' })
    score += 5
  } else if (imgNoAlt === 0) {
    checks.push({ cat: 'On-Page', name: 'Afbeeldingen Alt-tekst', status: 'pass', score: 10, detail: `Alle ${imgTotal} afbeeldingen hebben alt-tekst ✓` })
    score += 10
  } else {
    const pct = Math.round((imgNoAlt / imgTotal) * 100)
    checks.push({ cat: 'On-Page', name: 'Afbeeldingen Alt-tekst', status: 'fail', score: 2, detail: `${imgNoAlt} van ${imgTotal} afbeeldingen missen alt-tekst (${pct}%)` })
    score += 2
  }

  // Canonical
  const canonical = html.match(/<link[^>]*rel=["']canonical["'][^>]*>/i)
  maxScore += 5
  checks.push(canonical
    ? { cat: 'Technical', name: 'Canonical URL', status: 'pass', score: 5, detail: 'Canonical tag aanwezig ✓' }
    : { cat: 'Technical', name: 'Canonical URL', status: 'warn', score: 2, detail: 'Geen canonical URL — risico op duplicate content' }
  )
  score += canonical ? 5 : 2

  // Viewport
  const viewport = html.match(/<meta[^>]*name=["']viewport["']/i)
  maxScore += 10
  checks.push(viewport
    ? { cat: 'Technical', name: 'Mobile Viewport', status: 'pass', score: 10, detail: 'Viewport meta tag aanwezig — mobile-friendly ✓' }
    : { cat: 'Technical', name: 'Mobile Viewport', status: 'fail', score: 0, detail: 'Geen viewport tag! Site is waarschijnlijk niet mobile-friendly.' }
  )
  score += viewport ? 10 : 0

  // HTTPS
  const isHttps = url.startsWith('https')
  maxScore += 10
  checks.push(isHttps
    ? { cat: 'Technical', name: 'HTTPS', status: 'pass', score: 10, detail: 'Site gebruikt HTTPS ✓' }
    : { cat: 'Technical', name: 'HTTPS', status: 'fail', score: 0, detail: 'Geen HTTPS! Google markeert dit als onveilig.' }
  )
  score += isHttps ? 10 : 0

  // Open Graph
  const og = html.match(/<meta[^>]*property=["']og:/gi) || []
  maxScore += 5
  checks.push(og.length >= 3
    ? { cat: 'Social', name: 'Open Graph Tags', status: 'pass', score: 5, detail: `${og.length} OG tags gevonden — goed voor social sharing` }
    : { cat: 'Social', name: 'Open Graph Tags', status: og.length > 0 ? 'warn' : 'fail', score: og.length > 0 ? 3 : 0, detail: `${og.length} OG tags — voeg og:title, og:description, og:image toe` }
  )
  score += og.length >= 3 ? 5 : og.length > 0 ? 3 : 0

  // Schema.org / Structured Data
  const schema = html.match(/application\/ld\+json/gi) || []
  maxScore += 5
  checks.push(schema.length > 0
    ? { cat: 'Technical', name: 'Structured Data', status: 'pass', score: 5, detail: `${schema.length} JSON-LD schema block(s) gevonden ✓` }
    : { cat: 'Technical', name: 'Structured Data', status: 'warn', score: 0, detail: 'Geen structured data — voeg JSON-LD schema toe voor rich snippets' }
  )
  score += schema.length > 0 ? 5 : 0

  // Lang attribute
  const lang = html.match(/<html[^>]*lang=["']([^"']+)["']/i)
  maxScore += 5
  checks.push(lang
    ? { cat: 'Technical', name: 'Taal Attribuut', status: 'pass', score: 5, detail: `lang="${lang[1]}" — correct geconfigureerd ✓` }
    : { cat: 'Technical', name: 'Taal Attribuut', status: 'warn', score: 0, detail: 'Geen lang attribuut op <html> — voeg toe voor betere lokale SEO' }
  )
  score += lang ? 5 : 0

  // Word count
  const textContent = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  const wordCount = textContent.split(' ').filter(w => w.length > 2).length
  maxScore += 10
  if (wordCount >= 300) {
    checks.push({ cat: 'Content', name: 'Content Lengte', status: 'pass', score: 10, detail: `~${wordCount} woorden — voldoende content voor SEO` })
    score += 10
  } else {
    checks.push({ cat: 'Content', name: 'Content Lengte', status: 'warn', score: 3, detail: `~${wordCount} woorden — thin content, streef naar 300+ woorden` })
    score += 3
  }

  const finalScore = Math.round((score / maxScore) * 100)

  return { score: finalScore, checks, title, description: desc, url, wordCount }
}
