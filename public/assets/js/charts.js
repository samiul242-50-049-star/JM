/* ============================================================================
 * File: public/assets/js/charts.js
 * Purpose: Chart.js analytics renderers fed by PostgreSQL reporting views
 *          (mv_district_stats, v_case_overview, mv_monthly_trends via jh_report).
 * Author: [Your Name / DIU ID]
 * ============================================================================ */

const chartRegistry = {};

function destroyChart(key) {
  if (chartRegistry[key]) {
    chartRegistry[key].destroy();
    delete chartRegistry[key];
  }
}

export function destroyAllCharts() {
  Object.keys(chartRegistry).forEach(destroyChart);
}

export function renderAdminCharts(adminData) {
  const ChartLib = window.Chart;
  if (!ChartLib || !adminData) return;

  const districtCanvas = document.getElementById('jhDistrictChart');
  const statusCanvas = document.getElementById('jhStatusChart');
  const monthlyCanvas = document.getElementById('jhMonthlyChart');

  const districtStats = adminData.districtStats || [];
  const summary = adminData.summary || {};
  const monthlyTrends = adminData.monthlyTrends || [];

  if (districtCanvas) {
    destroyChart('district');
    chartRegistry.district = new ChartLib(districtCanvas, {
      type: 'bar',
      data: {
        labels: districtStats.map((d) => d.district_name),
        datasets: [
          {
            label: 'Total Cases',
            data: districtStats.map((d) => Number(d.total_cases)),
            backgroundColor: '#0d7680',
            borderRadius: 6,
            maxBarThickness: 38
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0, color: '#475467' }, grid: { color: '#edf0f4' } },
          x: { ticks: { color: '#334155' }, grid: { display: false } }
        }
      }
    });
  }

  if (statusCanvas) {
    destroyChart('status');
    const counts = [
      Number(summary.filed_cases || 0),
      Number(summary.assigned_cases || 0),
      Number(summary.in_progress_cases || 0),
      Number(summary.only_solved_cases || 0),
      Number(summary.closed_cases || 0)
    ];

    chartRegistry.status = new ChartLib(statusCanvas, {
      type: 'doughnut',
      data: {
        labels: ['Filed', 'Assigned', 'In Progress', 'Solved', 'Closed'],
        datasets: [
          {
            data: counts,
            backgroundColor: ['#64748b', '#0d7680', '#d97706', '#16a34a', '#0f1e36'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 14, color: '#334155' } }
        }
      }
    });
  }

  if (monthlyCanvas) {
    destroyChart('monthly');
    chartRegistry.monthly = new ChartLib(monthlyCanvas, {
      type: 'line',
      data: {
        labels: monthlyTrends.map((m) => m.month_label),
        datasets: [
          {
            label: 'Cases Filed',
            data: monthlyTrends.map((m) => Number(m.total_filed)),
            borderColor: '#0f1e36',
            backgroundColor: 'rgba(15, 30, 54, 0.1)',
            fill: true,
            tension: 0.25,
            pointRadius: 4
          },
          {
            label: 'Solved / Closed',
            data: monthlyTrends.map((m) => Number(m.resolved_count)),
            borderColor: '#0d7680',
            backgroundColor: 'rgba(13, 118, 128, 0.12)',
            fill: true,
            tension: 0.25,
            pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 14, color: '#334155' } }
        },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0, color: '#475467' }, grid: { color: '#edf0f4' } },
          x: { ticks: { color: '#334155' }, grid: { display: false } }
        }
      }
    });
  }
}
