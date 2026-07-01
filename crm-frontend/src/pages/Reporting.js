// src/pages/Reporting.js — VERSION FINALE AVEC EXPORT
import React from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useFetch } from '../hooks/useFetch';
import { reportingAPI } from '../api';
import { Card, PageLoader, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import ManagerReporting from '../components/ManagerReporting';
import { ExportGroup } from '../components/ui/ExportButton';
import {
  exportReportingPDF,
  exportReportingExcel,
} from '../utils/exportService';
import './Reporting.css';
import '../components/ui/ExportButton.css';

const COLORS = ['#6366F1','#F59E0B','#3B82F6','#10B981','#EF4444','#8B5CF6'];

function SectionTitle({ children }) {
  return <h2 className="report-section-title">{children}</h2>;
}

export default function Reporting() {
  const { user } = useAuth();
  const trend    = useFetch(() => reportingAPI.getWeeklyTrend());
  const byState  = useFetch(() => reportingAPI.getByState());
  const byComm   = useFetch(() => reportingAPI.getByCommercial());
  const sources  = useFetch(() => reportingAPI.getSources());
  const kpis     = useFetch(() => reportingAPI.getDashboard());

  // Le manager a son propre reporting (style Sequence) — admin inchangé
  if (user?.role === 'MANAGER') return <ManagerReporting />;

  if (kpis.loading) return <PageLoader />;
  const k = kpis.data || {};

  // ── Handlers export ──────────────────────────────────────────
  const handlePDF = async () => {
    await exportReportingPDF(
      k,
      byState.data  || [],
      byComm.data   || [],
      sources.data  || [],
    );
  };

  const handleExcel = async () => {
    await exportReportingExcel(
      k,
      byState.data  || [],
      byComm.data   || [],
      sources.data  || [],
      trend.data    || [],
    );
  };

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reporting & Analytics</h1>
          <p className="page-subtitle">Vue analytique complète de l'activité commerciale</p>
        </div>
        {/* ── BOUTONS EXPORT ── */}
        <ExportGroup onPDF={handlePDF} onExcel={handleExcel} />
      </div>

      <div className="page-body">

        {/* ── KPIs ── */}
        <div className="report-kpi-row">
          {[
            { label:'Prospects actifs',       value: k.totalProspects,    color:'var(--primary)' },
            { label:'Nouveaux / semaine',      value: k.newThisWeek,       color:'var(--info)' },
            { label:'Taux de conversion',      value: `${k.conversionRate??0}%`, color:'var(--success)' },
            { label:'CA potentiel pondéré',
              value: k.potentialRevenue != null
                ? new Intl.NumberFormat('fr-FR',{notation:'compact'}).format(k.potentialRevenue)+' XAF'
                : '—',
              color:'var(--accent)' },
            { label:"Tâches aujourd'hui",     value: k.tasksToday,        color:'var(--warning)' },
          ].map((kpi,i) => (
            <div key={i} className="report-kpi-card">
              <span className="report-kpi-label">{kpi.label}</span>
              <span className="report-kpi-value" style={{ color:kpi.color }}>{kpi.value??'—'}</span>
            </div>
          ))}
        </div>

        {/* ── Tendance hebdomadaire ── */}
        <SectionTitle>Évolution hebdomadaire — 12 dernières semaines</SectionTitle>
        <Card className="chart-full">
          {trend.loading
            ? <div className="chart-ph"><Spinner /></div>
            : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={trend.data||[]} margin={{ top:8, right:24, left:-10, bottom:0 }}>
                <XAxis dataKey="week_label" tick={{ fontSize:11, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize:11, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:12 }} />
                <Line type="monotone" dataKey="prospects_count" name="Nouveaux prospects"
                  stroke="#6366F1" strokeWidth={2.5} dot={{ fill:'#6366F1', r:4 }} activeDot={{ r:6 }} />
                <Line type="monotone" dataKey="clients_count" name="Convertis en clients"
                  stroke="#10B981" strokeWidth={2.5} dot={{ fill:'#10B981', r:4 }} activeDot={{ r:6 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* ── 2 graphiques ── */}
        <div className="report-2cols">
          <Card title="Prospects par étape du pipeline">
            {byState.loading ? <div className="chart-ph"><Spinner /></div> : (
              <>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={byState.data||[]} margin={{ top:4, right:4, left:-20, bottom:0 }}>
                    <XAxis dataKey="state" tick={{ fontSize:11, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize:11, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }} />
                    <Bar dataKey="count" name="Prospects" radius={[5,5,0,0]}>
                      {(byState.data||[]).map((e,i) => <Cell key={i} fill={e.color||COLORS[i%COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="state-value-list">
                  {(byState.data||[]).map((s,i) => (
                    <div key={i} className="state-value-row">
                      <span className="svr-dot" style={{ background:s.color||COLORS[i%COLORS.length] }} />
                      <span className="svr-name">{s.state}</span>
                      <span className="svr-count">{s.count} prospects</span>
                      <span className="svr-value">
                        {new Intl.NumberFormat('fr-FR',{notation:'compact'}).format(s.total_value||0)} XAF
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>

          <Card title="Sources d'acquisition">
            {sources.loading ? <div className="chart-ph"><Spinner /></div> : (
              <div className="sources-wrap">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={sources.data||[]} dataKey="count" nameKey="source"
                      innerRadius={60} outerRadius={90} paddingAngle={3}>
                      {(sources.data||[]).map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize:12, borderRadius:8, border:'1px solid var(--border)' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="sources-table">
                  {(sources.data||[]).map((s,i) => (
                    <div key={i} className="src-row">
                      <span className="src-dot" style={{ background:COLORS[i%COLORS.length] }} />
                      <span className="src-name">{s.source}</span>
                      <span className="src-count">{s.count}</span>
                      <span className="src-pct">{s.percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* ── Performance commerciaux ── */}
        <SectionTitle>Performance par commercial</SectionTitle>
        <Card>
          {byComm.loading ? <div className="chart-ph"><Spinner /></div>
            : (byComm.data||[]).length === 0
              ? <p style={{ color:'var(--text-muted)', fontSize:'.875rem' }}>Aucune donnée.</p>
              : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr>
                    <th>Commercial</th><th>Total prospects</th><th>Gagnés</th>
                    <th>Taux conversion</th><th>CA généré</th><th>Barre</th>
                  </tr></thead>
                  <tbody>
                    {(byComm.data||[]).map((c,i) => {
                      const maxRev = Math.max(...(byComm.data||[]).map(x=>x.revenue_won||0),1);
                      return (
                        <tr key={i}>
                          <td>
                            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                              <div className="comm-avatar">
                                {c.commercial?.split(' ').map(n=>n[0]).join('').slice(0,2)}
                              </div>
                              {c.commercial}
                            </div>
                          </td>
                          <td style={{ fontFamily:'var(--font-mono)' }}>{c.total_prospects}</td>
                          <td style={{ fontFamily:'var(--font-mono)', color:'var(--success)' }}>{c.won}</td>
                          <td>
                            <span className={`badge ${c.conversion_rate>=50?'badge-green':c.conversion_rate>=25?'badge-amber':'badge-red'}`}>
                              {c.conversion_rate}%
                            </span>
                          </td>
                          <td style={{ fontFamily:'var(--font-mono)', fontWeight:500 }}>
                            {new Intl.NumberFormat('fr-FR',{notation:'compact'}).format(c.revenue_won||0)} XAF
                          </td>
                          <td style={{ minWidth:120 }}>
                            <div className="comm-bar-bg">
                              <div className="comm-bar-fill"
                                style={{ width:`${Math.round((c.revenue_won||0)/maxRev*100)}%` }} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          }
        </Card>

      </div>
    </div>
  );
}
