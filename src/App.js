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
  main:      { padding: 24, maxWidth: 1200, margin: '0 auto' },
  grid4:     { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 },
  grid2:     { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 },
  card:      { background: C.card, border: '1px solid ' + C.border, borderRadius: 16, padding: 20 },
  cardTitle: { color: C.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 12 },
  statVal:   (color) => ({ fontSize: 36, fontWeight: 900, color: color || C.text }),
  statLbl:   { color: C.muted, fontSize: 13, marginTop: 4 },
  table:     { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th:        { textAlign: 'left', padding: '10px 12px', color: C.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, borderBottom: '1px solid ' + C.border, background: C.surface },
  td:        { padding: '10px 12px', borderBottom: '1px solid ' + C.border + '88', verticalAlign: 'middle' },
  btn:       (color) => ({ padding: '5px 12px', border: '1px solid ' + (color || C.border), borderRadius: 8, background: (color || C.border) + '22', color: color || C.muted, cursor: 'pointer', fontSize: 12, fontWeight: 600 }),
  input:     { background: C.card, border: '1px solid ' + C.border, borderRadius: 8, padding: '8px 12px', color: C.text, fontSize: 13, outline: 'none' },
  row:       { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  dot:       (color) => ({ width: 10, height: 10, borderRadius: 5, background: color, display: 'inline-block', marginRight: 6 }),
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

// ── Pin type badge ─────────────────────────────────────────────────────────────
function TypeBadge({ type }) {
  const color = PIN_COLORS[type] || C.muted;
  return <span style={s.badge(color)}>{PIN_LABELS[type] || type}</span>;
}

// ── Status badge ───────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const color = status === 'verified' ? C.safe : status === 'rejected' ? C.danger : C.caution;
  return <span style={s.badge(color)}>{status?.toUpperCase()}</span>;
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,       setTab]       = useState('overview');
  const [pins,      setPins]      = useState([]);
  const [stats,     setStats]     = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [typeFilter,setTypeFilter]= useState('all');
  const [statFilter,setStatFilter]= useState('all');
  const [lastRefresh, setLastRefresh] = useState(null);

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

  const pieData = stats ? Object.entries(stats.byType).map(([name, value]) => ({ name: PIN_LABELS[name] || name, value, color: PIN_COLORS[name] || C.muted })) : [];

  return (
    <div style={s.app}>
      {/* Header */}
      <header style={s.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 24 }}>🏔️</span>
          <span style={s.logo}>HillSafe</span>
          <span style={{ color: C.muted, fontSize: 13 }}>Community Dashboard</span>
        </div>
        <nav style={s.nav}>
          {['overview', 'pins', 'analytics', 'export'].map(t => (
            <button key={t} style={s.navBtn(tab === t)} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
          {lastRefresh && <span style={{ color: C.muted, fontSize: 11 }}>Updated {lastRefresh.toLocaleTimeString()}</span>}
          <button style={s.btn(C.accent)} onClick={loadAll} disabled={loading}>
            {loading ? 'Loading...' : 'Refresh'}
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
            {/* OVERVIEW TAB */}
            {tab === 'overview' && stats && (
              <>
                <div style={{ marginBottom: 24 }}>
                  <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Community Overview</h1>
                  <p style={{ color: C.muted }}>Real-time HillSafe community data across all districts</p>
                </div>

                {/* Stat cards */}
                <div style={s.grid4}>
                  <StatCard label="Total Pins"      value={stats.total}    color={C.accent}   sub="All time" />
                  <StatCard label="Verified"         value={stats.verified} color={C.safe}     sub="Community confirmed" />
                  <StatCard label="Pending Review"   value={stats.pending}  color={C.caution}  sub="Needs confirmation" />
                  <StatCard label="This Week"        value={stats.recent.length} color={C.orange} sub="New reports" />
                </div>

                {/* Charts row */}
                <div style={s.grid2}>
                  {/* Daily bar chart */}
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

                  {/* Pie chart */}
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

                {/* Recent pins */}
                <div style={s.card}>
                  <div style={{ ...s.row, marginBottom: 16 }}>
                    <div style={s.cardTitle}>Recent Reports</div>
                  </div>
                  <table style={s.table}>
                    <thead>
                      <tr>
                        {['Type', 'Description', 'Location', 'Votes', 'Status', 'Time'].map(h => (
                          <th key={h} style={s.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent.slice(0, 8).map(p => (
                        <tr key={p.id} style={{ transition: 'background .15s' }}
                            onMouseEnter={e => e.currentTarget.style.background = C.surface}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <td style={s.td}><TypeBadge type={p.type} /></td>
                          <td style={{ ...s.td, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.description || '—'}</td>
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

            {/* PINS TAB */}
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
                        {['Type', 'Description', 'Coordinates', 'Alt', 'Votes', 'Status', 'Date', 'Actions'].map(h => (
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
                          <td style={{ ...s.td, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.description || '—'}</td>
                          <td style={{ ...s.td, fontSize: 11, color: C.muted }}>{p.latitude?.toFixed(4)}N<br />{p.longitude?.toFixed(4)}E</td>
                          <td style={{ ...s.td, textAlign: 'center' }}>{p.altitude || 0}m</td>
                          <td style={{ ...s.td, textAlign: 'center', fontWeight: 700, color: C.accent }}>{p.votes || 0}</td>
                          <td style={s.td}><StatusBadge status={p.status} /></td>
                          <td style={{ ...s.td, fontSize: 11, color: C.muted }}>{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                          <td style={s.td}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              {p.status !== 'verified' && (
                                <button style={s.btn(C.safe)} onClick={() => handleStatusChange(p.id, 'verified')}>Verify</button>
                              )}
                              {p.status !== 'rejected' && (
                                <button style={s.btn(C.caution)} onClick={() => handleStatusChange(p.id, 'rejected')}>Reject</button>
                              )}
                              <button style={s.btn(C.danger)} onClick={() => handleDelete(p.id)}>Del</button>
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

            {/* ANALYTICS TAB */}
            {tab === 'analytics' && stats && (
              <>
                <h1 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Analytics</h1>

                {/* Type breakdown */}
                <div style={s.card}>
                  <div style={s.cardTitle}>Reports by Hazard Type</div>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={Object.entries(stats.byType).map(([type, count]) => ({ type: PIN_LABELS[type] || type, count, color: PIN_COLORS[type] }))} layout="vertical">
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

                {/* Summary stats */}
                <div style={{ ...s.grid4, marginTop: 20 }}>
                  <StatCard label="Verification Rate" value={stats.total > 0 ? Math.round((stats.verified / stats.total) * 100) + '%' : '0%'} color={C.safe} />
                  <StatCard label="Avg Votes/Pin"     value={pins.length > 0 ? (pins.reduce((a, p) => a + (p.votes || 0), 0) / pins.length).toFixed(1) : 0} color={C.accent} />
                  <StatCard label="Most Reported"     value={Object.entries(stats.byType).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A'} color={C.caution} />
                  <StatCard label="Total This Week"   value={stats.recent.length} color={C.orange} />
                </div>

                {/* Altitude distribution */}
                <div style={{ ...s.card, marginTop: 0 }}>
                  <div style={s.cardTitle}>Altitude Distribution of Reports</div>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={[
                      { range: '0-200m',    count: pins.filter(p => (p.altitude || 0) < 200).length    },
                      { range: '200-500m',  count: pins.filter(p => (p.altitude || 0) >= 200 && (p.altitude || 0) < 500).length  },
                      { range: '500-800m',  count: pins.filter(p => (p.altitude || 0) >= 500 && (p.altitude || 0) < 800).length  },
                      { range: '800-1400m', count: pins.filter(p => (p.altitude || 0) >= 800 && (p.altitude || 0) < 1400).length },
                      { range: '1400m+',   count: pins.filter(p => (p.altitude || 0) >= 1400).length   },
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

            {/* EXPORT TAB */}
            {tab === 'export' && (
              <>
                <h1 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Export Data</h1>
                <p style={{ color: C.muted, marginBottom: 24 }}>Export community data for government submission or offline analysis</p>

                <div style={s.grid2}>
                  <div style={s.card}>
                    <div style={s.cardTitle}>Export All Pins</div>
                    <p style={{ color: C.muted, fontSize: 13, marginBottom: 16, lineHeight: 1.6 }}>
                      Download all {pins.length} community pins as CSV file. Compatible with Excel, Google Sheets, and NDMA portal.
                    </p>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button style={{ ...s.btn(C.safe), padding: '10px 20px', fontSize: 14 }} onClick={() => exportToCSV(pins)}>
                        Download All Pins CSV
                      </button>
                      <button style={{ ...s.btn(C.accent), padding: '10px 20px', fontSize: 14 }} onClick={() => exportToCSV(pins.filter(p => p.status === 'verified'))}>
                        Verified Only CSV
                      </button>
                    </div>
                  </div>

                  <div style={s.card}>
                    <div style={s.cardTitle}>Export Filtered Pins</div>
                    <p style={{ color: C.muted, fontSize: 13, marginBottom: 16, lineHeight: 1.6 }}>
                      Export only the pins matching your current filters from the Pins tab.
                    </p>
                    <button style={{ ...s.btn(C.caution), padding: '10px 20px', fontSize: 14 }} onClick={() => exportToCSV(filteredPins)}>
                      Download Filtered CSV ({filteredPins.length} pins)
                    </button>
                  </div>
                </div>

                {/* NDMA submission guide */}
                <div style={s.card}>
                  <div style={s.cardTitle}>Submitting to NDMA Open Data Portal</div>
                  {[
                    { step: '1', text: 'Export verified pins as CSV using button above' },
                    { step: '2', text: 'Go to https://data.gov.in — India Open Data Portal' },
                    { step: '3', text: 'Register as data contributor (free)' },
                    { step: '4', text: 'Upload CSV under category: Disaster Management > Terrain Hazards' },
                    { step: '5', text: 'Add description: HillSafe Community Reports — district name, date range' },
                    { step: '6', text: 'Submit for review — usually approved within 7 days' },
                  ].map(item => (
                    <div key={item.step} style={{ display: 'flex', gap: 16, padding: '10px 0', borderBottom: '1px solid ' + C.border, alignItems: 'flex-start' }}>
                      <div style={{ width: 28, height: 28, borderRadius: 14, background: C.accent + '33', border: '1px solid ' + C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <span style={{ color: C.accent, fontWeight: 700, fontSize: 12 }}>{item.step}</span>
                      </div>
                      <span style={{ color: C.text, fontSize: 14, paddingTop: 4 }}>{item.text}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid ' + C.border, padding: '16px 24px', textAlign: 'center' }}>
        <span style={{ color: C.muted, fontSize: 12 }}>HillSafe Community Dashboard · Built for India's Hilly Regions · Open Source</span>
      </footer>
    </div>
  );
}
