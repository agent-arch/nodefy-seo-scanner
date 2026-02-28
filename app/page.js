'use client'
import { useState } from 'react'

const STATUS_COLORS = { pass: '#22c55e', warn: '#f59e0b', fail: '#ef4444' }
const STATUS_ICONS = { pass: '✅', warn: '⚠️', fail: '❌' }
const CATS = ['On-Page', 'Technical', 'Social', 'Content']

function ScoreGauge({ score }) {
  const r = 80, c = 2 * Math.PI * r
  const color = score >= 80 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444'
  return (
    <svg width="200" height="200" viewBox="0 0 200 200">
      <circle cx="100" cy="100" r={r} fill="none" stroke="#ffffff10" strokeWidth="12" />
      <circle cx="100" cy="100" r={r} fill="none" stroke={color} strokeWidth="12"
        strokeDasharray={c} strokeDashoffset={c - (c * score / 100)}
        strokeLinecap="round" transform="rotate(-90 100 100)"
        style={{ transition: 'stroke-dashoffset 1s ease' }} />
      <text x="100" y="90" textAnchor="middle" fill={color} fontSize="48" fontWeight="800">{score}</text>
      <text x="100" y="115" textAnchor="middle" fill="#9ca3af" fontSize="14">/ 100</text>
    </svg>
  )
}

