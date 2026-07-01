// src/pages/Interactions.js — Vue globale de toutes les interactions
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, Users, StickyNote, MoreHorizontal, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { interactionsAPI } from '../api';
import { usePaginatedFetch } from '../hooks/useFetch';
import { Card, Select, PageLoader, EmptyState, Badge } from '../components/ui';
import './Interactions.css';

const TYPE_META = {
  APPEL:   { label: 'Appel',    color: '#3B82F6', Icon: Phone },
  EMAIL:   { label: 'Email',    color: '#6366F1', Icon: Mail },
  REUNION: { label: 'Réunion',  color: '#8B5CF6', Icon: Users },
  NOTE:    { label: 'Note',     color: '#64748B', Icon: StickyNote },
  AUTRE:   { label: 'Autre',    color: '#94A3B8', Icon: MoreHorizontal },
};

function formatWhen(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function Interactions() {
  const [type, setType] = useState('');
  const { data, loading, total } = usePaginatedFetch(
    interactionsAPI.getAll,
    { type: type || undefined, limit: 200 }
  );

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Interactions</h1>
          <p className="page-subtitle">
            Historique de tous les échanges avec vos clients et prospects
          </p>
        </div>
        <div className="ix-filter">
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Tous les types</option>
            {Object.entries(TYPE_META).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="page-body">
        <Card>
          {loading ? (
            <PageLoader />
          ) : !data.length ? (
            <EmptyState message="Aucune interaction enregistrée pour le moment." />
          ) : (
            <>
              <div className="ix-count">{total || data.length} interaction{(total || data.length) > 1 ? 's' : ''}</div>
              <div className="ix-table-wrap">
                <table className="ix-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Client</th>
                      <th>Sujet</th>
                      <th>Sens</th>
                      <th>Par</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((it) => {
                      const meta = TYPE_META[it.type] || TYPE_META.AUTRE;
                      const { Icon } = meta;
                      return (
                        <tr key={it.id}>
                          <td>
                            <span className="ix-type" style={{ color: meta.color, background: `${meta.color}18` }}>
                              <Icon size={14} /> {meta.label}
                            </span>
                          </td>
                          <td>
                            <Link to={`/clients/${it.client_id}`} className="ix-client">
                              <span className="ix-client-name">{it.client_name}</span>
                              {it.client_company && <span className="ix-client-co">{it.client_company}</span>}
                            </Link>
                          </td>
                          <td className="ix-subject">
                            <div className="ix-subject-title">{it.subject || <em>(sans sujet)</em>}</div>
                            {it.content && <div className="ix-subject-preview">{it.content}</div>}
                          </td>
                          <td>
                            {it.direction === 'ENTRANT'
                              ? <span className="ix-dir ix-dir-in"><ArrowDownLeft size={13} /> Entrant</span>
                              : <span className="ix-dir ix-dir-out"><ArrowUpRight size={13} /> Sortant</span>}
                          </td>
                          <td className="ix-by">{it.done_by}</td>
                          <td className="ix-when">
                            {formatWhen(it.occurred_at)}
                            {!!it.follow_up_required && <Badge label="Suivi requis" color="#F59E0B" />}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
