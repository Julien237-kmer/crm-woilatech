// src/pages/Clients.js — Hiérarchie visuelle claire
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Pencil, Trash2, Building2, User, ChevronLeft, ChevronRight, UserSearch } from 'lucide-react';
import { clientsAPI } from '../api';
import { usePaginatedFetch } from '../hooks/useFetch';
import { Button, Badge, EmptyState, Modal, Field, Select, TableSkeleton } from '../components/ui';
import { ExportGroup } from '../components/ui/ExportButton';
import { exportClientsPDF, exportClientsExcel } from '../utils/exportService';
import { useAuth } from '../context/AuthContext';
import ManagerClients from '../components/ManagerClients';
import toast from 'react-hot-toast';
import Swal from "sweetalert2";
import './Clients.css';
import '../components/ui/ExportButton.css';

const SERVICES = [
  { id:1, name:'Dév. mobile',   icon:'' },
  { id:2, name:'Dév. web',      icon:'' },
  { id:3, name:'IA & outils',   icon:'' },
  { id:4, name:'Graphisme',     icon:'' },
  { id:5, name:'E-commerce',    icon:'' },
  { id:6, name:'Formation',     icon:'' },
  { id:7, name:'Contenu',       icon:'' },
  { id:8, name:'Marketing',     icon:'' },
];

// ── Composant numéro de section ───────────────────────────────
function SectionNum({ n }) {
  return (
    <div style={{
      width:22, height:22, borderRadius:'50%',
      background:'var(--accent)', color:'#fff',
      fontSize:11, fontWeight:600, flexShrink:0,
      display:'flex', alignItems:'center', justifyContent:'center',
    }}>{n}</div>
  );
}

// ── Section wrapper ───────────────────────────────────────────
function FormSection({ num, title, badge, children }) {
  return (
    <div style={{ marginBottom:14 }}>
      {/* En-tête de section avec numéro */}
      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
        <SectionNum n={num} />
        <span style={{ fontSize:13, fontWeight:500, color:'var(--text-primary)' }}>{title}</span>
        {badge}
      </div>
      {/* Corps de section avec accent gauche */}
      <div style={{
  background:'#FFFFFF',
  border:'1px solid rgba(82,183,136,.08)',
  borderRadius:'16px',
  padding:'18px',
  display:'flex',
  flexDirection:'column',
  gap:'12px',

  boxShadow:'0 8px 25px rgba(15,23,42,.05)',

  transition:'all .25s ease'
}}>
        {children}
      </div>
    </div>
  );
}

