// src/utils/exportService.js
// Export PDF avec jsPDF + jsPDF-AutoTable
// Export Excel avec SheetJS (xlsx)
// Aucune dépendance serveur — tout se fait côté client

// ─────────────────────────────────────────────────────────────
// CHARGEMENT DYNAMIQUE DES LIBRAIRIES (lazy — pas dans le bundle)
// ─────────────────────────────────────────────────────────────

// Les librairies sont vendorisées dans public/vendor/ (fonctionne hors-ligne /
// derrière un proxy). Le CDN ne sert que de secours si le fichier local manque.
const CDN = {
  jspdf:     'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  autotable: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js',
  xlsx:      'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
};

async function loadJsPDF() {
  if (window.jspdf) return window.jspdf.jsPDF;
  await loadScript('/vendor/jspdf.umd.min.js', CDN.jspdf);
  await loadScript('/vendor/jspdf.plugin.autotable.min.js', CDN.autotable);
  return window.jspdf.jsPDF;
}

async function loadXLSX() {
  if (window.XLSX) return window.XLSX;
  await loadScript('/vendor/xlsx.full.min.js', CDN.xlsx);
  return window.XLSX;
}

// Charge `src` ; si l'échec survient et qu'un `fallback` (CDN) est fourni, réessaie avec lui.
function loadScript(src, fallback) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[data-export-lib="${src}"]`)) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src;
    s.setAttribute('data-export-lib', src);
    s.onload = resolve;
    s.onerror = () => {
      s.remove();
      if (fallback) {
        // Secours CDN
        loadScript(fallback).then(resolve).catch(reject);
      } else {
        reject(new Error(`Impossible de charger ${src}`));
      }
    };
    document.head.appendChild(s);
  });
}

// ─────────────────────────────────────────────────────────────
// UTILITAIRES
// ─────────────────────────────────────────────────────────────

const formatCFA = (n) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XAF', maximumFractionDigits: 0 }).format(n || 0);

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('fr-FR') : '—';

const now = () =>
  new Date().toLocaleDateString('fr-FR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });

// En-tête commun pour tous les PDFs
function addPDFHeader(doc, title, subtitle = '') {
  const W = doc.internal.pageSize.getWidth();

  // Bande verte en haut
  doc.setFillColor(27, 67, 50); // --primary
  doc.rect(0, 0, W, 28, 'F');

  // Logo "W"
  doc.setFillColor(82, 183, 136); // --accent
  doc.roundedRect(10, 6, 16, 16, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11); doc.setFont('helvetica', 'bold');
  doc.text('W', 18, 17, { align: 'center' });

  // Titre
  doc.setFontSize(13); doc.setFont('helvetica', 'bold');
  doc.text('WoilaTech CRM', 30, 13);
  doc.setFontSize(9); doc.setFont('helvetica', 'normal');
  doc.text(title, 30, 20);

  // Date à droite
  doc.setFontSize(8);
  doc.text(`Généré le ${now()}`, W - 10, 20, { align: 'right' });

  // Sous-titre sous la bande
  if (subtitle) {
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(9);
    doc.text(subtitle, 14, 36);
  }

  return subtitle ? 42 : 34; // retourne la position Y de départ du contenu
}

// Pied de page sur chaque page
function addPDFFooter(doc) {
  const pages = doc.internal.getNumberOfPages();
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(220, 220, 215);
    doc.line(10, H - 12, W - 10, H - 12);
    doc.setFontSize(7); doc.setTextColor(150, 150, 150); doc.setFont('helvetica', 'normal');
    doc.text('WoilaTech SARL — Document confidentiel', 14, H - 7);
    doc.text(`Page ${i} / ${pages}`, W - 14, H - 7, { align: 'right' });
  }
}

// ─────────────────────────────────────────────────────────────
// 1. EXPORT PDF — LISTE DES CLIENTS
// ─────────────────────────────────────────────────────────────
export async function exportClientsPDF(clients) {
  const JsPDF = await loadJsPDF();
  const doc   = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const startY = addPDFHeader(doc, 'Liste des Clients & Prospects', `${clients.length} enregistrement(s) exporté(s)`);

  const rows = clients.map(c => [
    `${c.first_name} ${c.last_name}`,
    c.company || '—',
    c.client_type,
    c.current_state || '—',
    c.email || '—',
    c.phone || '—',
    c.estimated_value > 0 ? formatCFA(c.estimated_value) : '—',
    `${c.probability || 0}%`,
    c.assigned_to_name || '—',
  ]);

  doc.autoTable({
    startY,
    head: [['Nom', 'Entreprise', 'Type', 'Étape', 'Email', 'Téléphone', 'Valeur estimée', 'Probabilité', 'Commercial']],
    body: rows,
    theme: 'striped',
    headStyles: {
      fillColor: [27, 67, 50],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: { fontSize: 7.5, textColor: [30, 30, 30] },
    alternateRowStyles: { fillColor: [248, 247, 244] },
    columnStyles: {
      0: { cellWidth: 35 },
      4: { cellWidth: 40 },
      6: { cellWidth: 28, halign: 'right' },
      7: { cellWidth: 18, halign: 'center' },
    },
    margin: { left: 10, right: 10 },
    didDrawCell: (data) => {
      // Colorier la colonne "Type"
      if (data.section === 'body' && data.column.index === 2) {
        const colors = { PROSPECT: [219,234,254], ACTIF: [209,250,229], INACTIF: [243,244,246] };
        const textColors = { PROSPECT: [30,64,175], ACTIF: [6,95,70], INACTIF: [55,65,81] };
        const type = data.cell.raw;
        if (colors[type]) {
          doc.setFillColor(...colors[type]);
          doc.rect(data.cell.x, data.cell.y, data.cell.width, data.cell.height, 'F');
          doc.setTextColor(...textColors[type]);
          doc.setFontSize(7);
          doc.text(type, data.cell.x + data.cell.width / 2, data.cell.y + data.cell.height / 2 + 0.5, { align: 'center', baseline: 'middle' });
        }
      }
    },
  });

  addPDFFooter(doc);
  doc.save(`clients_woilatech_${new Date().toISOString().slice(0,10)}.pdf`);
}

// ─────────────────────────────────────────────────────────────
// 2. EXPORT PDF — RAPPORT DE PERFORMANCE
// ─────────────────────────────────────────────────────────────
export async function exportReportingPDF(kpis, byState, byCommercial, sources) {
  const JsPDF = await loadJsPDF();
  const doc   = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addPDFHeader(doc, 'Rapport de Performance Commerciale', `Période : ${now()}`);

  // ── KPIs ──
  doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.setTextColor(27, 67, 50);
  doc.text('Indicateurs Clés de Performance', 14, y); y += 6;

  const kpiData = [
    ['Prospects actifs',         kpis.totalProspects ?? '—'],
    ['Nouveaux cette semaine',   kpis.newThisWeek ?? '—'],
    ['Taux de conversion',       `${kpis.conversionRate ?? 0}%`],
    ['CA potentiel pondéré',     formatCFA(kpis.potentialRevenue)],
    ['Tâches aujourd\'hui',      kpis.tasksToday ?? '—'],
  ];

  doc.autoTable({
    startY: y,
    head: [['Indicateur', 'Valeur']],
    body: kpiData,
    theme: 'grid',
    headStyles: { fillColor: [27, 67, 50], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    margin: { left: 14, right: 14 },
    tableWidth: 100,
  });

  y = doc.lastAutoTable.finalY + 12;

  // ── Répartition par étape ──
  doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.setTextColor(27, 67, 50);
  doc.text('Répartition du Pipeline par Étape', 14, y); y += 6;

  if (byState?.length) {
    doc.autoTable({
      startY: y,
      head: [['Étape', 'Prospects', 'Valeur totale estimée']],
      body: byState.map(s => [s.state, s.count, formatCFA(s.total_value)]),
      theme: 'striped',
      headStyles: { fillColor: [45, 106, 79], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      columnStyles: { 1: { halign: 'center' }, 2: { halign: 'right' } },
      margin: { left: 14, right: 14 },
      tableWidth: 120,
    });
    y = doc.lastAutoTable.finalY + 12;
  }

  // ── Performance par commercial ──
  if (byCommercial?.length) {
    doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.setTextColor(27, 67, 50);
    doc.text('Performance par Commercial', 14, y); y += 6;

    doc.autoTable({
      startY: y,
      head: [['Commercial', 'Prospects', 'Gagnés', 'Taux conversion', 'CA généré']],
      body: byCommercial.map(c => [
        c.commercial,
        c.total_prospects,
        c.won,
        `${c.conversion_rate}%`,
        formatCFA(c.revenue_won),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [45, 106, 79], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      columnStyles: {
        1: { halign: 'center' },
        2: { halign: 'center' },
        3: { halign: 'center' },
        4: { halign: 'right' },
      },
      margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 12;
  }

  // ── Sources ──
  if (sources?.length) {
    doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.setTextColor(27, 67, 50);
    doc.text('Sources d\'Acquisition', 14, y); y += 6;

    doc.autoTable({
      startY: y,
      head: [['Source', 'Nombre', 'Part (%)']],
      body: sources.map(s => [s.source, s.count, `${s.percentage}%`]),
      theme: 'striped',
      headStyles: { fillColor: [45, 106, 79], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      columnStyles: { 1: { halign: 'center' }, 2: { halign: 'center' } },
      margin: { left: 14, right: 14 },
      tableWidth: 90,
    });
  }

  addPDFFooter(doc);
  doc.save(`rapport_performance_${new Date().toISOString().slice(0,10)}.pdf`);
}

// ─────────────────────────────────────────────────────────────
// 3. EXPORT PDF — TÂCHES
// ─────────────────────────────────────────────────────────────
export async function exportTasksPDF(tasks) {
  const JsPDF = await loadJsPDF();
  const doc   = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const startY = addPDFHeader(doc, 'Liste des Tâches', `${tasks.length} tâche(s) exportée(s)`);

  const PRIORITY_COLOR = {
    HAUTE:   [254, 226, 226],
    NORMALE: [254, 243, 199],
    BASSE:   [209, 250, 229],
  };

  doc.autoTable({
    startY,
    head: [['Titre', 'Client', 'Priorité', 'Statut', 'Assignée à', 'Échéance', 'Terminée le']],
    body: tasks.map(t => [
      t.title,
      t.client_first ? `${t.client_first} ${t.client_last}` : '—',
      t.priority,
      t.status.replace('_', ' '),
      t.assigned_to_name || '—',
      formatDate(t.due_date),
      formatDate(t.completed_at),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [27, 67, 50], textColor: 255, fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    alternateRowStyles: { fillColor: [248, 247, 244] },
    columnStyles: {
      0: { cellWidth: 65 },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 25, halign: 'center' },
      5: { cellWidth: 22, halign: 'center' },
      6: { cellWidth: 22, halign: 'center' },
    },
    margin: { left: 10, right: 10 },
    willDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 2) {
        const p = data.cell.raw;
        if (PRIORITY_COLOR[p]) {
          doc.setFillColor(...PRIORITY_COLOR[p]);
        }
      }
    },
  });

  addPDFFooter(doc);
  doc.save(`taches_woilatech_${new Date().toISOString().slice(0,10)}.pdf`);
}

// ─────────────────────────────────────────────────────────────
// 4. EXPORT EXCEL — CLIENTS
// ─────────────────────────────────────────────────────────────
export async function exportClientsExcel(clients) {
  const XLSX = await loadXLSX();
  const wb   = XLSX.utils.book_new();

  // Feuille 1 : Clients
  const clientRows = clients.map(c => ({
    'Prénom':              c.first_name,
    'Nom':                 c.last_name,
    'Email':               c.email || '',
    'Téléphone':           c.phone || '',
    'Entreprise':          c.company || '',
    'Secteur':             c.company_sector || '',
    'Taille':              c.company_size || '',
    'Poste':               c.position_title || '',
    'Type':                c.client_type,
    'Étape Kanban':        c.current_state || '',
    'Source':              c.source || '',
    'Valeur estimée (XAF)': c.estimated_value || 0,
    'Probabilité (%)':     c.probability || 0,
    'CA pondéré (XAF)':    Math.round((c.estimated_value || 0) * (c.probability || 0) / 100),
    'Commercial':          c.assigned_to_name || '',
    'Créé le':             formatDate(c.created_at),
    'Modifié le':          formatDate(c.updated_at),
  }));

  const ws1 = XLSX.utils.json_to_sheet(clientRows);

  // Largeurs colonnes
  ws1['!cols'] = [
    {wch:14},{wch:14},{wch:28},{wch:16},{wch:22},{wch:18},{wch:8},
    {wch:20},{wch:12},{wch:16},{wch:18},{wch:18},{wch:14},{wch:16},{wch:20},{wch:12},{wch:12},
  ];

  XLSX.utils.book_append_sheet(wb, ws1, 'Clients & Prospects');

  // Feuille 2 : Résumé par type
  const types = ['PROSPECT','ACTIF','INACTIF'];
  const summaryRows = types.map(t => {
    const subset = clients.filter(c => c.client_type === t);
    return {
      'Type':              t,
      'Nombre':            subset.length,
      'Valeur totale (XAF)': subset.reduce((s, c) => s + (c.estimated_value || 0), 0),
      'CA pondéré (XAF)':  subset.reduce((s, c) => s + Math.round((c.estimated_value || 0) * (c.probability || 0) / 100), 0),
    };
  });

  const ws2 = XLSX.utils.json_to_sheet(summaryRows);
  ws2['!cols'] = [{wch:14},{wch:10},{wch:22},{wch:20}];
  XLSX.utils.book_append_sheet(wb, ws2, 'Résumé par type');

  // Métadonnées
  wb.Props = {
    Title:   'Export Clients — WoilaTech CRM',
    Author:  'WoilaTech SARL',
    CreatedDate: new Date(),
  };

  XLSX.writeFile(wb, `clients_woilatech_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// ─────────────────────────────────────────────────────────────
