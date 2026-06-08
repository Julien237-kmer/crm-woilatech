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
      <div className="login-box">
        <div className="login-header">
          <img src={logo} alt="WoilaTech" className="login-logo-img" />
          <h1 className="login-title">WoilaTech CRM</h1>
          <p className="login-subtitle">Connectez-vous à votre espace</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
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
