// src/components/ManagerDashboard.js — dashboard manager, style « Sequence »
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import {
  Plus, FileText, Download, ArrowUpRight, ArrowDownLeft,
  Wallet, Target, TrendingUp, Trophy, Activity, CalendarDays,
} from 'lucide-react';
import { reportingAPI, clientsAPI } from '../api';
import { useFetch } from '../hooks/useFetch';
import { PageLoader } from './ui';
import './ManagerDashboard.css';

const fmtXAF = (n, compact = true) =>
  new Intl.NumberFormat('fr-FR', compact
    ? { notation: 'compact', maximumFractionDigits: 1 }
    : { maximumFractionDigits: 0 }
  ).format(n || 0) + ' XAF';
const initials = (name = '') => name.split(' ').map((p) => p[0]).slice(0, 2).join('');
const RANK_COLOR = ['#F59E0B', '#94A3B8', '#B45309'];

function FlowTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="mgr-tip">
      <div className="mgr-tip-label">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="mgr-tip-row">
          <span className="mgr-tip-dot" style={{ background: p.color }} />
          {p.name}<strong>{Math.abs(p.value)}</strong>
        </div>
      ))}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, tint }) {
  return (
    <div className="mgr-stat-card">
      <span className="mgr-stat-ico" style={{ background: `${tint}18`, color: tint }}><Icon size={18} /></span>
      <span className="mgr-stat-value">{value}</span>
      <span className="mgr-stat-label">{label}</span>
      <span className="mgr-stat-sub">{sub}</span>
    </div>
  );
}

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const kpisQ    = useFetch(() => reportingAPI.getDashboard());
  const trendQ   = useFetch(() => reportingAPI.getWeeklyTrend());
  const perfQ    = useFetch(() => reportingAPI.getByCommercial());
  const clientsQ = useFetch(() => clientsAPI.getAll({ limit: 200 }));

  if (kpisQ.loading) return <PageLoader />;

  const k = kpisQ.data || {};
  const trend = (trendQ.data || []).map((t) => ({
    week_label: t.week_label,
    prospects: Number(t.prospects_count),
    won: -Number(t.clients_count),
  }));
  const perf = (Array.isArray(perfQ.data) ? perfQ.data : perfQ.data?.data || [])
    .map((p) => ({ ...p, revenue: Number(p.revenue_won || 0), conv: Number(p.conversion_rate || 0) }))
    .sort((a, b) => b.revenue - a.revenue);
  const clients = Array.isArray(clientsQ.data) ? clientsQ.data : clientsQ.data?.data || [];

  const caGagne  = perf.reduce((s, p) => s + p.revenue, 0);
  const totalNew = trend.reduce((s, t) => s + t.prospects, 0);
  const totalWon = trend.reduce((s, t) => s + Math.abs(t.won), 0);
  const maxRevenue = Math.max(1, ...perf.map((p) => p.revenue));
  const recent = [...clients]
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    .slice(0, 6);

  return (
    <div className="animate-fade mgr">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="page-subtitle">Vue d'ensemble de l'équipe commerciale</p>
        </div>
        <span className="period-chip">
          <CalendarDays size={15} />
          {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
        </span>
      </div>

      <div className="page-body">
        {/* HERO — chiffre-clé sur bandeau vert foncé */}
        <div className="mgr-hero">
          <div className="mgr-hero-left">
            <span className="mgr-hero-label">CA du pipeline · pondéré</span>
            <div className="mgr-hero-value">
              {fmtXAF(k.potentialRevenue, false)}
              {k.newThisWeek > 0 && (
                <span className="mgr-hero-trend"><ArrowUpRight size={15} /> {k.newThisWeek} cette sem.</span>
              )}
            </div>
          </div>
          <div className="mgr-hero-actions">
            <button className="mgr-btn mgr-btn-emerald" onClick={() => navigate('/clients')}>
              <Plus size={16} /> Nouveau prospect
            </button>
            <button className="mgr-btn mgr-btn-ghost" onClick={() => navigate('/reporting')}>
              <FileText size={16} /> Rapport
            </button>
            <button className="mgr-btn mgr-btn-ghost" onClick={() => navigate('/reporting')}>
              <Download size={16} /> Exporter
            </button>
          </div>
        </div>

        {/* FLUX du pipeline (graphe divergent) + stats latérales */}
        <div className="mgr-flow-card">
          <div className="mgr-card-head">
            <span className="mgr-card-title"><Activity size={16} /> Flux du pipeline — 12 semaines</span>
          </div>
          <div className="mgr-flow-body">
            <div className="mgr-chart">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barGap={2}>
                  <XAxis dataKey="week_label" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} tickFormatter={(v) => Math.abs(v)} />
                  <ReferenceLine y={0} stroke="#E2E8F0" />
                  <Tooltip cursor={{ fill: 'rgba(16,61,54,.05)' }} content={<FlowTooltip />} />
                  <Bar name="Nouveaux prospects" dataKey="prospects" fill="#103D36" radius={[4, 4, 0, 0]} maxBarSize={15} />
                  <Bar name="Clients gagnés" dataKey="won" fill="#16C784" radius={[0, 0, 4, 4]} maxBarSize={15} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mgr-flow-side">
              <div className="mgr-side-stat">
                <span className="mgr-side-ico dark"><ArrowDownLeft size={18} /></span>
                <div>
                  <span className="mgr-side-label">Nouveaux prospects</span>
                  <span className="mgr-side-value">{totalNew}</span>
                </div>
              </div>
              <div className="mgr-side-stat">
                <span className="mgr-side-ico emerald"><ArrowUpRight size={18} /></span>
                <div>
                  <span className="mgr-side-label">Clients gagnés</span>
                  <span className="mgr-side-value">{totalWon}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 cartes comparatives */}
        <div className="mgr-stats">
          <StatCard icon={Wallet}     label="CA gagné"           value={fmtXAF(caGagne)}            sub="Total remporté par l'équipe" tint="#16C784" />
          <StatCard icon={TrendingUp} label="Pipeline en cours"  value={fmtXAF(k.potentialRevenue)} sub="Pondéré par probabilité"     tint="#103D36" />
          <StatCard icon={Target}     label="Taux de conversion" value={`${k.conversionRate ?? 0}%`} sub="Ce mois-ci"                  tint="#0EA5E9" />
        </div>

        {/* Activité récente + Classement */}
        <div className="mgr-bottom">
          <div className="mgr-card">
            <div className="mgr-card-head">
              <span className="mgr-card-title"><Activity size={16} /> Activité récente</span>
            </div>
            <table className="mgr-table">
              <thead>
                <tr><th>Prospect</th><th>Étape</th><th>Valeur</th><th>Commercial</th></tr>
              </thead>
              <tbody>
                {recent.map((c) => (
                  <tr key={c.id} onClick={() => navigate(`/clients/${c.id}`)}>
                    <td>
                      <div className="mgr-cell-main">{c.company || `${c.first_name} ${c.last_name}`}</div>
                      <div className="mgr-cell-sub">{c.first_name} {c.last_name}</div>
                    </td>
                    <td>
                      <span className="mgr-pill" style={{ background: `${c.state_color || '#94A3B8'}1e`, color: c.state_color || '#64748B' }}>
                        {c.current_state || '—'}
                      </span>
                    </td>
                    <td className="mgr-mono">{fmtXAF(c.estimated_value)}</td>
                    <td className="mgr-cell-sub">{c.assigned_to_name || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mgr-card">
            <div className="mgr-card-head">
              <span className="mgr-card-title"><Trophy size={16} /> Classement</span>
            </div>
            <ul className="mgr-board">
              {perf.map((c, i) => (
                <li key={c.commercial} className="mgr-board-row">
                  <span className="mgr-rank" style={{ background: RANK_COLOR[i] || '#CBD5E1' }}>{i + 1}</span>
                  <span className="mgr-avatar">{initials(c.commercial)}</span>
                  <div className="mgr-board-main">
                    <div className="mgr-board-top">
                      <span className="mgr-board-name">{c.commercial}</span>
                      <span className="mgr-mono">{fmtXAF(c.revenue)}</span>
                    </div>
                    <div className="mgr-bar"><div className="mgr-bar-fill" style={{ width: `${(c.revenue / maxRevenue) * 100}%` }} /></div>
                    <div className="mgr-board-sub">{c.total_prospects} prospects · {c.conv}% conv.</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
