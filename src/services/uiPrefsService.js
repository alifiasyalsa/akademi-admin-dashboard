/**
 * Preferensi UI yang dipertahankan antar tab browser / refresh.
 * Disimpan di localStorage per browser (bukan per akun server).
 */

const STORAGE_KEY = "qb_akademi_ui_prefs";

const DEFAULTS = {
  mainTab: "monitoring", // monitoring | presensi | registrasi
  monitoringTab: "all",
  registrasiStatusTab: "all",
  registrasiTipe: "all",
  registrasiContact: "all",
  presenceFilter: "all",
};

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULTS, ...(parsed && typeof parsed === "object" ? parsed : {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

function writeAll(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // browser storage disabled / penuh
  }
}

export const uiPrefsService = {
  get() {
    return readAll();
  },

  /** Ambil satu key, dengan fallback default. */
  getKey(key, fallback = DEFAULTS[key]) {
    const all = readAll();
    return all[key] ?? fallback;
  },

  /** Patch sebagian preferensi lalu simpan. */
  set(patch = {}) {
    const next = { ...readAll(), ...patch };
    writeAll(next);
    return next;
  },
};
