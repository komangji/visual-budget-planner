let state = {
  initialBudget: 1000000,
  currentBalance: 1000000,
  day: 1,
  multiplier: 1,
  filter: "all",
  soundEnabled: true,
  ambientEnabled: false,
  wantsSpent: 0,
  needsSpent: 0,
  transactions: [],
  pendingEvent: null
};

// Elemen DOM
const balanceDisplay = document.getElementById("balanceDisplay");
const spentDisplay = document.getElementById("spentDisplay");
const initialDisplay = document.getElementById("initialDisplay");
const healthPercent = document.getElementById("healthPercent");
const healthBarFill = document.getElementById("healthBarFill");
const statusBadge = document.getElementById("statusBadge");
const dayDisplay = document.getElementById("dayDisplay");
const avatarContainer = document.getElementById("avatarContainer");
const characterCaption = document.getElementById("characterCaption");
const adviceText = document.getElementById("adviceText");
const historyList = document.getElementById("historyList");
const txCount = document.getElementById("txCount");
const walletCard = document.getElementById("walletCard");
const floatingContainer = document.getElementById("floatingContainer");
const saveModeBtn = document.getElementById("saveModeBtn");
const eventBanner = document.getElementById("eventBanner");
const eventBadge = document.getElementById("eventBadge");
const eventTitle = document.getElementById("eventTitle");
const eventDesc = document.getElementById("eventDesc");

// Kejadian Tak Terduga Anak Kos
const randomEvents = [
  {
    title: "Bayar Iuran Sampah & Kebersihan Kos",
    desc: "Pengurus kos menagih iuran bulanan mendadak.",
    delta: -25000,
    type: "needs",
    badge: "Tagihan Kos"
  },
  {
    title: "Rezeki Freelance / Bantu Teman",
    desc: "Dapat bayaran tambahan kecil dari tugas desain/bantu teman.",
    delta: 40000,
    type: "needs",
    badge: "Pemasukan Bonus"
  },
  {
    title: "Diskon Makan Siang & Es Teh",
    desc: "Ada promo hemat di kantin kampus, lumayan buat irit!",
    delta: 15000,
    type: "needs",
    badge: "Hemat Rezeki"
  },
  {
    title: "Lupa Matiin AC / Kipas seharian",
    desc: "Kena tegur atau patungan listrik tambahan.",
    delta: -20000,
    type: "wants",
    badge: "Kecerobohan"
  }
];

const pokeLines = {
  happy: [
    '"Santai dulu, dompet masih aman buat ngopi sesekali!"',
    '"Kunci anak kos sukses: catat dan kontrol sebelum kalap."',
    '"Hari ini aman, tapi jangan lupa sisain buat akhir bulan!"'
  ],
  warn: [
    '"Mulai kerasa ya? Yuk rem dulu jajan yang gak perlu."',
    '"Saldo udah di bawah separuh, masak sendiri mulai menarik!"',
    '"Waspada tanggal tua, cek lagi pengeluaran keinginannya."'
  ],
  danger: [
    '"Aduh, mode survival anak kos aktif! Mi instan memanggil..."',
    '"Dompet menipis kritis! Fokus makan pokok & hemat total."',
    '"Sabar ya, ini pelajaran berharga buat atur uang bulan depan!"'
  ]
};

function formatRupiah(angka) {
  return "Rp " + angka.toLocaleString("id-ID");
}

// Web Audio API Synthesizer (SFX + Ambient Loop)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let ambientInterval = null;

function playSound(type) {
  if (!state.soundEnabled) return;
  if (audioCtx.state === "suspended") audioCtx.resume();

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  if (type === "coin") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(940, now + 0.12);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.start(now);
    osc.stop(now + 0.15);
  } else if (type === "bonus") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.08);
    osc.frequency.setValueAtTime(783.99, now + 0.16);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.start(now);
    osc.stop(now + 0.28);
  } else if (type === "warning") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.setValueAtTime(190, now + 0.12);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.start(now);
    osc.stop(now + 0.26);
  } else if (type === "poke") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.09);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.start(now);
    osc.stop(now + 0.11);
  } else if (type === "undo") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.14);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.start(now);
    osc.stop(now + 0.16);
  }
}

