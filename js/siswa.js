/**
 * ============================================================================
 * FILE 3: js/siswa.js
 * Modul Halaman & Fitur Khusus Siswa (Dashboard, Mutaba'ah Harian, Riwayat, Profil)
 * ============================================================================
 */

async function renderStudentDashboard(container) {
  const data = await callApi('getStudentDashboard', {});
  const quotes = window.ISLAMIC_QUOTES || [
    {
      text: "Amalan yang paling dicintai oleh Allah Ta’ala adalah amalan yang kontinu (istiqamah) walaupun sedikit.",
      ref: "HR. Bukhari no. 6464 & Muslim no. 783"
    }
  ];
  const quote = quotes[new Date().getDate() % quotes.length];
  const st = data.student || {};
  const stats = data.stats || {};
  const logoSrc = (window.AppConfig && window.AppConfig.GITHUB_LOGO_CANDIDATES)
    ? window.AppConfig.GITHUB_LOGO_CANDIDATES[0]
    : "./logo-al-ishlah.png";

  container.innerHTML = `
    <div class="quote-banner">
      <div class="flex items-center justify-between mb-2">
        <span class="badge" style="background:rgba(255,255,255,0.18);color:#fff;">Motivasi Ibadah Hari Ini</span>
        <span class="text-xs" style="opacity:0.85;">${escapeHtml(data.todayDate)}</span>
      </div>
      <p class="font-semibold mb-1" style="font-size:1rem;">“${escapeHtml(quote.text)}”</p>
      <p class="text-xs" style="opacity:0.85;">— ${escapeHtml(quote.ref)}</p>
    </div>

    <div class="card mb-4 flex items-center justify-between" style="flex-wrap:wrap;gap:1rem;">
      <div class="flex items-center gap-3">
        <img src="${logoSrc}" onerror="this.onerror=null;if(typeof SCHOOL_LOGO_FALLBACK_SVG!=='undefined')this.src=SCHOOL_LOGO_FALLBACK_SVG;" alt="Logo" style="width:48px;height:48px;border-radius:12px;" />
        <div>
          <p class="text-xs text-gray">Assalamu’alaikum,</p>
          <h3 class="font-bold text-lg">${escapeHtml(st.studentName)}</h3>
          <span class="badge badge-green">Kelas ${escapeHtml(st.classLevel)} • ID: ${escapeHtml(st.studentId)}</span>
        </div>
      </div>
      <button type="button" class="btn btn-primary" onclick="navigateTo('fill')">
        <i data-lucide="check-square" style="width:18px;height:18px;"></i>
        <span>ISI MUTABA’AH HARI INI</span>
      </button>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray font-semibold">Total Poin Terverifikasi</span>
          <div class="stat-value">${stats.totalPoints ?? 0}</div>
          <span class="text-xs text-green">+${stats.positivePoints ?? 0} / ${stats.negativePoints ?? 0}</span>
        </div>
        <div class="stat-icon"><i data-lucide="award"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray font-semibold">Capaian Hari Ini</span>
          <div class="stat-value">${stats.todayCompletionPct ?? 0}%</div>
          <span class="text-xs text-gray">${stats.todayCompletedCount ?? 0} dari ${stats.activeIndicatorsCount ?? 0} amalan</span>
        </div>
        <div class="stat-icon"><i data-lucide="target"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray font-semibold">Peringkat Keseluruhan</span>
          <div class="stat-value">#${stats.rank || '-'}</div>
          <span class="text-xs text-gray">Kelas ${escapeHtml(st.classLevel)}: #${stats.classRank || '-'}</span>
        </div>
        <div class="stat-icon"><i data-lucide="trophy"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray font-semibold">Konsistensi 7 Hari</span>
          <div class="stat-value">${stats.consistencyDays ?? 0}/7 Hari</div>
          <span class="text-xs text-gray">Status hari ini: ${escapeHtml(stats.todayStatus || 'Belum Mengisi')}</span>
        </div>
        <div class="stat-icon"><i data-lucide="flame"></i></div>
      </div>
    </div>

    <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));">
      <div class="card">
        <h4 class="font-bold mb-3">Grafik Poin 7 Hari Terakhir</h4>
        <div style="height:220px;"><canvas id="student-trend-chart"></canvas></div>
      </div>
      <div class="card">
        <div class="flex items-center justify-between mb-3">
          <h4 class="font-bold">Catatan Pembina Terbaru</h4>
          <button type="button" class="btn btn-outline btn-sm" onclick="navigateTo('notes')">Semua</button>
        </div>
        ${(data.recentNotes && data.recentNotes.length)
          ? data.recentNotes.map(n => `
            <div class="mb-2 pb-2" style="border-bottom:1px solid var(--border-color);">
              <div class="flex justify-between text-xs text-gray mb-1">
                <span class="font-semibold text-green">${escapeHtml(n.staffName)}</span>
                <span>${escapeHtml(n.noteDate)}</span>
              </div>
              <p class="text-sm">${escapeHtml(n.noteContent)}</p>
            </div>
          `).join('')
          : '<p class="text-sm text-gray">Belum ada catatan pembinaan terbaru.</p>'
        }
      </div>
    </div>
  `;

  renderLineChart('student-trend-chart', data.trend7Days?.labels || [], data.trend7Days?.values || [], 'Poin Harian');
}

