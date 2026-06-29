// src/components/ui/ServiceSelector.js
// Sélecteur multi-services WoilaTech avec cases à cocher groupées
import React from 'react';
import { Check } from 'lucide-react';
import './ServiceSelector.css';

const SERVICES = [
  { id: 1, name: 'Développement mobile',               category: 'Développement', icon: '' },
  { id: 2, name: 'Développement web',                  category: 'Développement', icon: '' },
  { id: 3, name: 'Outils d\'intelligence artificielle',category: 'Innovation',    icon: '' },
  { id: 4, name: 'Conception graphique',               category: 'Design',        icon: '' },
  { id: 5, name: 'Solution e-commerce',                category: 'Commerce',      icon: '' },
  { id: 6, name: 'Formation numérique',                category: 'Formation',     icon: '' },
  { id: 7, name: 'Création de contenu',                category: 'Communication', icon: '' },
  { id: 8, name: 'Marketing digital',                  category: 'Communication', icon: '' },
];

// Grouper par catégorie
const GROUPED = SERVICES.reduce((acc, s) => {
  if (!acc[s.category]) acc[s.category] = [];
  acc[s.category].push(s);
  return acc;
}, {});

export function ServiceSelector({ selected = [], onChange }) {
  const toggle = (id) => {
    if (selected.includes(id)) {
      onChange(selected.filter(s => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  const selectAll = () => onChange(SERVICES.map(s => s.id));
  const clearAll  = () => onChange([]);

  return (
    <div className="service-selector">
      <div className="ss-header">
        <span className="ss-label">
          Services souhaités
          {selected.length > 0 && (
            <span className="ss-count">{selected.length} sélectionné{selected.length > 1 ? 's' : ''}</span>
          )}
        </span>
        <div className="ss-actions">
          <button type="button" className="ss-action-btn" onClick={selectAll}>Tout sélectionner</button>
          <span className="ss-sep">·</span>
          <button type="button" className="ss-action-btn" onClick={clearAll}>Effacer</button>
        </div>
      </div>

      <div className="ss-groups">
        {Object.entries(GROUPED).map(([category, services]) => (
          <div key={category} className="ss-group">
            <div className="ss-group-title">{category}</div>
            <div className="ss-items">
              {services.map(service => {
                const isChecked = selected.includes(service.id);
                return (
                  <label
                    key={service.id}
                    className={`ss-item ${isChecked ? 'ss-item-active' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggle(service.id)}
                      className="ss-checkbox"
                    />
                    <span className="ss-icon">{service.icon}</span>
                    <span className="ss-name">{service.name}</span>
                    {isChecked && <span className="ss-check"><Check size={14} strokeWidth={3} /></span>}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {selected.length === 0 && (
        <p className="ss-hint">Aucun service sélectionné — cliquez pour choisir</p>
      )}
    </div>
  );
}

// Export de la liste des services pour usage ailleurs
export { SERVICES };