// Hilangkan Splash Screen setelah 0.9 detik
window.addEventListener("DOMContentLoaded", () => {
  const splash = document.getElementById("splashScreen");
  if (splash) {
    setTimeout(() => {
      splash.classList.add("fade-out");
    }, 900);
  }
});

// Melodi Arpeggio Harpa Hangat (Vibes petualangan / Fairy Fountain ala Zelda)
const zeldaArpeggio = [
  880.00, 698.46, 587.33, 523.25, 587.33, 698.46, 880.00, 698.46,
  783.99, 659.25, 523.25, 493.88, 523.25, 659.25, 783.99, 659.25,
  698.46, 587.33, 466.16, 440.00, 466.16, 587.33, 698.46, 587.33,
  659.25, 523.25, 440.00, 392.00, 440.00, 523.25, 659.25, 783.99
];
let arpeggioStep = 0;

function playAmbientNote() {
  if (!state.ambientEnabled) return;
  if (audioCtx.state === "suspended") return;

  const freq = zeldaArpeggio[arpeggioStep % zeldaArpeggio.length];
  arpeggioStep++;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const subOsc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);

  subOsc.type = "sine";
  subOsc.frequency.setValueAtTime(freq * 0.5, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.032, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

  osc.connect(gain);
  subOsc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  subOsc.start(now);
  osc.stop(now + 0.68);
  subOsc.stop(now + 0.68);
}

function toggleAmbient() {
  state.ambientEnabled = !state.ambientEnabled;
  const btn = document.getElementById("ambientToggleBtn");
  const label = btn.querySelector(".btn-label");
  if (state.ambientEnabled) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    btn.classList.add("active-sound");
    label.textContent = "Ambience: ON";
    arpeggioStep = 0;
    playAmbientNote();
    ambientInterval = setInterval(playAmbientNote, 240);
  } else {
    btn.classList.remove("active-sound");
    label.textContent = "Ambience: OFF";
    clearInterval(ambientInterval);
  }
}

// Avatar SVG Dinamis
function renderAvatar(mood) {
  const avatars = {
    happy: `
      <svg viewBox="0 0 100 100" width="84" height="84">
        <circle cx="50" cy="50" r="46" fill="#d1fae5" stroke="#10b981" stroke-width="4"/>
        <circle cx="35" cy="42" r="5" fill="#065f46"/>
        <circle cx="65" cy="42" r="5" fill="#065f46"/>
        <path d="M33 58 Q50 74 67 58" stroke="#065f46" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <circle cx="26" cy="52" r="4" fill="#6ee7b7"/>
        <circle cx="74" cy="52" r="4" fill="#6ee7b7"/>
      </svg>`,
    warn: `
      <svg viewBox="0 0 100 100" width="84" height="84">
        <circle cx="50" cy="50" r="46" fill="#fef3c7" stroke="#f59e0b" stroke-width="4"/>
        <circle cx="35" cy="43" r="5" fill="#92400e"/>
        <circle cx="65" cy="43" r="5" fill="#92400e"/>
        <line x1="35" y1="63" x2="65" y2="61" stroke="#92400e" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M76 26 Q81 35 76 40 Q71 35 76 26" fill="#38bdf8"/>
      </svg>`,
    danger: `
      <svg viewBox="0 0 100 100" width="84" height="84">
        <circle cx="50" cy="50" r="46" fill="#fee2e2" stroke="#ef4444" stroke-width="4"/>
        <path d="M29 38 L41 44 M41 38 L29 44" stroke="#991b1b" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M59 38 L71 44 M71 38 L59 44" stroke="#991b1b" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="50" cy="64" rx="10" ry="7" fill="#991b1b"/>
        <path d="M22 25 Q27 34 22 39 Q17 34 22 25" fill="#38bdf8"/>
      </svg>`
  };
  avatarContainer.innerHTML = avatars[mood] || avatars.happy;
}

function getCurrentMood() {
  const percent = Math.max(0, Math.round((state.currentBalance / state.initialBudget) * 100));
  if (percent > 50) return "happy";
  if (percent >= 20) return "warn";
  return "danger";
}

