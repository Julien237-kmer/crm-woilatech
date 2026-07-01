// src/pages/Tasks.js — VERSION FINALE AVEC EXPORT
import React, { useState } from 'react';
import { Pencil, Trash2, Check, Calendar, User, ArrowRight, ChevronLeft, ChevronRight, ListChecks, List, CalendarDays } from 'lucide-react';
import { tasksAPI } from '../api';
import TaskCalendar from '../components/TaskCalendar';
import { usePaginatedFetch } from '../hooks/useFetch';
import { Button, Badge, Modal, Field, Select, EmptyState, TableSkeleton } from '../components/ui';
import { ExportGroup } from '../components/ui/ExportButton';
import { exportTasksPDF, exportTasksExcel } from '../utils/exportService';
import { format, isToday, isPast, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuth } from '../context/AuthContext';
import ManagerTasks from '../components/ManagerTasks';
import toast from 'react-hot-toast';
import Swal from "sweetalert2";
import './Tasks.css';
import '../components/ui/ExportButton.css';

const PRIORITY_COLOR = { HAUTE:'#EF4444', NORMALE:'#F59E0B', BASSE:'#10B981' };
const PriorityDot = ({ level }) => (
  <span style={{ display:'inline-block', width:8, height:8, borderRadius:'50%', background:PRIORITY_COLOR[level] || '#94A3B8' }} />
);
const STATUS_LABEL  = { EN_ATTENTE:'En attente', EN_COURS:'En cours', TERMINEE:'Terminée', ANNULEE:'Annulée' };

export function TaskForm({ initial={}, onSubmit, onClose, loading }) {
  const [form, setForm] = useState({
    title:       initial.title       || '',
    description: initial.description || '',
    priority:    initial.priority    || 'NORMALE',
    status:      initial.status      || 'EN_ATTENTE',
    dueDate:     initial.due_date    || '',
    reminderAt:  initial.reminder_at || '',
  });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  return (
    <>
      <Field label="Titre *" value={form.title} onChange={set('title')} placeholder="Ex : Envoyer la proposition" />
      <Field label="Description" textarea value={form.description} onChange={set('description')} />
      <div className="form-row-2">
        <Select label="Priorité" value={form.priority} onChange={set('priority')}>
          <option value="HAUTE">Haute</option>
          <option value="NORMALE">Normale</option>
          <option value="BASSE">Basse</option>
        </Select>
        <Select label="Statut" value={form.status} onChange={set('status')}>
          <option value="EN_ATTENTE">En attente</option>
          <option value="EN_COURS">En cours</option>
          <option value="TERMINEE">Terminée</option>
          <option value="ANNULEE">Annulée</option>
        </Select>
      </div>
      <div className="form-row-2">
        <Field label="Date d'échéance *" type="date" value={form.dueDate} onChange={set('dueDate')} />
        <Field label="Me rappeler le"   type="datetime-local" value={form.reminderAt} onChange={set('reminderAt')} />
      </div>
      <div className="modal-footer">
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button loading={loading} onClick={() => onSubmit(form)}>
          {initial.id ? 'Mettre à jour' : 'Créer la tâche'}
        </Button>
      </div>
    </>
  );
}

