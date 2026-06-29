// src/pages/NotFound.js
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'70vh', gap:16 }}>
      <Compass size={64} strokeWidth={1.5} style={{ color:'var(--text-muted)' }} />
      <h1 style={{ fontSize:'1.5rem', fontWeight:600 }}>Page introuvable</h1>
      <p style={{ color:'var(--text-secondary)', fontSize:'.9rem' }}>La page que vous cherchez n'existe pas.</p>
      <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
        Retour au tableau de bord
      </button>
    </div>
  );
}
