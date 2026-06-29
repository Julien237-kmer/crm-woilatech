// src/components/ui/index.js
import React from 'react';
import { createPortal } from 'react-dom';
import { X, Inbox } from 'lucide-react';
import './index.css';

// ── Button ────────────────────────────────────────────────────
export function Button({ children, variant = 'primary', size, loading, ...props }) {
  return (
    <button
      className={`btn btn-${variant} ${size ? 'btn-' + size : ''}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <span className="spinner spinner-sm" />}
      {children}
    </button>
  );
}

// ── Badge ─────────────────────────────────────────────────────
const BADGE_MAP = {
  ACTIF: 'badge-green', PROSPECT: 'badge-blue', INACTIF: 'badge-gray',
  HAUTE: 'badge-red',   NORMALE: 'badge-amber', BASSE: 'badge-green',
  TERMINEE: 'badge-green', EN_COURS: 'badge-blue',
  EN_ATTENTE: 'badge-amber', ANNULEE: 'badge-gray',
};
export function Badge({ label, color }) {
  return (
    <span className={`badge ${color || BADGE_MAP[label] || 'badge-gray'}`}>
      {label}
    </span>
  );
}

// ── Spinner ───────────────────────────────────────────────────
export function Spinner({ size = '' }) {
  return <span className={`spinner ${size ? 'spinner-' + size : ''}`} />;
}

// ── Card ──────────────────────────────────────────────────────
export function Card({ title, action, children, className = '' }) {
  return (
    <div className={`card ${className}`}>
      {title && (
        <div className="card-header">
          <span className="card-title">{title}</span>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

// ── Input ─────────────────────────────────────────────────────
export function Field({ label, type = 'text', textarea, ...props }) {
  return (
    <div className="field-group">
      {label && <label className="field-label">{label}</label>}
      {textarea
        ? <textarea className="field-input field-textarea" {...props} />
        : <input    className="field-input" type={type} {...props} />
      }
    </div>
  );
}

// ── Select ────────────────────────────────────────────────────
export function Select({ label, children, ...props }) {
  return (
    <div className="field-group">
      {label && <label className="field-label">{label}</label>}
      <select className="field-input" {...props}>{children}</select>
    </div>
  );
}

// ── Modal ─────────────────────────────────────────────────────
export function Modal({ open, title, onClose, children, footer }) {
  if (!open) return null;
  return createPortal(
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

// ── Empty state ───────────────────────────────────────────────
export function EmptyState({ icon, message = 'Aucune donnée', action }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon">{icon || <Inbox size={42} strokeWidth={1.5} />}</span>
      <p>{message}</p>
      {action}
    </div>
  );
}

// ── Loading page ──────────────────────────────────────────────
export function PageLoader() {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'60vh' }}>
      <Spinner size="lg" />
    </div>
  );
}

// ── Skeleton de tableau (chargement) ──────────────────────────
export function TableSkeleton({ rows = 8, cols = 6 }) {
  return (
    <div style={{ padding: '8px 14px' }} aria-busy="true" aria-label="Chargement…">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} style={{ display:'flex', gap:16, alignItems:'center', padding:'11px 0' }}>
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="skeleton" style={{
              height: 14,
              flex: c === 0 ? '2' : '1',
              maxWidth: c === 0 ? 220 : 140,
            }} />
          ))}
        </div>
      ))}
    </div>
  );
}
