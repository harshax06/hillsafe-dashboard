// ─── HillSafe NGO Dashboard — Fixed & Enhanced ────────────────────────────────
// Fixes applied:
//   ✅ Photo & description shown in pin detail for better verification
//   ✅ Verify/Reject buttons shown ONLY for pending pins (NGO workflow)
//   ✅ Photo modal / lightbox for clear viewing
//   ✅ Pending tab added for focused NGO review queue

import { useState, useEffect } from 'react';
import { fetchAllPins, fetchStats, updatePinStatus, deletePin, exportToCSV } from './supabase';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { C, PIN_COLORS, PIN_LABELS } from './theme';

// ── Styles ────────────────────────────────────────────────────────────────────
const s = {
  app:       { minHeight: '100vh', backgroundColor: C.bg, color: C.text, fontFamily: "'Segoe UI', system-ui, sans-serif" },
  header:    { background: C.surface, borderBottom: '1px solid ' + C.border, padding: '0 24px', display: 'flex', alignItems: 'center', gap: 16, height: 64, position: 'sticky', top: 0, zIndex: 100 },
  logo:      { fontSize: 22, fontWeight: 900, background: 'linear-gradient(135deg, #00d4ff, #00ff88)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  badge:     (color) => ({ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, border: '1px solid ' + color, backgroundColor: color + '22', color }),
  nav:       { display: 'flex', gap: 4, marginLeft: 32 },
  navBtn:    (active) => ({ padding: '6px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, background: active ? C.accent : 'transparent', color: active ? C.bg : C.muted, transition: 'all .15s' }),
  main:      { padding: 24, maxWidth: 1280, margin: '0 auto' },
  grid4:     { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 },
  grid2:     { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 },
  card:      { background: C.card, border: '1px solid ' + C.border, borderRadius: 16, padding: 20 },
  cardTitle: { color: C.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 12 },
  statVal:   (color) => ({ fontSize: 36, fontWeight: 900, color: color || C.text }),
  statLbl:   { color: C.muted, fontSize: 13, marginTop: 4 },
  table:     { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th:        { textAlign: 'left', padding: '10px 12px', color: C.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, borderBottom: '1px solid ' + C.border, background: C.surface },
  td:        { padding: '10px 12px', borderBottom: '1px solid ' + C.border + '88', verticalAlign: 'middle' },
  btn:       (color) => ({ padding: '5px 12px', border: '1px solid ' + (color || C.border), borderRadius: 8, background: (color || C.border) + '22', color: color || C.muted, cursor: 'pointer', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }),
  input:     { background: C.card, border: '1px solid ' + C.border, borderRadius: 8, padding: '8px 12px', color: C.text, fontSize: 13, outline: 'none' },
  row:       { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  dot:       (color) => ({ width: 10, height: 10, borderRadius: 5, background: color, display: 'inline-block', marginRight: 6 }),

  // Photo modal
  overlay:   { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999 },
  modalBox:  { background: C.card, border: '1px solid ' + C.border, borderRadius: 20, padding: 24, maxWidth: 600, width: '90%', maxHeight: '90vh', overflowY: 'auto' },

  // Pending review card
  reviewCard: { background: C.card, border: '2px solid ' + C.caution + '55', borderRadius: 16, padding: 20, marginBottom: 16, display: 'grid', gridTemplateColumns: '1fr auto', gap: 16 },
  photoThumb: { width: 80, height: 60, objectFit: 'cover', borderRadius: 8, border: '1px solid ' + C.border, cursor: 'pointer' },
  noPhoto:    { width: 80, height: 60, borderRadius: 8, border: '1px dashed ' + C.border, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.muted, fontSize: 10 },
};

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, color, sub }) {
  return (
    <div style={s.card}>
      <div style={s.cardTitle}>{label}</div>
      <div style={s.statVal(color)}>{value}</div>
      {sub && <div style={s.statLbl}>{sub}</div>}
    </div>
  );
}

function TypeBadge({ type }) {
  const color = PIN_COLORS[type] || C.muted;
  return <span style={s.badge(color)}>{PIN_LABELS[type] || type}</span>;
}

function StatusBadge({ status }) {
  const color = status === 'verified' ? C.safe : status === 'rejected' ? C.danger : C.caution;
  return <span style={s.badge(color)}>{status?.toUpperCase()}</span>;
}

// ── Photo Modal ───────────────────────────────────────────────────────────────
function PhotoModal({ pin, onClose }) {
  if (!pin) return null;
  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modalBox} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <TypeBadge type={pin.type} />
            <StatusBadge status={pin.status} />
          </div>
          <button style={{ background: 'none', border: 'none', color: C.muted, fontSize: 20, cursor: 'pointer' }} onClick={onClose}>✕</button>
        </div>

        {/* Photo */}
        {pin.photo_url ? (
          <img
            src={pin.photo_url}
            alt="Reported hazard"
            style={{ width: '100%', maxHeight: 300, objectFit: 'cover', borderRadius: 12, marginBottom: 16, border: '1px solid ' + C.border }}
          />
        ) : (
          <div style={{ background: C.surface, borderRadius: 12, height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.muted, marginBottom: 16, border: '1px dashed ' + C.border }}>
            📷 No photo submitted
          </div>
        )}

        {/* Description */}
        <div style={{ background: C.surface, borderRadius: 10, padding: 14, marginBottom: 16 }}>
          <div style={{ color: C.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Description</div>
          <div style={{ color: C.text, fontSize: 14, lineHeight: 1.6 }}>{pin.description || 'No description provided.'}</div>
        </div>

        {/* Metadata */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          {[
            { label: 'Coordinates', value: `${pin.latitude?.toFixed(5)}N, ${pin.longitude?.toFixed(5)}E` },
            { label: 'Altitude',    value: `${pin.altitude || 0}m` },
            { label: 'Votes',       value: pin.votes || 0 },
            { label: 'Reported',    value: new Date(pin.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
          ].map(m => (
            <div key={m.label} style={{ background: C.card, borderRadius: 8, padding: 10, border: '1px solid ' + C.border }}>
              <div style={{ color: C.muted, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>{m.label}</div>
              <div style={{ color: C.text, fontSize: 13, fontWeight: 600, marginTop: 4 }}>{m.value}</div>
            </div>
          ))}
        </div>

        {/* Action buttons — only shown for pending */}
        {pin.status === 'pending' && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              style={{ ...s.btn(C.safe), flex: 1, padding: '10px 0', fontSize: 14 }}
              onClick={() => { pin._onVerify(pin.id); onClose(); }}
            >
              ✓ Verify Report
            </button>
            <button
              style={{ ...s.btn(C.danger), flex: 1, padding: '10px 0', fontSize: 14 }}
              onClick={() => { pin._onReject(pin.id); onClose(); }}
            >
              ✕ Reject Report
            </button>
          </div>
        )}

        {pin.status !== 'pending' && (
          <div style={{ textAlign: 'center', color: C.muted, fontSize: 13, padding: '8px 0' }}>
            This report is already <strong style={{ color: pin.status === 'verified' ? C.safe : C.danger }}>{pin.status}</strong>.
          </div>
        )}
      </div>
    </div>
  );
}

// ── Pending Review Row (NGO-focused) ──────────────────────────────────────────
function PendingRow({ pin, onVerify, onReject, onViewPhoto }) {
  return (
    <div style={s.reviewCard}>
      {/* Left: info */}
      <div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
          <TypeBadge type={pin.type} />
          <span style={{ color: C.muted, fontSize: 11 }}>
            {new Date(pin.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>

        {/* Description */}
        <div style={{ color: C.text, fontSize: 13, lineHeight: 1.6, marginBottom: 8, maxWidth: 600 }}>
          {pin.description || <span style={{ color: C.muted, fontStyle: 'italic' }}>No description provided</span>}
        </div>

        {/* Photo + coordinates */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {pin.photo_url ? (
            <img
              src={pin.photo_url}
              alt="Reported hazard location"
              style={s.photoThumb}
              onClick={() => onViewPhoto(pin)}
              title="Click to enlarge"
            />
          ) : (
            <div style={s.noPhoto}>No photo</div>
          )}
          <div>
            <div style={{ color: C.muted, fontSize: 11 }}>📍 {pin.latitude?.toFixed(4)}N, {pin.longitude?.toFixed(4)}E · {pin.altitude || 0}m</div>
            <div style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>👍 {pin.votes || 0} community votes</div>
          </div>
          <button
            style={{ ...s.btn(C.accent), marginLeft: 'auto' }}
            onClick={() => onViewPhoto(pin)}
          >
            View Details
          </button>
        </div>
      </div>

      {/* Right: actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center', minWidth: 120 }}>
        <button style={{ ...s.btn(C.safe), padding: '8px 16px', textAlign: 'center' }} onClick={() => onVerify(pin.id)}>
          ✓ Verify
        </button>
        <button style={{ ...s.btn(C.danger), padding: '8px 16px', textAlign: 'center' }} onClick={() => onReject(pin.id)}>
          ✕ Reject
        </button>
        <button style={{ ...s.btn(C.muted), padding: '6px 16px', textAlign: 'center', fontSize: 11 }} onClick={() => onViewPhoto(pin)}>
          🔍 Inspect
        </button>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,        setTab]        = useState('overview');
  const [pins,       setPins]       = useState([]);
  const [stats,      setStats]      = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statFilter, setStatFilter] = useState('all');
  const [lastRefresh,setLastRefresh]= useState(null);
  const [photoPin,   setPhotoPin]   = useState(null); // pin to show in modal

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    const [pinsRes, statsRes] = await Promise.all([fetchAllPins(), fetchStats()]);
    setPins(pinsRes.data);
    setStats(statsRes);
    setLastRefresh(new Date());
    setLoading(false);
  };

  const handleStatusChange = async (id, status) => {
    await updatePinStatus(id, status);
    setPins(prev => prev.map(p => p.id === id ? { ...p, status } : p));
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this pin permanently?')) return;
    await deletePin(id);
    setPins(prev => prev.filter(p => p.id !== id));
  };

  const filteredPins = pins.filter(p => {
    const matchType   = typeFilter === 'all' || p.type === typeFilter;
    const matchStatus = statFilter === 'all' || p.status === statFilter;
    const matchSearch = !search || p.description?.toLowerCase().includes(search.toLowerCase()) || p.type?.includes(search);
    return matchType && matchStatus && matchSearch;
  });

  const pendingPins = pins.filter(p => p.status === 'pending');
  const pieData     = stats ? Object.entries(stats.byType).map(([name, value]) => ({ name: PIN_LABELS[name] || name, value, color: PIN_COLORS[name] || C.muted })) : [];

  // Attach handlers to pin for modal
  const pinWithHandlers = photoPin
    ? { ...photoPin, _onVerify: (id) => handleStatusChange(id, 'verified'), _onReject: (id) => handleStatusChange(id, 'rejected') }
    : null;

  const NAV_TABS = ['overview', 'review', 'pins', 'analytics', 'export'];

  return (
    <div style={s.app}>
      {/* Photo Modal */}
      {photoPin && <PhotoModal pin={pinWithHandlers} onClose={() => setPhotoPin(null)} />}

      {/* Header */}
      <header style={s.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 24 }}>🏔️</span>
          <span style={s.logo}>HillSafe</span>
          <span style={{ color: C.muted, fontSize: 13 }}>NGO Dashboard</span>
        </div>
        <nav style={s.nav}>
          {NAV_TABS.map(t => (
            <button key={t} style={s.navBtn(tab === t)} onClick={() => setTab(t)}>
              {t === 'review'
                ? `Review ${pendingPins.length > 0 ? `(${pendingPins.length})` : ''}`
                : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
          {lastRefresh && <span style={{ color: C.muted, fontSize: 11 }}>Updated {lastRefresh.toLocaleTimeString()}</span>}
          <button style={s.btn(C.accent)} onClick={loadAll} disabled={loading}>
            {loading ? 'Loading...' : '↻ Refresh'}
          </button>
        </div>
      </header>

      <main style={s.main}>
        {loading && !stats ? (
          <div style={{ textAlign: 'center', padding: 80, color: C.muted }}>
            <div style={{ fontSize: 32, marginBottom: 16 }}>⏳</div>
            <div>Loading dashboard data...</div>
          </div>
        ) : (
          <>
            {/* ── OVERVIEW TAB ──────────────────────────────────────────── */}
            {tab === 'overview' && stats && (
              <>
                <div style={{ marginBottom: 24 }}>
                  <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Community Overview</h1>
                  <p style={{ color: C.muted }}>Real-time HillSafe community data across all districts</p>
                </div>

                <div style={s.grid4}>
                  <StatCard label="Total Pins"    value={stats.total}          color={C.accent}  sub="All time" />
                  <StatCard label="Verified"       value={stats.verified}       color={C.safe}    sub="Community confirmed" />
                  <StatCard label="Pending Review" value={stats.pending}        color={C.caution} sub={stats.pending > 0 ? 'Needs NGO review' : 'All clear!'} />
                  <StatCard label="This Week"      value={stats.recent.length}  color={C.orange}  sub="New reports" />
                </div>

                {/* Pending alert banner */}
                {pendingPins.length > 0 && (
                  <div style={{ background: C.caution + '11', border: '1px solid ' + C.caution + '44', borderRadius: 12, padding: '14px 20px', marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <span style={{ color: C.caution, fontWeight: 700 }}>⚠️ {pendingPins.length} reports awaiting NGO verification</span>
                      <span style={{ color: C.muted, fontSize: 13, marginLeft: 12 }}>Review photo evidence and descriptions before approving.</span>
                    </div>
                    <button style={{ ...s.btn(C.caution), padding: '8px 16px' }} onClick={() => setTab('review')}>
                      Go to Review →
                    </button>
                  </div>
                )}

                <div style={s.grid2}>
                  <div style={s.card}>
                    <div style={s.cardTitle}>Reports This Week</div>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={stats.dailyCounts}>
                        <XAxis dataKey="date" tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ background: C.surface, border: '1px solid ' + C.border, borderRadius: 8, color: C.text }} />
                        <Bar dataKey="count" fill={C.accent} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div style={s.card}>
                    <div style={s.cardTitle}>Reports by Type</div>
                    {pieData.length > 0 ? (
                      <>
                        <ResponsiveContainer width="100%" height={160}>
                          <PieChart>
                            <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value">
                              {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                            </Pie>
                            <Tooltip contentStyle={{ background: C.surface, border: '1px solid ' + C.border, borderRadius: 8, color: C.text }} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                          {pieData.map(d => (
                            <span key={d.name} style={{ fontSize: 12, color: C.muted }}>
                              <span style={s.dot(d.color)} />{d.name}: {d.value}
                            </span>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div style={{ color: C.muted, textAlign: 'center', padding: 40 }}>No data yet</div>
                    )}
                  </div>
                </div>

                <div style={s.card}>
                  <div style={{ ...s.row, marginBottom: 16 }}>
                    <div style={s.cardTitle}>Recent Reports</div>
                  </div>
                  <table style={s.table}>
                    <thead>
                      <tr>
                        {['Type', 'Description', 'Photo', 'Location', 'Votes', 'Status', 'Time'].map(h => (
                          <th key={h} style={s.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent.slice(0, 8).map(p => (
                        <tr key={p.id}
                            onMouseEnter={e => e.currentTarget.style.background = C.surface}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <td style={s.td}><TypeBadge type={p.type} /></td>
                          <td style={{ ...s.td, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.description || '—'}</td>
                          <td style={s.td}>
                            {p.photo_url
                              ? <img src={p.photo_url} alt="" style={{ width: 40, height: 30, objectFit: 'cover', borderRadius: 4, cursor: 'pointer' }} onClick={() => setPhotoPin(p)} />
                              : <span style={{ color: C.muted, fontSize: 11 }}>—</span>}
                          </td>
                          <td style={{ ...s.td, fontSize: 11, color: C.muted }}>{p.latitude?.toFixed(4)}N, {p.longitude?.toFixed(4)}E</td>
                          <td style={{ ...s.td, textAlign: 'center' }}>{p.votes || 0}</td>
                          <td style={s.td}><StatusBadge status={p.status} /></td>
                          <td style={{ ...s.td, fontSize: 11, color: C.muted }}>{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* ── REVIEW TAB (NGO Verification Queue) ───────────────────── */}
            {tab === 'review' && (
              <>
                <div style={{ marginBottom: 20 }}>
                  <h1 style={{ fontSize: 20, fontWeight: 800 }}>NGO Verification Queue</h1>
                  <p style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>
                    {pendingPins.length === 0
                      ? '✅ All caught up! No pending reports.'
                      : `${pendingPins.length} report${pendingPins.length > 1 ? 's' : ''} awaiting your review. Check the photo and description before verifying.`}
                  </p>
                </div>

                {pendingPins.length === 0 ? (
                  <div style={{ ...s.card, textAlign: 'center', padding: 60 }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
                    <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>All Clear!</div>
                    <div style={{ color: C.muted }}>No pending reports. Great work!</div>
                  </div>
                ) : (
                  pendingPins.map(pin => (
                    <PendingRow
                      key={pin.id}
                      pin={pin}
                      onVerify={(id) => handleStatusChange(id, 'verified')}
                      onReject={(id) => handleStatusChange(id, 'rejected')}
                      onViewPhoto={(p) => setPhotoPin(p)}
                    />
                  ))
                )}
              </>
            )}

            {/* ── PINS TAB ──────────────────────────────────────────────── */}
            {tab === 'pins' && (
              <>
                <div style={{ ...s.row, marginBottom: 20 }}>
                  <div>
                    <h1 style={{ fontSize: 20, fontWeight: 800 }}>All Pins</h1>
                    <p style={{ color: C.muted, fontSize: 13 }}>{filteredPins.length} of {pins.length} pins</p>
                  </div>
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <input style={s.input} placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
                    <select style={s.input} value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                      <option value="all">All Types</option>
                      {Object.entries(PIN_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <select style={s.input} value={statFilter} onChange={e => setStatFilter(e.target.value)}>
                      <option value="all">All Status</option>
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                <div style={s.card}>
                  <table style={s.table}>
                    <thead>
                      <tr>
                        {['Type', 'Description', 'Photo', 'Coordinates', 'Alt', 'Votes', 'Status', 'Date', 'Actions'].map(h => (
                          <th key={h} style={s.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPins.map(p => (
                        <tr key={p.id}
                            onMouseEnter={e => e.currentTarget.style.background = C.surface}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <td style={s.td}><TypeBadge type={p.type} /></td>
                          <td style={{ ...s.td, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.description || '—'}</td>
                          <td style={s.td}>
                            {p.photo_url
                              ? <img src={p.photo_url} alt="" style={{ width: 44, height: 32, objectFit: 'cover', borderRadius: 4, cursor: 'pointer', border: '1px solid ' + C.border }} onClick={() => setPhotoPin(p)} title="Click to view" />
                              : <span style={{ color: C.muted, fontSize: 11 }}>—</span>}
                          </td>
                          <td style={{ ...s.td, fontSize: 11, color: C.muted }}>{p.latitude?.toFixed(4)}N<br />{p.longitude?.toFixed(4)}E</td>
                          <td style={{ ...s.td, textAlign: 'center' }}>{p.altitude || 0}m</td>
                          <td style={{ ...s.td, textAlign: 'center', fontWeight: 700, color: C.accent }}>{p.votes || 0}</td>
                          <td style={s.td}><StatusBadge status={p.status} /></td>
                          <td style={{ ...s.td, fontSize: 11, color: C.muted }}>{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                          <td style={s.td}>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {/* FIX: Only show verify/reject for PENDING pins */}
                              {p.status === 'pending' && (
                                <>
                                  <button style={s.btn(C.safe)}    onClick={() => handleStatusChange(p.id, 'verified')}>Verify</button>
                                  <button style={s.btn(C.danger)}  onClick={() => handleStatusChange(p.id, 'rejected')}>Reject</button>
                                </>
                              )}
                              {p.status === 'verified' && (
                                <button style={s.btn(C.caution)} onClick={() => handleStatusChange(p.id, 'rejected')}>Revoke</button>
                              )}
                              {p.status === 'rejected' && (
                                <button style={s.btn(C.safe)}    onClick={() => handleStatusChange(p.id, 'verified')}>Re-verify</button>
                              )}
                              <button style={s.btn(C.muted)}    onClick={() => setPhotoPin(p)}>👁</button>
                              <button style={s.btn(C.danger)}   onClick={() => handleDelete(p.id)}>Del</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredPins.length === 0 && (
                    <div style={{ textAlign: 'center', padding: 40, color: C.muted }}>No pins match your filters</div>
                  )}
                </div>
              </>
            )}

            {/* ── ANALYTICS TAB ─────────────────────────────────────────── */}
            {tab === 'analytics' && stats && (
              <>
                <h1 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Analytics</h1>

                <div style={s.card}>
                  <div style={s.cardTitle}>Reports by Hazard Type</div>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={Object.entries(stats.byType).map(([type, count]) => ({ type: PIN_LABELS[type] || type, count }))} layout="vertical">
                      <XAxis type="number" tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} />
                      <YAxis dataKey="type" type="category" tick={{ fill: C.text, fontSize: 12 }} axisLine={false} tickLine={false} width={100} />
                      <Tooltip contentStyle={{ background: C.surface, border: '1px solid ' + C.border, borderRadius: 8, color: C.text }} />
                      <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                        {Object.entries(stats.byType).map(([type], i) => (
                          <Cell key={i} fill={PIN_COLORS[type] || C.accent} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ ...s.grid4, marginTop: 20 }}>
                  <StatCard label="Verification Rate" value={stats.total > 0 ? Math.round((stats.verified / stats.total) * 100) + '%' : '0%'} color={C.safe} />
                  <StatCard label="Avg Votes/Pin"     value={pins.length > 0 ? (pins.reduce((a, p) => a + (p.votes || 0), 0) / pins.length).toFixed(1) : 0} color={C.accent} />
                  <StatCard label="Most Reported"     value={Object.entries(stats.byType).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A'} color={C.caution} />
                  <StatCard label="Total This Week"   value={stats.recent.length} color={C.orange} />
                </div>

                <div style={{ ...s.card, marginTop: 0 }}>
                  <div style={s.cardTitle}>Altitude Distribution</div>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={[
                      { range: '0-200m',    count: pins.filter(p => (p.altitude || 0) < 200).length },
                      { range: '200-500m',  count: pins.filter(p => (p.altitude || 0) >= 200 && (p.altitude || 0) < 500).length },
                      { range: '500-800m',  count: pins.filter(p => (p.altitude || 0) >= 500 && (p.altitude || 0) < 800).length },
                      { range: '800-1400m', count: pins.filter(p => (p.altitude || 0) >= 800 && (p.altitude || 0) < 1400).length },
                      { range: '1400m+',   count: pins.filter(p => (p.altitude || 0) >= 1400).length },
                    ]}>
                      <XAxis dataKey="range" tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ background: C.surface, border: '1px solid ' + C.border, borderRadius: 8, color: C.text }} />
                      <Bar dataKey="count" fill={C.accent} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}

            {/* ── EXPORT TAB ────────────────────────────────────────────── */}
            {tab === 'export' && (
              <>
                <h1 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Export Data</h1>
                <p style={{ color: C.muted, marginBottom: 24 }}>Export community data for government submission or offline analysis</p>

                <div style={s.grid2}>
                  <div style={s.card}>
                    <div style={s.cardTitle}>Export All Pins</div>
                    <p style={{ color: C.muted, fontSize: 13, marginBottom: 16, lineHeight: 1.6 }}>
                      Download all {pins.length} community pins as CSV. Compatible with Excel, Google Sheets, and NDMA portal.
                    </p>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button style={{ ...s.btn(C.safe), padding: '10px 20px', fontSize: 14 }} onClick={() => exportToCSV(pins)}>
                        All Pins CSV
                      </button>
                      <button style={{ ...s.btn(C.accent), padding: '10px 20px', fontSize: 14 }} onClick={() => exportToCSV(pins.filter(p => p.status === 'verified'))}>
                        Verified Only
                      </button>
                    </div>
                  </div>

                  <div style={s.card}>
                    <div style={s.cardTitle}>Export Filtered Pins</div>
                    <p style={{ color: C.muted, fontSize: 13, marginBottom: 16, lineHeight: 1.6 }}>
                      Export only pins matching your current filters.
                    </p>
                    <button style={{ ...s.btn(C.caution), padding: '10px 20px', fontSize: 14 }} onClick={() => exportToCSV(filteredPins)}>
                      Filtered CSV ({filteredPins.length} pins)
                    </button>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>

      <footer style={{ borderTop: '1px solid ' + C.border, padding: '16px 24px', textAlign: 'center' }}>
        <span style={{ color: C.muted, fontSize: 12 }}>HillSafe NGO Dashboard · Built for India's Hilly Regions · Open Source</span>
      </footer>
    </div>
  );
}