/**
 * ============================================================================
 * FILE 6: js/admin.js
 * Modul Halaman & Fitur Khusus Administrator Sekolah
 * (Dashboard Admin, Siswa, Pembina, Orang Tua, Akun Massal & Reset, Pilot, Audit)
 * ============================================================================
 */

async function renderAdminDashboard(container) {
  const data = await callApi('getAdminDashboard', {});
  const st = data.stats || {};
  const logs = data.recentLogs || [];

  container.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Total Siswa Asrama</span>
          <div class="stat-value">${st.totalStudents ?? 61}</div>
          <span class="text-xs text-gray">X: ${st.classX} • XI: ${st.classXI} • XII: ${st.classXII}</span>
        </div>
        <div class="stat-icon"><i data-lucide="users"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Pembina Aktif</span>
          <div class="stat-value">${st.totalStaff ?? 6}</div>
          <span class="text-xs text-gray">Musyrif &amp; Musyrifah</span>
        </div>
        <div class="stat-icon"><i data-lucide="user-check"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Mengisi Hari Ini</span>
          <div class="stat-value text-green">${st.submittedToday ?? 0}</div>
          <span class="text-xs text-gray">Pending verifikasi: ${st.pendingVerification ?? 0}</span>
        </div>
        <div class="stat-icon"><i data-lucide="check-circle-2"></i></div>
      </div>
      <div class="stat-card">
        <div>
          <span class="text-xs text-gray">Akun Aktif / Pilot</span>
          <div class="stat-value">${st.activeAccounts ?? 0}</div>
          <span class="text-xs text-gray">Pilot approved: ${st.approvedPilot ?? 0}</span>
        </div>
        <div class="stat-icon"><i data-lucide="shield-check"></i></div>
      </div>
    </div>

    <div class="card mb-4">
      <h4 class="font-bold mb-3">Aksi Cepat Administrator</h4>
      <div class="flex gap-2" style="flex-wrap:wrap;">
        <button type="button" class="btn btn-primary btn-sm" onclick="navigateTo('accounts')">Manajemen &amp; Generate Akun Massal</button>
        <button type="button" class="btn btn-soft btn-sm" onclick="navigateTo('mentors')">Atur Pembina &amp; Binaan</button>
        <button type="button" class="btn btn-soft btn-sm" onclick="navigateTo('indicators')">Aktifkan Indikator Amalan</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="navigateTo('verification')">Verifikasi Mutaba’ah</button>
      </div>
    </div>

    <div class="card">
      <h4 class="font-bold mb-3">Aktivitas Sistem Terbaru</h4>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Waktu</th>
              <th>User</th>
              <th>Aksi</th>
              <th>Deskripsi</th>
            </tr>
          </thead>
          <tbody>
            ${logs.length ? logs.map(l => `
              <tr>
                <td class="text-xs">${escapeHtml(l.timestamp)}</td>
                <td>${escapeHtml(l.userId)}</td>
                <td><span class="badge badge-green">${escapeHtml(l.action)}</span></td>
                <td class="text-xs">${escapeHtml(l.description)}</td>
              </tr>
            `).join('') : '<tr><td colspan="4" class="text-gray">Belum ada aktivitas tercatat.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function renderAdminStudentsPage(container) {
  const students = await callApi('getStudents', {});
  container.innerHTML = `
    <div class="card mb-4">
      <h3 class="font-bold mb-3">Tambah Data Siswa Baru</h3>
      <form onsubmit="submitNewStudent(event)" class="flex gap-3" style="flex-wrap:wrap;">
        <input type="text" id="new-st-name" class="form-control" style="flex:2;min-width:220px;" required placeholder="Nama lengkap siswa..." />
        <select id="new-st-class" class="form-control" style="flex:1;min-width:130px;">
          <option value="X">Kelas X</option>
          <option value="XI">Kelas XI</option>
          <option value="XII">Kelas XII</option>
        </select>
        <button type="submit" class="btn btn-primary">Tambah Siswa</button>
      </form>
    </div>

    <div class="card">
      <h4 class="font-bold mb-3">Daftar Master Siswa (${students.length} Siswa)</h4>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID Siswa</th>
              <th>Nama Lengkap</th>
              <th>Kelas</th>
              <th>Status Akun</th>
            </tr>
          </thead>
          <tbody>
            ${students.map(s => `
              <tr>
                <td>${escapeHtml(s.studentId)}</td>
                <td class="font-semibold">${escapeHtml(s.studentName)}</td>
                <td>${escapeHtml(s.classLevel)}</td>
                <td><span class="badge ${s.accountStatus === 'ACTIVE' ? 'badge-success' : 'badge-gray'}">${escapeHtml(s.accountStatus)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function submitNewStudent(e) {
  e.preventDefault();
  try {
    await callApi('createStudent', {
      studentName: document.getElementById('new-st-name').value.trim(),
      classLevel: document.getElementById('new-st-class').value
    });
    showToast('Siswa baru berhasil ditambahkan.', 'success');
    navigateTo('students');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function renderAdminMentorsPage(container) {
  const [adminData, students] = await Promise.all([
    callApi('getAdminDashboard', {}),
    callApi('getStudents', {})
  ]);
  const staff = adminData.staffList || [];
  const assignments = adminData.assignments || [];

  container.innerHTML = `
    <div class="card mb-4">
      <h3 class="font-bold mb-3">Tugaskan Siswa ke Kelompok Pembina</h3>
      <form onsubmit="submitMentorAssignment(event)" class="flex gap-3" style="flex-wrap:wrap;">
        <select id="asg-staff" class="form-control" style="flex:1;min-width:200px;" required>
          ${staff.map(st => `<option value="${st.staffId}">${escapeHtml(st.staffName)} (${escapeHtml(st.staffRole)})</option>`).join('')}
        </select>
        <select id="asg-student" class="form-control" style="flex:1;min-width:220px;" required>
          ${students.map(s => `<option value="${s.studentId}">${escapeHtml(s.studentName)} (Kelas ${escapeHtml(s.classLevel)})</option>`).join('')}
        </select>
        <button type="submit" class="btn btn-primary">Simpan Penugasan</button>
      </form>
    </div>

    <div class="card">
      <h4 class="font-bold mb-3">Daftar Penugasan Pembina &amp; Binaan (${assignments.length})</h4>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Pembina</th>
              <th>Role</th>
              <th>Siswa Binaan</th>
              <th>Kelas</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${assignments.length ? assignments.map(a => `
              <tr>
                <td class="font-semibold">${escapeHtml(a.staffName)}</td>
                <td><span class="badge badge-green">${escapeHtml(a.staffRole)}</span></td>
                <td>${escapeHtml(a.studentName)}</td>
                <td>${escapeHtml(a.classLevel)}</td>
                <td><button type="button" class="btn btn-danger btn-sm" onclick="removeAssignment('${a.assignmentId}')">Hapus</button></td>
              </tr>
            `).join('') : '<tr><td colspan="5" class="text-gray">Belum ada penugasan pembina ke siswa.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function submitMentorAssignment(e) {
  e.preventDefault();
  try {
    await callApi('assignMentor', {
      staffId: document.getElementById('asg-staff').value,
      studentId: document.getElementById('asg-student').value
    });
    showToast('Siswa berhasil ditugaskan ke pembina.', 'success');
    navigateTo('mentors');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function removeAssignment(assignmentId) {
  try {
    await callApi('removeMentorAssignment', { assignmentId });
    showToast('Penugasan binaan dihapus.', 'success');
    navigateTo('mentors');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function renderAdminParentsPage(container) {
  const [adminData, students] = await Promise.all([
    callApi('getAdminDashboard', {}),
    callApi('getStudents', {})
  ]);
  const parents = adminData.parentsList || [];
  const links = adminData.parentLinks || [];

  container.innerHTML = `
    <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));">
      <div class="card">
        <h4 class="font-bold mb-3">Tambah Data Orang Tua</h4>
        <form onsubmit="submitNewParent(event)">
          <div class="form-group">
            <label class="form-label">Nama Orang Tua / Wali</label>
            <input type="text" id="prt-name" class="form-control" required placeholder="Nama lengkap orang tua..." />
          </div>
          <div class="form-group">
            <label class="form-label">Nomor Kontak / WA</label>
            <input type="text" id="prt-contact" class="form-control" placeholder="08xxxxxxxxxx" />
          </div>
          <button type="submit" class="btn btn-primary">Simpan Data Orang Tua</button>
        </form>
      </div>

      <div class="card">
        <h4 class="font-bold mb-3">Hubungkan Orang Tua ke Siswa</h4>
        <form onsubmit="submitParentLink(event)">
          <div class="form-group">
            <label class="form-label">Pilih Orang Tua</label>
            <select id="lnk-parent" class="form-control" required>
              ${parents.length
                ? parents.map(p => `<option value="${p.parentId}">${escapeHtml(p.parentName)} (${escapeHtml(p.parentId)})</option>`).join('')
                : '<option value="">Belum ada data orang tua</option>'
              }
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Pilih Putra/Putri</label>
            <select id="lnk-student" class="form-control" required>
              ${students.map(s => `<option value="${s.studentId}">${escapeHtml(s.studentName)} (Kelas ${escapeHtml(s.classLevel)})</option>`).join('')}
            </select>
          </div>
          <button type="submit" class="btn btn-primary" ${parents.length ? '' : 'disabled'}>Buat Relasi</button>
        </form>
      </div>
    </div>

    <div class="card">
      <h4 class="font-bold mb-3">Daftar Relasi Orang Tua &amp; Verifikasi</h4>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID Relasi</th>
              <th>Orang Tua</th>
              <th>Siswa</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${links.length ? links.map(l => `
              <tr>
                <td>${escapeHtml(l.linkId)}</td>
                <td class="font-semibold">${escapeHtml(l.parentName)}</td>
                <td>${escapeHtml(l.studentName)}</td>
                <td><span class="badge ${l.status === 'VERIFIED' ? 'badge-success' : 'badge-warning'}">${escapeHtml(l.status)}</span></td>
                <td>
                  ${l.status !== 'VERIFIED'
                    ? `<button type="button" class="btn btn-primary btn-sm" onclick="verifyParentRelation('${l.linkId}')">Verifikasi Relasi</button>`
                    : '<span class="text-xs text-green font-semibold">Terverifikasi</span>'
                  }
                </td>
              </tr>
            `).join('') : '<tr><td colspan="5" class="text-gray">Belum ada relasi orang tua dan siswa.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function submitNewParent(e) {
  e.preventDefault();
  try {
    await callApi('createParent', {
      parentName: document.getElementById('prt-name').value.trim(),
      contact: document.getElementById('prt-contact').value.trim()
    });
    showToast('Data orang tua berhasil ditambahkan.', 'success');
    navigateTo('parents');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function submitParentLink(e) {
  e.preventDefault();
  try {
    await callApi('linkParentToStudent', {
      parentId: document.getElementById('lnk-parent').value,
      studentId: document.getElementById('lnk-student').value
    });
    showToast('Relasi orang tua & siswa dibuat.', 'success');
    navigateTo('parents');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function verifyParentRelation(linkId) {
  try {
    await callApi('verifyParentLink', { linkId });
    showToast('Relasi orang tua & siswa diverifikasi.', 'success');
    navigateTo('parents');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function renderAdminAccountsPage(container) {
  const [adminData, students] = await Promise.all([
    callApi('getAdminDashboard', {}),
    callApi('getStudents', {})
  ]);

  window._accountRefOptions = {
    SISWA: students.map(s => ({ id: s.studentId, label: `${s.studentId} — ${s.studentName} (Kelas ${s.classLevel})` })),
    MUSYRIF: (adminData.staffList || []).filter(st => st.staffRole === 'MUSYRIF').map(st => ({ id: st.staffId, label: `${st.staffId} — ${st.staffName}` })),
    MUSYRIFAH: (adminData.staffList || []).filter(st => st.staffRole === 'MUSYRIFAH').map(st => ({ id: st.staffId, label: `${st.staffId} — ${st.staffName}` })),
    ORANG_TUA: (adminData.parentsList || []).map(p => ({ id: p.parentId, label: `${p.parentId} — ${p.parentName}` }))
  };

  const users = adminData.usersList || [];

  container.innerHTML = `
    <div class="card mb-4" style="border-left:4px solid var(--highlight-green);">
      <div class="flex items-center justify-between mb-2" style="flex-wrap:wrap;gap:0.75rem;">
        <div>
          <h3 class="font-bold text-lg" style="color:var(--highlight-green);">Buat Akun Massal (Otomatis)</h3>
          <p class="text-xs text-gray">Username: <code>namadepan.namaselanjutnya</code> (contoh: <code>ahmad.hafiz</code>) • Password awal: <code>siswa.001</code> / <code>pembina.001</code>.</p>
        </div>
      </div>
      <div class="flex items-center gap-3 mt-3" style="flex-wrap:wrap;">
        <select id="bulk-target-group" class="form-control" style="max-width:300px;">
          <option value="STAFF">Semua Pembina (6 Musyrif &amp; Musyrifah)</option>
          <option value="ALL">Seluruh Siswa (61 Siswa)</option>
          <option value="CLASS_X">Siswa Kelas X (19 Siswa)</option>
          <option value="CLASS_XI">Siswa Kelas XI (19 Siswa)</option>
          <option value="CLASS_XII">Siswa Kelas XII (23 Siswa)</option>
        </select>
        <button type="button" id="btn-bulk-gen" class="btn btn-primary" onclick="runBulkGenerateAccounts()">
          <i data-lucide="zap" style="width:16px;height:16px;"></i>
          <span>Generate Akun Sekaligus</span>
        </button>
      </div>
      <div id="bulk-result-box" class="hidden mt-4 p-3" style="background:var(--bg-page);border:1px solid var(--border-color);border-radius:10px;"></div>
    </div>

    <div class="card mb-4">
      <h3 class="font-bold mb-3">Buat Akun Login Satuan (Manual)</h3>
      <form onsubmit="submitCreateUserAccount(event)">
        <div class="stats-grid">
          <div class="form-group">
            <label class="form-label">Role Pengguna</label>
            <select id="acc-role" class="form-control" onchange="updateAccountReferenceDropdown()">
              <option value="SISWA">SISWA</option>
              <option value="MUSYRIF">MUSYRIF</option>
              <option value="MUSYRIFAH">MUSYRIFAH</option>
              <option value="ORANG_TUA">ORANG_TUA</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Pilih Data Referensi</label>
            <select id="acc-ref-id" class="form-control" required></select>
          </div>
          <div class="form-group">
            <label class="form-label">Username</label>
            <input type="text" id="acc-username" class="form-control" required placeholder="Contoh: ahmad.hafiz" />
          </div>
          <div class="form-group">
            <label class="form-label">Password Sementara (Min. 8 Karakter)</label>
            <input type="text" id="acc-password" class="form-control" minlength="8" required placeholder="Contoh: siswa.001" />
          </div>
        </div>
        <button type="submit" class="btn btn-outline">Buat Akun Satuan</button>
      </form>
    </div>

    <div class="card">
      <div class="flex items-center justify-between mb-3" style="flex-wrap:wrap;gap:0.75rem;">
        <h4 class="font-bold">Daftar Akun Terdaftar (${users.length})</h4>
        <button type="button" class="btn btn-danger btn-sm" onclick="openResetNonAdminModal()">
          <i data-lucide="rotate-ccw" style="width:15px;height:15px;"></i>
          <span>Reset Semua Akun (Kecuali Admin)</span>
        </button>
      </div>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>User ID</th>
              <th>Username</th>
              <th>Role</th>
              <th>Reference ID</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${users.map(u => `
              <tr>
                <td>${escapeHtml(u.userId)}</td>
                <td class="font-semibold">${escapeHtml(u.username)}</td>
                <td><span class="badge badge-green">${escapeHtml(u.role)}</span></td>
                <td>${escapeHtml(u.referenceId)}</td>
                <td><span class="badge ${u.accountStatus === 'ACTIVE' ? 'badge-success' : 'badge-danger'}">${escapeHtml(u.accountStatus)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  updateAccountReferenceDropdown();
}

function updateAccountReferenceDropdown() {
  const role = document.getElementById('acc-role')?.value;
  const sel = document.getElementById('acc-ref-id');
  if (!sel || !window._accountRefOptions) return;
  const list = window._accountRefOptions[role] || [];
  sel.innerHTML = list.length
    ? list.map(item => `<option value="${item.id}">${escapeHtml(item.label)}</option>`).join('')
    : '<option value="">Tidak ada data referensi</option>';
}

async function submitCreateUserAccount(e) {
  e.preventDefault();
  try {
    await callApi('manageUserAccount', {
      role: document.getElementById('acc-role').value,
      referenceId: document.getElementById('acc-ref-id').value,
      username: document.getElementById('acc-username').value.trim(),
      password: document.getElementById('acc-password').value
    });
    showToast('Akun login berhasil dibuat.', 'success');
    navigateTo('accounts');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function runBulkGenerateAccounts() {
  const targetGroup = document.getElementById('bulk-target-group')?.value;
  const btn = document.getElementById('btn-bulk-gen');
  const resBox = document.getElementById('bulk-result-box');
  if (!targetGroup || !btn) return;

  btn.disabled = true;
  btn.innerHTML = '<span>Membuat akun...</span>';

  try {
    const result = await callApi('bulkGenerateAccounts', { targetGroup });
    const created = result.createdList || [];
    if (created.length === 0) {
      showToast(result.message || 'Semua anggota pada kelompok ini sudah memiliki akun.', 'success');
      return;
    }

    window._lastGeneratedCredentials = created;
    resBox.classList.remove('hidden');
    resBox.innerHTML = `
      <div class="flex items-center justify-between mb-2" style="flex-wrap:wrap;gap:0.5rem;">
        <strong class="text-sm text-green">Berhasil membuat ${created.length} akun baru!</strong>
        <button type="button" class="btn btn-primary btn-sm" onclick="downloadGeneratedCredentialsCSV()">Download CSV Kredensial</button>
      </div>
      <p class="text-xs text-gray mb-2">Simpan atau unduh daftar kredensial di bawah ini untuk dibagikan kepada pengguna.</p>
      <div class="table-responsive" style="background:var(--main-white);max-height:220px;">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nama</th>
              <th>Role</th>
              <th>Username</th>
              <th>Password Awal</th>
            </tr>
          </thead>
          <tbody>
            ${created.map(c => `
              <tr>
                <td>${escapeHtml(c.referenceId)}</td>
                <td class="font-semibold">${escapeHtml(c.fullName)}</td>
                <td>${escapeHtml(c.role)}</td>
                <td><code>${escapeHtml(c.username)}</code></td>
                <td><code>${escapeHtml(c.tempPassword)}</code></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    showToast(created.length + ' akun berhasil dibuat secara otomatis.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="zap" style="width:16px;height:16px;"></i><span>Generate Akun Sekaligus</span>';
    if (window.lucide) lucide.createIcons();
  }
}

function downloadGeneratedCredentialsCSV() {
  const list = window._lastGeneratedCredentials || [];
  if (!list.length) return;
  const headers = ['ID Referensi', 'Nama Lengkap', 'Role', 'Username', 'Password Awal'];
  const lines = [headers.join(',')].concat(list.map(c =>
    [c.referenceId, `"${c.fullName}"`, c.role, c.username, c.tempPassword].join(',')
  ));
  downloadBlob(lines.join('\n'), 'Kredensial_Akun_Mutabaah_Al_Ishlah.csv', 'text/csv;charset=utf-8;');
}

function openResetNonAdminModal() {
  openModal('Reset Semua Akun Non-Admin', `
    <div class="p-3 mb-3" style="background:var(--danger-bg);border:1px solid #FECACA;border-radius:8px;font-size:0.85rem;color:#991B1B;">
      <strong>Perhatian:</strong> Tindakan ini akan menghapus seluruh akun login <strong>Siswa, Musyrif, Musyrifah, dan Orang Tua</strong> agar Anda dapat membuat ulang akun baru. Akun <strong>Admin</strong> dan data riwayat mutaba’ah tetap aman.
    </div>
    <form onsubmit="submitResetNonAdminAccounts(event)">
      <div class="form-group">
        <label class="form-label">Ketik <code>RESET</code> untuk mengonfirmasi:</label>
        <input type="text" id="reset-confirm-input" class="form-control" placeholder="RESET" required autocomplete="off" />
      </div>
      <button type="submit" id="btn-confirm-reset" class="btn btn-danger w-full">Hapus &amp; Reset Semua Akun Non-Admin</button>
    </form>
  `);
}

async function submitResetNonAdminAccounts(e) {
  e.preventDefault();
  const confirmText = document.getElementById('reset-confirm-input')?.value.trim();
  const btn = document.getElementById('btn-confirm-reset');
  if (btn) btn.disabled = true;

  try {
    const res = await callApi('resetNonAdminAccounts', { confirmText });
    closeModal();
    showToast('Berhasil mereset ' + (res.deletedCount ?? 0) + ' akun non-admin. Akun Admin tetap aktif.', 'success');
    navigateTo('accounts');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function renderAdminPilotPage(container) {
  const data = await callApi('managePilotConsent', { subAction: 'LIST' });
  const list = data.consents || [];

  container.innerHTML = `
    <div class="card mb-4">
      <h3 class="font-bold mb-1">Kontrol Pilot Terbatas (3–5 Hari) &amp; Persetujuan Orang Tua</h3>
      <p class="text-xs text-gray">Hanya siswa dengan status persetujuan <strong>APPROVED</strong> yang datanya dapat diakses oleh akun orang tua terverifikasi.</p>
    </div>

    <div class="card">
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID Siswa</th>
              <th>Nama Siswa</th>
              <th>Kelas</th>
              <th>Status Persetujuan</th>
              <th>Ubah Status</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(c => `
              <tr>
                <td>${escapeHtml(c.studentId)}</td>
                <td class="font-semibold">${escapeHtml(c.studentName)}</td>
                <td>${escapeHtml(c.classLevel)}</td>
                <td><span class="badge ${c.consentStatus === 'APPROVED' ? 'badge-success' : (c.consentStatus === 'DECLINED' ? 'badge-danger' : 'badge-warning')}">${escapeHtml(c.consentStatus)}</span></td>
                <td>
                  <select class="form-control" style="max-width:170px;" onchange="updatePilotConsentStatus('${c.studentId}', this.value)">
                    <option value="NOT_INVITED" ${c.consentStatus === 'NOT_INVITED' ? 'selected' : ''}>NOT_INVITED</option>
                    <option value="INVITED" ${c.consentStatus === 'INVITED' ? 'selected' : ''}>INVITED</option>
                    <option value="APPROVED" ${c.consentStatus === 'APPROVED' ? 'selected' : ''}>APPROVED</option>
                    <option value="DECLINED" ${c.consentStatus === 'DECLINED' ? 'selected' : ''}>DECLINED</option>
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function updatePilotConsentStatus(studentId, consentStatus) {
  try {
    await callApi('managePilotConsent', { subAction: 'UPDATE', studentId, consentStatus });
    showToast('Status persetujuan pilot diperbarui.', 'success');
    navigateTo('pilot');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function renderAdminAuditPage(container) {
  const logs = await callApi('getAuditLogs', { limit: 100 });
  container.innerHTML = `
    <div class="card">
      <h3 class="font-bold mb-3">Audit Log Sistem (100 Aktivitas Terakhir)</h3>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Waktu</th>
              <th>User ID</th>
              <th>Aksi</th>
              <th>Target</th>
              <th>Deskripsi</th>
              <th>Hasil</th>
            </tr>
          </thead>
          <tbody>
            ${logs.map(l => `
              <tr>
                <td class="text-xs">${escapeHtml(l.timestamp)}</td>
                <td>${escapeHtml(l.userId)}</td>
                <td><span class="badge badge-green">${escapeHtml(l.action)}</span></td>
                <td class="text-xs">${escapeHtml(l.targetId)}</td>
                <td class="text-xs">${escapeHtml(l.description)}</td>
                <td><span class="badge ${l.result === 'SUCCESS' ? 'badge-success' : 'badge-danger'}">${escapeHtml(l.result)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function renderAdminSettingsPage(container) {
  const data = await callApi('manageAppSettings', { subAction: 'GET' });
  const s = data.settings || {};

  container.innerHTML = `
    <div class="card">
      <h3 class="font-bold mb-3">Pengaturan Aplikasi</h3>
      <form onsubmit="submitAppSettings(event)">
        <div class="form-group">
          <label class="form-label">Tampilkan Leaderboard Internal</label>
          <select id="set-leaderboard" class="form-control">
            <option value="ENABLED" ${s.LEADERBOARD_ENABLED !== 'DISABLED' ? 'selected' : ''}>Aktif (ENABLED)</option>
            <option value="DISABLED" ${s.LEADERBOARD_ENABLED === 'DISABLED' ? 'selected' : ''}>Nonaktif (DISABLED)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Kontak Resmi Sekolah (Ditampilkan di Panduan Orang Tua)</label>
          <input type="text" id="set-contact" class="form-control" value="${escapeHtml(s.SCHOOL_CONTACT || '')}" placeholder="Contoh: Ustadz Ahmad (0812-xxxx-xxxx)" />
        </div>
        <div class="stats-grid">
          <div class="form-group">
            <label class="form-label">Tanggal Mulai Pilot Terbatas</label>
            <input type="date" id="set-pilot-start" class="form-control" value="${escapeHtml(s.PILOT_START_DATE || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Tanggal Selesai Pilot Terbatas</label>
            <input type="date" id="set-pilot-end" class="form-control" value="${escapeHtml(s.PILOT_END_DATE || '')}" />
          </div>
        </div>
        <button type="submit" class="btn btn-primary">Simpan Pengaturan</button>
      </form>
    </div>
  `;
}

async function submitAppSettings(e) {
  e.preventDefault();
  try {
    await callApi('manageAppSettings', {
      subAction: 'UPDATE',
      settings: {
        LEADERBOARD_ENABLED: document.getElementById('set-leaderboard').value,
        SCHOOL_CONTACT: document.getElementById('set-contact').value.trim(),
        PILOT_START_DATE: document.getElementById('set-pilot-start').value,
        PILOT_END_DATE: document.getElementById('set-pilot-end').value
      }
    });
    showToast('Pengaturan aplikasi berhasil diperbarui.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
