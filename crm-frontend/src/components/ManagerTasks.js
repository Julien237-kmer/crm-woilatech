// src/components/ManagerTasks.js — Tâches version manager (style Sequence)
import React, { useState } from 'react';
import {
  Pencil, Trash2, Check, Calendar, User, ArrowRight,
  ChevronLeft, ChevronRight, ListChecks, List, CalendarDays, Plus,
} from 'lucide-react';
import { tasksAPI } from '../api';
import TaskCalendar from './TaskCalendar';
import { usePaginatedFetch } from '../hooks/useFetch';
import { Modal, EmptyState, TableSkeleton } from './ui';
import { ExportGroup } from './ui/ExportButton';
import { exportTasksPDF, exportTasksExcel } from '../utils/exportService';
import { TaskForm } from '../pages/Tasks';
import { format, isToday, isPast, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import './ManagerTasks.css';
import './ui/ExportButton.css';

const PRIORITY_COLOR = { HAUTE: '#EF4444', NORMALE: '#F59E0B', BASSE: '#16C784' };
const STATUS_LABEL   = { EN_ATTENTE: 'En attente', EN_COURS: 'En cours', TERMINEE: 'Terminée', ANNULEE: 'Annulée' };
const PriorityDot = ({ level }) => <span className="mt-prio-dot" style={{ background: PRIORITY_COLOR[level] || '#94A3B8' }} />;

const STATUS_TABS = [
  ['toutes', 'Toutes'], ['today', "Aujourd'hui"],
  ['EN_ATTENTE', 'En attente'], ['EN_COURS', 'En cours'], ['TERMINEE', 'Terminées'],
];

export default function ManagerTasks() {
  const [filters, setFilters] = useState({ page: 1, limit: 25, status: '', priority: '', today: '' });
  const [view, setView]       = useState('list');
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask]   = useState(null);
  const [saving, setSaving]       = useState(false);

  const { data, total, loading, refetch } = usePaginatedFetch(tasksAPI.getAll, filters);
  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v, ...(k !== 'page' ? { page: 1 } : {}) }));

  const openCreate = () => { setEditTask(null); setShowModal(true); };
  const openEdit   = (t, e) => { e.stopPropagation(); setEditTask(t); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditTask(null); };

  const handleSubmit = async (form) => {
    if (!form.title.trim() || !form.dueDate) { toast.error('Titre et date requis'); return; }
    setSaving(true);
    try {
      if (editTask?.id) { await tasksAPI.update(editTask.id, form); toast.success('Tâche mise à jour'); }
      else { await tasksAPI.create(form); toast.success('Tâche créée !'); }
      closeModal(); refetch();
    } finally { setSaving(false); }
  };

  const handleComplete = async (task, e) => {
    e.stopPropagation();
    try { await tasksAPI.update(task.id, { status: 'TERMINEE' }); toast.success('Tâche terminée'); refetch(); } catch {}
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    const res = await Swal.fire({
      title: 'Supprimer cette tâche ?', text: 'Cette action est irréversible.', icon: 'warning',
      showCancelButton: true, confirmButtonText: 'Supprimer', cancelButtonText: 'Annuler',
      confirmButtonColor: '#EF4444', reverseButtons: true,
    });
    if (!res.isConfirmed) return;
    try { await tasksAPI.remove(id); toast.success('Tâche supprimée'); refetch(); }
    catch (err) { toast.error(err.response?.data?.message || 'Suppression impossible'); }
  };

  const setStatusTab = (key) => setFilters((f) => ({
    ...f, page: 1,
    today: key === 'today' ? 'true' : '',
    status: ['EN_ATTENTE', 'EN_COURS', 'TERMINEE'].includes(key) ? key : '',
  }));
  const activeStatusKey = filters.today === 'true' ? 'today' : (filters.status || 'toutes');

  const getDueStyle = (due, done) => {
    if (done) return {};
    const d = parseISO(due);
    if (isPast(d) && !isToday(d)) return { color: 'var(--danger)', fontWeight: 600 };
    if (isToday(d)) return { color: 'var(--warning)', fontWeight: 600 };
    return {};
  };

  const fetchAll = async () => {
    const res = await tasksAPI.getAll({ ...filters, page: 1, limit: 9999 });
    return res.data?.data ?? res.data ?? [];
  };

  const totalPages = Math.ceil(total / filters.limit);
  const todayCount = data.filter((t) => isToday(parseISO(t.due_date)) && t.status !== 'TERMINEE').length;

  return (
    <div className="animate-fade mt">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tâches de l'équipe</h1>
          <p className="page-subtitle">{total} tâche{total > 1 ? 's' : ''} · {todayCount} aujourd'hui</p>
        </div>
        <div className="mt-head-actions">
          <div className="mt-view-toggle">
            <button className={`mt-view-btn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}><List size={15} /> Liste</button>
            <button className={`mt-view-btn ${view === 'calendar' ? 'active' : ''}`} onClick={() => setView('calendar')}><CalendarDays size={15} /> Calendrier</button>
          </div>
          <ExportGroup onPDF={async () => exportTasksPDF(await fetchAll())} onExcel={async () => exportTasksExcel(await fetchAll())} />
          <button className="mt-add" onClick={openCreate}><Plus size={16} /> Nouvelle tâche</button>
        </div>
      </div>

      <div className="page-body">
        {view === 'calendar' ? (
          <TaskCalendar onSelect={(t) => { setEditTask(t); setShowModal(true); }} />
        ) : (
          <>
            <div className="mt-filters">
              <div className="mt-chips">
                {STATUS_TABS.map(([key, label]) => (
                  <button key={key} className={`mt-chip ${activeStatusKey === key ? 'active' : ''}`} onClick={() => setStatusTab(key)}>{label}</button>
                ))}
              </div>
              <div className="mt-chips">
                {['', 'HAUTE', 'NORMALE', 'BASSE'].map((p) => (
                  <button key={p} className={`mt-chip ${filters.priority === p ? 'active' : ''}`} onClick={() => setFilter('priority', p)}>
                    {p ? <span className="mt-chip-prio"><PriorityDot level={p} /> {p}</span> : 'Toutes priorités'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-card">
              {loading ? (
                <TableSkeleton rows={6} cols={4} />
              ) : data.length === 0 ? (
                <EmptyState icon={<ListChecks size={42} strokeWidth={1.5} />} message="Aucune tâche trouvée" action={<button className="mt-add" onClick={openCreate}><Plus size={16} /> Créer une tâche</button>} />
              ) : (
                <div className="mt-list">
                  {data.map((t) => {
                    const done = t.status === 'TERMINEE';
                    return (
                      <div key={t.id} className={`mt-task ${done ? 'done' : ''}`}>
                        <button className={`mt-check ${done ? 'checked' : ''}`} onClick={(e) => !done && handleComplete(t, e)} title={done ? 'Terminée' : 'Marquer comme terminée'}>
                          {done && <Check size={14} strokeWidth={3} />}
                        </button>
                        <div className="mt-task-body">
                          <div className="mt-task-top">
                            <span className={`mt-task-title ${done ? 'done' : ''}`}>{t.title}</span>
                            <div className="mt-task-badges">
                              <span className="mt-task-prio"><PriorityDot level={t.priority} /> {t.priority}</span>
                              <span className="mt-task-status">{STATUS_LABEL[t.status] || t.status}</span>
                            </div>
                          </div>
                          {t.description && <p className="mt-task-desc">{t.description}</p>}
                          <div className="mt-task-meta">
                            {t.client_first && <span><User size={12} /> {t.client_first} {t.client_last}</span>}
                            <span><ArrowRight size={12} /> {t.assigned_to_name}</span>
                            <span style={getDueStyle(t.due_date, done)}>
                              <Calendar size={12} /> {format(parseISO(t.due_date), 'dd MMM yyyy', { locale: fr })}
                              {isToday(parseISO(t.due_date)) && " — Aujourd'hui"}
                              {isPast(parseISO(t.due_date)) && !isToday(parseISO(t.due_date)) && !done && ' — En retard'}
                            </span>
                          </div>
                        </div>
                        <div className="mt-task-actions">
                          <button className="mt-icon" title="Modifier" onClick={(e) => openEdit(t, e)}><Pencil size={15} /></button>
                          <button className="mt-icon danger" title="Supprimer" onClick={(e) => handleDelete(t.id, e)}><Trash2 size={15} /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {totalPages > 1 && (
                <div className="mt-pagination">
                  <button disabled={filters.page === 1} onClick={() => setFilter('page', filters.page - 1)}><ChevronLeft size={16} /></button>
                  <span>Page {filters.page} / {totalPages}</span>
                  <button disabled={filters.page === totalPages} onClick={() => setFilter('page', filters.page + 1)}><ChevronRight size={16} /></button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Modal open={showModal} title={editTask ? 'Modifier la tâche' : 'Nouvelle tâche'} onClose={closeModal}>
        <TaskForm initial={editTask || {}} onSubmit={handleSubmit} onClose={closeModal} loading={saving} />
      </Modal>
    </div>
  );
}
