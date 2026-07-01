// src/components/ManagerReporting.js — Reporting version manager (style Sequence)
import React from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Users, TrendingUp, Target, Wallet, CheckSquare } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { reportingAPI } from '../api';
import { PageLoader, Spinner } from './ui';
import { ExportGroup } from './ui/ExportButton';
import { exportReportingPDF, exportReportingExcel } from '../utils/exportService';
import './ManagerReporting.css';
import './ui/ExportButton.css';

const COLORS = ['#103D36', '#16C784', '#0EA5E9', '#F59E0B', '#EF4444', '#7A5AF8'];
const compact = (n) => new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);

export default function ManagerReporting() {
  const trend   = useFetch(() => reportingAPI.getWeeklyTrend());
  const byState = useFetch(() => reportingAPI.getByState());
  const byComm  = useFetch(() => reportingAPI.getByCommercial());
  const sources = useFetch(() => reportingAPI.getSources());
  const kpis    = useFetch(() => reportingAPI.getDashboard());

  if (kpis.loading) return <PageLoader />;
  const k = kpis.data || {};

  const handlePDF   = () => exportReportingPDF(k, byState.data || [], byComm.data || [], sources.data || []);
  const handleExcel = () => exportReportingExcel(k, byState.data || [], byComm.data || [], sources.data || [], trend.data || []);

  const KPIS = [
    { icon: Users,       label: 'Prospects actifs',     value: k.totalProspects ?? '—',                 tint: '#103D36' },
    { icon: TrendingUp,  label: 'Nouveaux / semaine',    value: k.newThisWeek ?? '—',                    tint: '#0EA5E9' },
    { icon: Target,      label: 'Taux de conversion',    value: `${k.conversionRate ?? 0}%`,             tint: '#16C784' },
    { icon: Wallet,      label: 'CA potentiel',          value: k.potentialRevenue != null ? compact(k.potentialRevenue) + ' XAF' : '—', tint: '#F59E0B' },
    { icon: CheckSquare, label: "Tâches aujourd'hui",    value: k.tasksToday ?? '—',                     tint: '#7A5AF8' },
  ];

  return (
    <div className="animate-fade mrep">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reporting de l'équipe</h1>
          <p className="page-subtitle">Vue analytique complète · exports PDF / Excel</p>
        </div>
        <ExportGroup onPDF={handlePDF} onExcel={handleExcel} />
      </div>

      <div className="page-body">
        {/* KPI cards */}
        <div className="mrep-kpis">
          {KPIS.map((kpi, i) => (
            <div key={i} className="mrep-kpi">
              <span className="mrep-kpi-ico" style={{ background: `${kpi.tint}18`, color: kpi.tint }}><kpi.icon size={16} /></span>
              <span className="mrep-kpi-value">{kpi.value}</span>
              <span className="mrep-kpi-label">{kpi.label}</span>
            </div>
          ))}
        </div>

        {/* Tendance */}
        <div className="mrep-card">
          <h2 className="mrep-card-title">Évolution hebdomadaire — 12 semaines</h2>
          {trend.loading ? <div className="mrep-ph"><Spinner /></div> : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={trend.data || []} margin={{ top: 8, right: 24, left: -10, bottom: 0 }}>
                <XAxis dataKey="week_label" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="prospects_count" name="Nouveaux prospects" stroke="#103D36" strokeWidth={2.5} dot={{ fill: '#103D36', r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="clients_count" name="Convertis en clients" stroke="#16C784" strokeWidth={2.5} dot={{ fill: '#16C784', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* 2 colonnes */}
        <div className="mrep-2cols">
          <div className="mrep-card">
            <h2 className="mrep-card-title">Prospects par étape</h2>
            {byState.loading ? <div className="mrep-ph"><Spinner /></div> : (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={byState.data || []} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <XAxis dataKey="state" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12 }} />
                    <Bar dataKey="count" name="Prospects" radius={[5, 5, 0, 0]}>
                      {(byState.data || []).map((e, i) => <Cell key={i} fill={e.color || COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="mrep-statelist">
                  {(byState.data || []).map((s, i) => (
                    <div key={i} className="mrep-state-row">
                      <span className="mrep-dot" style={{ background: s.color || COLORS[i % COLORS.length] }} />
                      <span className="mrep-state-name">{s.state}</span>
                      <span className="mrep-state-value">{compact(s.total_value || 0)} XAF</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="mrep-card">
            <h2 className="mrep-card-title">Sources d'acquisition</h2>
            {sources.loading ? <div className="mrep-ph"><Spinner /></div> : (
              <div className="mrep-sources">
                <ResponsiveContainer width={170} height={190}>
                  <PieChart>
                    <Pie data={sources.data || []} dataKey="count" nameKey="source" innerRadius={54} outerRadius={82} paddingAngle={3} stroke="none">
                      {(sources.data || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid var(--border)' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mrep-src-list">
                  {(sources.data || []).map((s, i) => (
                    <div key={i} className="mrep-src-row">
                      <span className="mrep-dot" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="mrep-src-name">{s.source}</span>
                      <span className="mrep-src-pct">{s.percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Performance commerciaux */}
        <div className="mrep-card">
          <h2 className="mrep-card-title">Performance par commercial</h2>
          {byComm.loading ? <div className="mrep-ph"><Spinner /></div>
            : (byComm.data || []).length === 0 ? <p className="mrep-empty">Aucune donnée.</p>
            : (
              <table className="mrep-table">
                <thead><tr><th>Commercial</th><th>Prospects</th><th>Gagnés</th><th>Conversion</th><th>CA généré</th></tr></thead>
                <tbody>
                  {(byComm.data || []).map((c, i) => {
                    const maxRev = Math.max(...(byComm.data || []).map((x) => Number(x.revenue_won) || 0), 1);
                    const conv = Number(c.conversion_rate);
                    return (
                      <tr key={i}>
                        <td>
                          <div className="mrep-comm">
                            <span className="mrep-comm-avatar">{c.commercial?.split(' ').map((n) => n[0]).join('').slice(0, 2)}</span>
                            {c.commercial}
                          </div>
                        </td>
                        <td className="mrep-mono">{c.total_prospects}</td>
                        <td className="mrep-mono" style={{ color: '#12A46B' }}>{c.won}</td>
                        <td>
                          <span className={`mrep-badge ${conv >= 50 ? 'green' : conv >= 25 ? 'amber' : 'red'}`}>{c.conversion_rate}%</span>
                        </td>
                        <td>
                          <div className="mrep-ca">
                            <span className="mrep-mono">{compact(c.revenue_won || 0)} XAF</span>
                            <div className="mrep-ca-bar"><div className="mrep-ca-fill" style={{ width: `${Math.round((Number(c.revenue_won) || 0) / maxRev * 100)}%` }} /></div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
        </div>
      </div>
    </div>
  );
}