// ── Formulaire avec hiérarchie ────────────────────────────────
export function ClientForm({ initial = {}, onSubmit, onClose, loading }) {
  const [contactType, setContactType] = useState(initial.company ? 'ENTREPRISE' : 'PARTICULIER');
  const [selectedServices, setSelectedServices] = useState(
    initial.services ? initial.services.map(s => s.id) : []
  );
  const [form, setForm] = useState({
    firstName:      initial.first_name      || '',
    lastName:       initial.last_name       || '',
    email:          initial.email           || '',
    phone:          initial.phone           || '',
    company:        initial.company         || '',
    companySector:  initial.company_sector  || '',
    companySize:    initial.company_size    || '',
    positionTitle:  initial.position_title  || '',
    clientType:     initial.client_type     || 'PROSPECT',
    source:         initial.source          || 'AUTRE',
    estimatedValue: initial.estimated_value || '',
    probability:    initial.probability     || 0,
    notes:          initial.notes           || '',
  });

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const toggleSvc = id => setSelectedServices(prev =>
    prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
  );

  const isEnt = contactType === 'ENTREPRISE';
  let sectionNum = 1;

  const handleSubmit = () => {
    if (!form.firstName.trim() || !form.lastName.trim()) { toast.error('Prénom et nom obligatoires'); return; }
    if (isEnt && !form.company.trim()) { toast.error('Nom de l\'entreprise obligatoire'); return; }
    onSubmit({ ...form, contactType, serviceIds: selectedServices });
  };

  return (
    <div>
      {/* ── Sous-titre formulaire ── */}
      <p style={{ fontSize:12, color:'var(--text-muted)', marginBottom:14 }}>
        Remplissez les informations du contact à ajouter au pipeline
      </p>

      {/* ── Sélecteur type — sans numéro, c'est le point de départ ── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:16 }}>
        {['PARTICULIER','ENTREPRISE'].map(type => (
          <button key={type} type="button"
            onClick={() => setContactType(type)}
            style={{
              display:'flex', alignItems:'center', gap:10,
              padding:'9px 12px', borderRadius:'var(--radius-sm)',
              border: contactType === type ? '1.5px solid var(--accent)' : '1px solid var(--border)',
              background: contactType === type ? 'var(--primary-soft)' : 'var(--bg-card)',
              cursor:'pointer', transition:'all .15s',
              boxShadow: contactType === type ? '0 0 0 2px rgba(82,183,136,.12)' : 'none',
            }}>
            <div style={{
              width:30, height:30, borderRadius:6, flexShrink:0,
              background: contactType === type ? 'var(--accent)' : 'var(--bg)',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:14, transition:'all .15s',
            }}>
              {type === 'PARTICULIER' ? '' : ''}
            </div>
            <div style={{ textAlign:'left' }}>
              <div style={{ fontSize:13, fontWeight:500, color: contactType === type ? 'var(--primary)' : 'var(--text-primary)' }}>
                {type === 'PARTICULIER' ? 'Particulier' : 'Entreprise'}
              </div>
              <div style={{ fontSize:11, color:'var(--text-muted)' }}>
                {type === 'PARTICULIER' ? 'Personne physique' : 'Personne morale'}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* ── Section 1 — Identité ── */}
      <FormSection num={sectionNum++} title="Identité du contact">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          <Field label="Prénom *"  value={form.firstName} onChange={set('firstName')} placeholder="Jean" />
          <Field label="Nom *"     value={form.lastName}  onChange={set('lastName')}  placeholder="Dupont" />
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          <Field label="Email"     value={form.email}     onChange={set('email')}     type="email" placeholder="jean@exemple.com" />
          <Field label="Téléphone" value={form.phone}     onChange={set('phone')}     placeholder="+237 6xx xxx xxx" />
        </div>
        {isEnt && <Field label="Poste occupé" value={form.positionTitle} onChange={set('positionTitle')} placeholder="DG, DRH, CEO…" />}
      </FormSection>

      {/* ── Section 2 — Entreprise (conditionnel) ── */}
      {isEnt && (
        <FormSection num={sectionNum++} title="Informations entreprise">
          <Field label="Nom de l'entreprise *" value={form.company} onChange={set('company')} placeholder="Ex : WoilaTech SARL" />
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
            <Field label="Secteur" value={form.companySector} onChange={set('companySector')} placeholder="Tech, Finance…" />
            <Select label="Taille" value={form.companySize} onChange={set('companySize')}>
              <option value="">— Choisir —</option>
              <option value="TPE">TPE (1–9)</option>
              <option value="PME">PME (10–249)</option>
              <option value="ETI">ETI (250–4999)</option>
              <option value="GE">Grande entreprise</option>
            </Select>
          </div>
        </FormSection>
      )}

      {/* ── Section services ── */}
      <FormSection
        num={sectionNum++}
        title="Services souhaités"
        badge={selectedServices.length > 0 && (
          <span style={{
            background:'var(--accent)', color:'#fff',
            fontSize:10, fontWeight:600,
            padding:'1px 7px', borderRadius:99,
          }}>{selectedServices.length}</span>
        )}
      >
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6 }}>
          {SERVICES.map(s => {
            const on = selectedServices.includes(s.id);
            return (
              <button key={s.id} type="button" onClick={() => toggleSvc(s.id)}
                style={{
                  padding:'16px 10px', borderRadius:6, cursor:'pointer',
                  border: on ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                  background: on ? 'var(--primary-soft)' : 'var(--bg-card)',
                  display:'flex', flexDirection:'column', alignItems:'center', gap:3,
                  boxShadow: on
  ? '0 8px 20px rgba(82,183,136,.18)'
  : '0 2px 8px rgba(15,23,42,.04)',
                  transition:'all .15s',
                }}>
                <span style={{ fontSize:24 }}>{s.icon}</span>
                <span style={{
                  fontSize:12, lineHeight:1.2, textAlign:'center',
                  color: on ? 'var(--primary)' : 'var(--text-muted)',
                  fontWeight: on ? 500 : 400,
                }}>{s.name}</span>
              </button>
            );
          })}
        </div>
      </FormSection>

      {/* ── Section infos commerciales ── */}
      <FormSection num={sectionNum++} title="Informations commerciales">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8 }}>
          <Select label="Statut" value={form.clientType} onChange={set('clientType')}>
            <option value="PROSPECT">Prospect</option>
            <option value="ACTIF">Client actif</option>
            <option value="INACTIF">Inactif</option>
          </Select>
          <Select label="Source" value={form.source} onChange={set('source')}>
            <option value="FORMULAIRE">Formulaire</option>
            <option value="APPEL">Appel entrant</option>
            <option value="REFERRAL">Recommandation</option>
            <option value="RESEAUX_SOCIAUX">Réseaux sociaux</option>
            <option value="AUTRE">Autre</option>
          </Select>
          <Field label="Valeur (XAF)" value={form.estimatedValue} onChange={set('estimatedValue')} type="number" placeholder="0" />
        </div>

        {/* Slider compact sur une ligne */}
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <span style={{ fontSize:11, fontWeight:500, color:'var(--text-secondary)', textTransform:'uppercase', letterSpacing:'.04em', whiteSpace:'nowrap' }}>
            Probabilité
          </span>
          <input type="range" min="0" max="100" value={form.probability}
            onChange={set('probability')}
            style={{ flex:1, accentColor:'var(--accent)' }} />
          <span style={{ fontSize:13, fontWeight:500, color:'var(--accent)', minWidth:34, textAlign:'right' }}>
            {form.probability}%
          </span>
        </div>

        <Field label="Notes" value={form.notes} onChange={set('notes')} textarea placeholder="Contexte, besoins spécifiques…" />
      </FormSection>

      {/* ── Footer ── */}
      <div style={{
        display:'flex', justifyContent:'flex-end', gap:8,
        paddingTop:12, marginTop:4, borderTop:'1px solid var(--border)',
      }}>
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button loading={loading} onClick={handleSubmit}>
          {initial.id ? 'Mettre à jour' : 'Créer le prospect'}
        </Button>
      </div>
    </div>
  );
}

