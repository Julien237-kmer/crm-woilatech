// src/components/layout/AppLayout.js
import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import logo from '../../assets/logo.png';
import './AppLayout.css';

const NAV = [
  { to: '/dashboard',    icon: '',  label: 'Tableau de bord' },
  { to: '/clients',      icon: '',  label: 'Clients'         },
  { to: '/kanban',       icon: '',  label: 'Pipeline Kanban' },
  { to: '/tasks',        icon: '',  label: 'Tâches'          },
  { to: '/interactions', icon: '',  label: 'Interactions'    },
  { to: '/reporting',    icon: '',  label: 'Reporting'       },
];

const ADMIN_NAV = [
  { to: '/users',        icon: '',  label: 'Utilisateurs'    },
  { to: '/logs',         icon: '',  label: 'Journal'         },
];

export default function AppLayout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <img src={logo} alt="WoilaTech Logo" className="logo-img" />
          {!collapsed && <span className="logo-text">WoilaTech</span>}
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">{!collapsed && 'NAVIGATION'}</div>
          {NAV.map(({ to, icon, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }>
              <span className="nav-icon">{icon}</span>
              {!collapsed && <span className="nav-label">{label}</span>}
            </NavLink>
          ))}

          {isAdmin && (
            <>
              <div className="nav-section-label" style={{ marginTop: 16 }}>
                {!collapsed && 'ADMINISTRATION'}
              </div>
              {ADMIN_NAV.map(({ to, icon, label }) => (
                <NavLink key={to} to={to} className={({ isActive }) =>
                  `nav-item ${isActive ? 'nav-item-active' : ''}`
                }>
                  <span className="nav-icon">{icon}</span>
                  {!collapsed && <span className="nav-label">{label}</span>}
                </NavLink>
              ))}
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            {!collapsed && (
              <div className="user-details">
                <span className="user-name">{user?.firstName} {user?.lastName}</span>
                <span className="user-role">{user?.role}</span>
              </div>
            )}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout} title="Déconnexion">
            Déconnexion
          </button>
        </div>

        <button
          className="sidebar-toggle"
          onClick={() => setCollapsed(c => !c)}
          title={collapsed ? 'Agrandir' : 'Réduire'}
        >
          {collapsed ? '›' : '‹'}
        </button>
      </aside>

      {/* ── Contenu principal ── */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
