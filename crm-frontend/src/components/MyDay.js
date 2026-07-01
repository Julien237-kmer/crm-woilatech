// src/components/MyDay.js — écran d'accueil du commercial : « Ma journée »
import React from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Flame, AlertTriangle, ArrowRight } from 'lucide-react';
import { differenceInDays, parseISO } from 'date-fns';
import { clientsAPI, tasksAPI } from '../api';
import { useFetch } from '../hooks/useFetch';
import { Spinner } from './ui';
import './MyDay.css';

const STALE_DAYS = 7;
const PRIORITY_COLOR = { HAUTE: '#EF4444', NORMALE: '#F59E0B', BASSE: '#10B981' };
const STATUS_LABEL   = { EN_ATTENTE: 'En attente', EN_COURS: 'En cours', TERMINEE: 'Terminée', ANNULEE: 'Annulée' };

const compactXAF = (n) =>
  new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0) + ' XAF';

const initials = (c) => `${c.first_name?.[0] || ''}${c.last_name?.[0] || ''}`;
const isActiveProspect = (c) => c.client_type === 'PROSPECT';

export default function MyDay() {
  const clientsQ = useFetch(() => clientsAPI.getAll({ limit: 200 }));
  const tasksQ   = useFetch(() => tasksAPI.getAll({ today: 'true' }));

  const clients = Array.isArray(clientsQ.data) ? clientsQ.data : clientsQ.data?.data || [];
  const tasks   = Array.isArray(tasksQ.data)   ? tasksQ.data   : tasksQ.data?.data   || [];

  // Prospects chauds : score = valeur estimée × probabilité
  const hot = clients
    .filter(isActiveProspect)
    .map((c) => ({ ...c, score: Number(c.estimated_value || 0) * Number(c.probability || 0) / 100 }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  // Relances en retard : prospects sans activité depuis STALE_DAYS jours
  const stale = clients
    .filter(isActiveProspect)
    .map((c) => ({ ...c, days: c.updated_at ? differenceInDays(new Date(), parseISO(c.updated_at)) : 0 }))
    .filter((c) => c.days >= STALE_DAYS)
    .sort((a, b) => b.days - a.days)
    .slice(0, 6);

  const loading = clientsQ.loading || tasksQ.loading;
  if (loading) {
    return <div className="myday-loading"><Spinner size="lg" /></div>;
  }

  return (
    <section className="myday">
      <h2 className="myday-title">Ma journée</h2>

      <div className="myday-grid">
        {/* Tâches du jour */}
        <div className="myday-card">
          <div className="myday-head">
            <span className="myday-ico" style={{ background: 'rgba(122,90,248,.14)', color: 'var(--viz-violet)' }}>
              <CheckSquare size={17} />
            </span>
            <span className="myday-head-title">Mes tâches du jour</span>
            <span className="myday-count">{tasks.length}</span>
          </div>

          {tasks.length === 0 ? (
            <p className="myday-empty">Rien de prévu aujourd'hui 🎉</p>
          ) : (
            <ul className="myday-list">
              {tasks.map((t) => (
                <li key={t.id} className="myday-task">
                  <span className="prio-dot" style={{ background: PRIORITY_COLOR[t.priority] || '#94A3B8' }} />
                  <span className="myday-task-title">{t.title}</span>
                  <span className="myday-task-status">{STATUS_LABEL[t.status] || t.status}</span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/tasks" className="myday-link">Voir toutes mes tâches <ArrowRight size={13} /></Link>
        </div>

        {/* Prospects à prioriser */}
        <div className="myday-card">
          <div className="myday-head">
            <span className="myday-ico" style={{ background: 'rgba(245,158,11,.14)', color: 'var(--viz-amber)' }}>
              <Flame size={17} />
            </span>
            <span className="myday-head-title">Prospects à prioriser</span>
          </div>

          {hot.length === 0 ? (
            <p className="myday-empty">Aucune opportunité chiffrée.</p>
          ) : (
            <ul className="myday-list">
              {hot.map((c) => (
                <li key={c.id}>
                  <Link to={`/clients/${c.id}`} className="myday-prospect">
                    <span className="myday-avatar">{initials(c)}</span>
                    <span className="myday-prospect-info">
                      <span className="myday-prospect-name">{c.first_name} {c.last_name}</span>
                      <span className="myday-prospect-sub">{c.company || 'Particulier'} · {c.probability}%</span>
                    </span>
                    <span className="myday-score" title="Valeur pondérée (valeur × probabilité)">{compactXAF(c.score)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Relances en retard */}
        <div className="myday-card">
          <div className="myday-head">
            <span className="myday-ico" style={{ background: 'rgba(240,68,56,.14)', color: 'var(--trend-down)' }}>
              <AlertTriangle size={17} />
            </span>
            <span className="myday-head-title">Relances en retard</span>
            {stale.length > 0 && <span className="myday-count myday-count-danger">{stale.length}</span>}
          </div>

          {stale.length === 0 ? (
            <p className="myday-empty">Aucune relance en retard 👍</p>
          ) : (
            <ul className="myday-list">
              {stale.map((c) => (
                <li key={c.id}>
                  <Link to={`/clients/${c.id}`} className="myday-prospect">
                    <span className="myday-avatar myday-avatar-warn">{initials(c)}</span>
                    <span className="myday-prospect-info">
                      <span className="myday-prospect-name">{c.first_name} {c.last_name}</span>
                      <span className="myday-prospect-sub">{c.company || 'Particulier'}</span>
                    </span>
                    <span className="myday-days">{c.days} j</span>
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