// ── Page principale ───────────────────────────────────────────
export default function Clients() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ page:1, limit:20, search:'', type:'' });
  const [showModal, setShowModal] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const [saving, setSaving] = useState(false);

  const { data, total, loading, refetch } = usePaginatedFetch(clientsAPI.getAll, filters);
  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]:v, page:1 }));

  const openCreate = () => { setEditClient(null); setShowModal(true); };
  const openEdit   = (c, e) => { e.stopPropagation(); setEditClient(c); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditClient(null); };

  const handleSubmit = async (form) => {
    setSaving(true);
    try {
      if (editClient?.id) { await clientsAPI.update(editClient.id, form); toast.success('Client mis à jour'); }
      else                { await clientsAPI.create(form); toast.success('Prospect créé !'); }
      closeModal(); refetch();
    } finally { setSaving(false); }
  };

 const handleDelete = async (id, e) => {
  e.stopPropagation();

  const result = await Swal.fire({
    title: "Supprimer ce client ?",
    text: "Cette action est irréversible.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Oui, supprimer",
    cancelButtonText: "Annuler",
    confirmButtonColor: "#d33",
    cancelButtonColor: "#6c757d",
    reverseButtons: true
  });

  if (!result.isConfirmed) return;

  try {
    await clientsAPI.remove(id);

    await Swal.fire({
      icon: "success",
      title: "Client supprimé",
      text: "Le client a été supprimé avec succès.",
      timer: 1500,
      showConfirmButton: false
    });

    refetch();

  } catch (err) {
    Swal.fire({
      icon: "error",
      title: "Erreur",
      text: err.response?.data?.message || "Impossible de supprimer le client."
    });
  }
};

  const fetchAll = async () => {
    const res = await clientsAPI.getAll({ ...filters, page:1, limit:9999 });
    return res.data?.data ?? res.data ?? [];
  };

  const totalPages = Math.ceil(total / filters.limit);

  // Le manager a sa propre interface (style Sequence) — admin/commercial inchangés
  if (user?.role === 'MANAGER') return <ManagerClients />;

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Clients & Prospects</h1>
          <p className="page-subtitle">{total} enregistrement{total > 1 ? 's' : ''}</p>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          <ExportGroup onPDF={async () => exportClientsPDF(await fetchAll())} onExcel={async () => exportClientsExcel(await fetchAll())} />
          <Button onClick={openCreate}>+ Nouveau prospect</Button>
        </div>
      </div>

      <div className="page-body">
        <div className="filters-bar">
          <div className="search-wrap" style={{ position:'relative', flex:1 }}>
            <Search size={16} style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)', pointerEvents:'none' }} />
            <input className="search-input" style={{ paddingLeft:38, width:'100%' }} placeholder="Nom, email, entreprise…"
              value={filters.search} onChange={e => setFilter('search', e.target.value)} />
          </div>
          <div className="type-tabs">
            {['','PROSPECT','ACTIF','INACTIF'].map(t => (
              <button key={t} className={`type-tab ${filters.type === t ? 'active' : ''}`}
                onClick={() => setFilter('type', t)}>{t || 'Tous'}</button>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding:0, overflow:'hidden' }}>
          {loading
            ? <TableSkeleton rows={8} cols={6} />
            : data.length === 0
              ? <EmptyState icon={<UserSearch size={42} strokeWidth={1.5} />} message="Aucun client trouvé" action={<Button onClick={openCreate}>Créer le premier prospect</Button>} />
              : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Contact</th><th>Type</th><th>Entreprise</th><th>Étape</th><th>Valeur</th><th>Prob.</th><th></th></tr></thead>
                  <tbody>
                    {data.map(c => (
                      <tr key={c.id} className="table-row-link" onClick={() => navigate(`/clients/${c.id}`)}>
                        <td>
                          <div className="client-name-cell">
                            <div className="client-avatar">{c.first_name?.[0]}{c.last_name?.[0]}</div>
                            <div>
                              <div className="client-fullname">{c.first_name} {c.last_name}</div>
                              {c.email && <div className="client-email">{c.email}</div>}
                            </div>
                          </div>
                        </td>
                        <td><span className="contact-type-badge" style={{ display:'inline-flex', alignItems:'center', gap:5 }}>{c.company ? <Building2 size={13} /> : <User size={13} />} {c.company ? 'Entreprise' : 'Particulier'}</span></td>
                        <td style={{ fontSize:'.82rem' }}>
                          {c.company ? <div><div style={{ fontWeight:500 }}>{c.company}</div>{c.company_sector && <div style={{ fontSize:'.72rem', color:'var(--text-muted)' }}>{c.company_sector}</div>}</div> : <span style={{ color:'var(--text-muted)' }}>—</span>}
                        </td>
                        <td><span className="state-pill" style={{ background:c.state_color+'20', color:c.state_color }}>{c.current_state}</span></td>
                        <td style={{ fontFamily:'var(--font-mono)', fontSize:'.78rem' }}>
                          {c.estimated_value > 0 ? new Intl.NumberFormat('fr-FR',{notation:'compact'}).format(c.estimated_value)+' XAF' : '—'}
                        </td>
                        <td><div className="prob-cell"><div className="prob-bar-bg"><div className="prob-bar-fill" style={{ width:`${c.probability}%` }} /></div><span>{c.probability}%</span></div></td>
                        <td onClick={e => e.stopPropagation()}>
                          <div style={{ display:'flex', gap:3 }}>
                            <button className="btn btn-ghost btn-sm" title="Modifier" onClick={e => openEdit(c,e)}><Pencil size={15} /></button>
                            <button className="btn btn-ghost btn-sm" title="Supprimer" style={{ color:'var(--danger)' }} onClick={e => handleDelete(c.id,e)}><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={filters.page===1} onClick={() => setFilter('page',filters.page-1)}><ChevronLeft size={16} /></button>
              <span className="pagination-info">Page {filters.page} / {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page===totalPages} onClick={() => setFilter('page',filters.page+1)}><ChevronRight size={16} /></button>
            </div>
          )}
        </div>
      </div>

      <Modal open={showModal}
        title={editClient ? `Modifier — ${editClient.first_name} ${editClient.last_name}` : 'Nouveau prospect'}
        onClose={closeModal}>
        <ClientForm initial={editClient||{}} onSubmit={handleSubmit} onClose={closeModal} loading={saving} />
      </Modal>
    </div>
  );
}
