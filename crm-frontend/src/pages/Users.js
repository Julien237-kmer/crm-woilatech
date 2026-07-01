// src/pages/Users.js
import React, { useState } from 'react';
import {
  KeyRound, Plus, Pencil, Trash2, Power, LogIn,
  Eye, Search, ChevronLeft, ChevronRight, Pause, Play, UserPlus,
  CheckCircle2, XCircle, Shield, Briefcase, Zap, UserCheck,
} from 'lucide-react';
import { usePaginatedFetch, useFetch } from '../hooks/useFetch';
import { usersAPI } from '../api';
import {
  Button, Badge, Modal, Field, Select, EmptyState, PageLoader, TableSkeleton,
} from '../components/ui';
import { format, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';
import Swal from "sweetalert2";
import { useAuth } from '../context/AuthContext';
import './Users.css';

// ── Initiales avatar ──────────────────────────────────────────
function Avatar({ firstName, lastName, size = 'md' }) {
  const initials = `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  const colors   = ['#6366F1','#10B981','#F59E0B','#3B82F6','#EF4444','#8B5CF6','#EC4899'];
  const color    = colors[(firstName?.charCodeAt(0) || 0) % colors.length];
  return (
    <div className={`user-avatar user-avatar-${size}`} style={{ background: color }}>
      {initials}
    </div>
  );
}

// ── Carte de stat ─────────────────────────────────────────────
function StatCard({ label, value, color = 'var(--primary)', icon }) {
  return (
    <div className="u-stat-card">
      <div className="u-stat-icon" style={{ background: color + '18', color }}>{icon}</div>
      <div>
        <div className="u-stat-value" style={{ color }}>{value ?? '—'}</div>
        <div className="u-stat-label">{label}</div>
      </div>
    </div>
  );
}

// ── Formulaire création / édition ─────────────────────────────
function UserForm({ initial = {}, roles = [], departments = [], onSubmit, onClose, loading }) {
  const [form, setForm] = useState({
    firstName:    initial.first_name  || '',
    lastName:     initial.last_name   || '',
    email:        initial.email       || '',
    phone:        initial.phone       || '',
    roleId:       initial.role_id     || '',
    departmentId: initial.dept_id     || '',
    password:     '',
  });
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <>
      <div className="form-row-2">
        <Field label="Prénom *"       value={form.firstName}    onChange={set('firstName')}    placeholder="Jean" />
        <Field label="Nom *"          value={form.lastName}     onChange={set('lastName')}     placeholder="Dupont" />
      </div>
      <Field   label="Adresse e-mail *" value={form.email}     onChange={set('email')}    type="email" placeholder="jean@woilatech.com" />
      <Field   label="Téléphone"        value={form.phone}     onChange={set('phone')}         placeholder="+237 6xx xxx xxx" />
      <div className="form-row-2">
        <Select label="Rôle *"           value={form.roleId}   onChange={set('roleId')}>
          <option value="">— Sélectionner —</option>
          {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </Select>
        <Select label="Service"          value={form.departmentId} onChange={set('departmentId')}>
          <option value="">— Aucun —</option>
          {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
      </div>
      {!initial.id && (
        <Field
          label={`Mot de passe initial *${initial.id ? ' (laisser vide = inchangé)' : ''}`}
          type="password" value={form.password} onChange={set('password')}
          placeholder="Minimum 8 caractères"
        />
      )}
      <div className="modal-footer">
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button loading={loading} onClick={() => onSubmit(form)}>
          {initial.id ? 'Mettre à jour' : 'Créer le compte'}
        </Button>
      </div>
    </>
  );
}

// ── Modal réinitialisation mot de passe ───────────────────────
function ResetPasswordModal({ user, onClose }) {
  const [pwd, setPwd]       = useState('');
  const [saving, setSaving] = useState(false);

  const handleReset = async () => {
    if (pwd.length < 8) { toast.error('8 caractères minimum'); return; }
    setSaving(true);
    try {
      await usersAPI.resetPassword(user.id, pwd);
      toast.success(`Mot de passe de ${user.first_name} réinitialisé`);
      onClose();
    } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={`Réinitialiser le mot de passe — ${user.first_name} ${user.last_name}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button loading={saving} onClick={handleReset}>Confirmer</Button>
        </>
      }
    >
      <div className="reset-info">
        <span className="reset-icon"><KeyRound size={20} /></span>
        <p>Ce mot de passe sera appliqué immédiatement. L'utilisateur devra se reconnecter.</p>
      </div>
      <Field label="Nouveau mot de passe *" type="password"
        value={pwd} onChange={e => setPwd(e.target.value)}
        placeholder="Minimum 8 caractères"
      />
    </Modal>
  );
}

