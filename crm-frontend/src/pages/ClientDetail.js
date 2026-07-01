// src/pages/ClientDetail.js
import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Paperclip, Upload, Download, Trash2, FileText, Mail } from 'lucide-react';
import { clientsAPI, interactionsAPI, attachmentsAPI, emailsAPI } from '../api';
import { useFetch } from '../hooks/useFetch';
import { Button, Badge, Card, Modal, Field, Select, PageLoader } from '../components/ui';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';
import './ClientDetail.css';
import Swal from "sweetalert2";

const TYPE_ICON = { APPEL:'', EMAIL:'', REUNION:'', NOTE:'', AUTRE:'' };

function humanSize(bytes) {
  if (!bytes) return '';
  const u = ['o', 'Ko', 'Mo', 'Go'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i ? 1 : 0)} ${u[i]}`;
}

function AttachmentsCard({ clientId }) {
  const { data: files, loading, refetch } = useFetch(() => attachmentsAPI.getByClient(clientId), [clientId]);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('Fichier trop volumineux (max 10 Mo)'); return; }
    setUploading(true);
    try {
      await attachmentsAPI.upload(clientId, file);
      toast.success('Pièce jointe ajoutée');
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || "Échec de l'upload");
    } finally { setUploading(false); }
  };
const onDelete = async (id) => {
  const result = await Swal.fire({
    title: "Supprimer cette pièce jointe ?",
    text: "Cette action est irréversible.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Oui, supprimer",
    cancelButtonText: "Annuler",
    confirmButtonColor: "#d33",
    cancelButtonColor: "#6c757d"
  });

  if (!result.isConfirmed) return;

  try {
    await attachmentsAPI.remove(id);

    await Swal.fire({
      icon: "success",
      title: "Pièce jointe supprimée",
      timer: 1500,
      showConfirmButton: false
    });

    refetch();
  } catch (err) {
    Swal.fire({
      icon: "error",
      title: "Erreur",
      text: err.response?.data?.message || "Impossible de supprimer la pièce jointe."
    });
  }
};
  return (
    <Card
      title={`Documents${files?.length ? ` (${files.length})` : ''}`}
      className="mt-14"
      action={
        <button className="btn btn-secondary btn-sm" disabled={uploading} onClick={() => inputRef.current?.click()}>
          {uploading ? <span className="spinner spinner-sm" /> : <Upload size={14} />} Ajouter
        </button>
      }
    >
      <input ref={inputRef} type="file" hidden onChange={onPick}
        accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.txt,.csv" />

      {loading ? (
        <p style={{ fontSize:'var(--text-sm)', color:'var(--text-muted)' }}>Chargement…</p>
      ) : !files || files.length === 0 ? (
        <div className="att-empty">
          <Paperclip size={26} strokeWidth={1.5} style={{ opacity:.35 }} />
          <p>Aucun document. Ajoutez un devis, un contrat…</p>
        </div>
      ) : (
        <ul className="att-list">
          {files.map(f => (
            <li key={f.id} className="att-item">
              <FileText size={18} className="att-icon" />
              <div className="att-info">
                <button className="att-name" onClick={() => attachmentsAPI.download(f.id, f.original_name)}>
                  {f.original_name}
                </button>
                <span className="att-meta">{humanSize(f.size_bytes)}{f.uploaded_by_name ? ` · ${f.uploaded_by_name}` : ''}</span>
              </div>
              <button className="btn btn-ghost btn-sm" title="Télécharger" onClick={() => attachmentsAPI.download(f.id, f.original_name)}>
                <Download size={15} />
              </button>
              <button className="btn btn-ghost btn-sm" style={{ color:'var(--danger)' }} title="Supprimer" onClick={() => onDelete(f.id)}>
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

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

  // Envoi d'email
  const [showEmail, setShowEmail]   = useState(false);
  const [emailForm, setEmailForm]   = useState({ subject:'', body:'' });
  const [sending, setSending]       = useState(false);
  const { data: mailStatus } = useFetch(() => emailsAPI.status(), []);
  const smtpReady = mailStatus?.configured;

  const setMail = (k) => (e) => setEmailForm(f => ({ ...f, [k]: e.target.value }));

  const handleSendEmail = async () => {
    if (!emailForm.subject.trim() || !emailForm.body.trim()) {
      toast.error('Sujet et message requis'); return;
    }
    setSending(true);
    try {
      const res = await emailsAPI.send({ clientId: id, subject: emailForm.subject, body: emailForm.body });
      toast.success(res.data?.data?.sent
        ? `Email envoyé à ${client.email}`
        : 'Email enregistré (SMTP non configuré — envoi simulé)');
      setShowEmail(false);
      setEmailForm({ subject:'', body:'' });
      refetchTimeline();
    } catch (err) {
      toast.error(err.response?.data?.message || "Échec de l'envoi");
    } finally { setSending(false); }
  };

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
          <button className="btn btn-ghost btn-sm" style={{ display:'inline-flex', alignItems:'center', gap:5 }} onClick={() => navigate(-1)}><ArrowLeft size={15} /> Retour</button>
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
          <Button variant="secondary" onClick={() => setShowEmail(true)} disabled={!client.email}
            title={client.email ? `Envoyer un email à ${client.email}` : "Ce client n'a pas d'email"}>
            <Mail size={15} /> Email
          </Button>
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

          {/* Pièces jointes */}
          <AttachmentsCard clientId={id} />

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

      {/* Modal envoi d'email */}
      <Modal open={showEmail} title={`Envoyer un email — ${client.first_name} ${client.last_name}`} onClose={() => setShowEmail(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowEmail(false)}>Annuler</Button>
            <Button loading={sending} onClick={handleSendEmail}><Mail size={15} /> Envoyer</Button>
          </>
        }
      >
        <div className="info-row" style={{ marginBottom:12 }}>
          <dt style={{ color:'var(--text-secondary)' }}>Destinataire</dt>
          <dd style={{ fontWeight:600 }}>{client.email}</dd>
        </div>
        <Field label="Sujet *" value={emailForm.subject} onChange={setMail('subject')} placeholder="Ex : Suite à notre échange" />
        <Field label="Message *" textarea value={emailForm.body} onChange={setMail('body')}
          placeholder="Bonjour,&#10;&#10;…" style={{ minHeight:160 }} />
        {!smtpReady && (
          <p style={{ fontSize:'.8rem', color:'var(--warning, #B45309)', background:'#FEF3C7', padding:'8px 10px', borderRadius:8, marginTop:4 }}>
            ⚠️ SMTP non configuré : l'email sera <strong>enregistré comme interaction</strong> mais pas réellement envoyé. Configurez <code>SMTP_*</code> dans le <code>.env</code> du backend pour activer l'envoi.
          </p>
        )}
      </Modal>
    </div>
  );
}
