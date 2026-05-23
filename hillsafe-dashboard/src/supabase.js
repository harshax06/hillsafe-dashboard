import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL      = process.env.REACT_APP_SUPABASE_URL      || '';
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY || '';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Fetch all pins ────────────────────────────────────────────────────────────
export async function fetchAllPins() {
  const { data, error } = await supabase
    .from('pins')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500);
  return { data: data || [], error };
}

// ── Fetch pins created in last N days ─────────────────────────────────────────
export async function fetchRecentPins(days = 7) {
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data, error } = await supabase
    .from('pins')
    .select('*')
    .gte('created_at', since)
    .order('created_at', { ascending: false });
  return { data: data || [], error };
}

// ── Update pin status ─────────────────────────────────────────────────────────
export async function updatePinStatus(id, status) {
  const { data, error } = await supabase
    .from('pins')
    .update({ status })
    .eq('id', id)
    .select()
    .single();
  return { data, error };
}

// ── Delete pin ────────────────────────────────────────────────────────────────
export async function deletePin(id) {
  const { error } = await supabase.from('pins').delete().eq('id', id);
  return { error };
}

// ── Get stats ─────────────────────────────────────────────────────────────────
export async function fetchStats() {
  const [allPins, recentPins] = await Promise.all([
    fetchAllPins(),
    fetchRecentPins(7),
  ]);
  const pins    = allPins.data;
  const recent  = recentPins.data;
  const verified = pins.filter(p => p.status === 'verified').length;
  const pending  = pins.filter(p => p.status === 'pending').length;

  const byType = pins.reduce((acc, p) => {
    acc[p.type] = (acc[p.type] || 0) + 1;
    return acc;
  }, {});

  // Daily counts for last 7 days
  const dailyCounts = Array.from({ length: 7 }, (_, i) => {
    const date  = new Date(Date.now() - (6 - i) * 86400000);
    const label = date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    const count = recent.filter(p => {
      const d = new Date(p.created_at);
      return d.toDateString() === date.toDateString();
    }).length;
    return { date: label, count };
  });

  return { total: pins.length, verified, pending, byType, dailyCounts, recent };
}

// ── Export pins as CSV ────────────────────────────────────────────────────────
export function exportToCSV(pins) {
  const headers = ['ID', 'Type', 'Description', 'Latitude', 'Longitude', 'Altitude', 'Votes', 'Status', 'Created At'];
  const rows    = pins.map(p => [
    p.id, p.type, '"' + (p.description || '').replace(/"/g, "'") + '"',
    p.latitude, p.longitude, p.altitude, p.votes, p.status,
    new Date(p.created_at).toLocaleString('en-IN'),
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'hillsafe-pins-' + new Date().toISOString().split('T')[0] + '.csv';
  a.click();
  URL.revokeObjectURL(url);
}
