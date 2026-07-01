// src/pages/Kanban.js
import React, { useState, useCallback } from 'react';
import {
  DndContext, DragOverlay, closestCorners,
  useSensor, useSensors, PointerSensor,
} from '@dnd-kit/core';
import {
  SortableContext, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlertCircle } from 'lucide-react';
import { differenceInDays, parseISO } from 'date-fns';
import { useFetch } from '../hooks/useFetch';
import { clientsAPI, reportingAPI } from '../api';
import { Spinner, Badge, EmptyState } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import ManagerKanban from '../components/ManagerKanban';
import toast from 'react-hot-toast';
import './Kanban.css';

const STALE_DAYS = 7;
const compact = (n) => new Intl.NumberFormat('fr-FR', { notation:'compact' }).format(n || 0);

// ── Carte prospect (draggable) ────────────────────────────────
function ProspectCard({ client, isDragging, showStale }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: String(client.id),
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const initials = `${client.first_name?.[0] || ''}${client.last_name?.[0] || ''}`;
  const value = client.estimated_value
    ? compact(client.estimated_value) + ' XAF'
    : null;

  const days  = client.updated_at ? differenceInDays(new Date(), parseISO(client.updated_at)) : 0;
  const stale = showStale && days >= STALE_DAYS;

  return (
    <div ref={setNodeRef} style={style} className={`kanban-card ${stale ? 'kcard-stale-border' : ''}`} {...attributes} {...listeners}>
      <div className="kcard-header">
        <div className="kcard-avatar">{initials}</div>
        <div className="kcard-info">
          <span className="kcard-name">{client.first_name} {client.last_name}</span>
          {client.company && <span className="kcard-company">{client.company}</span>}
        </div>
        {stale && (
          <span className="kcard-stale" title={`Sans activité depuis ${days} jours`}>
            <AlertCircle size={12} /> {days} j
          </span>
        )}
      </div>
      <div className="kcard-footer">
        {value && <span className="kcard-value">{value}</span>}
        {client.probability > 0 && (
          <div className="kcard-prob-bar">
            <div className="kcard-prob-fill" style={{ width: `${client.probability}%` }} />
            <span className="kcard-prob-label">{client.probability}%</span>
          </div>
        )}
        {client.assigned_to_name && (
          <span className="kcard-assignee">{client.assigned_to_name}</span>
        )}
      </div>
    </div>
  );
}

// ── Colonne Kanban ────────────────────────────────────────────
function KanbanColumn({ state, clients }) {
  const ids = clients.map(c => String(c.id));
  const total = clients.reduce((s, c) => s + Number(c.estimated_value || 0), 0);
  const showStale = !state.is_terminal; // pas d'alerte sur Gagné / Perdu

  return (
    <div className="kanban-column">
      <div className="kcolumn-header">
        <span className="kcolumn-dot" style={{ background: state.color }} />
        <span className="kcolumn-title">{state.state || state.name}</span>
        <span className="kcolumn-count">{clients.length}</span>
      </div>
      <div className="kcolumn-total">{total > 0 ? `${compact(total)} XAF` : '—'}</div>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="kcolumn-body">
          {clients.length === 0
            ? <div className="kcolumn-empty">Aucun prospect</div>
            : clients.map(c => <ProspectCard key={c.id} client={c} showStale={showStale} />)
          }
        </div>
      </SortableContext>
    </div>
  );
}

// ── Page principale Kanban ────────────────────────────────────
export default function Kanban() {
  const { user } = useAuth();
  const states  = useFetch(() => reportingAPI.getByState());
  const clients = useFetch(() => clientsAPI.getAll({ limit: 200 }));

  const [activeId, setActiveId] = useState(null);
  const [columns, setColumns]   = useState(null);

  // Construire les colonnes à partir des données
  const buildColumns = useCallback((stateList, clientList) => {
    const cols = {};
    stateList.forEach(s => { cols[s.state] = { ...s, clients: [] }; });
    (clientList?.data || clientList || []).forEach(c => {
      const key = c.current_state;
      if (cols[key]) cols[key].clients.push(c);
    });
    return cols;
  }, []);

  const allStates  = states.data  || [];
  const allClients = Array.isArray(clients.data) ? clients.data : clients.data?.data || [];
  const kanbanCols = columns || buildColumns(allStates, allClients);

  const sensors = useSensors(useSensor(PointerSensor, {
    activationConstraint: { distance: 5 },
  }));

  const findColumnOfCard = (id) =>
    Object.entries(kanbanCols).find(([, col]) =>
      col.clients.some(c => String(c.id) === id)
    );

  const handleDragStart = ({ active }) => setActiveId(active.id);

  const handleDragEnd = async ({ active, over }) => {
    setActiveId(null);
    if (!over) return;

    const sourceEntry = findColumnOfCard(String(active.id));
    const targetEntry = findColumnOfCard(String(over.id));

    if (!sourceEntry || !targetEntry) return;
    const [sourceName] = sourceEntry;
    const [targetName] = targetEntry;
    if (sourceName === targetName) return;

    // Trouver la fiche déplacée
    const card = sourceEntry[1].clients.find(c => String(c.id) === String(active.id));
    const targetState = allStates.find(s => (s.state || s.name) === targetName);
    if (!targetState) return;

    // Mise à jour optimiste de l'UI
    const newCols = { ...kanbanCols };
    newCols[sourceName] = { ...newCols[sourceName], clients: newCols[sourceName].clients.filter(c => String(c.id) !== String(active.id)) };
    newCols[targetName] = { ...newCols[targetName], clients: [...newCols[targetName].clients, card] };
    setColumns(newCols);

    // Appel API
    try {
      await clientsAPI.update(active.id, { currentStateId: targetState.id || targetState.state_id });
      toast.success(`Déplacé vers "${targetName}"`);
    } catch {
      // Rollback en cas d'erreur
      setColumns(null);
      toast.error('Erreur lors du déplacement');
    }
  };

  // Le manager a son propre pipeline (style Sequence) — admin/commercial inchangés
  if (user?.role === 'MANAGER') return <ManagerKanban />;

  if (states.loading || clients.loading) {
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'70vh' }}>
        <Spinner size="lg" />
      </div>
    );
  }

  const activeCard = activeId
    ? allClients.find(c => String(c.id) === String(activeId))
    : null;

  return (
    <div className="animate-fade kanban-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Pipeline de vente</h1>
          <p className="page-subtitle">Glissez-déposez les prospects entre les étapes</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <span className="kpi-chip">{allClients.length} prospects actifs</span>
        </div>
      </div>

      <div className="kanban-board">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          {Object.values(kanbanCols).map((col) => (
            <KanbanColumn
              key={col.state || col.name}
              state={col}
              clients={col.clients}
            />
          ))}
          <DragOverlay>
            {activeCard && <ProspectCard client={activeCard} isDragging />}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