export default function Tasks() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ page:1, limit:25, status:'', priority:'', today:'' });
  const [view, setView] = useState('list');
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask]   = useState(null);
  const [saving, setSaving]       = useState(false);

  const { data, total, loading, refetch } = usePaginatedFetch(tasksAPI.getAll, filters);
  const setFilter = (k,v) => setFilters(f => ({ ...f, [k]:v, page:1 }));

  const openCreate = () => { setEditTask(null); setShowModal(true); };
  const openEdit   = (t,e) => { e.stopPropagation(); setEditTask(t); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditTask(null); };

  const handleSubmit = async (form) => {
    if (!form.title.trim() || !form.dueDate) { toast.error('Titre et date requis'); return; }
    setSaving(true);
    try {
      if (editTask?.id) { await tasksAPI.update(editTask.id, form); toast.success('Tâche mise à jour'); }
      else              { await tasksAPI.create(form); toast.success('Tâche créée !'); }
      closeModal(); refetch();
    } finally { setSaving(false); }
  };

  const handleComplete = async (task, e) => {
    e.stopPropagation();
    try { await tasksAPI.update(task.id, { status:'TERMINEE' }); toast.success('Tâche terminée'); refetch(); } catch {}
  };

  const handleDelete = async (id, e) => {
  e.stopPropagation();

  const result = await Swal.fire({
    title: "Supprimer cette tâche ?",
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
    await tasksAPI.remove(id);

    await Swal.fire({
      icon: "success",
      title: "Tâche supprimée",
      text: "La tâche a été supprimée avec succès.",
      timer: 1500,
      showConfirmButton: false
    });

    refetch();

  } catch (err) {
    Swal.fire({
      icon: "error",
      title: "Erreur",
      text: err.response?.data?.message || "Impossible de supprimer cette tâche."
    });
  }
};
  const getDueDateStyle = (due) => {
    const d = parseISO(due);
    if (isPast(d) && !isToday(d)) return { color:'var(--danger)', fontWeight:500 };
    if (isToday(d))               return { color:'var(--warning)', fontWeight:500 };
    return {};
  };

  // Récupère TOUT pour l'export
  const fetchAll = async () => {
    const res = await tasksAPI.getAll({ ...filters, page:1, limit:9999 });
    return res.data?.data ?? res.data ?? [];
  };

  const totalPages = Math.ceil(total / filters.limit);
  const todayCount = data.filter(t => isToday(parseISO(t.due_date)) && t.status !== 'TERMINEE').length;

  // Le manager a sa propre interface Tâches (style Sequence) — admin/commercial inchangés
  if (user?.role === 'MANAGER') return <ManagerTasks />;

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tâches & Rappels</h1>
          <p className="page-subtitle">{total} tâche{total>1?'s':''} • {todayCount} aujourd'hui</p>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center' }}>
          {/* ── Bascule Liste / Calendrier ── */}
          <div className="view-toggle">
            <button className={`view-btn ${view==='list'?'active':''}`} onClick={() => setView('list')} title="Vue liste">
              <List size={15} /> Liste
            </button>
            <button className={`view-btn ${view==='calendar'?'active':''}`} onClick={() => setView('calendar')} title="Vue calendrier">
              <CalendarDays size={15} /> Calendrier
            </button>
          </div>
          {/* ── EXPORT ── */}
          <ExportGroup
            onPDF={async () => exportTasksPDF(await fetchAll())}
            onExcel={async () => exportTasksExcel(await fetchAll())}
          />
          <Button onClick={openCreate}>+ Nouvelle tâche</Button>
        </div>
      </div>

      <div className="page-body">
        {view === 'calendar' ? (
          <TaskCalendar onSelect={(t) => { setEditTask(t); setShowModal(true); }} />
        ) : (
        <>
        {/* Filtres rapides */}
        <div className="filters-bar" style={{ marginBottom:14 }}>
          <div className="type-tabs">
            {[
              { label:'Toutes', action:() => setFilters(f=>({...f,status:'',today:'',page:1})), active: !filters.status && !filters.today },
              { label:(<span style={{ display:'inline-flex', alignItems:'center', gap:5 }}><Calendar size={13} /> Aujourd'hui</span>), action:() => setFilters(f=>({...f,today:'true',status:'',page:1})), active: filters.today==='true' },
              ...['EN_ATTENTE','EN_COURS','TERMINEE'].map(s=>({
                label: STATUS_LABEL[s],
                action: () => setFilters(f=>({...f,status:s,today:'',page:1})),
                active: filters.status===s,
              })),
            ].map((t,i) => (
              <button key={i} className={`type-tab ${t.active?'active':''}`} onClick={t.action}>{t.label}</button>
            ))}
          </div>
          <div className="type-tabs">
            {['','HAUTE','NORMALE','BASSE'].map(p => (
              <button key={p} className={`type-tab ${filters.priority===p?'active':''}`}
                onClick={() => setFilter('priority',p)}>
                {p
                  ? <span style={{ display:'inline-flex', alignItems:'center', gap:6 }}><PriorityDot level={p} /> {p}</span>
                  : 'Toutes priorités'}
              </button>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding:0, overflow:'hidden' }}>
          {loading
            ? <TableSkeleton rows={6} cols={4} />
            : data.length === 0
              ? <EmptyState icon={<ListChecks size={42} strokeWidth={1.5} />} message="Aucune tâche trouvée" action={<Button onClick={openCreate}>Créer une tâche</Button>} />
              : (
              <div className="tasks-list">
                {data.map(t => {
                  const done = t.status === 'TERMINEE';
                  return (
                    <div key={t.id} className={`task-item ${done?'task-done':''}`}>
                      <button
                        className={`task-check ${done?'task-check-done':''}`}
                        onClick={e => !done && handleComplete(t, e)}
                        title={done ? 'Terminée' : 'Marquer comme terminée'}>
                        {done && <Check size={15} strokeWidth={3} />}
                      </button>
                      <div className="task-body">
                        <div className="task-top">
                          <span className={`task-title ${done?'task-title-done':''}`}>{t.title}</span>
                          <div className="task-badges">
                            <span className={`badge priority-${t.priority?.toLowerCase()}`} style={{ display:'inline-flex', alignItems:'center', gap:5 }}>
                              <PriorityDot level={t.priority} /> {t.priority}
                            </span>
                            <Badge label={t.status} />
                          </div>
                        </div>
                        {t.description && <p className="task-desc">{t.description}</p>}
                        <div className="task-meta">
                          {t.client_first && <span className="task-client" style={{ display:'inline-flex', alignItems:'center', gap:5 }}><User size={13} /> {t.client_first} {t.client_last}</span>}
                          <span className="task-assignee" style={{ display:'inline-flex', alignItems:'center', gap:5 }}><ArrowRight size={13} /> {t.assigned_to_name}</span>
                          <span className="task-due" style={{ display:'inline-flex', alignItems:'center', gap:5, ...(done ? {} : getDueDateStyle(t.due_date)) }}>
                            <Calendar size={13} /> {format(parseISO(t.due_date), 'dd MMM yyyy', { locale:fr })}
                            {isToday(parseISO(t.due_date)) && " — Aujourd'hui"}
                            {isPast(parseISO(t.due_date)) && !isToday(parseISO(t.due_date)) && !done && ' — En retard'}
                          </span>
                        </div>
                      </div>
                      <div className="task-actions">
                        <button className="btn btn-ghost btn-sm" title="Modifier" onClick={e => openEdit(t, e)}><Pencil size={15} /></button>
                        <button className="btn btn-ghost btn-sm" title="Supprimer" style={{ color:'var(--danger)' }}
                          onClick={e => handleDelete(t.id, e)}><Trash2 size={15} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={filters.page===1} onClick={() => setFilter('page',filters.page-1)}><ChevronLeft size={15} /> Précédent</button>
              <span className="pagination-info">Page {filters.page} / {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page===totalPages} onClick={() => setFilter('page',filters.page+1)}>Suivant <ChevronRight size={15} /></button>
            </div>
          )}
        </div>
        </>
        )}
      </div>

      <Modal open={showModal} title={editTask ? 'Modifier la tâche' : 'Nouvelle tâche'} onClose={closeModal}>
        <TaskForm initial={editTask||{}} onSubmit={handleSubmit} onClose={closeModal} loading={saving} />
      </Modal>
    </div>
  );
}