function spawnFloatingDelta(delta) {
  const el = document.createElement("span");
  const isPositive = delta > 0;
  el.className = "floating-deduction" + (isPositive ? " positive" : "");
  el.textContent = (isPositive ? "+" : "-") + formatRupiah(Math.abs(delta));
  floatingContainer.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function animateBalance(start, end, duration = 280) {
  const startTime = performance.now();
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const currentVal = Math.round(start + (end - start) * progress);
    balanceDisplay.textContent = formatRupiah(currentVal);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function updateExpenseLabels() {
  document.querySelectorAll(".expense-item").forEach((btn) => {
    const baseCost = parseInt(btn.dataset.cost, 10);
    const totalCost = baseCost * state.multiplier;
    const label = totalCost >= 1000 ? `${Math.round(totalCost / 1000)}rb` : totalCost;
    btn.querySelector(".expense-price").textContent = `-Rp ${label}`;
  });
}

function updateUI(prevBalance = state.currentBalance) {
  const percent = Math.max(0, Math.round((state.currentBalance / state.initialBudget) * 100));
  const spent = Math.max(0, state.initialBudget - state.currentBalance);

  animateBalance(prevBalance, state.currentBalance);
  spentDisplay.textContent = formatRupiah(spent);
  initialDisplay.textContent = formatRupiah(state.initialBudget);
  dayDisplay.textContent = state.day;
  healthPercent.textContent = `${percent}%`;
  healthBarFill.style.width = `${percent}%`;

  healthBarFill.classList.remove("safe", "warn", "danger");
  statusBadge.classList.remove("badge-safe", "badge-warn", "badge-danger");

  if (percent > 50) {
    healthBarFill.classList.add("safe");
    statusBadge.classList.add("badge-safe");
    statusBadge.textContent = "Aman Terkendali";
    renderAvatar("happy");
    saveModeBtn.classList.add("hidden");
  } else if (percent >= 20) {
    healthBarFill.classList.add("warn");
    statusBadge.classList.add("badge-warn");
    statusBadge.textContent = "Mulai Waspada";
    renderAvatar("warn");
    saveModeBtn.classList.remove("hidden");
  } else {
    healthBarFill.classList.add("danger");
    statusBadge.classList.add("badge-danger");
    statusBadge.textContent = percent === 0 ? "Dompet Habis!" : "Zona Kritis!";
    renderAvatar("danger");
    saveModeBtn.classList.remove("hidden");
  }

  updateAdvice(percent);
  renderHistory();
}

function updateAdvice(percent) {
  if (state.transactions.length === 0) {
    adviceText.textContent =
      "Pilih pengali aksi (1x–3x) lalu klik pengeluaran harian untuk melihat ketahanan anggaranmu selama 30 hari.";
    return;
  }

  if (state.wantsSpent > state.needsSpent) {
    adviceText.textContent = `Pengeluaran keinginan (${formatRupiah(state.wantsSpent)}) sudah melebihi kebutuhan pokok (${formatRupiah(state.needsSpent)}). Kurangi kopi atau nongkrong agar saldo tahan lebih lama.`;
  } else if (percent < 20 && state.day < 25) {
    const sisaHari = Math.max(1, 30 - state.day);
    adviceText.textContent = `Sisa saldo ${percent}% padahal baru hari ke-${state.day}. Batasi pengeluaran maksimal ${formatRupiah(Math.floor(state.currentBalance / sisaHari))}/hari hingga hari ke-30.`;
  } else {
    adviceText.textContent = `Pola belanja cukup terjaga! Kebutuhan pokok (${formatRupiah(state.needsSpent)}) lebih terkontrol dibanding keinginan (${formatRupiah(state.wantsSpent)}).`;
  }
}

function renderHistory() {
  const filtered =
    state.filter === "all"
      ? state.transactions
      : state.transactions.filter((t) => t.type === state.filter);

  txCount.textContent = `${filtered.length} transaksi`;
  if (filtered.length === 0) {
    historyList.innerHTML = `<li class="empty-history">Tidak ada transaksi pada filter ini.</li>`;
    return;
  }

  historyList.innerHTML = filtered
    .slice()
    .reverse()
    .map((tx) => {
      const pos = tx.delta > 0;
      return `
        <li class="history-item">
          <div class="history-left">
            <span class="history-day">Hari ${tx.day}</span>
            <span>${tx.name}</span>
          </div>
          <span class="history-cost ${pos ? "positive" : ""}">
            ${pos ? "+" : "-"}${formatRupiah(Math.abs(tx.delta))}
          </span>
        </li>
      `;
    })
    .join("");
}

function applyDelta(name, delta, type) {
  const prevBalance = state.currentBalance;

  if (delta < 0) {
    if (state.currentBalance <= 0) {
      walletCard.classList.remove("shake-animation");
      void walletCard.offsetWidth;
      walletCard.classList.add("shake-animation");
      playSound("warning");
      return;
    }
    const actualLoss = Math.min(Math.abs(delta), state.currentBalance);
    state.currentBalance -= actualLoss;
    if (type === "wants") state.wantsSpent += actualLoss;
    else state.needsSpent += actualLoss;

    state.transactions.push({ day: state.day, name, delta: -actualLoss, type });
    spawnFloatingDelta(-actualLoss);

    const newPercent = Math.round((state.currentBalance / state.initialBudget) * 100);
    if (newPercent < 20) {
      playSound("warning");
      walletCard.classList.remove("shake-animation");
      void walletCard.offsetWidth;
      walletCard.classList.add("shake-animation");
    } else {
      playSound("coin");
    }
  } else {
    state.currentBalance += delta;
    state.transactions.push({ day: state.day, name, delta, type });
    spawnFloatingDelta(delta);
    playSound("bonus");
  }

  updateUI(prevBalance);
}

// 1. Klik Avatar untuk interaksi & suara
avatarContainer.addEventListener("click", () => {
  const mood = getCurrentMood();
  const lines = pokeLines[mood];
  characterCaption.textContent = lines[Math.floor(Math.random() * lines.length)];
  avatarContainer.classList.remove("avatar-poke");
  void avatarContainer.offsetWidth;
  avatarContainer.classList.add("avatar-poke");
  playSound("poke");
});

// 2. Pengali Aksi (1x, 2x, 3x)
document.querySelectorAll(".mult-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll(".mult-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    state.multiplier = parseInt(pill.dataset.mult, 10);
    updateExpenseLabels();
    playSound("poke");
  });
});