export default function SEOScanner() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [showLead, setShowLead] = useState(false)
  const [lead, setLead] = useState({ name: '', email: '', company: '' })
  const [submitted, setSubmitted] = useState(false)

  const scan = async () => {
    if (!url.trim()) return
    setLoading(true); setError(null); setResult(null)
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setResult(data)
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const passCount = result ? result.checks.filter(c => c.status === 'pass').length : 0
  const warnCount = result ? result.checks.filter(c => c.status === 'warn').length : 0
  const failCount = result ? result.checks.filter(c => c.status === 'fail').length : 0

  return (
    <div style={{ minHeight: '100vh', padding: '40px 20px' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ width: 36, height: 36, background: '#0047FF', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18, color: '#fff' }}>N</div>
            <span style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>Nodefy</span>
          </div>
          <h1 style={{ fontSize: 'clamp(28px, 5vw, 44px)', fontWeight: 800, color: '#fff', lineHeight: 1.1, marginBottom: 12 }}>
            SEO Quick Scan
          </h1>
          <p style={{ fontSize: 17, color: '#9ca3af', maxWidth: 550, margin: '0 auto' }}>
            Voer je URL in en ontvang direct een SEO analyse met concrete verbeterpunten.
          </p>
        </div>

        {/* Input */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 40 }}>
          <input
            type="text" value={url} onChange={e => setUrl(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && scan()}
            placeholder="https://jouwwebsite.nl"
            style={{ flex: 1, padding: '14px 18px', background: '#12121a', border: '1px solid #ffffff20', borderRadius: 12, color: '#fff', fontSize: 16 }}
          />
          <button onClick={scan} disabled={loading} style={{
            padding: '14px 28px', background: loading ? '#333' : '#0047FF', color: '#fff',
            border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: loading ? 'wait' : 'pointer', whiteSpace: 'nowrap'
          }}>
            {loading ? '🔍 Scannen...' : '🔍 Scan'}
          </button>
        </div>

        {error && (
          <div style={{ background: '#ef444420', border: '1px solid #ef444444', borderRadius: 12, padding: 16, marginBottom: 24, color: '#ef4444' }}>
            {error}
          </div>
        )}

        {result && (
          <>
            {/* Score Overview */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 40 }}>
              <ScoreGauge score={result.score} />
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                {[
                  { label: 'Goed', count: passCount, color: '#22c55e', icon: '✅' },
                  { label: 'Waarschuwing', count: warnCount, color: '#f59e0b', icon: '⚠️' },
                  { label: 'Kritiek', count: failCount, color: '#ef4444', icon: '❌' },
                ].map((s, i) => (
                  <div key={i} style={{ background: '#12121a', border: `1px solid ${s.color}33`, borderRadius: 12, padding: '16px 20px', textAlign: 'center', minWidth: 100 }}>
                    <div style={{ fontSize: 24 }}>{s.icon}</div>
                    <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.count}</div>
                    <div style={{ fontSize: 12, color: '#9ca3af' }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Page Info */}
            {(result.title || result.description) && (
              <div style={{ background: '#12121a', border: '1px solid #ffffff15', borderRadius: 14, padding: 20, marginBottom: 24 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600, color: '#9ca3af', marginBottom: 12 }}>PAGINA INFO</h3>
                {result.title && <div style={{ marginBottom: 8 }}><span style={{ color: '#6b7280', fontSize: 12 }}>Title:</span> <span style={{ color: '#fff', fontWeight: 600 }}>{result.title}</span></div>}
                {result.description && <div style={{ marginBottom: 8 }}><span style={{ color: '#6b7280', fontSize: 12 }}>Description:</span> <span style={{ color: '#d1d5db' }}>{result.description}</span></div>}
                <div><span style={{ color: '#6b7280', fontSize: 12 }}>Woorden:</span> <span style={{ color: '#d1d5db' }}>~{result.wordCount}</span></div>
              </div>
            )}

            {/* Checks by Category */}
            {CATS.map(cat => {
              const catChecks = result.checks.filter(c => c.cat === cat)
              if (catChecks.length === 0) return null
              return (
                <div key={cat} style={{ marginBottom: 24 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid #ffffff10' }}>
                    {cat === 'On-Page' ? '📝' : cat === 'Technical' ? '⚙️' : cat === 'Social' ? '📱' : '📊'} {cat}
                  </h3>
                  {catChecks.map((check, i) => (
                    <div key={i} style={{
                      display: 'flex', gap: 12, alignItems: 'flex-start',
                      padding: '12px 16px', background: '#12121a', border: `1px solid ${STATUS_COLORS[check.status]}22`,
                      borderRadius: 10, marginBottom: 8,
                    }}>
                      <span style={{ fontSize: 18, flexShrink: 0 }}>{STATUS_ICONS[check.status]}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: '#fff', fontSize: 14 }}>{check.name}</div>
                        <div style={{ color: '#9ca3af', fontSize: 13, marginTop: 2 }}>{check.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            })}

            {/* CTA */}
            <div style={{ textAlign: 'center', marginTop: 40, marginBottom: 40 }}>
              {result.score < 80 && !showLead ? (
                <div>
                  <p style={{ color: '#f59e0b', fontSize: 18, fontWeight: 700, marginBottom: 16 }}>
                    Je website scoort {result.score}/100 — er is ruimte voor verbetering!
                  </p>
                  <button onClick={() => setShowLead(true)} style={{
                    padding: '14px 32px', background: '#0047FF', color: '#fff', border: 'none',
                    borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer',
                  }}>
                    📥 Ontvang een gratis SEO verbeterplan
                  </button>
                </div>
              ) : result.score >= 80 && !showLead ? (
                <div>
                  <p style={{ color: '#22c55e', fontSize: 18, fontWeight: 700, marginBottom: 16 }}>
                    Goed bezig! Je website scoort {result.score}/100 🎉
                  </p>
                  <button onClick={() => setShowLead(true)} style={{
                    padding: '14px 32px', background: '#0047FF', color: '#fff', border: 'none',
                    borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer',
                  }}>
                    🚀 Wil je naar 100? Vraag een gratis adviesgesprek aan
                  </button>
                </div>
              ) : !submitted ? (
                <div style={{ background: '#12121a', border: '1px solid #0047FF44', borderRadius: 14, padding: 24, maxWidth: 400, margin: '0 auto' }}>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 16 }}>Ontvang je SEO Rapport</h3>
                  {['name', 'email', 'company'].map(f => (
                    <input key={f} type={f === 'email' ? 'email' : 'text'}
                      placeholder={{ name: 'Naam', email: 'E-mailadres', company: 'Bedrijfsnaam' }[f]}
                      value={lead[f]} onChange={e => setLead(p => ({ ...p, [f]: e.target.value }))}
                      style={{ width: '100%', padding: '10px 12px', background: '#1a1a2e', border: '1px solid #ffffff20', borderRadius: 8, color: '#fff', fontSize: 14, marginBottom: 10 }}
                    />
                  ))}
                  <button onClick={() => setSubmitted(true)} style={{
                    width: '100%', padding: '14px', background: '#0047FF', color: '#fff', border: 'none',
                    borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer',
                  }}>Verstuur →</button>
                </div>
              ) : (
                <div style={{ background: '#12121a', border: '1px solid #22c55e44', borderRadius: 14, padding: 24 }}>
                  <div style={{ fontSize: 40 }}>✅</div>
                  <h3 style={{ fontSize: 20, fontWeight: 700, color: '#22c55e' }}>Bedankt, {lead.name}!</h3>
                  <p style={{ color: '#9ca3af' }}>We sturen je SEO rapport naar {lead.email}</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Footer */}
        <div style={{ textAlign: 'center', padding: '24px 0', borderTop: '1px solid #ffffff11' }}>
          <p style={{ color: '#6b7280', fontSize: 13 }}>
            Gebouwd door <a href="https://nodefy.nl" style={{ color: '#0047FF' }}>Nodefy</a> — Performance Marketing met AI
          </p>
        </div>
      </div>
    </div>
  )
}
