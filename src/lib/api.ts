/**
 * ──────────────────────────────────────────────────────────────
 *  BACKEND CONTRACT  (frontend only calls these two functions)
 * ──────────────────────────────────────────────────────────────
 *  POST /api/check-in   { name, phone }
 *      200 { ok: true,  playerId: string }
 *      409 { ok: false, reason: 'duplicate' }   // one entry per contact number
 *      422 { ok: false, reason: 'invalid' }
 *
 *  POST /api/spin       { playerId }
 *      200 { segmentId: number (0-7, see lib/scenarios.ts), entryNumber: number }
 *      The SERVER decides the landing segment and records the lucky-draw entry,
 *      so results can be weighted/audited and entries cannot be replayed.
 *
 *  GET  /api/stats      -> { playersToday: number }            (public, shown on the HUD)
 *  GET  /api/entries    -> { entries: {entry,name,phone,segmentId}[] }   (ADMIN ONLY - used by /draw)
 *
 *  Right now all of these run against a localStorage mock so the UI works standalone.
 *  To go live: set NEXT_PUBLIC_USE_MOCK_API=false and implement the routes above.
 */
import { SEGMENTS } from './scenarios'

export type CheckInResult = { ok: true; playerId: string } | { ok: false; reason: 'duplicate' | 'invalid' }
export interface SpinResult { segmentId: number; entryNumber: number }

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API !== 'false'

export const normalisePhone = (p: string) => p.replace(/\D/g, '').replace(/^91(\d{10})$/, '$1')

export async function checkIn(name: string, phone: string): Promise<CheckInResult> {
  if (USE_MOCK) return mock.checkIn(name, phone)
  const r = await fetch('/api/check-in', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, phone }) })
  return r.json()
}

export async function spin(playerId: string): Promise<SpinResult> {
  if (USE_MOCK) return mock.spin(playerId)
  const r = await fetch('/api/spin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ playerId }) })
  if (!r.ok) throw new Error('spin failed')
  return r.json()
}

export async function getStats(): Promise<{ playersToday: number }> {
  if (USE_MOCK) return { playersToday: read().filter(r => r.entry).length }
  const r = await fetch('/api/stats'); return r.json()
}
export interface DrawEntry { entry: number; name: string; phone: string; segmentId: number }
export async function listEntries(): Promise<DrawEntry[]> {
  if (USE_MOCK) return read().filter(r => r.entry).map(r => ({ entry: r.entry!, name: r.name, phone: r.phone, segmentId: r.segmentId! }))
  const r = await fetch('/api/entries'); return (await r.json()).entries
}

/* ---------------- localStorage mock (delete once backend exists) ---------------- */
interface MockRow { id: string; name: string; phone: string; entry?: number; segmentId?: number }
const KEY = 'quper-arcade-mock-v2'
const read = (): MockRow[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
const write = (r: MockRow[]) => localStorage.setItem(KEY, JSON.stringify(r))

const mock = {
  async checkIn(name: string, phone: string): Promise<CheckInResult> {
    const d = normalisePhone(phone)
    if (name.trim().length < 2 || d.length < 8 || d.length > 15) return { ok: false, reason: 'invalid' }
    const rows = read()
    if (rows.some(r => normalisePhone(r.phone) === d)) return { ok: false, reason: 'duplicate' }
    const id = crypto.randomUUID()
    write([...rows, { id, name, phone }])
    return { ok: true, playerId: id }
  },
  async spin(playerId: string): Promise<SpinResult> {
    const rows = read()
    const row = rows.find(r => r.id === playerId)
    if (!row) throw new Error('unknown player')
    row.segmentId = Math.floor(Math.random() * SEGMENTS.length)
    row.entry = rows.filter(r => r.entry).length + 1
    write(rows)
    return { segmentId: row.segmentId, entryNumber: row.entry }
  },
}
