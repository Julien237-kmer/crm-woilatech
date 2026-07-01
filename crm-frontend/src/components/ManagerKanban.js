// src/components/ManagerKanban.js — Pipeline version manager (style Sequence)
import React, { useState, useCallback } from 'react';
import {
  DndContext, DragOverlay, closestCorners,
  useSensor, useSensors, PointerSensor,
} from '@dnd-kit/core';
import {
  SortableContext, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlertCircle, User } from 'lucide-react';
import { differenceInDays, parseISO } from 'date-fns';
import { useFetch } from '../hooks/useFetch';
import { clientsAPI, reportingAPI } from '../api';
import { Spinner } from './ui';
import toast from 'react-hot-toast';
import './ManagerKanban.css';

const STALE_DAYS = 7;
const compact = (n) => new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);

function ProspectCard({ client, isDragging, showStale }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: String(client.id) });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };
  const initials = `${client.first_name?.[0] || ''}${client.last_name?.[0] || ''}`;
  const value = client.estimated_value ? compact(client.estimated_value) + ' XAF' : null;
  const days = client.updated_at ? differenceInDays(new Date(), parseISO(client.updated_at)) : 0;
  const stale = showStale && days >= STALE_DAYS;

  return (
    <div ref={setNodeRef} style={style} className={`mk-card ${stale ? 'mk-card-stale' : ''}`} {...attributes} {...listeners}>
      <div className="mk-card-head">
        <span className="mk-card-avatar">{initials}</span>
        <div className="mk-card-id">
          <span className="mk-card-name">{client.first_name} {client.last_name}</span>
          {client.company && <span className="mk-card-company">{client.company}</span>}
        </div>
        {stale && <span className="mk-card-stalebadge" title={`Sans activité depuis ${days} jours`}><AlertCircle size={11} /> {days} j</span>}
      </div>
      {value && (
        <div className="mk-card-value-row">
          <span className="mk-card-value">{value}</span>
          {client.probability > 0 && <span className="mk-card-prob">{client.probability}%</span>}
        </div>
      )}
      {client.probability > 0 && (
        <div className="mk-card-bar"><div className="mk-card-bar-fill" style={{ width: `${client.probability}%` }} /></div>
      )}
      {client.assigned_to_name && (
        <div className="mk-card-owner"><User size={12} /> {client.assigned_to_name}</div>
      )}
    </div>
  );
}

function KanbanColumn({ state, clients }) {
  const ids = clients.map((c) => String(c.id));
  const total = clients.reduce((s, c) => s + Number(c.estimated_value || 0), 0);
  const showStale = !state.is_terminal;

  return (
    <div className="mk-column">
      <div className="mk-col-head">
        <span className="mk-col-dot" style={{ background: state.color }} />
        <span className="mk-col-title">{state.state || state.name}</span>
        <span className="mk-col-count">{clients.length}</span>
      </div>
      <div className="mk-col-total">{total > 0 ? `${compact(total)} XAF` : '—'}</div>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="mk-col-body">
          {clients.length === 0
            ? <div className="mk-col-empty">Aucun prospect</div>
            : clients.map((c) => <ProspectCard key={c.id} client={c} showStale={showStale} />)}
        </div>
      </SortableContext>
    </div>
  );
}

export default function ManagerKanban() {
  const states  = useFetch(() => reportingAPI.getByState());
  const clients = useFetch(() => clientsAPI.getAll({ limit: 200 }));
  const [activeId, setActiveId] = useState(null);
  const [columns, setColumns]   = useState(null);

  const buildColumns = useCallback((stateList, clientList) => {
    const cols = {};
    stateList.forEach((s) => { cols[s.state] = { ...s, clients: [] }; });
    (clientList?.data || clientList || []).forEach((c) => {
      if (cols[c.current_state]) cols[c.current_state].clients.push(c);
    });
    return cols;
  }, []);

  const allStates  = states.data || [];
  const allClients = Array.isArray(clients.data) ? clients.data : clients.data?.data || [];
  const kanbanCols = columns || buildColumns(allStates, allClients);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const findColumnOfCard = (id) =>
    Object.entries(kanbanCols).find(([, col]) => col.clients.some((c) => String(c.id) === id));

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

    const card = sourceEntry[1].clients.find((c) => String(c.id) === String(active.id));
    const targetState = allStates.find((s) => (s.state || s.name) === targetName);
    if (!targetState) return;

    const newCols = { ...kanbanCols };
    newCols[sourceName] = { ...newCols[sourceName], clients: newCols[sourceName].clients.filter((c) => String(c.id) !== String(active.id)) };
    newCols[targetName] = { ...newCols[targetName], clients: [...newCols[targetName].clients, card] };
    setColumns(newCols);

    try {
      await clientsAPI.update(active.id, { currentStateId: targetState.id || targetState.state_id });
      toast.success(`Déplacé vers « ${targetName} »`);
    } catch {
      setColumns(null);
      toast.error('Erreur lors du déplacement');
    }
  };

  if (states.loading || clients.loading) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '70vh' }}><Spinner size="lg" /></div>;
  }

  const activeCard = activeId ? allClients.find((c) => String(c.id) === String(activeId)) : null;
  const totalPipeline = allClients.reduce((s, c) => s + Number(c.estimated_value || 0), 0);

  return (
    <div className="animate-fade mk-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Pipeline de l'équipe</h1>
          <p className="page-subtitle">Glissez-déposez les prospects entre les étapes</p>
        </div>
        <div className="mk-head-stats">
          <span className="mk-head-chip">{allClients.length} prospects</span>
          <span className="mk-head-chip mk-head-chip-value">{compact(totalPipeline)} XAF</span>
        </div>
      </div>

      <div className="mk-board">
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          {Object.values(kanbanCols).map((col) => (
            <KanbanColumn key={col.state || col.name} state={col} clients={col.clients} />
          ))}
          <DragOverlay>{activeCard && <ProspectCard client={activeCard} isDragging />}</DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
