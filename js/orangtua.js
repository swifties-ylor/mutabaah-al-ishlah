/**
 * ============================================================================
 * FILE 5: js/orangtua.js
 * Modul Halaman & Fitur Khusus Orang Tua / Wali (Read-Only & Terverifikasi)
 * (Ringkasan Anak, Mutaba'ah Harian, Catatan Pembina, Panduan Orang Tua)
 * ============================================================================
 */

async function renderParentDashboard(container, selectedStudentId = null) {
  const data = await callApi('getParentDashboard', { studentId: selectedStudentId });
  const children = data.children || [];

  if (children.length === 0) {
    container.innerHTML = `
      <div class="card">
        <h3 class="font-bold mb-2">Menunggu Verifikasi Admin &amp; Persetujuan Pilot</h3>
        <p class="text-sm text-gray">Akun Anda belum terhubung dengan data putra/putri yang terverifikasi oleh admin sekolah. Silakan hubungi pihak asrama SMA IT Al Ishlah.</p>
      </div>
    `;
    return;
  }

  const active = data.activeChild;
  const stats = data.stats || {};

  container.innerHTML = `
    <div class="card mb-4 flex items-center justify-between" style="flex-wrap:wrap;gap:1rem;">
      <div>
        <span class="badge badge-green mb-1">Akses Pemantauan Orang Tua (Read-Only)</span>
        <h3 class="font-bold text-lg">${escapeHtml(active.studentName)}</h3>
        <p class="text-xs text-gray">Kelas ${escapeHtml(active.classLevel)} • ID: ${escapeHtml(active.studentId)}</p>
      </div>
      ${children.length > 1 ? `
        <div>
          <label class="form-label text-xs">Pilih Putra/Putri:</label>
          <select class="form-control" onchange="renderParentDashboard(document.getElementById('main-content'), this.value)">
            ${children.map(c => `<option value="${c.studentId}" ${c.studentId === active.studentId ? 'selected' : ''}>${escapeHtml(c.studentName)} (${escapeHtml(c.classLevel)})</option>`).join('')}
          </select>
        </div>
      ` : ''}
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Total Poin Anak</span>
          <div class="stat-value">${stats.totalPoints ?? 0}</div>
        </div>
        <div class="stat-icon"><i data-lucide="award"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Capaian Mingguan</span>
          <div class="stat-value">${stats.weeklyPct ?? 0}%</div>
        </div>
        <div class="stat-icon"><i data-lucide="calendar"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Capaian Bulanan</span>
          <div class="stat-value">${stats.monthlyPct ?? 0}%</div>
        </div>
        <div class="stat-icon"><i data-lucide="bar-chart-2"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Peringkat Anak</span>
          <div class="stat-value">#${stats.rank || '-'}</div>
          <span class="text-xs text-gray">Hari aktif: ${stats.filledDays7 ?? 0}/7 hari</span>
        </div>
        <div class="stat-icon"><i data-lucide="trophy"></i></div>
      </div>
    </div>

    <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));">
      <div class="card">
        <h4 class="font-bold mb-3">Tren Poin 7 Hari Terakhir</h4>
        <div style="height:220px;"><canvas id="parent-trend-chart"></canvas></div>
      </div>
      <div class="card">
        <h4 class="font-bold mb-3">Pelanggaran Terverifikasi</h4>
        ${(data.verifiedViolations && data.verifiedViolations.length)
          ? data.verifiedViolations.map(v => `
            <div class="p-3 mb-2" style="background:var(--danger-bg);border-radius:8px;">
              <div class="flex justify-between text-xs font-bold text-danger">
                <span>${escapeHtml(v.violationName)}</span>
                <span>${v.negativePoints} poin</span>
              </div>
              <p class="text-xs text-gray mt-1">${escapeHtml(v.date)} — ${escapeHtml(v.description || '')}</p>
            </div>
          `).join('')
          : '<p class="text-sm text-gray">Alhamdulillah, tidak ada catatan pelanggaran terverifikasi.</p>'
        }
      </div>
    </div>
  `;

  renderLineChart('parent-trend-chart', data.trend7Days?.labels || [], data.trend7Days?.values || [], 'Poin Anak');
}

async function renderParentDailyPage(container) {
  const data = await callApi('getParentDashboard', {});
  const entries = data.dailyEntries || [];
  container.innerHTML = `
    <div class="card">
      <h3 class="font-bold mb-3">Riwayat Mutaba’ah Harian Putra/Putri</h3>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Amalan Ibadah</th>
              <th>Status Pelaksanaan</th>
              <th>Status Verifikasi</th>
            </tr>
          </thead>
          <tbody>
            ${entries.length ? entries.map(e => `
              <tr>
                <td>${escapeHtml(e.date)}</td>
                <td class="font-semibold">${escapeHtml(e.indicatorName)}</td>
                <td><span class="badge ${e.status === 'SUDAH' ? 'badge-green' : (e.status === 'IZIN' ? 'badge-warning' : 'badge-gray')}">${escapeHtml(e.status)}</span></td>
                <td><span class="badge ${e.verificationStatus === 'VERIFIED' ? 'badge-success' : 'badge-warning'}">${escapeHtml(e.verificationStatus)}</span></td>
              </tr>
            `).join('') : '<tr><td colspan="4" class="text-gray">Belum ada riwayat mutaba’ah harian yang tercatat.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function renderParentNotesPage(container) {
  const notes = await callApi('getMentorNotes', {});
  container.innerHTML = `
    <div class="card">
      <h3 class="font-bold mb-3">Catatan Pembinaan Putra/Putri</h3>
      ${notes.length ? notes.map(n => `
        <div class="mb-3 p-3" style="border:1px solid var(--border-color);border-radius:10px;">
          <div class="flex items-center justify-between mb-1">
            <span class="font-semibold text-sm text-green">${escapeHtml(n.staffName)}</span>
            <span class="text-xs text-gray">${escapeHtml(n.noteDate)}</span>
          </div>
          <p class="text-sm">${escapeHtml(n.noteContent)}</p>
        </div>
      `).join('') : '<p class="text-sm text-gray">Belum ada catatan pembinaan untuk orang tua.</p>'}
    </div>
  `;
}

async function renderParentGuidePage(container) {
  const data = await callApi('getParentDashboard', {});
  container.innerHTML = `
    <div class="card">
      <h3 class="font-bold mb-2">Panduan Pemantauan Orang Tua / Wali</h3>
      <p class="text-sm text-gray mb-3">Portal ini disediakan agar orang tua dapat bersinergi bersama pembina asrama dalam memantau perkembangan ibadah harian putra/putrinya.</p>
      <ul class="text-sm mb-3" style="padding-left:1.25rem;line-height:1.8;">
        <li>Poin hanya bertambah setelah laporan harian siswa diverifikasi oleh Musyrif/Musyrifah pembina.</li>
        <li>Status <strong>IZIN</strong> menandakan siswa memiliki udzur syar’i yang diketahui pembina.</li>
        <li>Apabila memerlukan konsultasi lebih lanjut, silakan hubungi kontak resmi asrama di bawah ini.</li>
      </ul>
      <div class="p-3" style="background:var(--light-green);border-radius:8px;">
        <div class="text-xs font-semibold text-green">Kontak Resmi Pembina Asrama:</div>
        <div class="text-sm font-bold">${escapeHtml(data.schoolContact || 'Pembina Asrama SMA IT Al Ishlah')}</div>
      </div>
    </div>
  `;
}