// Fungsi pemuncul notifikasi kecil (Toast)
let toastTimer;
function showToast(message) {
  let toast = document.getElementById("kosflowToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "kosflowToast";
    toast.className = "toast-alert";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

// Klik Kartu Pengeluaran
document.querySelectorAll(".expense-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    const baseName = btn.dataset.name;
    const cost = parseInt(btn.dataset.cost, 10) * state.multiplier;
    const type = btn.dataset.type;
    const label = state.multiplier > 1 ? `${baseName} (${state.multiplier}x)` : baseName;

    // Cek apakah sisa saldo cukup sebelum transaksi diproses
    if (state.currentBalance < cost) {
      if (typeof playSfx === "function") playSfx("warning");

      // Tampilkan notifikasi kecil di atas layar
      showToast(`⚠️ Saldo tidak cukup! Butuh ${formatRupiah(cost)}, sisa ${formatRupiah(state.currentBalance)}.`);

      const walletCard = document.querySelector(".wallet-card, #walletCard");
      if (walletCard) {
        walletCard.classList.remove("shake");
        void walletCard.offsetWidth;
        walletCard.classList.add("shake");
      }

      const quoteEl = document.querySelector("#characterQuote, .character-quote");
      if (quoteEl) {
        quoteEl.textContent = `"Waduh, saldo kurang! Butuh ${formatRupiah(cost)} buat ${label}, sisa uangmu tinggal ${formatRupiah(state.currentBalance)}."`;
      }

      return; // Batalkan transaksi
    }

    applyDelta(label, -cost, type);
  });
});

// 3. Tombol Mode Hemat Darurat saat saldo < 50%
saveModeBtn.addEventListener("click", () => {
  applyDelta("Mode Hemat: Masak Mie & Air Kos", -5000, "needs");
  characterCaption.textContent = '"Mantap! Hemat maksimal biar napas dompet makin panjang."';
});

