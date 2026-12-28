// Read-only queries shared by Next server components (SEO pages, metadata, sitemap).
import { q, qa } from './db.js';

export const SITE_URL = (process.env.SITE_URL || 'https://delgraautos.example').replace(/\/$/, '');
export const PHONE = '+2349058628386';
export const nairaFmt = (kobo) => '₦' + Math.round((+kobo || 0) / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const carName = (v) => `${v.year || ''} ${v.make || ''} ${v.model || ''} ${v.trim || ''}`.trim().replace(/\s+/g, ' ');

const VEHICLE_SQL = `SELECT v.*,
  (SELECT id FROM vehicle_media WHERE vehicle_id=v.id AND visibility='public' ORDER BY created_at LIMIT 1) AS photo_id,
  (SELECT outcome FROM inspections WHERE vehicle_id=v.id ORDER BY version DESC LIMIT 1) AS insp_outcome
  FROM vehicles v`;

export function getPublishedVehicles() {
  try { return qa(`${VEHICLE_SQL} WHERE v.status='published' ORDER BY v.featured DESC, v.created_at DESC`); } catch { return []; }
}
export function getVehicle(id) {
  try { return q(`${VEHICLE_SQL} WHERE v.id=? AND v.status='published'`, id) || q(`${VEHICLE_SQL} WHERE v.id=?`, id) || null; } catch { return null; }
}
export function getDealers() {
  try { return qa(`SELECT legal_name, city, state FROM vendor_profiles WHERE status='approved' ORDER BY legal_name`); } catch { return []; }
}