// ── Modal détail & logs utilisateur ──────────────────────────
function UserDetailModal({ user, onClose }) {
  const { data: logs, loading } = useFetch(
    () => usersAPI.getLogs(user.id, { limit: 20 }), [user.id]
  );

  const ACTION_ICON = {
    CREATE: <Plus size={14} />, UPDATE: <Pencil size={14} />, DELETE: <Trash2 size={14} />,
    TOGGLE_ACTIVE: <Power size={14} />, RESET_PASSWORD: <KeyRound size={14} />, LOGIN: <LogIn size={14} />,
  };

  return (
    <Modal open onClose={onClose} title="Détail de l'utilisateur">
      <div className="user-detail-header">
        <Avatar firstName={user.first_name} lastName={user.last_name} size="lg" />
        <div>
          <div className="ud-name">{user.first_name} {user.last_name}</div>
          <div className="ud-email">{user.email}</div>
          <div className="ud-meta">
            <Badge label={user.role} />
            {user.department && <span className="ud-dept">{user.department}</span>}
          </div>
        </div>
      </div>

      <div className="ud-stats">
        <div className="ud-stat"><span className="ud-stat-val">{user.clients_count}</span><span className="ud-stat-lbl">Clients assignés</span></div>
        <div className="ud-stat"><span className="ud-stat-val">{user.open_tasks_count}</span><span className="ud-stat-lbl">Tâches ouvertes</span></div>
        <div className="ud-stat">
          <span className="ud-stat-val">
            {user.last_login
              ? formatDistanceToNow(new Date(user.last_login), { locale: fr, addSuffix: true })
              : 'Jamais'}
          </span>
          <span className="ud-stat-lbl">Dernière connexion</span>
        </div>
      </div>

      <div className="ud-logs-title">Dernières actions</div>
      {loading
        ? <div style={{ textAlign:'center', padding:20 }}><span className="spinner" /></div>
        : (logs?.data || []).length === 0
          ? <p style={{ color:'var(--text-muted)', fontSize:'.8rem' }}>Aucune action enregistrée.</p>
          : (
          <div className="ud-logs">
            {(logs.data || []).map((log, i) => (
              <div key={i} className="ud-log-row">
                <span className="ud-log-icon">{ACTION_ICON[log.action] || '•'}</span>
                <span className="ud-log-action">{log.action}</span>
                <span className="ud-log-entity">{log.entity_type} #{log.entity_id}</span>
                <span className="ud-log-date">
                  {format(new Date(log.created_at), 'dd/MM HH:mm', { locale: fr })}
                </span>
                {log.ip_address && <span className="ud-log-ip">{log.ip_address}</span>}
              </div>
            ))}
          </div>
        )
      }
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════
// PAGE PRINCIPALE
// ══════════════════════════════════════════════════════════════
export default function Users() {
  const { user: me } = useAuth();

  const [filters, setFilters] = useState({ page: 1, limit: 20, search: '', roleId: '', isActive: '' });
  const [showCreate, setShowCreate]     = useState(false);
  const [editUser, setEditUser]         = useState(null);
  const [resetUser, setResetUser]       = useState(null);
  const [detailUser, setDetailUser]     = useState(null);
  const [saving, setSaving]             = useState(false);

  const { data, total, loading, refetch } = usePaginatedFetch(usersAPI.getAll, filters);
  const { data: stats }                   = useFetch(usersAPI.getStats);
  const { data: roles }                   = useFetch(usersAPI.getRoles);
  const { data: departments }             = useFetch(usersAPI.getDepartments);

  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]: v, page: 1 }));

  const openCreate = () => { setEditUser(null); setShowCreate(true); };
  const openEdit   = (u) => { setEditUser(u); setShowCreate(true); };
  const closeForm  = () => { setShowCreate(false); setEditUser(null); };

  const handleSubmit = async (form) => {
    if (!editUser && (!form.firstName || !form.lastName || !form.email || !form.roleId || !form.password)) {
      toast.error('Remplissez tous les champs obligatoires'); return;
    }
    setSaving(true);
    try {
      if (editUser) {
        await usersAPI.update(editUser.id, form);
        toast.success('Utilisateur mis à jour');
      } else {
        await usersAPI.create(form);
        toast.success('Compte créé avec succès !');
      }
      closeForm();
      refetch();
    } finally { setSaving(false); }
  };

  const handleToggleActive = async (user) => {

  const action = user.is_active ? "désactiver" : "activer";

  const result = await Swal.fire({
    title: `${action.charAt(0).toUpperCase() + action.slice(1)} ce compte ?`,
    text: `${user.first_name} ${user.last_name}`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Oui",
    cancelButtonText: "Annuler",
    confirmButtonColor: "#198754",
    cancelButtonColor: "#6c757d"
  });

  if (!result.isConfirmed) return;

  try {

    const { data: res } = await usersAPI.toggleActive(user.id);

    await Swal.fire({
      icon: "success",
      title: res.is_active ? "Compte activé" : "Compte désactivé",
      timer: 1500,
      showConfirmButton: false
    });

    refetch();

  } catch (err) {

    Swal.fire({
      icon: "error",
      title: "Erreur",
      text: err.response?.data?.message || "Impossible d'effectuer cette opération."
    });

  }

};

  const handleDelete = async (user) => {

  const result = await Swal.fire({
    title: "Supprimer cet utilisateur ?",
    html: `
      <b>${user.first_name} ${user.last_name}</b><br><br>
      Cette action est irréversible.<br>
      Les clients associés seront désassignés.
    `,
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

    await usersAPI.remove(user.id);

    await Swal.fire({
      icon: "success",
      title: "Utilisateur supprimé",
      timer: 1500,
      showConfirmButton: false
    });

    refetch();

  } catch (err) {

    Swal.fire({
      icon: "error",
      title: "Erreur",
      text: err.response?.data?.message || "Impossible de supprimer cet utilisateur."
    });

  }
};

  const ROLE_COLOR = { ADMIN: 'badge-red', MANAGER: 'badge-purple', COMMERCIAL: 'badge-blue' };
  const totalPages = Math.ceil(total / filters.limit);

  return (
    <div className="animate-fade">
      {/* ── Header ── */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestion des utilisateurs</h1>
          <p className="page-subtitle">{total} compte{total > 1 ? 's' : ''} au total</p>
        </div>
        <Button onClick={openCreate}>+ Nouveau compte</Button>
      </div>

      <div className="page-body">

        {/* ── Stats ── */}
        {stats && (
          <div className="u-stats-row">
            <StatCard label="Comptes actifs"     value={stats.active}        color="var(--success)" icon={<CheckCircle2 size={18} />} />
            <StatCard label="Comptes inactifs"   value={stats.inactive}      color="var(--danger)"  icon={<XCircle size={18} />} />
            <StatCard label="Admins"             value={stats.admins}        color="#EF4444"        icon={<Shield size={18} />} />
            <StatCard label="Managers"           value={stats.managers}      color="#8B5CF6"        icon={<Briefcase size={18} />} />
            <StatCard label="Commerciaux"        value={stats.commerciaux}   color="var(--info)"    icon={<UserCheck size={18} />} />
            <StatCard label="Actifs cette semaine" value={stats.active_this_week} color="var(--accent)" icon={<Zap size={18} />} />
          </div>
        )}

        {/* ── Filtres ── */}
        <div className="filters-bar" style={{ marginBottom: 14 }}>
          <div className="search-wrap" style={{ position:'relative', flex:1 }}>
            <Search size={16} style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)', pointerEvents:'none' }} />
            <input
              className="search-input"
              style={{ paddingLeft:38, width:'100%' }}
              placeholder="Rechercher un nom ou un email…"
              value={filters.search}
              onChange={e => setFilter('search', e.target.value)}
            />
          </div>
          <select className="field-input" style={{ width: 'auto' }}
            value={filters.roleId} onChange={e => setFilter('roleId', e.target.value)}>
            <option value="">Tous les rôles</option>
            {(roles || []).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <select className="field-input" style={{ width: 'auto' }}
            value={filters.isActive} onChange={e => setFilter('isActive', e.target.value)}>
            <option value="">Tous les statuts</option>
            <option value="1">Actifs seulement</option>
            <option value="0">Désactivés</option>
          </select>
        </div>

        {/* ── Table ── */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <TableSkeleton rows={8} cols={7} />
          ) : data.length === 0 ? (
            <EmptyState icon={<UserPlus size={42} strokeWidth={1.5} />} message="Aucun utilisateur trouvé"
              action={<Button onClick={openCreate}>Créer le premier compte</Button>} />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Utilisateur</th>
                    <th>Rôle</th>
                    <th>Service</th>
                    <th>Clients assignés</th>
                    <th>Tâches ouvertes</th>
                    <th>Dernière connexion</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map(u => {
                    const isSelf = u.id === me?.id;
                    return (
                      <tr key={u.id} className={`table-row ${!u.is_active ? 'row-inactive' : ''}`}>
                        {/* Utilisateur */}
                        <td>
                          <div className="u-cell">
                            <Avatar firstName={u.first_name} lastName={u.last_name} size="sm" />
                            <div className="u-cell-info">
                              <span className="u-cell-name">
                                {u.first_name} {u.last_name}
                                {isSelf && <span className="self-badge">Vous</span>}
                              </span>
                              <span className="u-cell-email">{u.email}</span>
                              {u.phone && <span className="u-cell-phone">{u.phone}</span>}
                            </div>
                          </div>
                        </td>

                        {/* Rôle */}
                        <td>
                          <span className={`badge ${ROLE_COLOR[u.role] || 'badge-gray'}`}>
                            {u.role}
                          </span>
                        </td>

                        {/* Service */}
                        <td style={{ fontSize:'.8rem', color:'var(--text-secondary)' }}>
                          {u.department || <span style={{ color:'var(--text-muted)' }}>—</span>}
                        </td>

                        {/* Clients */}
                        <td>
                          <span className="u-count-chip">{u.clients_count}</span>
                        </td>

                        {/* Tâches */}
                        <td>
                          <span className={`u-count-chip ${u.open_tasks_count > 5 ? 'chip-warn' : ''}`}>
                            {u.open_tasks_count}
                          </span>
                        </td>

                        {/* Dernière connexion */}
                        <td style={{ fontSize:'.78rem', color:'var(--text-muted)', fontFamily:'var(--font-mono)' }}>
                          {u.last_login
                            ? formatDistanceToNow(new Date(u.last_login), { locale: fr, addSuffix: true })
                            : 'Jamais connecté'}
                        </td>

                        {/* Statut */}
                        <td>
                          <span className={`status-dot ${u.is_active ? 'status-active' : 'status-inactive'}`}>
                            {u.is_active ? 'Actif' : 'Désactivé'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td>
                          <div className="u-actions">
                            <button className="btn btn-ghost btn-sm"
                              onClick={() => setDetailUser(u)} title="Voir les détails"><Eye size={15} /></button>
                            <button className="btn btn-ghost btn-sm"
                              onClick={() => openEdit(u)} title="Modifier"><Pencil size={15} /></button>
                            <button className="btn btn-ghost btn-sm"
                              onClick={() => setResetUser(u)} title="Réinitialiser le mot de passe"><KeyRound size={15} /></button>
                            <button
                              className={`btn btn-ghost btn-sm ${u.is_active ? 'text-warn' : 'text-success'}`}
                              onClick={() => handleToggleActive(u)}
                              disabled={isSelf}
                              title={u.is_active ? 'Désactiver' : 'Activer'}>
                              {u.is_active ? <Pause size={15} /> : <Play size={15} />}
                            </button>
                            <button className="btn btn-ghost btn-sm text-danger"
                              onClick={() => handleDelete(u)}
                              disabled={isSelf}
                              title="Supprimer"><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-secondary btn-sm"
                disabled={filters.page === 1}
                onClick={() => setFilter('page', filters.page - 1)}><ChevronLeft size={15} /> Précédent</button>
              <span className="pagination-info">Page {filters.page} / {totalPages}</span>
              <button className="btn btn-secondary btn-sm"
                disabled={filters.page === totalPages}
                onClick={() => setFilter('page', filters.page + 1)}>Suivant <ChevronRight size={15} /></button>
            </div>
          )}
        </div>
      </div>

      {/* ── Modals ── */}

      {/* Création / édition */}
      <Modal
        open={showCreate}
        title={editUser ? `Modifier — ${editUser.first_name} ${editUser.last_name}` : 'Nouveau compte utilisateur'}
        onClose={closeForm}
      >
        <UserForm
          initial={editUser || {}}
          roles={roles || []}
          departments={departments || []}
          onSubmit={handleSubmit}
          onClose={closeForm}
          loading={saving}
        />
      </Modal>

      {/* Réinitialisation mot de passe */}
      {resetUser && (
        <ResetPasswordModal user={resetUser} onClose={() => setResetUser(null)} />
      )}

      {/* Détail + logs */}
      {detailUser && (
        <UserDetailModal user={detailUser} onClose={() => setDetailUser(null)} />
      )}
    </div>
  );
}
