/**
 * ============================================================================
 * FILE 2: js/tampilan.js
 * Komponen UI, Modal, Toast, Grafik Chart.js, Offline Queue & Pengingat Sholat
 * ============================================================================
 */

// Membuka jendela modal
function openModal(title, htmlContent) {
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const modalEl = document.getElementById('global-modal');
  if (!titleEl || !bodyEl || !modalEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = htmlContent;
  modalEl.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

// Menutup jendela modal
function closeModal() {
  const modalEl = document.getElementById('global-modal');
  if (modalEl) modalEl.classList.add('hidden');
}

// Menampilkan notifikasi toast di pojok kanan atas
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const el = document.createElement('div');
  el.className = 'toast ' + (type === 'success' ? 'success' : (type === 'error' ? 'error' : ''));
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 4200);
}

// Menggambar grafik tren poin harian menggunakan Chart.js
function renderLineChart(canvasId, labels, values, labelName) {
  const ctx = document.getElementById(canvasId);
  if (!ctx || typeof Chart === 'undefined') return;

  const state = window.AppState || { charts: {} };
  if (state.charts && state.charts[canvasId]) {
    state.charts[canvasId].destroy();
  }

  state.charts[canvasId] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: labelName,
        data: values,
        borderColor: '#344B35',
        backgroundColor: 'rgba(52, 75, 53, 0.12)',
        borderWidth: 2.5,
        tension: 0.35,
        fill: true,
        pointRadius: 4,
        pointBackgroundColor: '#344B35'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: '#E5E7EB' } },
        x: { grid: { display: false } }
      }
    }
  });
}

// Manajemen Antrean Offline (Sementara jika sinyal terputus)
function getOfflineQueue() {
  try {
    return JSON.parse(localStorage.getItem('alishlah_offline_queue') || '[]');
  } catch (e) {
    return [];
  }
}

function enqueueOfflineAction(action, payload) {
  const q = getOfflineQueue();
  q.push({ id: Date.now(), action, payload });
  localStorage.setItem('alishlah_offline_queue', JSON.stringify(q));
  updateOfflineQueueUI();
}

function updateOfflineQueueUI() {
  const q = getOfflineQueue();
  const badge = document.getElementById('offline-queue-badge');
  const btn = document.getElementById('btn-sync-queue');
  if (!badge || !btn) return;

  if (q.length > 0) {
    badge.textContent = q.length + ' Antrean';
    badge.classList.remove('hidden');
    btn.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
    btn.classList.add('hidden');
  }
}

async function syncOfflineQueue() {
  const state = window.AppState || {};
  if (!navigator.onLine || !state.token) return;
  const q = getOfflineQueue();
  if (!q.length) return;

  const remaining = [];
  for (const item of q) {
    try {
      await callApi(item.action, item.payload);
    } catch (e) {
      remaining.push(item);
    }
  }
  localStorage.setItem('alishlah_offline_queue', JSON.stringify(remaining));
  updateOfflineQueueUI();
  if (remaining.length < q.length) {
    showToast('Antrean mutaba’ah lokal berhasil disinkronkan ke server.', 'success');
  }
}

function updateConnectionStatus() {
  const badge = document.getElementById('connection-badge');
  if (!badge) return;
  if (navigator.onLine) {
    badge.textContent = 'Online';
    badge.className = 'badge badge-success';
  } else {
    badge.textContent = 'Offline';
    badge.className = 'badge badge-danger';
  }
}

// Pengingat Waktu Sholat di Browser
function requestBrowserNotificationPermission() {
  if (!('Notification' in window)) {
    showToast('Browser Anda tidak mendukung notifikasi pengingat.', 'error');
    return;
  }
  Notification.requestPermission().then(perm => {
    if (perm === 'granted') {
      showToast('Notifikasi pengingat sholat & mutaba’ah diaktifkan.', 'success');
    } else {
      showToast('Izin notifikasi tidak diberikan oleh browser.', 'error');
    }
  });
}

function startPrayerReminderLoop() {
  const state = window.AppState || {};
  if (state.reminderTimer) clearInterval(state.reminderTimer);

  state.reminderTimer = setInterval(async () => {
    if (!state.token || !navigator.onLine) return;
    try {
      const res = await callApi('getPrayerTimes', {});
      if (!res || !res.times) return;
      const now = new Date();
      const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      Object.entries(res.times).forEach(([name, timeStr]) => {
        if (timeStr === hhmm && Notification.permission === 'granted') {
          new Notification('Waktu Sholat ' + name + ' — SMA IT Al Ishlah', {
            body: 'Telah masuk waktu sholat ' + name + ' (' + timeStr + '). Jangan lupa isi mutaba’ah harian Anda.'
          });
        }
      });
    } catch (e) {
      // Abaikan error polling latar belakang
    }
  }, 60000);
}

// Helper Tanggal Lokal & Sanitasi HTML (Anti-XSS)
function getLocalTodayStr() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