async function renderStudentMutabaahForm(container, selectedDate = null) {
  const targetDate = selectedDate || getLocalTodayStr();
  const data = await callApi('getMyMutabaah', { date: targetDate });
  const indicators = data.indicators || [];
  const existingMap = {};
  (data.entries || []).forEach(e => { existingMap[e.indicatorId] = e; });

  const isLocked = data.verificationStatus === 'VERIFIED';

  if (indicators.length === 0) {
    container.innerHTML = `
      <div class="card">
        <h3 class="font-bold mb-2">Belum Ada Indikator Amalan Aktif</h3>
        <p class="text-sm text-gray">Pembina atau Admin belum mempublikasikan daftar indikator amalan yang aktif untuk kelas Anda.</p>
      </div>
    `;
    return;
  }

  const grouped = {};
  window._currentMutabaahState = {};
  indicators.forEach(ind => {
    const cat = ind.category || 'Amalan Umum';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(ind);
    window._currentMutabaahState[ind.indicatorId] = existingMap[ind.indicatorId]?.status || 'BELUM';
  });

  container.innerHTML = `
    <div class="card mb-4">
      <div class="flex items-center justify-between mb-3" style="flex-wrap:wrap;gap:0.75rem;">
        <div>
          <h3 class="font-bold text-lg">Lembar Mutaba’ah Harian</h3>
          <p class="text-xs text-gray">Pilih status pelaksanaan untuk setiap amalan ibadah hari ini.</p>
        </div>
        <div class="flex items-center gap-2">
          <input type="date" id="mutabaah-date-picker" class="form-control" value="${targetDate}" max="${getLocalTodayStr()}" onchange="renderStudentMutabaahForm(document.getElementById('main-content'), this.value)" />
        </div>
      </div>

      <div class="flex items-center justify-between mb-2">
        <span class="text-sm font-semibold">Capaian Terpilih: <span id="live-completed-count">0</span> / ${indicators.length}</span>
        <span class="badge ${isLocked ? 'badge-success' : 'badge-warning'}">${escapeHtml(data.verificationStatus || 'DRAFT')}</span>
      </div>
      <div class="progress-track mb-2"><div id="live-progress-fill" class="progress-fill" style="width:0%;"></div></div>
      ${isLocked ? '<p class="text-xs text-green font-semibold mt-2">Laporan tanggal ini sudah diverifikasi pembina dan dikunci.</p>' : ''}
    </div>

    <div id="mutabaah-categories-wrapper">
      ${Object.keys(grouped).map(cat => `
        <div class="card mb-3">
          <h4 class="font-bold mb-3" style="color:var(--highlight-green);">${escapeHtml(cat)}</h4>
          ${grouped[cat].map(ind => {
            const st = window._currentMutabaahState[ind.indicatorId];
            return `
              <div class="amalan-item ${st === 'SUDAH' ? 'checked' : ''}" id="row-${ind.indicatorId}">
                <div>
                  <div class="font-semibold text-sm">${escapeHtml(ind.indicatorName)} <span class="badge badge-green">+${ind.points} poin</span></div>
                  ${ind.description ? `<p class="text-xs text-gray">${escapeHtml(ind.description)}</p>` : ''}
                </div>
                <div class="status-pills">
                  <button type="button" ${isLocked ? 'disabled' : ''} class="pill-btn ${st === 'SUDAH' ? 'active-done' : ''}" onclick="setAmalanStatus('${ind.indicatorId}', 'SUDAH', ${indicators.length})">Sudah</button>
                  <button type="button" ${isLocked ? 'disabled' : ''} class="pill-btn ${st === 'IZIN' ? 'active-izin' : ''}" onclick="setAmalanStatus('${ind.indicatorId}', 'IZIN', ${indicators.length})">Izin</button>
                  <button type="button" ${isLocked ? 'disabled' : ''} class="pill-btn ${st === 'BELUM' ? 'active-no' : ''}" onclick="setAmalanStatus('${ind.indicatorId}', 'BELUM', ${indicators.length})">Belum</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `).join('')}
    </div>

    <div class="card">
      <div class="form-group">
        <label class="form-label" for="mutabaah-general-note">Catatan Harian Siswa (Opsional)</label>
        <textarea id="mutabaah-general-note" class="form-control" rows="2" ${isLocked ? 'disabled' : ''} placeholder="Catatan singkat pelaksanaan ibadah hari ini...">${escapeHtml(data.generalNote || '')}</textarea>
      </div>
      ${!isLocked ? `
        <div class="flex gap-3" style="flex-wrap:wrap;">
          <button type="button" id="btn-save-draft" class="btn btn-outline" onclick="submitStudentMutabaah('DRAFT', '${targetDate}')">
            <i data-lucide="save" style="width:17px;height:17px;"></i>
            <span>Simpan Draft</span>
          </button>
          <button type="button" id="btn-submit-final" class="btn btn-primary" onclick="submitStudentMutabaah('SUBMITTED', '${targetDate}')">
            <i data-lucide="send" style="width:17px;height:17px;"></i>
            <span>Kirim Laporan</span>
          </button>
        </div>
      ` : ''}
    </div>
  `;

  updateMutabaahProgressUI(indicators.length);
  if (window.lucide) lucide.createIcons();
}

function setAmalanStatus(indicatorId, status, totalCount) {
  window._currentMutabaahState[indicatorId] = status;
  const row = document.getElementById('row-' + indicatorId);
  if (!row) return;
  row.classList.toggle('checked', status === 'SUDAH');
  const btns = row.querySelectorAll('.pill-btn');
  btns[0].className = 'pill-btn ' + (status === 'SUDAH' ? 'active-done' : '');
  btns[1].className = 'pill-btn ' + (status === 'IZIN' ? 'active-izin' : '');
  btns[2].className = 'pill-btn ' + (status === 'BELUM' ? 'active-no' : '');
  updateMutabaahProgressUI(totalCount);
}

function updateMutabaahProgressUI(totalCount) {
  const vals = Object.values(window._currentMutabaahState || {});
  const done = vals.filter(v => v === 'SUDAH' || v === 'IZIN').length;
  const pct = totalCount > 0 ? Math.round((done / totalCount) * 100) : 0;
  const elCount = document.getElementById('live-completed-count');
  const elFill = document.getElementById('live-progress-fill');
  if (elCount) elCount.textContent = done;
  if (elFill) elFill.style.width = pct + '%';
}

async function submitStudentMutabaah(submissionStatus, dateStr) {
  const note = document.getElementById('mutabaah-general-note')?.value.trim() || '';
  const entries = Object.entries(window._currentMutabaahState || {}).map(([indicatorId, status]) => ({
    indicatorId,
    status,
    studentNote: note
  }));

  const payload = { date: dateStr, submissionStatus, items: entries };
  const btnDraft = document.getElementById('btn-save-draft');
  const btnSubmit = document.getElementById('btn-submit-final');
  if (btnDraft) btnDraft.disabled = true;
  if (btnSubmit) btnSubmit.disabled = true;

  try {
    if (!navigator.onLine) {
      enqueueOfflineAction(submissionStatus === 'DRAFT' ? 'saveMutabaah' : 'submitMutabaah', payload);
      showToast('Sinyal terputus. Laporan disimpan di antrean lokal dan akan otomatis terkirim saat online.', 'warning');
      return;
    }
    const actionName = submissionStatus === 'DRAFT' ? 'saveMutabaah' : 'submitMutabaah';
    await callApi(actionName, payload);
    showToast(submissionStatus === 'DRAFT' ? 'Draft mutaba’ah tersimpan.' : 'Laporan mutaba’ah berhasil dikirim untuk verifikasi.', 'success');
    navigateTo('dashboard');
  } catch (err) {
    enqueueOfflineAction(submissionStatus === 'DRAFT' ? 'saveMutabaah' : 'submitMutabaah', payload);
    showToast('Koneksi bermasalah (' + err.message + '). Disimpan ke antrean sinkronisasi lokal.', 'error');
  } finally {
    if (btnDraft) btnDraft.disabled = false;
    if (btnSubmit) btnSubmit.disabled = false;
  }
}

async function renderStudentHistory(container) {
  const data = await callApi('getPointSummary', {});
  const tx = data.transactions || [];
  container.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div><span class="text-xs text-gray">Total Poin Bersih</span><div class="stat-value">${data.totalPoints ?? 0}</div></div>
        <div class="stat-icon"><i data-lucide="award"></i></div>
      </div>
      <div class="stat-card">
        <div><span class="text-xs text-gray">Poin Amalan Terverifikasi</span><div class="stat-value text-green">+${data.positivePoints ?? 0}</div></div>
        <div class="stat-icon"><i data-lucide="plus-circle"></i></div>
      </div>
      <div class="stat-card">
        <div><span class="text-xs text-gray">Poin Pelanggaran Terverifikasi</span><div class="stat-value text-danger">${data.negativePoints ?? 0}</div></div>
        <div class="stat-icon"><i data-lucide="minus-circle"></i></div>
      </div>
    </div>
    <div class="card">
      <h3 class="font-bold mb-3">Riwayat Buku Besar Poin (Point Ledger)</h3>
      <div class="table-responsive">
        <table>
          <thead>
            <tr><th>Tanggal</th><th>Jenis</th><th>Keterangan</th><th>Poin</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${tx.length ? tx.map(t => `
              <tr>
                <td>${escapeHtml(t.transactionDate)}</td>
                <td>${escapeHtml(t.transactionType)}</td>
                <td>${escapeHtml(t.description)}</td>
                <td class="font-bold ${Number(t.points) >= 0 ? 'text-green' : 'text-danger'}">${Number(t.points) >= 0 ? '+' + t.points : t.points}</td>
                <td><span class="badge badge-success">${escapeHtml(t.status)}</span></td>
              </tr>
            `).join('') : '<tr><td colspan="5" class="text-gray">Belum ada transaksi poin terverifikasi.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function renderStudentNotesPage(container) {
  const notes = await callApi('getMentorNotes', {});
  container.innerHTML = `
    <div class="card">
      <h3 class="font-bold mb-3">Catatan Pembinaan dari Musyrif / Musyrifah</h3>
      ${notes.length ? notes.map(n => `
        <div class="mb-3 p-3" style="border:1px solid var(--border-color);border-radius:10px;">
          <div class="flex items-center justify-between mb-1">
            <span class="font-semibold text-sm text-green">${escapeHtml(n.staffName)}</span>
            <span class="text-xs text-gray">${escapeHtml(n.noteDate)}</span>
          </div>
          <p class="text-sm">${escapeHtml(n.noteContent)}</p>
        </div>
      `).join('') : '<p class="text-sm text-gray">Belum ada catatan pembinaan.</p>'}
    </div>
  `;
}

function renderStudentProfilePage(container) {
  const u = window.AppState.user;
  container.innerHTML = `
    <div class="card mb-4">
      <h3 class="font-bold mb-3">Profil Akun Siswa</h3>
      <p class="text-sm mb-1"><strong>Nama:</strong> ${escapeHtml(u.displayName)}</p>
      <p class="text-sm mb-1"><strong>Username:</strong> ${escapeHtml(u.username)}</p>
      <p class="text-sm mb-3"><strong>ID Siswa:</strong> ${escapeHtml(u.referenceId)}</p>
      <button type="button" class="btn btn-outline btn-sm" onclick="showForceChangePasswordModal(false)">Ubah Password</button>
    </div>
  `;
}
