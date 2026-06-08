// src/pages/Dashboard.js

import React from 'react';

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

import { useFetch } from '../hooks/useFetch';

import { reportingAPI } from '../api';

import {
  Card,
  PageLoader,
  Spinner
} from '../components/ui';

import './Dashboard.css';

function KpiCard({
  label,
  value,
  sub,
  color = 'var(--primary)'
}) {

  return (
    <div className="kpi-card">

      <div className="kpi-label">
        {label}
      </div>

      <div
        className="kpi-value"
        style={{ color }}
      >
        {value ?? <Spinner />}
      </div>

      {sub && (
        <div className="kpi-sub">
          {sub}
        </div>
      )}

    </div>
  );
}

const COLORS = [
  '#6366F1',
  '#F59E0B',
  '#3B82F6',
  '#10B981',
  '#EF4444'
];

export default function Dashboard() {

  const kpis = useFetch(() =>
    reportingAPI.getDashboard()
  );

  const byState = useFetch(() =>
    reportingAPI.getByState()
  );

  const trend = useFetch(() =>
    reportingAPI.getWeeklyTrend()
  );

  const sources = useFetch(() =>
    reportingAPI.getSources()
  );

  if (kpis.loading) {
    return <PageLoader />;
  }

  const k = kpis.data || {};

  return (

    <div className="animate-fade">

      {/* HEADER */}
      <div className="page-header">

        <div>
          <h1 className="page-title">
            Tableau de bord
          </h1>

          <p className="page-subtitle">
            Vue globale de l'activité commerciale
          </p>
        </div>

        <span
          style={{
            fontSize: '.8rem',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)'
          }}
        >
          {new Date().toLocaleDateString(
            'fr-FR',
            {
              weekday: 'long',
              day: 'numeric',
              month: 'long'
            }
          )}
        </span>

      </div>

      <div className="page-body">

        {/* KPIs */}
        <div className="kpi-grid">

          <KpiCard
            label="Prospects actifs"
            value={k.totalProspects}
            sub={`+${k.newThisWeek ?? 0} cette semaine`}
          />

          <KpiCard
            label="Taux de conversion"
            value={
              k.conversionRate !== undefined
                ? `${k.conversionRate}%`
                : undefined
            }
            color="var(--success)"
            sub="Ce mois-ci"
          />

          <KpiCard
            label="CA potentiel"
            value={
              k.potentialRevenue !== undefined
                ? new Intl.NumberFormat(
                    'fr-FR',
                    {
                      style: 'currency',
                      currency: 'XAF',
                      maximumFractionDigits: 0
                    }
                  ).format(k.potentialRevenue)
                : undefined
            }
            color="var(--accent)"
            sub="Pondéré par probabilité"
          />

          <KpiCard
            label="Tâches aujourd'hui"
            value={k.tasksToday}
            color={
              k.tasksToday > 5
                ? 'var(--warning)'
                : 'var(--text-primary)'
            }
            sub="À traiter"
          />

        </div>

        {/* CHARTS */}
        <div className="charts-grid">

          {/* TREND */}
          <Card
            title="Nouveaux prospects — 12 semaines"
            className="chart-card"
          >

            {trend.loading ? (

              <div className="chart-loading">
                <Spinner />
              </div>

            ) : (

              <ResponsiveContainer
                width="100%"
                height={220}
              >

                <LineChart
                  data={trend.data || []}
                  margin={{
                    top: 4,
                    right: 4,
                    left: -20,
                    bottom: 0
                  }}
                >

                  <XAxis
                    dataKey="week_label"
                    tick={{
                      fontSize: 11,
                      fill: 'var(--text-muted)'
                    }}
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    tick={{
                      fontSize: 11,
                      fill: 'var(--text-muted)'
                    }}
                    tickLine={false}
                    axisLine={false}
                  />

                  <Tooltip />

                  <Line
                    type="monotone"
                    dataKey="prospects_count"
                    stroke="var(--accent)"
                    strokeWidth={2}
                  />

                  <Line
                    type="monotone"
                    dataKey="clients_count"
                    stroke="var(--primary)"
                    strokeWidth={2}
                  />

                </LineChart>

              </ResponsiveContainer>

            )}

          </Card>

          {/* BAR */}
          <Card
            title="Répartition par étape Kanban"
            className="chart-card"
          >

            {byState.loading ? (

              <div className="chart-loading">
                <Spinner />
              </div>

            ) : (

              <ResponsiveContainer
                width="100%"
                height={220}
              >

                <BarChart
                  data={byState.data || []}
                >

                  <XAxis dataKey="state" />

                  <YAxis />

                  <Tooltip />

                  <Bar
                    dataKey="count"
                    radius={[4,4,0,0]}
                  >

                    {(byState.data || []).map(
                      (entry, i) => (

                        <Cell
                          key={i}
                          fill={
                            entry.color ||
                            COLORS[i % COLORS.length]
                          }
                        />

                      )
                    )}

                  </Bar>

                </BarChart>

              </ResponsiveContainer>

            )}

          </Card>

          {/* PIE */}
          <Card
            title="Sources des prospects"
            className="chart-card"
          >

            {sources.loading ? (

              <div className="chart-loading">
                <Spinner />
              </div>

            ) : (

              <ResponsiveContainer
                width="100%"
                height={220}
              >

                <PieChart>

                  <Pie
                    data={sources.data || []}
                    dataKey="count"
                    nameKey="source"
                    innerRadius={50}
                    outerRadius={80}
                  >

                    {(sources.data || []).map(
                      (_, i) => (

                        <Cell
                          key={i}
                          fill={
                            COLORS[i % COLORS.length]
                          }
                        />

                      )
                    )}

                  </Pie>

                  <Tooltip />

                </PieChart>

              </ResponsiveContainer>

            )}

          </Card>

        </div>

      </div>

    </div>
  );
}