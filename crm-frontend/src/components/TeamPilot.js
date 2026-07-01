// src/components/TeamPilot.js — cockpit du manager : « Pilotage d'équipe »
import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, AlertTriangle } from 'lucide-react';
import { differenceInDays, parseISO } from 'date-fns';
import { reportingAPI, clientsAPI } from '../api';
import { useFetch } from '../hooks/useFetch';
import { Spinner } from './ui';
import './TeamPilot.css';

const STALE_DAYS = 7;
const RANK_COLOR = ['#F59E0B', '#94A3B8', '#B45309']; // or, argent, bronze

const compactXAF = (n) =>
  new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0) + ' XAF';
const initials = (name = '') => name.split(' ').map((p) => p[0]).slice(0, 2).join('');

export default function TeamPilot() {
  const perfQ    = useFetch(() => reportingAPI.getByCommercial());
  const clientsQ = useFetch(() => clientsAPI.getAll({ limit: 200 }));

  const perf    = Array.isArray(perfQ.data) ? perfQ.data : perfQ.data?.data || [];
  const clients = Array.isArray(clientsQ.data) ? clientsQ.data : clientsQ.data?.data || [];

  const board = [...perf]
    .map((p) => ({ ...p, revenue: Number(p.revenue_won || 0), conv: Number(p.conversion_rate || 0) }))
    .sort((a, b) => b.revenue - a.revenue);
  const maxRevenue = Math.max(1, ...board.map((b) => b.revenue));

  // Deals à risque : gros prospects non terminaux, stagnants (> STALE_DAYS)
  const risky = clients
    .filter((c) => c.client_type === 'PROSPECT' && Number(c.estimated_value || 0) > 0)
    .map((c) => ({ ...c, days: c.updated_at ? differenceInDays(new Date(), parseISO(c.updated_at)) : 0 }))
    .filter((c) => c.days >= STALE_DAYS)
    .sort((a, b) => Number(b.estimated_value) - Number(a.estimated_value))
    .slice(0, 6);

  if (perfQ.loading || clientsQ.loading) {
    return <div className="tp-loading"><Spinner size="lg" /></div>;
  }

  return (
    <section className="teampilot">
      <h2 className="tp-title">Pilotage d'équipe</h2>

      <div className="tp-grid">
        {/* Classement des commerciaux */}
        <div className="tp-card">
          <div className="tp-head">
            <span className="tp-ico" style={{ background: 'rgba(245,158,11,.14)', color: 'var(--viz-amber)' }}>
              <Trophy size={17} />
            </span>
            <span className="tp-head-title">Classement des commerciaux</span>
          </div>

          {board.length === 0 ? (
            <p className="tp-empty">Aucun commercial actif.</p>
          ) : (
            <ul className="tp-board">
              {board.map((c, i) => (
                <li key={c.commercial} className="tp-row">
                  <span className="tp-rank" style={{ background: RANK_COLOR[i] || 'var(--border-strong)' }}>{i + 1}</span>
                  <span className="tp-avatar">{initials(c.commercial)}</span>
                  <div className="tp-row-main">
                    <div className="tp-row-top">
                      <span className="tp-name">{c.commercial}</span>
                      <span className="tp-revenue">{compactXAF(c.revenue)}</span>
                    </div>
                    <div className="tp-bar"><div className="tp-bar-fill" style={{ width: `${(c.revenue / maxRevenue) * 100}%` }} /></div>
                    <div className="tp-row-sub">
                      <span>{c.total_prospects} prospects</span>
                      <span>·</span>
                      <span>{c.conv}% conversion</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Deals à risque */}
        <div className="tp-card">
          <div className="tp-head">
            <span className="tp-ico" style={{ background: 'rgba(240,68,56,.14)', color: 'var(--trend-down)' }}>
              <AlertTriangle size={17} />
            </span>
            <span className="tp-head-title">Deals à risque</span>
            {risky.length > 0 && <span className="tp-count">{risky.length}</span>}
          </div>

          {risky.length === 0 ? (
            <p className="tp-empty">Aucun deal stagnant 👍</p>
          ) : (
            <ul className="tp-risk">
              {risky.map((c) => (
                <li key={c.id}>
                  <Link to={`/clients/${c.id}`} className="tp-risk-row">
                    <div className="tp-risk-info">
                      <span className="tp-risk-name">{c.company || `${c.first_name} ${c.last_name}`}</span>
                      <span className="tp-risk-sub">{c.current_state} · {c.assigned_to_name || 'Non affecté'}</span>
                    </div>
                    <div className="tp-risk-right">
                      <span className="tp-risk-value">{compactXAF(c.estimated_value)}</span>
                      <span className="tp-risk-days">{c.days} j</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
