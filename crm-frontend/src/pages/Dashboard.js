// src/pages/Dashboard.js
import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import {
  Users, Target, Wallet, CheckSquare,
  ArrowUpRight, CalendarDays,
} from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { reportingAPI } from '../api';
import { Card, PageLoader, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import MyDay from '../components/MyDay';
import TeamPilot from '../components/TeamPilot';
import ManagerDashboard from '../components/ManagerDashboard';
import './Dashboard.css';

// ── Helpers ───────────────────────────────────────────────────
const compactXAF = (n) =>
  new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })
    .format(n || 0) + ' XAF';

const DONUT_FALLBACK = ['#2D6A4F', '#4C7DF0', '#F59E0B', '#7A5AF8', '#EF4444', '#12B76A'];

// ── Carte KPI (chip d'icône + gros chiffre + tendance) ────────
function KpiCard({ icon: Icon, tint, label, value, trend, note }) {
  return (
    <div className="kpi-card">
      <div className="kpi-top">
        <span className="kpi-icon" style={{ background: `${tint}18`, color: tint }}>
          <Icon size={18} strokeWidth={2.2} />
        </span>
        {trend && (
          <span className="kpi-trend">
            <ArrowUpRight size={14} strokeWidth={2.5} /> {trend}
          </span>
        )}
      </div>
      <div className="kpi-value">{value ?? <Spinner />}</div>
      <div className="kpi-label">{label}</div>
      {note && <div className="kpi-note">{note}</div>}
    </div>
  );
}

// ── Tooltip flottant du graphe héro ───────────────────────────
function HeroTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="hero-tip">
      <div className="hero-tip-label">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="hero-tip-row">
          <span className="hero-tip-dot" style={{ background: p.color }} />
          <span className="hero-tip-name">{p.name}</span>
          <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const kpis    = useFetch(() => reportingAPI.getDashboard());
  const byState = useFetch(() => reportingAPI.getByState());
  const trend   = useFetch(() => reportingAPI.getWeeklyTrend());
  const sources = useFetch(() => reportingAPI.getSources());
  const { user, isManager } = useAuth();
  const isCommercial = user?.role === 'COMMERCIAL';

  // Le manager a son propre dashboard (style Sequence) — admin/commercial inchangés
  if (user?.role === 'MANAGER') return <ManagerDashboard />;

  if (kpis.loading) return <PageLoader />;

  const k = kpis.data || {};

  const stateData   = byState.data || [];
  const stateTotal  = stateData.reduce((s, d) => s + Number(d.count || 0), 0);
  const sourceData  = sources.data || [];
  const sourceTotal = sourceData.reduce((s, d) => s + Number(d.count || 0), 0);
  const sourceMax   = Math.max(1, ...sourceData.map((d) => Number(d.count || 0)));

  return (
    <div className="animate-fade">
      {/* HEADER */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="page-subtitle">Vue globale de l'activité commerciale</p>
        </div>
        <span className="period-chip">
          <CalendarDays size={15} />
          {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
        </span>
      </div>

      <div className="page-body">
        {/* KPIs */}
        <div className="kpi-grid">
          <KpiCard
            icon={Users} tint="var(--viz-green)"
            label="Prospects actifs"
            value={k.totalProspects}
            trend={k.newThisWeek ? `${k.newThisWeek} cette sem.` : null}
            note={!k.newThisWeek ? 'Aucun nouveau cette semaine' : null}
          />
          <KpiCard
            icon={Target} tint="var(--viz-blue)"
            label="Taux de conversion"
            value={k.conversionRate !== undefined ? `${k.conversionRate}%` : undefined}
            note="Ce mois-ci"
          />
          <KpiCard
            icon={Wallet} tint="var(--viz-amber)"
            label="CA potentiel"
            value={k.potentialRevenue !== undefined ? compactXAF(k.potentialRevenue) : undefined}
            note="Pondéré par probabilité"
          />
          <KpiCard
            icon={CheckSquare} tint="var(--viz-violet)"
            label="Tâches aujourd'hui"
            value={k.tasksToday}
            note="À traiter"
          />
        </div>

        {isManager && <TeamPilot />}

        {isCommercial ? <MyDay /> : (
        <>
        {/* GRAPHE HÉRO — évolution */}
        <Card title="Évolution — prospects & clients (12 semaines)" className="hero-card">
          <div className="hero-legend">
            <span className="hero-legend-item"><span className="dot" style={{ background: 'var(--viz-green)' }} /> Nouveaux prospects</span>
            <span className="hero-legend-item"><span className="dot" style={{ background: 'var(--viz-amber)' }} /> Clients gagnés</span>
          </div>
          {trend.loading ? (
            <div className="chart-loading"><Spinner /></div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={trend.data || []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={4}>
                <XAxis dataKey="week_label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'rgba(45,106,79,.05)' }} content={<HeroTooltip />} />
                <Bar name="Nouveaux prospects" dataKey="prospects_count" fill="var(--viz-green)" radius={[5, 5, 0, 0]} maxBarSize={16} />
                <Bar name="Clients gagnés"     dataKey="clients_count"   fill="var(--viz-amber)" radius={[5, 5, 0, 0]} maxBarSize={16} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* RANGÉE DU BAS */}
        <div className="bottom-grid">
          {/* Donut — répartition pipeline */}
          <Card title="Répartition du pipeline">
            {byState.loading ? (
              <div className="chart-loading"><Spinner /></div>
            ) : stateData.length === 0 ? (
              <div className="mini-empty">Aucun prospect dans le pipeline</div>
            ) : (
              <div className="donut-layout">
                <div className="donut-chart">
                  <ResponsiveContainer width="100%" height={170}>
                    <PieChart>
                      <Pie data={stateData} dataKey="count" nameKey="state" innerRadius={54} outerRadius={80} paddingAngle={2} stroke="none">
                        {stateData.map((entry, i) => (
                          <Cell key={i} fill={entry.color || DONUT_FALLBACK[i % DONUT_FALLBACK.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<HeroTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="donut-legend">
                  {stateData.map((d, i) => {
                    const pct = stateTotal ? Math.round((d.count / stateTotal) * 100) : 0;
                    return (
                      <span key={i} className="chip">
                        <span className="chip-dot" style={{ background: d.color || DONUT_FALLBACK[i % DONUT_FALLBACK.length] }} />
                        {d.state} <strong>{pct}%</strong>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>

          {/* Liste — sources */}
          <Card title="Sources des prospects">
            {sources.loading ? (
              <div className="chart-loading"><Spinner /></div>
            ) : sourceData.length === 0 ? (
              <div className="mini-empty">Aucune donnée de source</div>
            ) : (
              <ul className="src-list">
                {sourceData.map((d, i) => {
                  const pct = sourceTotal ? Math.round((d.count / sourceTotal) * 100) : 0;
                  return (
                    <li key={i} className="src-row">
                      <span className="src-name">{d.source || 'Non précisé'}</span>
                      <div className="src-bar">
                        <div className="src-bar-fill" style={{ width: `${(d.count / sourceMax) * 100}%`, background: DONUT_FALLBACK[i % DONUT_FALLBACK.length] }} />
                      </div>
                      <span className="src-pct">{pct}%</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
        </>
        )}
      </div>
    </div>
  );
}
