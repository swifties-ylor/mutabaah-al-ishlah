/**
 * ============================================================================
 * FILE 4: js/pembina.js
 * Modul Halaman & Fitur Khusus Musyrif dan Musyrifah
 * (Dashboard Pembina, Verifikasi Mutaba'ah, Daftar Binaan, Catatan Pembinaan)
 * ============================================================================
 */

async function renderMentorDashboard(container) {
  const data = await callApi('getMentorDashboard', {});
  const stats = data.stats || {};
  const mentees = data.students || [];

  container.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Total Siswa Binaan</span>
          <div class="stat-value">${stats.totalStudents ?? 0}</div>
        </div>
        <div class="stat-icon"><i data-lucide="users"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Sudah Mengisi Hari Ini</span>
          <div class="stat-value text-green">${stats.submittedToday ?? 0}</div>
          <span class="text-xs text-gray">Capaian: ${stats.avgCompletion ?? 0}%</span>
        </div>
        <div class="stat-icon"><i data-lucide="check-circle"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Menunggu Verifikasi</span>
          <div class="stat-value" style="color:var(--warning-amber);">${stats.pendingVerification ?? 0}</div>
        </div>
        <div class="stat-icon"><i data-lucide="clock"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Belum Mengisi Hari Ini</span>
          <div class="stat-value text-danger">${stats.notSubmittedToday ?? 0}</div>
        </div>
        <div class="stat-icon"><i data-lucide="alert-circle"></i></div>
      </div>
    </div>

    <div class="card">
      <div class="flex items-center justify-between mb-3" style="flex-wrap:wrap;gap:0.5rem;">
        <h4 class="font-bold">Daftar Siswa Binaan (${mentees.length})</h4>
        <button type="button" class="btn btn-primary btn-sm" onclick="navigateTo('verification')">Verifikasi Mutaba’ah</button>
      </div>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nama Siswa</th>
              <th>Kelas</th>
              <th>Total Poin</th>
              <th>Status Hari Ini</th>
            </tr>
          </thead>
          <tbody>
            ${mentees.length ? mentees.map(m => `
              <tr>
                <td>${escapeHtml(m.studentId)}</td>
                <td class="font-semibold">${escapeHtml(m.studentName)}</td>
                <td>${escapeHtml(m.classLevel)}</td>
                <td class="font-bold text-green">${m.totalPoints ?? 0}</td>
                <td><span class="badge ${m.todayStatus === 'VERIFIED' ? 'badge-success' : (m.todayStatus === 'BELUM_MENGISI' ? 'badge-danger' : 'badge-warning')}">${escapeHtml(m.todayStatus)}</span></td>
              </tr>
            `).join('') : '<tr><td colspan="5" class="text-gray">Belum ada siswa yang ditugaskan kepada Anda oleh Admin.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function renderMentorStudentsPage(container) {
  const mentees = await callApi('getMentorStudents', {});
  container.innerHTML = `
    <div class="card">
      <h3 class="font-bold mb-3">Anggota Kelompok Binaan (${mentees.length} Siswa)</h3>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID Siswa</th>
              <th>Nama Lengkap</th>
              <th>Kelas</th>
              <th>Total Poin</th>
              <th>Status Akun</th>
            </tr>
          </thead>
          <tbody>
            ${mentees.length ? mentees.map(s => `
              <tr>
                <td>${escapeHtml(s.studentId)}</td>
                <td class="font-semibold">${escapeHtml(s.studentName)}</td>
                <td>${escapeHtml(s.classLevel)}</td>
                <td class="font-bold text-green">${s.totalPoints ?? 0}</td>
                <td><span class="badge ${s.accountStatus === 'ACTIVE' ? 'badge-success' : 'badge-gray'}">${escapeHtml(s.accountStatus)}</span></td>
              </tr>
            `).join('') : '<tr><td colspan="5" class="text-gray">Belum ada siswa binaan.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function renderVerificationPage(container, selectedDate = null) {
  const targetDate = selectedDate || getLocalTodayStr();
  const data = await callApi('getMutabaahDetail', { date: targetDate });
  const subs = data.submissions || [];

  container.innerHTML = `
    <div class="card mb-4 flex items-center justify-between" style="flex-wrap:wrap;gap:0.75rem;">
      <div>
        <h3 class="font-bold text-lg">Verifikasi Laporan Mutaba’ah</h3>
        <p class="text-xs text-gray">Verifikasi laporan harian siswa agar poin masuk ke Point Ledger.</p>
      </div>
      <input type="date" class="form-control" style="max-width:190px;" value="${targetDate}" max="${getLocalTodayStr()}" onchange="renderVerificationPage(document.getElementById('main-content'), this.value)" />
    </div>

    <div class="card">
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Siswa</th>
              <th>Kelas</th>
              <th>Amalan Selesai</th>
              <th>Estimasi Poin</th>
              <th>Status</th>
              <th>Aksi Verifikasi</th>
            </tr>
          </thead>
          <tbody>
            ${subs.length ? subs.map(s => `
              <tr>
                <td class="font-semibold">${escapeHtml(s.studentName)} <span class="text-xs text-gray">(${escapeHtml(s.studentId)})</span></td>
                <td>${escapeHtml(s.classLevel)}</td>
                <td>${s.doneCount} / ${s.totalCount}</td>
                <td class="font-bold text-green">+${s.estimatedPoints}</td>
                <td><span class="badge ${s.verificationStatus === 'VERIFIED' ? 'badge-success' : (s.verificationStatus === 'NEEDS_REVISION' ? 'badge-danger' : 'badge-warning')}">${escapeHtml(s.verificationStatus)}</span></td>
                <td>
                  ${s.verificationStatus !== 'VERIFIED' ? `
                    <div class="flex gap-2">
                      <button type="button" class="btn btn-primary btn-sm" onclick="verifyStudentSubmission('${s.studentId}', '${targetDate}', 'VERIFIED')">Verifikasi</button>
                      <button type="button" class="btn btn-outline btn-sm" onclick="verifyStudentSubmission('${s.studentId}', '${targetDate}', 'NEEDS_REVISION')">Revisi</button>
                    </div>
                  ` : '<span class="text-xs text-green font-semibold">Terkunci</span>'}
                </td>
              </tr>
            `).join('') : '<tr><td colspan="6" class="text-gray">Belum ada laporan mutaba’ah yang masuk pada tanggal ini.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function verifyStudentSubmission(studentId, dateStr, status) {
  try {
    const res = await callApi('verifyMutabaah', { studentId, date: dateStr, status });
    showToast(status === 'VERIFIED' ? 'Laporan diverifikasi (+' + (res.pointsAwarded || 0) + ' poin).' : 'Laporan dikembalikan untuk revisi.', 'success');
    renderVerificationPage(document.getElementById('main-content'), dateStr);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function renderMentorNotesManager(container) {
  const [students, notes] = await Promise.all([
    callApi('getMentorStudents', {}),
    callApi('getMentorNotes', {})
  ]);

  container.innerHTML = `
    <div class="card mb-4">
      <h3 class="font-bold mb-3">Tulis Catatan Pembinaan Baru</h3>
      <form onsubmit="submitMentorNote(event)">
        <div class="stats-grid">
          <div class="form-group">
            <label class="form-label">Pilih Siswa</label>
            <select id="note-student-id" class="form-control" required>
              ${students.map(s => `<option value="${s.studentId}">${escapeHtml(s.studentName)} (${escapeHtml(s.classLevel)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Visibilitas Catatan</label>
            <select id="note-visibility" class="form-control">
              <option value="STUDENT_AND_PARENT">Dapat Dilihat Siswa &amp; Orang Tua</option>
              <option value="INTERNAL_ONLY">Internal Pembina &amp; Admin Saja</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Isi Catatan Pembinaan</label>
          <textarea id="note-content" class="form-control" rows="3" required placeholder="Tulis evaluasi, motivasi, atau catatan pembinaan akhlak & ibadah..."></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Simpan Catatan Pembinaan</button>
      </form>
    </div>

    <div class="card">
      <h4 class="font-bold mb-3">Riwayat Catatan Pembinaan</h4>
      ${notes.length ? notes.map(n => `
        <div class="mb-3 p-3" style="border:1px solid var(--border-color);border-radius:10px;">
          <div class="flex items-center justify-between mb-1">
            <span class="font-semibold text-sm">${escapeHtml(n.studentName)} <span class="badge badge-gray">${escapeHtml(n.visibility)}</span></span>
            <span class="text-xs text-gray">${escapeHtml(n.noteDate)}</span>
          </div>
          <p class="text-sm">${escapeHtml(n.noteContent)}</p>
        </div>
      `).join('') : '<p class="text-sm text-gray">Belum ada catatan pembinaan.</p>'}
    </div>
  `;
}

async function submitMentorNote(e) {
  e.preventDefault();
  try {
    await callApi('saveMentorNote', {
      studentId: document.getElementById('note-student-id').value,
      visibility: document.getElementById('note-visibility').value,
      noteContent: document.getElementById('note-content').value.trim()
    });
    showToast('Catatan pembinaan berhasil disimpan.', 'success');
    navigateTo('notes');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
