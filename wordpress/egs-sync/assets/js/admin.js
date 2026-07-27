/* EGS Online Dashboard — chart rendering (Chart.js) */
(function () {
  'use strict';

  if (typeof window.EGS_DASHBOARD === 'undefined' || typeof Chart === 'undefined') {
    return;
  }

  var BRAND = '#3b66f5';
  var BRAND_BG = 'rgba(59,102,245,0.18)';
  var grid = 'rgba(148,163,184,0.18)';

  Chart.defaults.font.family =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif';
  Chart.defaults.color = '#64748b';

  // Attendance trend (line)
  var trendEl = document.getElementById('egs-attendance-chart');
  if (trendEl && window.EGS_DASHBOARD.trend) {
    new Chart(trendEl, {
      type: 'line',
      data: {
        labels: window.EGS_DASHBOARD.trend.map(function (d) { return d.date; }),
        datasets: [{
          label: 'Present %',
          data: window.EGS_DASHBOARD.trend.map(function (d) { return d.rate; }),
          borderColor: BRAND,
          backgroundColor: BRAND_BG,
          borderWidth: 2.5,
          tension: 0.35,
          fill: true,
          pointRadius: 2,
          pointHoverRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, grid: { color: grid }, ticks: { callback: function (v) { return v + '%'; } } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  // Fee collection (doughnut)
  var feeEl = document.getElementById('egs-fee-chart');
  if (feeEl && window.EGS_DASHBOARD.fees) {
    new Chart(feeEl, {
      type: 'doughnut',
      data: {
        labels: ['Paid', 'Pending', 'Overdue'],
        datasets: [{
          data: [
            window.EGS_DASHBOARD.fees.Paid || 0,
            window.EGS_DASHBOARD.fees.Pending || 0,
            window.EGS_DASHBOARD.fees.Overdue || 0
          ],
          backgroundColor: ['#10b981', '#f59e0b', '#f43f5e'],
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 12 } } }
      }
    });
  }

  // Enrollment by class (bar)
  var enrEl = document.getElementById('egs-enrollment-chart');
  if (enrEl && window.EGS_DASHBOARD.enrollment) {
    new Chart(enrEl, {
      type: 'bar',
      data: {
        labels: window.EGS_DASHBOARD.enrollment.map(function (d) { return d.name; }),
        datasets: [{
          label: 'Students',
          data: window.EGS_DASHBOARD.enrollment.map(function (d) { return d.students; }),
          backgroundColor: BRAND,
          borderRadius: 6,
          maxBarThickness: 36
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: grid }, ticks: { precision: 0 } },
          x: { grid: { display: false } }
        }
      }
    });
  }
})();
