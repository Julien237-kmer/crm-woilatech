// src/components/ManagerClients.js — page Clients version manager (style Sequence)
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Plus, Pencil, Trash2, User, ChevronLeft, ChevronRight, Users,
} from 'lucide-react';
import { clientsAPI } from '../api';
import { usePaginatedFetch } from '../hooks/useFetch';
import { Modal, TableSkeleton, EmptyState } from './ui';
import { ClientForm } from '../pages/Clients';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import './ManagerClients.css';

const TYPE_TABS = [['', 'Tous'], ['PROSPECT', 'Prospects'], ['ACTIF', 'Actifs'], ['INACTIF', 'Inactifs']];
const fmtXAF = (n) => (n > 0 ? new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n) + ' XAF' : '—');
const initials = (c) => `${c.first_name?.[0] || ''}${c.last_name?.[0] || ''}`;

export default function ManagerClients() {
  const navigate = useNavigate();
  const [filters, setFilters]     = useState({ page: 1, limit: 12, search: '', type: '' });
  const [showModal, setShowModal] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const [saving, setSaving]       = useState(false);

  const { data, total, loading, refetch } = usePaginatedFetch(clientsAPI.getAll, filters);
  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v, ...(k !== 'page' ? { page: 1 } : {}) }));

  const openCreate = () => { setEditClient(null); setShowModal(true); };
  const openEdit   = (c, e) => { e.stopPropagation(); setEditClient(c); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditClient(null); };

  const handleSubmit = async (form) => {
    setSaving(true);
    try {
      if (editClient?.id) { await clientsAPI.update(editClient.id, form); toast.success('Client mis à jour'); }
      else { await clientsAPI.create(form); toast.success('Prospect créé !'); }
      closeModal(); refetch();
    } finally { setSaving(false); }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    const res = await Swal.fire({
      title: 'Supprimer ce client ?', text: 'Cette action est irréversible.', icon: 'warning',
      showCancelButton: true, confirmButtonText: 'Supprimer', cancelButtonText: 'Annuler',
      confirmButtonColor: '#EF4444', reverseButtons: true,
    });
    if (!res.isConfirmed) return;
    try { await clientsAPI.remove(id); toast.success('Client supprimé'); refetch(); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };

  const totalPages = Math.ceil(total / filters.limit);

  return (
    <div className="animate-fade mgrc">
      <div className="page-header">
        <div>
          <h1 className="page-title">Clients de l'équipe</h1>
          <p className="page-subtitle">{total} enregistrement{total > 1 ? 's' : ''} · vue manager</p>
        </div>
        <button className="mgrc-add" onClick={openCreate}><Plus size={16} /> Nouveau prospect</button>
      </div>

      <div className="page-body">
        <div className="mgrc-toolbar">
          <div className="mgrc-search">
            <Search size={16} />
            <input placeholder="Rechercher un nom, email, entreprise…"
              value={filters.search} onChange={(e) => setFilter('search', e.target.value)} />
          </div>
          <div className="mgrc-chips">
            {TYPE_TABS.map(([v, l]) => (
              <button key={v} className={`mgrc-chip ${filters.type === v ? 'active' : ''}`} onClick={() => setFilter('type', v)}>{l}</button>
            ))}
          </div>
        </div>

        <div className="mgrc-card">
          {loading ? (
            <TableSkeleton rows={8} cols={6} />
          ) : data.length === 0 ? (
            <EmptyState icon={<Users size={42} strokeWidth={1.5} />} message="Aucun client trouvé" />
          ) : (
            <table className="mgrc-table">
              <thead>
                <tr><th>Contact</th><th>Entreprise</th><th>Étape</th><th>Commercial</th><th>Valeur</th><th>Prob.</th><th /></tr>
              </thead>
              <tbody>
                {data.map((c) => (
                  <tr key={c.id} onClick={() => navigate(`/clients/${c.id}`)}>
                    <td>
                      <div className="mgrc-contact">
                        <span className="mgrc-avatar">{initials(c)}</span>
                        <div>
                          <div className="mgrc-name">{c.first_name} {c.last_name}</div>
                          {c.email && <div className="mgrc-sub">{c.email}</div>}
                        </div>
                      </div>
                    </td>
                    <td>
                      {c.company ? (
                        <div><div className="mgrc-comp">{c.company}</div>{c.company_sector && <div className="mgrc-sub">{c.company_sector}</div>}</div>
                      ) : (
                        <span className="mgrc-sub mgrc-particulier"><User size={12} /> Particulier</span>
                      )}
                    </td>
                    <td><span className="mgrc-pill" style={{ background: `${c.state_color || '#94A3B8'}1e`, color: c.state_color || '#64748B' }}>{c.current_state || '—'}</span></td>
                    <td className="mgrc-sub">{c.assigned_to_name || '—'}</td>
                    <td className="mgrc-mono">{fmtXAF(c.estimated_value)}</td>
                    <td>
                      <div className="mgrc-prob">
                        <div className="mgrc-prob-bg"><div className="mgrc-prob-fill" style={{ width: `${c.probability}%` }} /></div>
                        <span>{c.probability}%</span>
                      </div>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="mgrc-row-actions">
                        <button className="mgrc-icon" title="Modifier" onClick={(e) => openEdit(c, e)}><Pencil size={15} /></button>
                        <button className="mgrc-icon danger" title="Supprimer" onClick={(e) => handleDelete(c.id, e)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {totalPages > 1 && (
            <div className="mgrc-pagination">
              <button disabled={filters.page === 1} onClick={() => setFilter('page', filters.page - 1)}><ChevronLeft size={16} /></button>
              <span>Page {filters.page} / {totalPages}</span>
              <button disabled={filters.page === totalPages} onClick={() => setFilter('page', filters.page + 1)}><ChevronRight size={16} /></button>
            </div>
          )}
        </div>
      </div>

      <Modal open={showModal}
        title={editClient ? `Modifier — ${editClient.first_name} ${editClient.last_name}` : 'Nouveau prospect'}
        onClose={closeModal}>
        <ClientForm initial={editClient || {}} onSubmit={handleSubmit} onClose={closeModal} loading={saving} />
      </Modal>
    </div>
  );
}
