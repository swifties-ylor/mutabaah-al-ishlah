/**
 * ============================================================================
 * FILE 1: js/config.js
 * Konfigurasi API Backend Google Apps Script, Logo Sekolah & State Global
 * ============================================================================
 */

window.AppConfig = {
  API_URL: "https://script.google.com/macros/s/AKfycbw3Cz7-4g6Ui-i1W6kCoz4rlhyI_p3uTeBsePZhjGv0OJ6JXqexd9yRR6UTCgH4oa9BcA/exec",
  SCHOOL_NAME: "SMA Islam Terpadu Al Ishlah",
  APP_TITLE: "Mutaba’ah Yaumiyah",
  GITHUB_LOGO_CANDIDATES: [
    "./logo-al-ishlah.png",
    "./logo%20al%20ishlah.png",
    "https://raw.githubusercontent.com/swifties-ylor/mutabaah-al-ishlah/main/logo-al-ishlah.png",
    "https://raw.githubusercontent.com/swifties-ylor/mutabaah-al-ishlah/main/logo%20al%20ishlah.png",
    "https://raw.githubusercontent.com/swifties-ylor/mutabaah-al-ishlah/main/logo.png"
  ]
};

window.AppState = {
  token: sessionStorage.getItem('alishlah_session_token') || null,
  user: JSON.parse(sessionStorage.getItem('alishlah_session_user') || 'null'),
  activeTab: 'dashboard',
  cache: {},
  charts: {},
  reminderTimer: null
};

/**
 * Fungsi jembatan komunikasi ke Google Apps Script Web App
 */
async function callApi(action, payload = {}) {
  const apiUrl = window.AppConfig.API_URL;
  if (!apiUrl || apiUrl === "MASUKKAN_URL_WEB_APP") {
    throw new Error("URL Web App Google Apps Script belum dikonfigurasi pada js/config.js.");
  }

  const response = await fetch(apiUrl, {
    method: "POST",
    redirect: "follow",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify({
      action: action,
      token: window.AppState.token || "",
      payload: payload
    })
  });

  if (!response.ok) {
    throw new Error("Koneksi jaringan gagal (HTTP " + response.status + ").");
  }

  const result = await response.json();
  if (!result.success) {
    if (result.message && result.message.toLowerCase().includes("sesi tidak valid")) {
      if (typeof clearSessionAndShowLogin === "function") {
        clearSessionAndShowLogin();
      }
    }
    throw new Error(result.message || "Terjadi kesalahan pada server.");
  }
  return result.data;
}
