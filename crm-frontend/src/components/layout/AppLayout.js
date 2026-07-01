// src/components/layout/AppLayout.js
import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users as UsersIcon, KanbanSquare, CheckSquare,
  MessagesSquare, BarChart3, UserCog, ScrollText, GitBranch,
  ChevronLeft, ChevronRight, LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from './NotificationBell';
import logo from '../../assets/logo.png';
import './AppLayout.css';

const NAV = [
  { to: '/dashboard',    icon: LayoutDashboard, label: 'Tableau de bord' },
  { to: '/clients',      icon: UsersIcon,       label: 'Clients'         },
  { to: '/kanban',       icon: KanbanSquare,    label: 'Pipeline Kanban' },
  { to: '/tasks',        icon: CheckSquare,     label: 'Tâches'          },
  { to: '/interactions', icon: MessagesSquare,  label: 'Interactions'    },
  { to: '/reporting',    icon: BarChart3,       label: 'Reporting', managerOnly: true },
];

const ADMIN_NAV = [
  { to: '/users',          icon: UserCog,     label: 'Utilisateurs' },
  { to: '/admin/pipeline', icon: GitBranch,   label: 'Pipeline'     },
  { to: '/logs',           icon: ScrollText,  label: 'Journal'      },
];

export default function AppLayout() {
  const { user, logout, isAdmin, isManager } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  const roleClass = user?.role === 'MANAGER' ? 'sidebar--mgr' : '';

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''} ${roleClass}`}>
      {/* ── Sidebar ── */}
      <aside className={`sidebar ${roleClass}`}>
        <div className="sidebar-logo">
          <img src={logo} alt="WoilaTech Logo" className="logo-img" />
          {!collapsed && <span className="logo-text">WoilaTech</span>}
          {!collapsed && <div style={{ marginLeft:'auto' }}><NotificationBell /></div>}
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">{!collapsed && 'NAVIGATION'}</div>
          {NAV.filter(item => !item.managerOnly || isManager).map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }>
              <span className="nav-icon"><Icon size={18} strokeWidth={2} /></span>
              {!collapsed && <span className="nav-label">{label}</span>}
            </NavLink>
          ))}

          {isAdmin && (
            <>
              <div className="nav-section-label" style={{ marginTop: 16 }}>
                {!collapsed && 'ADMINISTRATION'}
              </div>
              {ADMIN_NAV.map(({ to, icon: Icon, label }) => (
                <NavLink key={to} to={to} className={({ isActive }) =>
                  `nav-item ${isActive ? 'nav-item-active' : ''}`
                }>
                  <span className="nav-icon"><Icon size={18} strokeWidth={2} /></span>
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
            <LogOut size={15} strokeWidth={2} />
            {!collapsed && 'Déconnexion'}
          </button>
        </div>

        <button
          className="sidebar-toggle"
          onClick={() => setCollapsed(c => !c)}
          title={collapsed ? 'Agrandir' : 'Réduire'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </aside>

      {/* ── Contenu principal ── */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
