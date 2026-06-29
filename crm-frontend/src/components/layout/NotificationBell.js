// src/components/layout/NotificationBell.js
// Cloche de notifications in-app + panneau déroulant
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { notificationsAPI } from '../../api';
import './NotificationBell.css';

export default function NotificationBell() {
  const [open, setOpen]       = useState(false);
  const [items, setItems]     = useState([]);
  const [unread, setUnread]   = useState(0);
  const [loading, setLoading] = useState(false);
  const btnRef = useRef(null);

  const loadCount = useCallback(async () => {
    try {
      const { data } = await notificationsAPI.unreadCount();
      setUnread(data.unread || 0);
    } catch { /* silencieux */ }
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await notificationsAPI.getAll();
      setItems(data.data || []);
      setUnread(data.unread || 0);
    } catch { /* silencieux */ }
    finally { setLoading(false); }
  }, []);

  // Polling du compteur toutes les 60 s
  useEffect(() => {
    loadCount();
    const t = setInterval(loadCount, 60000);
    return () => clearInterval(t);
  }, [loadCount]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) loadList();
  };

  const markRead = async (n) => {
    if (n.is_read) return;
    setItems(prev => prev.map(x => x.id === n.id ? { ...x, is_read: 1 } : x));
    setUnread(u => Math.max(0, u - 1));
    try { await notificationsAPI.markRead(n.id); } catch { loadList(); }
  };

  const markAll = async () => {
    setItems(prev => prev.map(x => ({ ...x, is_read: 1 })));
    setUnread(0);
    try { await notificationsAPI.markAllRead(); } catch { loadList(); }
  };

  return (
    <>
      <button ref={btnRef} className="notif-bell" onClick={toggle} title="Notifications" aria-label="Notifications">
        <Bell size={18} strokeWidth={2} />
        {unread > 0 && <span className="notif-dot">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && createPortal(
        <>
          <div className="notif-backdrop" onClick={() => setOpen(false)} />
          <div className="notif-panel" role="dialog" aria-label="Notifications">
            <div className="notif-head">
              <span className="notif-title">Notifications</span>
              {unread > 0 && (
                <button className="notif-readall" onClick={markAll}>
                  <CheckCheck size={14} /> Tout lire
                </button>
              )}
            </div>

            <div className="notif-list">
              {loading ? (
                <div className="notif-empty">Chargement…</div>
              ) : items.length === 0 ? (
                <div className="notif-empty">
                  <Bell size={30} strokeWidth={1.5} style={{ opacity:.35 }} />
                  <p>Aucune notification</p>
                </div>
              ) : items.map(n => (
                <button
                  key={n.id}
                  className={`notif-item ${n.is_read ? '' : 'notif-unread'}`}
                  onClick={() => markRead(n)}
                >
                  <span className="notif-item-dot" />
                  <div className="notif-item-body">
                    <span className="notif-item-title">{n.title || n.type}</span>
                    {n.message && <span className="notif-item-msg">{n.message}</span>}
                    <span className="notif-item-time">
                      {formatDistanceToNow(new Date(n.created_at), { locale: fr, addSuffix: true })}
                    </span>
                  </div>
                  {n.is_read ? <Check size={14} className="notif-read-check" /> : null}
                </button>
              ))}
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
}
