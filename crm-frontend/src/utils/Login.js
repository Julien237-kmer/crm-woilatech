// src/pages/Login.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.png';
import toast from 'react-hot-toast';
import './Login.css';

export default function Login() {
  const { login }  = useAuth();
  const navigate   = useNavigate();
  const [form, setForm]       = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error('Remplissez tous les champs');
      return;
    }
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Bienvenue !');
      navigate('/dashboard');
    } catch {
      // Erreur gérée par l'intercepteur axios
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* ── Côté gauche ── */}
      <div className="login-left">
        <div className="login-brand">
          <img src={logo} alt="WoilaTech" className="login-logo-img" />
          <span className="login-logo-text">WoilaTech</span>
        </div>
        <div className="login-tagline">
          <h1>Gérez vos relations<br />clients sans effort.</h1>
          <p>Pipeline de vente, suivi des prospects, reporting — tout en un seul outil.</p>
        </div>
        <div className="login-stats">
          <div className="stat-item"><span className="stat-num">6</span><span className="stat-label">Modules</span></div>
          <div className="stat-item"><span className="stat-num">3</span><span className="stat-label">Rôles</span></div>
          <div className="stat-item"><span className="stat-num">∞</span><span className="stat-label">Prospects</span></div>
        </div>
      </div>

      {/* ── Côté droit ── */}
      <div className="login-right">
        <form className="login-form" onSubmit={handleSubmit}>
          {/* Logo centré au dessus du formulaire */}
          <div className="form-logo">
            <img src={logo} alt="WoilaTech" className="form-logo-img" />
          </div>

          <div className="form-header">
            <h2>Connexion</h2>
            <p>Accédez à votre espace CRM</p>
          </div>

          <div className="form-field">
            <label>Adresse e-mail</label>
            <input
              type="email" name="email" value={form.email}
              onChange={handleChange} placeholder="vous@woilatech.com"
              autoComplete="email" autoFocus
            />
          </div>

          <div className="form-field">
            <label>Mot de passe</label>
            <input
              type="password" name="password" value={form.password}
              onChange={handleChange} placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="login-btn" disabled={loading}>
            {loading && <span className="spinner spinner-sm" style={{ borderTopColor:'#fff' }} />}
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
}