// 5. EXPORT EXCEL — RAPPORT COMPLET
// ─────────────────────────────────────────────────────────────
export async function exportReportingExcel(kpis, byState, byCommercial, sources, trend) {
  const XLSX = await loadXLSX();
  const wb   = XLSX.utils.book_new();

  // Feuille 1 : KPIs
  const ws1 = XLSX.utils.json_to_sheet([
    { 'Indicateur': 'Prospects actifs',          'Valeur': kpis.totalProspects ?? 0 },
    { 'Indicateur': 'Nouveaux cette semaine',    'Valeur': kpis.newThisWeek ?? 0 },
    { 'Indicateur': 'Taux de conversion (%)',    'Valeur': kpis.conversionRate ?? 0 },
    { 'Indicateur': 'CA potentiel pondéré (XAF)','Valeur': kpis.potentialRevenue ?? 0 },
    { 'Indicateur': "Tâches aujourd'hui",        'Valeur': kpis.tasksToday ?? 0 },
  ]);
  ws1['!cols'] = [{wch:30},{wch:20}];
  XLSX.utils.book_append_sheet(wb, ws1, 'KPIs');

  // Feuille 2 : Pipeline
  if (byState?.length) {
    const ws2 = XLSX.utils.json_to_sheet(byState.map(s => ({
      'Étape':             s.state,
      'Nombre prospects':  s.count,
      'Valeur totale (XAF)': s.total_value || 0,
    })));
    ws2['!cols'] = [{wch:18},{wch:18},{wch:22}];
    XLSX.utils.book_append_sheet(wb, ws2, 'Pipeline');
  }

  // Feuille 3 : Performance commerciaux
  if (byCommercial?.length) {
    const ws3 = XLSX.utils.json_to_sheet(byCommercial.map(c => ({
      'Commercial':          c.commercial,
      'Total prospects':     c.total_prospects,
      'Gagnés':              c.won,
      'Taux conversion (%)': c.conversion_rate,
      'CA généré (XAF)':     c.revenue_won || 0,
    })));
    ws3['!cols'] = [{wch:22},{wch:16},{wch:10},{wch:18},{wch:20}];
    XLSX.utils.book_append_sheet(wb, ws3, 'Commerciaux');
  }

  // Feuille 4 : Sources
  if (sources?.length) {
    const ws4 = XLSX.utils.json_to_sheet(sources.map(s => ({
      'Source':  s.source,
      'Nombre':  s.count,
      'Part (%)': s.percentage,
    })));
    ws4['!cols'] = [{wch:22},{wch:10},{wch:12}];
    XLSX.utils.book_append_sheet(wb, ws4, 'Sources');
  }

  // Feuille 5 : Tendance hebdomadaire
  if (trend?.length) {
    const ws5 = XLSX.utils.json_to_sheet(trend.map(t => ({
      'Semaine':               t.week_label,
      'Nouveaux prospects':    t.prospects_count,
      'Convertis en clients':  t.clients_count,
    })));
    ws5['!cols'] = [{wch:14},{wch:20},{wch:20}];
    XLSX.utils.book_append_sheet(wb, ws5, 'Tendance');
  }

  wb.Props = {
    Title:   'Rapport Performance — WoilaTech CRM',
    Author:  'WoilaTech SARL',
    CreatedDate: new Date(),
  };

  XLSX.writeFile(wb, `rapport_performance_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// ─────────────────────────────────────────────────────────────
// 6. EXPORT EXCEL — TÂCHES
// ─────────────────────────────────────────────────────────────
export async function exportTasksExcel(tasks) {
  const XLSX = await loadXLSX();
  const wb   = XLSX.utils.book_new();

  const ws = XLSX.utils.json_to_sheet(tasks.map(t => ({
    'Titre':        t.title,
    'Description':  t.description || '',
    'Client':       t.client_first ? `${t.client_first} ${t.client_last}` : '',
    'Priorité':     t.priority,
    'Statut':       t.status.replace(/_/g, ' '),
    'Assignée à':   t.assigned_to_name || '',
    'Échéance':     formatDate(t.due_date),
    'Créée le':     formatDate(t.created_at),
    'Terminée le':  formatDate(t.completed_at),
  })));

  ws['!cols'] = [
    {wch:40},{wch:50},{wch:25},{wch:12},
    {wch:14},{wch:20},{wch:14},{wch:14},{wch:14},
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Tâches');
  XLSX.writeFile(wb, `taches_woilatech_${new Date().toISOString().slice(0,10)}.xlsx`);
}
