/**
 * ============================================================================
 * FILE 7: js/fitur-umum.js
 * Modul Fitur Umum Lintas Peran
 * (Indikator & Poin, Pelanggaran, Rekap Laporan CSV, Leaderboard, Jadwal Sholat, Ubah Password)
 * ============================================================================
 */

async function renderIndicatorsPage(container) {
  const data = await callApi('manageAmalanIndicator', { subAction: 'LIST' });
  const list = data.indicators || [];

  container.innerHTML = `
    <div class="card mb-4">
      <h3 class="font-bold mb-3">Tambah Indikator Amalan Baru</h3>
      <form onsubmit="submitNewIndicator(event)">
        <div class="stats-grid">
          <div class="form-group">
            <label class="form-label">Nama Amalan</label>
            <input type="text" id="ind-name" class="form-control" required placeholder="Contoh: Sholat Tahajud Berjamaah" />
          </div>
          <div class="form-group">
            <label class="form-label">Kategori</label>
            <select id="ind-cat" class="form-control">
              <option value="Ibadah Wajib">Ibadah Wajib</option>
              <option value="Ibadah Sunnah">Ibadah Sunnah</option>
              <option value="Al-Qur’an">Al-Qur’an</option>
              <option value="Dzikir dan Doa">Dzikir dan Doa</option>
              <option value="Akhlak dan Kedisiplinan">Akhlak dan Kedisiplinan</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Bobot Poin</label>
            <input type="number" id="ind-points" class="form-control" value="5" min="1" max="50" required />
          </div>
          <div class="form-group">
            <label class="form-label">Target Kelas</label>
            <select id="ind-class" class="form-control">
              <option value="ALL">Semua Kelas (X, XI, XII)</option>
              <option value="X">Kelas X</option>
              <option value="XI">Kelas XI</option>
              <option value="XII">Kelas XII</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Keterangan / Kriteria</label>
          <input type="text" id="ind-desc" class="form-control" placeholder="Deskripsi singkat tata cara atau syarat pencapaian..." />
        </div>
        <button type="submit" class="btn btn-primary">Simpan sebagai Draft</button>
      </form>
    </div>

    <div class="card">
      <h4 class="font-bold mb-3">Daftar Indikator &amp; Bobot Poin (${list.length})</h4>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nama Indikator</th>
              <th>Kategori</th>
              <th>Poin</th>
              <th>Kelas</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(i => `
              <tr>
                <td>${escapeHtml(i.indicatorId)}</td>
                <td class="font-semibold">${escapeHtml(i.indicatorName)}</td>
                <td>${escapeHtml(i.category)}</td>
                <td class="font-bold text-green">+${i.points}</td>
                <td>${escapeHtml(i.classLevel)}</td>
                <td><span class="badge ${i.approvalStatus === 'ACTIVE' ? 'badge-success' : 'badge-warning'}">${escapeHtml(i.approvalStatus)}</span></td>
                <td>
                  ${i.approvalStatus !== 'ACTIVE'
                    ? `<button type="button" class="btn btn-primary btn-sm" onclick="toggleIndicatorStatus('${i.indicatorId}', 'ACTIVE')">Aktifkan</button>`
                    : `<button type="button" class="btn btn-outline btn-sm" onclick="toggleIndicatorStatus('${i.indicatorId}', 'INACTIVE')">Nonaktifkan</button>`
                  }
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function submitNewIndicator(e) {
  e.preventDefault();
  try {
    await callApi('manageAmalanIndicator', {
      subAction: 'CREATE',
      indicatorName: document.getElementById('ind-name').value.trim(),
      category: document.getElementById('ind-cat').value,
      points: Number(document.getElementById('ind-points').value),
      classLevel: document.getElementById('ind-class').value,
      description: document.getElementById('ind-desc').value.trim()
    });
    showToast('Indikator amalan baru ditambahkan (DRAFT).', 'success');
    navigateTo('indicators');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function toggleIndicatorStatus(indicatorId, status) {
  try {
    await callApi('publishAmalanIndicator', { indicatorId, status });
    showToast('Status indikator diperbarui menjadi ' + status + '.', 'success');
    navigateTo('indicators');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function renderViolationsPage(container) {
  const [vData, students] = await Promise.all([
    callApi('manageViolationType', { subAction: 'LIST_ALL' }),
    callApi('getMentorStudents', {})
  ]);
  const types = vData.types || [];
  const records = vData.records || [];
  const activeTypes = types.filter(t => t.approvalStatus === 'ACTIVE');

  container.innerHTML = `
    <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));">
      <div class="card">
        <h4 class="font-bold mb-3">Catat Pelanggaran Siswa</h4>
        <form onsubmit="submitViolationRecord(event)">
          <div class="form-group">
            <label class="form-label">Siswa</label>
            <select id="vr-student" class="form-control" required>
              ${students.map(s => `<option value="${s.studentId}">${escapeHtml(s.studentName)} (${escapeHtml(s.classLevel)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Jenis Pelanggaran (Aktif)</label>
            <select id="vr-type" class="form-control" required>
              ${activeTypes.length
                ? activeTypes.map(t => `<option value="${t.violationId}">${escapeHtml(t.violationName)} (${t.negativePoints} poin)</option>`).join('')
                : '<option value="">Belum ada jenis pelanggaran aktif</option>'
              }
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Keterangan Kejadian</label>
            <input type="text" id="vr-desc" class="form-control" placeholder="Kronologi atau catatan singkat..." />
          </div>
          <button type="submit" class="btn btn-primary" ${activeTypes.length ? '' : 'disabled'}>Catat Pelanggaran</button>
        </form>
      </div>

      <div class="card">
        <h4 class="font-bold mb-3">Jenis Pelanggaran &amp; Pengurangan Poin</h4>
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Pelanggaran</th>
                <th>Poin</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${types.map(t => `
                <tr>
                  <td class="font-semibold">${escapeHtml(t.violationName)}</td>
                  <td class="text-danger font-bold">${t.negativePoints}</td>
                  <td><span class="badge ${t.approvalStatus === 'ACTIVE' ? 'badge-success' : 'badge-warning'}">${escapeHtml(t.approvalStatus)}</span></td>
                  <td>
                    ${t.approvalStatus !== 'ACTIVE'
                      ? `<button type="button" class="btn btn-primary btn-sm" onclick="toggleViolationTypeStatus('${t.violationId}', 'ACTIVE')">Aktifkan</button>`
                      : `<button type="button" class="btn btn-outline btn-sm" onclick="toggleViolationTypeStatus('${t.violationId}', 'INACTIVE')">Nonaktifkan</button>`
                    }
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <h4 class="font-bold mb-3">Riwayat Pencatatan Pelanggaran</h4>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Siswa</th>
              <th>Pelanggaran</th>
              <th>Poin</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${records.length ? records.map(r => `
              <tr>
                <td>${escapeHtml(r.date)}</td>
                <td class="font-semibold">${escapeHtml(r.studentName)}</td>
                <td>${escapeHtml(r.violationName)}</td>
                <td class="text-danger font-bold">${r.negativePoints}</td>
                <td><span class="badge ${r.verificationStatus === 'VERIFIED' ? 'badge-success' : 'badge-warning'}">${escapeHtml(r.verificationStatus)}</span></td>
                <td>
                  ${r.verificationStatus !== 'VERIFIED'
                    ? `<button type="button" class="btn btn-primary btn-sm" onclick="verifyStudentViolation('${r.recordId}')">Verifikasi &amp; Potong Poin</button>`
                    : '<span class="text-xs text-green font-semibold">Terverifikasi</span>'
                  }
                </td>
              </tr>
            `).join('') : '<tr><td colspan="6" class="text-gray">Belum ada catatan pelanggaran.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function toggleViolationTypeStatus(violationId, status) {
  try {
    await callApi('manageViolationType', { subAction: 'SET_STATUS', violationId, status });
    showToast('Status jenis pelanggaran diperbarui.', 'success');
    navigateTo('violations');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function submitViolationRecord(e) {
  e.preventDefault();
  try {
    await callApi('recordViolation', {
      studentId: document.getElementById('vr-student').value,
      violationId: document.getElementById('vr-type').value,
      description: document.getElementById('vr-desc').value.trim()
    });
    showToast('Catatan pelanggaran berhasil disimpan (menunggu verifikasi).', 'success');
    navigateTo('violations');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function verifyStudentViolation(recordId) {
  try {
    await callApi('verifyViolation', { recordId });
    showToast('Pelanggaran diverifikasi dan poin siswa telah disesuaikan.', 'success');
    navigateTo('violations');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function renderReportsPage(container, period = 'DAILY', classFilter = 'ALL') {
  const actionMap = { DAILY: 'getDailyReport', WEEKLY: 'getWeeklyReport', MONTHLY: 'getMonthlyReport' };
  const data = await callApi(actionMap[period] || 'getDailyReport', { classFilter });
  const rows = data.rows || [];
  window._lastReportRows = rows;

  container.innerHTML = `
    <div class="card mb-4 flex items-center justify-between" style="flex-wrap:wrap;gap:0.75rem;">
      <div class="flex gap-2" style="flex-wrap:wrap;">
        <select id="rep-period" class="form-control" style="max-width:160px;" onchange="renderReportsPage(document.getElementById('main-content'), this.value, document.getElementById('rep-class').value)">
          <option value="DAILY" ${period === 'DAILY' ? 'selected' : ''}>Rekap Harian</option>
          <option value="WEEKLY" ${period === 'WEEKLY' ? 'selected' : ''}>Rekap 7 Hari</option>
          <option value="MONTHLY" ${period === 'MONTHLY' ? 'selected' : ''}>Rekap 30 Hari</option>
        </select>
        <select id="rep-class" class="form-control" style="max-width:150px;" onchange="renderReportsPage(document.getElementById('main-content'), document.getElementById('rep-period').value, this.value)">
          <option value="ALL" ${classFilter === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
          <option value="X" ${classFilter === 'X' ? 'selected' : ''}>Kelas X</option>
          <option value="XI" ${classFilter === 'XI' ? 'selected' : ''}>Kelas XI</option>
          <option value="XII" ${classFilter === 'XII' ? 'selected' : ''}>Kelas XII</option>
        </select>
      </div>
      <button type="button" class="btn btn-primary btn-sm" onclick="exportReportCSV()">
        <i data-lucide="download" style="width:15px;height:15px;"></i>
        <span>Export CSV</span>
      </button>
    </div>

    <div class="card">
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nama Siswa</th>
              <th>Kelas</th>
              <th>Amalan Selesai</th>
              <th>Poin +</th>
              <th>Poin -</th>
              <th>Total Poin</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td>${escapeHtml(r.studentId)}</td>
                <td class="font-semibold">${escapeHtml(r.studentName)}</td>
                <td>${escapeHtml(r.classLevel)}</td>
                <td>${r.amalanCount}</td>
                <td class="text-green">+${r.positivePoints}</td>
                <td class="text-danger">${r.negativePoints}</td>
                <td class="font-bold">${r.totalPoints}</td>
                <td><span class="badge ${r.statusSummary === 'VERIFIED' ? 'badge-success' : 'badge-gray'}">${escapeHtml(r.statusSummary)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  if (window.lucide) lucide.createIcons();
}

function exportReportCSV() {
  const rows = window._lastReportRows || [];
  if (!rows.length) return;
  const headers = ['ID Siswa', 'Nama Siswa', 'Kelas', 'Amalan Selesai', 'Poin Positif', 'Poin Negatif', 'Total Poin', 'Status'];
  const lines = [headers.join(',')].concat(rows.map(r =>
    [r.studentId, `"${r.studentName}"`, r.classLevel, r.amalanCount, r.positivePoints, r.negativePoints, r.totalPoints, r.statusSummary].join(',')
  ));
  downloadBlob(lines.join('\n'), 'Rekap_Mutabaah_SMA_IT_Al_Ishlah.csv', 'text/csv;charset=utf-8;');
}

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function renderLeaderboardPage(container, classFilter = 'ALL', period = 'ALL') {
  const data = await callApi('getLeaderboard', { classFilter, period });
  if (data.disabled) {
    container.innerHTML = `<div class="card"><h3 class="font-bold mb-1">Papan Peringkat Dinonaktifkan Sementara</h3><p class="text-sm text-gray">Admin sekolah sedang menonaktifkan tampilan peringkat internal.</p></div>`;
    return;
  }

  const list = data.rankings || [];
  const top3 = list.slice(0, 3);

  container.innerHTML = `
    <div class="card mb-4 flex items-center justify-between" style="flex-wrap:wrap;gap:0.75rem;">
      <div>
        <h3 class="font-bold text-lg">Peringkat Fastabiqul Khairat</h3>
        <p class="text-xs text-gray">Berdasarkan akumulasi poin mutaba’ah yang telah diverifikasi.</p>
      </div>
      <div class="flex gap-2">
        <select id="lb-class" class="form-control" onchange="renderLeaderboardPage(document.getElementById('main-content'), this.value, document.getElementById('lb-period').value)">
          <option value="ALL" ${classFilter === 'ALL' ? 'selected' : ''}>Semua Kelas</option>
          <option value="X" ${classFilter === 'X' ? 'selected' : ''}>Kelas X</option>
          <option value="XI" ${classFilter === 'XI' ? 'selected' : ''}>Kelas XI</option>
          <option value="XII" ${classFilter === 'XII' ? 'selected' : ''}>Kelas XII</option>
        </select>
        <select id="lb-period" class="form-control" onchange="renderLeaderboardPage(document.getElementById('main-content'), document.getElementById('lb-class').value, this.value)">
          <option value="ALL" ${period === 'ALL' ? 'selected' : ''}>Semua Waktu</option>
          <option value="WEEKLY" ${period === 'WEEKLY' ? 'selected' : ''}>7 Hari Terakhir</option>
          <option value="MONTHLY" ${period === 'MONTHLY' ? 'selected' : ''}>30 Hari Terakhir</option>
        </select>
      </div>
    </div>

    ${top3.length === 3 ? `
      <div class="podium-grid">
        <div class="podium-card podium-2">
          <div class="text-xs font-bold text-gray">PERINGKAT #2</div>
          <div class="font-bold text-sm mt-1">${escapeHtml(top3[1].studentName)}</div>
          <div class="text-xs text-gray">Kelas ${escapeHtml(top3[1].classLevel)}</div>
          <div class="font-bold text-lg text-green mt-1">${top3[1].totalPoints} Poin</div>
        </div>
        <div class="podium-card podium-1">
          <div class="text-xs font-bold" style="color:#D97706;">PERINGKAT #1</div>
          <div class="font-bold mt-1">${escapeHtml(top3[0].studentName)}</div>
          <div class="text-xs text-gray">Kelas ${escapeHtml(top3[0].classLevel)}</div>
          <div class="font-bold text-xl text-green mt-1">${top3[0].totalPoints} Poin</div>
        </div>
        <div class="podium-card podium-3">
          <div class="text-xs font-bold" style="color:#B45309;">PERINGKAT #3</div>
          <div class="font-bold text-sm mt-1">${escapeHtml(top3[2].studentName)}</div>
          <div class="text-xs text-gray">Kelas ${escapeHtml(top3[2].classLevel)}</div>
          <div class="font-bold text-lg text-green mt-1">${top3[2].totalPoints} Poin</div>
        </div>
      </div>
    ` : ''}

    <div class="card">
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Peringkat</th>
              <th>Nama Siswa</th>
              <th>Kelas</th>
              <th>Poin +</th>
              <th>Poin -</th>
              <th>Total Poin</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(r => `
              <tr>
                <td class="font-bold">#${r.rank}</td>
                <td class="font-semibold">${escapeHtml(r.studentName)}</td>
                <td>${escapeHtml(r.classLevel)}</td>
                <td class="text-green">+${r.positivePoints}</td>
                <td class="text-danger">${r.negativePoints}</td>
                <td class="font-bold text-green">${r.totalPoints}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function renderPrayerPage(container) {
  const data = await callApi('getPrayerTimes', {});
  const s = data.settings || {};
  const times = data.times;
  const isAdmin = window.AppState && window.AppState.user && window.AppState.user.role === 'ADMIN';

  container.innerHTML = `
    <div class="card mb-4">
      <div class="flex items-center justify-between mb-3" style="flex-wrap:wrap;gap:0.5rem;">
        <div>
          <h3 class="font-bold text-lg">Jadwal Sholat Harian</h3>
          <p class="text-xs text-gray">Lokasi: ${escapeHtml(s.location || 'Belum diatur')} • Sumber: ${escapeHtml(data.source || '-')}</p>
        </div>
        ${data.nextPrayer ? `<span class="badge badge-green">Berikutnya: ${escapeHtml(data.nextPrayer)}</span>` : ''}
      </div>

      ${times ? `
        <div class="stats-grid">
          ${Object.entries(times).map(([name, t]) => `
            <div class="stat-card">
              <div><span class="text-xs text-gray font-semibold">${escapeHtml(name)}</span><div class="stat-value">${escapeHtml(t)}</div></div>
              <div class="stat-icon"><i data-lucide="clock"></i></div>
            </div>
          `).join('')}
        </div>
      ` : '<p class="text-sm text-gray">Koordinat lokasi sekolah belum diatur oleh Admin.</p>'}
    </div>

    ${isAdmin ? `
      <div class="card">
        <h4 class="font-bold mb-3">Pengaturan Koordinat Jadwal Sholat (Admin)</h4>
        <form onsubmit="submitPrayerSettings(event)">
          <div class="form-group">
            <label class="form-label">Nama Lokasi / Kota</label>
            <input type="text" id="pry-loc" class="form-control" value="${escapeHtml(s.location || '')}" required placeholder="Contoh: Luwuk, Sulawesi Tengah" />
          </div>
          <div class="stats-grid">
            <div class="form-group">
              <label class="form-label">Latitude</label>
              <input type="text" id="pry-lat" class="form-control" value="${escapeHtml(s.latitude || '')}" required placeholder="Contoh: -0.9516" />
            </div>
            <div class="form-group">
              <label class="form-label">Longitude</label>
              <input type="text" id="pry-lng" class="form-control" value="${escapeHtml(s.longitude || '')}" required placeholder="Contoh: 122.7875" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary">Simpan &amp; Muat Ulang Jadwal</button>
        </form>
      </div>
    ` : ''}
  `;
  if (window.lucide) lucide.createIcons();
}

async function submitPrayerSettings(e) {
  e.preventDefault();
  try {
    await callApi('refreshPrayerTimes', {
      location: document.getElementById('pry-loc').value.trim(),
      latitude: document.getElementById('pry-lat').value.trim(),
      longitude: document.getElementById('pry-lng').value.trim()
    });
    showToast('Koordinat jadwal sholat berhasil diperbarui.', 'success');
    navigateTo('prayer');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function showForceChangePasswordModal(mandatory = true) {
  openModal(mandatory ? 'Wajib Ganti Password Sementara' : 'Ubah Password Akun', `
    <p class="text-xs text-gray mb-3">Demi keamanan akun Anda, gunakan password baru minimal 8 karakter yang sulit ditebak.</p>
    <form onsubmit="submitChangePassword(event, ${mandatory})">
      <div class="form-group">
        <label class="form-label">Password Saat Ini</label>
        <input type="password" id="cp-old" class="form-control" required />
      </div>
      <div class="form-group">
        <label class="form-label">Password Baru (Minimal 8 Karakter)</label>
        <input type="password" id="cp-new" class="form-control" minlength="8" required />
      </div>
      <button type="submit" class="btn btn-primary w-full">Simpan Password Baru</button>
    </form>
  `);
}

async function submitChangePassword(e, mandatory) {
  e.preventDefault();
  try {
    await callApi('changeOwnPassword', {
      oldPassword: document.getElementById('cp-old').value,
      newPassword: document.getElementById('cp-new').value
    });
    if (window.AppState && window.AppState.user) {
      window.AppState.user.mustChangePassword = false;
      sessionStorage.setItem('alishlah_session_user', JSON.stringify(window.AppState.user));
    }
    closeModal();
    showToast('Password berhasil diperbarui.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
