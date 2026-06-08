// src/pages/ClientDetail.js
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { clientsAPI, interactionsAPI } from '../api';
import { useFetch } from '../hooks/useFetch';
import { Button, Badge, Card, Modal, Field, Select, PageLoader } from '../components/ui';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';
import './ClientDetail.css';

const TYPE_ICON = { APPEL:'', EMAIL:'', REUNION:'', NOTE:'', AUTRE:'' };

function TimelineEntry({ entry }) {
  const date = new Date(entry.entry_date);
  return (
    <div className="timeline-entry">
      <div className="timeline-dot" data-type={entry.entry_type} />
      <div className="timeline-content">
        <div className="timeline-header">
          <span className="timeline-icon">{TYPE_ICON[entry.subtype] || '•'}</span>
          <span className="timeline-title">{entry.title}</span>
          <span className="timeline-date">
            {format(date, 'dd MMM yyyy HH:mm', { locale: fr })}
          </span>
        </div>
        {entry.detail && <p className="timeline-detail">{entry.detail}</p>}
        {entry.actor && <span className="timeline-actor">par {entry.actor}</span>}
      </div>
    </div>
  );
}

export default function ClientDetail() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const { data: client, loading, refetch } = useFetch(() => clientsAPI.getById(id), [id]);
  const { data: timeline, refetch: refetchTimeline } = useFetch(() => clientsAPI.getTimeline(id), [id]);

  const [showInteraction, setShowInteraction] = useState(false);
  const [interForm, setInterForm]             = useState({ type:'APPEL', subject:'', content:'', durationMinutes:'', followUpRequired: false });
  const [saving, setSaving]                   = useState(false);

  const setInter = (k) => (e) => setInterForm(f => ({
    ...f,
    [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
  }));

  const handleAddInteraction = async () => {
    if (!interForm.content.trim()) { toast.error('Le contenu est requis'); return; }
    setSaving(true);
    try {
      await interactionsAPI.create({ ...interForm, clientId: id });
      toast.success('Interaction enregistrée');
      setShowInteraction(false);
      setInterForm({ type:'APPEL', subject:'', content:'', durationMinutes:'', followUpRequired: false });
      refetchTimeline();
    } finally { setSaving(false); }
  };

  if (loading) return <PageLoader />;
  if (!client) return <div className="page-body">Client introuvable</div>;

  const value = client.estimated_value > 0
    ? new Intl.NumberFormat('fr-FR', { style:'currency', currency:'XAF', maximumFractionDigits:0 }).format(client.estimated_value)
    : '—';

  return (
    <div className="animate-fade">
      {/* Header */}
      <div className="page-header">
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>← Retour</button>
          <div>
            <h1 className="page-title">{client.first_name} {client.last_name}</h1>
            <p className="page-subtitle">{client.company || 'Particulier'}</p>
          </div>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <span className="state-badge" style={{ background: client.state_color + '20', color: client.state_color }}>
            {client.current_state}
          </span>
          <Badge label={client.client_type} />
          <Button onClick={() => setShowInteraction(true)}>+ Interaction</Button>
        </div>
      </div>

      <div className="page-body detail-grid">

        {/* Colonne gauche — informations */}
        <div className="detail-left">
          <Card title="Informations">
            <dl className="info-list">
              <div className="info-row"><dt>Email</dt><dd>{client.email || '—'}</dd></div>
              <div className="info-row"><dt>Téléphone</dt><dd>{client.phone || '—'}</dd></div>
              <div className="info-row"><dt>Entreprise</dt><dd>{client.company || '—'}</dd></div>
              <div className="info-row"><dt>Secteur</dt><dd>{client.company_sector || '—'}</dd></div>
              <div className="info-row"><dt>Taille</dt><dd>{client.company_size || '—'}</dd></div>
              <div className="info-row"><dt>Poste</dt><dd>{client.position_title || '—'}</dd></div>
              <div className="info-row"><dt>Source</dt><dd>{client.source}</dd></div>
              <div className="info-row"><dt>Commercial</dt><dd>{client.assigned_to_name || '—'}</dd></div>
            </dl>
          </Card>

          <Card title="Opportunité" className="mt-14">
            <div className="opp-grid">
              <div className="opp-item">
                <span className="opp-label">Valeur estimée</span>
                <span className="opp-value">{value}</span>
              </div>
              <div className="opp-item">
                <span className="opp-label">Probabilité</span>
                <span className="opp-value" style={{ color:'var(--accent)' }}>{client.probability}%</span>
              </div>
              <div className="opp-item">
                <span className="opp-label">CA pondéré</span>
                <span className="opp-value">
                  {client.estimated_value > 0
                    ? new Intl.NumberFormat('fr-FR', { notation:'compact' }).format(client.estimated_value * client.probability / 100) + ' XAF'
                    : '—'}
                </span>
              </div>
            </div>
          </Card>

          {client.notes && (
            <Card title="Notes" className="mt-14">
              <p style={{ fontSize:'.875rem', color:'var(--text-secondary)', lineHeight:1.6 }}>{client.notes}</p>
            </Card>
          )}

          {/* Tâches liées */}
          {client.tasks?.length > 0 && (
            <Card title={`Tâches (${client.tasks.length})`} className="mt-14">
              <div className="tasks-mini-list">
                {client.tasks.map(t => (
                  <div key={t.id} className="task-mini-item">
                    <span className={`badge priority-${t.priority?.toLowerCase()}`}>{t.priority}</span>
                    <span className="task-mini-title">{t.title}</span>
                    <span className="task-mini-date">{t.due_date}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Colonne droite — timeline */}
        <div className="detail-right">
          <Card title="Timeline des interactions">
            {!timeline || timeline.length === 0
              ? <div className="empty-state"><span className="empty-state-icon"></span><p>Aucune interaction enregistrée</p></div>
              : (
                <div className="timeline">
                  {timeline.map((entry, i) => <TimelineEntry key={i} entry={entry} />)}
                </div>
              )
            }
          </Card>
        </div>
      </div>

      {/* Modal nouvelle interaction */}
      <Modal open={showInteraction} title="Enregistrer une interaction" onClose={() => setShowInteraction(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowInteraction(false)}>Annuler</Button>
            <Button loading={saving} onClick={handleAddInteraction}>Enregistrer</Button>
          </>
        }
      >
        <div className="form-row-2">
          <Select label="Type" value={interForm.type} onChange={setInter('type')}>
            <option value="APPEL"> Appel</option>
            <option value="EMAIL"> Email</option>
            <option value="REUNION"> Réunion</option>
            <option value="NOTE"> Note interne</option>
            <option value="AUTRE"> Autre</option>
          </Select>
          <Field label="Durée (minutes)" type="number" value={interForm.durationMinutes}
            onChange={setInter('durationMinutes')} placeholder="30" />
        </div>
        <Field label="Objet / sujet" value={interForm.subject} onChange={setInter('subject')} placeholder="Ex : Présentation produit" />
        <Field label="Compte-rendu *" textarea value={interForm.content} onChange={setInter('content')}
          placeholder="Résumé de l'échange, points clés, décisions…" />
        <label style={{ display:'flex', alignItems:'center', gap:8, fontSize:'.85rem', cursor:'pointer' }}>
          <input type="checkbox" checked={interForm.followUpRequired} onChange={setInter('followUpRequired')} />
          Créer une tâche de suivi automatiquement
        </label>
      </Modal>
    </div>
  );
}
