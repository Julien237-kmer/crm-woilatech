// src/pages/ActionLog.js — Journal global des actions (ADMIN)
import React, { useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUpDown, Mail, Power, KeyRound, Activity } from 'lucide-react';
import { logsAPI } from '../api';
import { usePaginatedFetch } from '../hooks/useFetch';
import { Card, Select, PageLoader, EmptyState } from '../components/ui';
import './Interactions.css';
import './ActionLog.css';

const ACTION_META = {
  CREATE:         { label: 'Création',       color: '#16A34A', Icon: Plus },
  UPDATE:         { label: 'Modification',   color: '#3B82F6', Icon: Pencil },
  DELETE:         { label: 'Suppression',    color: '#EF4444', Icon: Trash2 },
  REORDER:        { label: 'Réorganisation', color: '#8B5CF6', Icon: ArrowUpDown },
  EMAIL:          { label: 'Email envoyé',   color: '#6366F1', Icon: Mail },
  TOGGLE_ACTIVE:  { label: 'Activation',     color: '#F59E0B', Icon: Power },
  RESET_PASSWORD: { label: 'Réinit. MDP',    color: '#F59E0B', Icon: KeyRound },
};

const ENTITY_LABEL = {
  clients: 'Client', tasks: 'Tâche', users: 'Utilisateur',
  interactions: 'Interaction', pipeline: 'Pipeline',
};

const ROLE_COLOR = { ADMIN: '#8B5CF6', MANAGER: '#16C784', COMMERCIAL: '#3B82F6' };

function formatWhen(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function ActionLog() {
  const [entity, setEntity] = useState('');
  const [action, setAction] = useState('');

  const { data, loading } = usePaginatedFetch(
    logsAPI.getAll,
    { entity: entity || undefined, action: action || undefined, limit: 300 }
  );

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Journal des actions</h1>
          <p className="page-subtitle">
            Traçabilité de toutes les opérations effectuées dans l'application
          </p>
        </div>
        <div className="al-filters">
          <Select value={entity} onChange={(e) => setEntity(e.target.value)}>
            <option value="">Toutes les entités</option>
            {Object.keys(ENTITY_LABEL).map((k) => (
              <option key={k} value={k}>{ENTITY_LABEL[k]}</option>
            ))}
          </Select>
          <Select value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">Toutes les actions</option>
            {Object.keys(ACTION_META).map((k) => (
              <option key={k} value={k}>{ACTION_META[k].label}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="page-body">
        <Card>
          {loading ? (
            <PageLoader />
          ) : !data.length ? (
            <EmptyState icon={<Activity size={42} strokeWidth={1.5} />} message="Aucune action journalisée pour ce filtre." />
          ) : (
            <>
              <div className="ix-count">{data.length} action{data.length > 1 ? 's' : ''}</div>
              <div className="ix-table-wrap">
                <table className="ix-table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Utilisateur</th>
                      <th>Entité</th>
                      <th>Réf.</th>
                      <th>Adresse IP</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((log) => {
                      const meta = ACTION_META[log.action] || { label: log.action, color: '#94A3B8', Icon: Activity };
                      const { Icon } = meta;
                      return (
                        <tr key={log.id}>
                          <td>
                            <span className="ix-type" style={{ color: meta.color, background: `${meta.color}18` }}>
                              <Icon size={14} /> {meta.label}
                            </span>
                          </td>
                          <td>
                            <div className="al-user">
                              <span className="al-user-name">{log.user_name || '—'}</span>
                              {log.user_role && (
                                <span className="al-role" style={{ color: ROLE_COLOR[log.user_role] || '#64748B' }}>
                                  {log.user_role}
                                </span>
                              )}
                            </div>
                          </td>
                          <td>{ENTITY_LABEL[log.entity_type] || log.entity_type}</td>
                          <td className="al-ref">{log.entity_id ? `#${log.entity_id}` : '—'}</td>
                          <td className="al-ip">{log.ip_address || '—'}</td>
                          <td className="ix-when">{formatWhen(log.created_at)}</td>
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