// 4. Lanjut Hari (+1) + Kejadian Tak Terduga Anak Kos
document.getElementById("nextDayBtn").addEventListener("click", () => {
  if (state.day < 30) {
    state.day += 1;
  }
  playSound("poke");
  updateUI();

  // 55% peluang memunculkan kejadian tak terduga
  if (Math.random() < 0.55) {
    const ev = randomEvents[Math.floor(Math.random() * randomEvents.length)];
    state.pendingEvent = ev;
    eventBadge.textContent = ev.badge;
    eventTitle.textContent = ev.title;
    eventDesc.textContent = `${ev.desc} (${ev.delta > 0 ? "+" : "-"}${formatRupiah(Math.abs(ev.delta))})`;
    eventBanner.classList.remove("hidden");
  }
});

document.getElementById("acceptEventBtn").addEventListener("click", () => {
  if (!state.pendingEvent) return;
  applyDelta(state.pendingEvent.title, state.pendingEvent.delta, state.pendingEvent.type);
  state.pendingEvent = null;
  eventBanner.classList.add("hidden");
});

document.getElementById("skipEventBtn").addEventListener("click", () => {
  state.pendingEvent = null;
  eventBanner.classList.add("hidden");
  playSound("poke");
});

// 5. Filter Riwayat & Undo Transaksi Terakhir
document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.filter = btn.dataset.filter;
    renderHistory();
  });
});

document.getElementById("undoBtn").addEventListener("click", () => {
  if (state.transactions.length === 0) return;
  const last = state.transactions.pop();
  const prevBalance = state.currentBalance;

  if (last.delta < 0) {
    const absLoss = Math.abs(last.delta);
    state.currentBalance += absLoss;
    if (last.type === "wants") state.wantsSpent = Math.max(0, state.wantsSpent - absLoss);
    else state.needsSpent = Math.max(0, state.needsSpent - absLoss);
  } else {
    state.currentBalance = Math.max(0, state.currentBalance - last.delta);
  }

  playSound("undo");
  updateUI(prevBalance);
});

// Preset Anggaran Awal & Reset
document.querySelectorAll(".pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");

    const budget = parseInt(pill.dataset.budget, 10);
    state.initialBudget = budget;
    state.currentBalance = budget;
    state.day = 1;
    state.wantsSpent = 0;
    state.needsSpent = 0;
    state.transactions = [];
    state.pendingEvent = null;
    eventBanner.classList.add("hidden");
    playSound("poke");
    updateUI(budget);
  });
});

document.getElementById("resetBtn").addEventListener("click", () => {
  const prev = state.currentBalance;
  state.currentBalance = state.initialBudget;
  state.day = 1;
  state.wantsSpent = 0;
  state.needsSpent = 0;
  state.transactions = [];
  state.pendingEvent = null;
  eventBanner.classList.add("hidden");
  playSound("undo");
  updateUI(prev);
});

// Toggle SFX & Ambience
const soundToggleBtn = document.getElementById("soundToggleBtn");
soundToggleBtn.addEventListener("click", () => {
  state.soundEnabled = !state.soundEnabled;
  document.getElementById("soundIcon").textContent = state.soundEnabled ? "🔊" : "🔇";
  soundToggleBtn.querySelector(".btn-label").textContent = state.soundEnabled ? "SFX: ON" : "SFX: OFF";
});

document.getElementById("ambientToggleBtn").addEventListener("click", toggleAmbient);

// Modal Video Tips
const videoModal = document.getElementById("videoModal");
const tipsVideo = document.getElementById("tipsVideo");
const videoSource = document.getElementById("videoSource");
const videoFallback = document.getElementById("videoFallback");

videoSource.addEventListener("error", () => {
  tipsVideo.classList.add("hidden");
  videoFallback.classList.remove("hidden");
});

tipsVideo.addEventListener("loadedmetadata", () => {
  tipsVideo.classList.remove("hidden");
  videoFallback.classList.add("hidden");
});

document.getElementById("openVideoBtn").addEventListener("click", () => {
  videoModal.classList.remove("hidden");
});

document.getElementById("closeVideoBtn").addEventListener("click", () => {
  videoModal.classList.add("hidden");
  tipsVideo.pause();
});

videoModal.addEventListener("click", (e) => {
  if (e.target === videoModal) {
    videoModal.classList.add("hidden");
    tipsVideo.pause();
  }
});

// Inisialisasi
updateExpenseLabels();
updateUI();