// src/components/ui/ExportButton.js
// Bouton d'export réutilisable — gère le loading et les erreurs
import React, { useState } from 'react';
import toast from 'react-hot-toast';

export function ExportButton({ label, icon, onClick, variant = 'secondary' }) {
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    setLoading(true);
    try {
      await onClick();
      toast.success('Fichier téléchargé avec succès');
    } catch (err) {
      toast.error('Erreur lors de l\'export');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      className={`btn btn-${variant} btn-sm export-btn`}
      onClick={handle}
      disabled={loading}
      title={label}
    >
      {loading
        ? <span className="spinner spinner-sm" />
        : <span>{icon}</span>
      }
      {!loading && <span>{label}</span>}
    </button>
  );
}

// Groupe de boutons export PDF + Excel
export function ExportGroup({ onPDF, onExcel, disabled }) {
  return (
    <div className="export-group">
      <ExportButton
        label="PDF"
        icon="⬇"
        onClick={onPDF}
        variant="secondary"
      />
      <ExportButton
        label="Excel"
        icon="⬇"
        onClick={onExcel}
        variant="secondary"
      />
    </div>
  );
}
