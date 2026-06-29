// src/components/TaskCalendar.js
// Vue calendrier mensuelle des échéances de tâches (relances & rendez-vous)
import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  addMonths, isSameMonth, isSameDay, isToday, parseISO, format,
} from 'date-fns';
import { fr } from 'date-fns/locale';
import { useFetch } from '../hooks/useFetch';
import { tasksAPI } from '../api';
import './TaskCalendar.css';

const PRIORITY_COLOR = { HAUTE:'#EF4444', NORMALE:'#F59E0B', BASSE:'#10B981' };
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export default function TaskCalendar({ onSelect }) {
  const [cursor, setCursor] = useState(new Date());
  const { data: tasks, loading } = useFetch(() => tasksAPI.getAll({ page:1, limit:999 }), []);

  // Regrouper les tâches par jour (clé yyyy-MM-dd)
  const byDay = useMemo(() => {
    const map = {};
    (tasks || []).forEach(t => {
      if (!t.due_date) return;
      const key = format(parseISO(t.due_date), 'yyyy-MM-dd');
      (map[key] = map[key] || []).push(t);
    });
    return map;
  }, [tasks]);

  const days = useMemo(() => {
    const first = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const last  = endOfWeek(endOfMonth(cursor),   { weekStartsOn: 1 });
    return eachDayOfInterval({ start: first, end: last });
  }, [cursor]);

  return (
    <div className="cal-wrap">
      <div className="cal-toolbar">
        <span className="cal-month">{format(cursor, 'MMMM yyyy', { locale: fr })}</span>
        <div className="cal-nav">
          <button className="btn btn-secondary btn-sm" onClick={() => setCursor(new Date())}>Aujourd'hui</button>
          <button className="btn btn-secondary btn-sm" onClick={() => setCursor(c => addMonths(c, -1))} title="Mois précédent"><ChevronLeft size={15} /></button>
          <button className="btn btn-secondary btn-sm" onClick={() => setCursor(c => addMonths(c, 1))} title="Mois suivant"><ChevronRight size={15} /></button>
        </div>
      </div>

      {loading ? (
        <div className="cal-loading"><span className="spinner spinner-lg" /></div>
      ) : (
        <div className="cal-grid">
          {WEEKDAYS.map(d => <div key={d} className="cal-weekday">{d}</div>)}
          {days.map(day => {
            const key = format(day, 'yyyy-MM-dd');
            const items = byDay[key] || [];
            const muted = !isSameMonth(day, cursor);
            return (
              <div key={key} className={`cal-cell ${muted ? 'cal-muted' : ''} ${isToday(day) ? 'cal-today' : ''}`}>
                <span className="cal-daynum">{format(day, 'd')}</span>
                <div className="cal-events">
                  {items.slice(0, 3).map(t => {
                    const done = t.status === 'TERMINEE';
                    return (
                      <button
                        key={t.id}
                        className={`cal-event ${done ? 'cal-event-done' : ''}`}
                        style={{ borderLeftColor: PRIORITY_COLOR[t.priority] || '#94A3B8' }}
                        title={`${t.title}${t.assigned_to_name ? ' — ' + t.assigned_to_name : ''}`}
                        onClick={() => onSelect && onSelect(t)}
                      >
                        {t.title}
                      </button>
                    );
                  })}
                  {items.length > 3 && <span className="cal-more">+{items.length - 3} autre(s)</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
