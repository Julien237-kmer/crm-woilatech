// src/pages/PipelineConfig.js — Config admin des étapes du pipeline
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, ChevronUp, ChevronDown, Check, GitBranch } from 'lucide-react';
import { statesAPI } from '../api';
import { Button, Card, PageLoader } from '../components/ui';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import './PipelineConfig.css';

export default function PipelineConfig() {
  const [rows, setRows]     = useState(null);
  const [saving, setSaving] = useState(false);
  const [newName, setNewName]   = useState('');
  const [newColor, setNewColor] = useState('#6366F1');
  const [adding, setAdding]     = useState(false);

  const load = useCallback(async () => {
    const res = await statesAPI.getAll();
    setRows(res.data?.data || res.data || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const setField = (id, key, val) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [key]: val, _dirty: true } : r)));

  const save = async (row) => {
    setSaving(true);
    try {
      await statesAPI.update(row.id, {
        name: row.name, color: row.color, is_terminal: row.is_terminal, is_won: row.is_won,
      });
      toast.success(`« ${row.name} » enregistrée`);
      setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, _dirty: false } : r)));
    } catch (e) {
      toast.error(e.response?.data?.message || "Échec de l'enregistrement");
    } finally { setSaving(false); }
  };

  const move = async (idx, dir) => {
    const j = idx + dir;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[idx], next[j]] = [next[j], next[idx]];
    setRows(next);
    try { await statesAPI.reorder(next.map((r) => r.id)); }
    catch { toast.error('Échec du réordonnancement'); load(); }
  };

  const remove = async (row) => {
    const res = await Swal.fire({
      title: `Supprimer « ${row.name} » ?`,
      text: "Les prospects de cette étape se retrouveront sans étape.",
      icon: 'warning', showCancelButton: true,
      confirmButtonText: 'Supprimer', cancelButtonText: 'Annuler',
      confirmButtonColor: '#EF4444',
    });
    if (!res.isConfirmed) return;
    try { await statesAPI.remove(row.id); toast.success('Étape supprimée'); load(); }
    catch (e) { toast.error(e.response?.data?.message || 'Suppression impossible'); }
  };

  const add = async () => {
    if (!newName.trim()) { toast.error("Le nom de l'étape est requis"); return; }
    setAdding(true);
    try {
      await statesAPI.create({ name: newName.trim(), color: newColor });
      toast.success(`« ${newName.trim()} » ajoutée`);
      setNewName(''); setNewColor('#6366F1'); load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Échec de l'ajout");
    } finally { setAdding(false); }
  };

  if (!rows) return <PageLoader />;

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Configuration du pipeline</h1>
          <p className="page-subtitle">Ajoutez, renommez, réordonnez ou recolorez les étapes du tunnel de vente.</p>
        </div>
      </div>

      <div className="page-body">
        <Card>
          <div className="pc-legend">
            <span className="pc-col-order">Ordre</span>
            <span className="pc-col-color">Couleur</span>
            <span className="pc-col-name">Nom de l'étape</span>
            <span className="pc-col-flags">Type</span>
            <span className="pc-col-actions" />
          </div>

          <ul className="pc-list">
            {rows.map((row, i) => (
              <li key={row.id} className="pc-row">
                <div className="pc-move">
                  <button className="pc-move-btn" onClick={() => move(i, -1)} disabled={i === 0} title="Monter">
                    <ChevronUp size={15} />
                  </button>
                  <button className="pc-move-btn" onClick={() => move(i, 1)} disabled={i === rows.length - 1} title="Descendre">
                    <ChevronDown size={15} />
                  </button>
                </div>

                <input type="color" className="pc-color" value={row.color || '#94A3B8'}
                  onChange={(e) => setField(row.id, 'color', e.target.value)} title="Couleur de l'étape" />

                <input className="pc-name" value={row.name}
                  onChange={(e) => setField(row.id, 'name', e.target.value)} />

                <div className="pc-flags">
                  <label className="pc-toggle">
                    <input type="checkbox" checked={!!row.is_terminal}
                      onChange={(e) => setField(row.id, 'is_terminal', e.target.checked ? 1 : 0)} />
                    Terminale
                  </label>
                  <label className="pc-toggle">
                    <input type="checkbox" checked={!!row.is_won}
                      onChange={(e) => setField(row.id, 'is_won', e.target.checked ? 1 : 0)} />
                    Gagné
                  </label>
                </div>

                <div className="pc-actions">
                  <button className="btn btn-primary btn-sm" disabled={!row._dirty || saving} onClick={() => save(row)}>
                    <Check size={14} /> Enregistrer
                  </button>
                  <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} title="Supprimer" onClick={() => remove(row)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Ajout d'une étape */}
          <div className="pc-add">
            <input type="color" className="pc-color" value={newColor} onChange={(e) => setNewColor(e.target.value)} />
            <input className="pc-name" placeholder="Nom de la nouvelle étape (ex : Contacté)"
              value={newName} onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add()} />
            <Button loading={adding} onClick={add}><Plus size={15} /> Ajouter l'étape</Button>
          </div>
        </Card>

        <p className="pc-hint">
          <GitBranch size={14} /> « Terminale » marque une étape de fin (Gagné / Perdu). « Gagné » désigne l'étape de succès, utilisée pour le taux de conversion.
        </p>
      </div>
    </div>
  );
}
