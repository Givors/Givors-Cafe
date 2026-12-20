    const SAVE_KEY = 'givors_cafe_save_v6';
    const SESSION_DURATION = 300; // 5 minutes (300 seconds)

    /* ---------- 1. AMBIENT AUDIO SYNTHESIZER ---------- */
    const AudioEngine = {
      ctx: null, nodes: {}, volumes: { rain: 0, lofi: 0, cafe: 0, cricket: 0 },
      lofiInt: null, crickInt: null,
      init() {
        try {
          if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
          if (this.ctx.state === 'suspended') this.ctx.resume();
        } catch (e) {}
      },
      playClick(freq = 520, type = 'sine', dur = 0.07) {
        try {
          this.init();
          if (!this.ctx) return;
          const o = this.ctx.createOscillator(), g = this.ctx.createGain();
          o.type = type;
          o.frequency.setValueAtTime(freq, this.ctx.currentTime);
          o.frequency.exponentialRampToValueAtTime(freq * 1.3, this.ctx.currentTime + dur);
          g.gain.setValueAtTime(0.07, this.ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
          o.connect(g); g.connect(this.ctx.destination);
          o.start(); o.stop(this.ctx.currentTime + dur);
        } catch (e) {}
      },
      playSuccess() {
        this.playClick(523.25, 'triangle', 0.1);
        setTimeout(() => this.playClick(659.25, 'triangle', 0.1), 80);
        setTimeout(() => this.playClick(783.99, 'triangle', 0.18), 160);
      },
      playError() { this.playClick(200, 'sawtooth', 0.16); },
      setVolume(ch, val) {
        this.init();
        const num = parseInt(val, 10);
        this.volumes[ch] = num / 100;
        const lbl = document.getElementById(`vol-${ch}-val`);
        if (lbl) lbl.textContent = `${num}%`;
        if (ch === 'rain') this.noise('rain', 850, 'lowpass', 0.15);
        if (ch === 'cafe') this.noise('cafe', 450, 'bandpass', 0.2);
        if (ch === 'lofi') this.lofi();
        if (ch === 'cricket') this.cricket();
      },
      noise(key, freq, type, maxG) {
        if (!this.ctx) return;
        const v = this.volumes[key];
        if (v > 0 && !this.nodes[key]) {
          const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
          const src = this.ctx.createBufferSource();
          src.buffer = buf; src.loop = true;
          const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
          const g = this.ctx.createGain(); g.gain.value = v * maxG;
          src.connect(f); f.connect(g); g.connect(this.ctx.destination); src.start();
          this.nodes[key] = { src, g };
        } else if (this.nodes[key]) {
          this.nodes[key].g.gain.setTargetAtTime(v * maxG, this.ctx.currentTime, 0.1);
        }
      },
      lofi() {
        if (!this.ctx) return;
        if (this.volumes.lofi > 0 && !this.lofiInt) {
          const chords = [[261.6,329.6,392,493.8],[220,261.6,329.6,392],[174.6,220,261.6,329.6],[196,246.9,293.6,349.2]];
          let s = 0;
          const play = () => {
            if (this.volumes.lofi <= 0) return;
            const c = chords[s++ % chords.length];
            c.forEach(fq => {
              const o = this.ctx.createOscillator(), g = this.ctx.createGain();
              o.type = 'sine'; o.frequency.value = fq;
              const n = this.ctx.currentTime;
              g.gain.setValueAtTime(0.001, n);
              g.gain.linearRampToValueAtTime(this.volumes.lofi * 0.038, n + 0.3);
              g.gain.exponentialRampToValueAtTime(0.0008, n + 2.2);
              o.connect(g); g.connect(this.ctx.destination);
              o.start(n); o.stop(n + 2.3);
            });
          };
          play();
          this.lofiInt = setInterval(play, 2400);
        } else if (this.volumes.lofi <= 0 && this.lofiInt) {
          clearInterval(this.lofiInt); this.lofiInt = null;
        }
      },
      cricket() {
        if (!this.ctx) return;
        if (this.volumes.cricket > 0 && !this.crickInt) {
          this.crickInt = setInterval(() => {
            if (this.volumes.cricket <= 0) return;
            const n = this.ctx.currentTime;
            [0, 0.08, 0.16].forEach(off => {
              const o = this.ctx.createOscillator(), g = this.ctx.createGain();
              o.type = 'sine'; o.frequency.setValueAtTime(4200, n + off);
              g.gain.setValueAtTime(0.001, n + off);
              g.gain.linearRampToValueAtTime(this.volumes.cricket * 0.025, n + off + 0.02);
              g.gain.exponentialRampToValueAtTime(0.0001, n + off + 0.06);
              o.connect(g); g.connect(this.ctx.destination);
              o.start(n + off); o.stop(n + off + 0.065);
            });
          }, 1800);
        } else if (this.volumes.cricket <= 0 && this.crickInt) {
          clearInterval(this.crickInt); this.crickInt = null;
        }
      }
    };

    /* ---------- 2. COMPLETE 32-ITEM INDONESIAN CAFE MENU ---------- */
    const CATALOG_ITEMS = [
      { id: 'roti',         name: 'Roti',           code: 'ROTI',   icon: '🍞', fairPrice: 12000, sessions: ['pagi', 'sore'] },
      { id: 'bubur_ayam',   name: 'Bubur Ayam',     code: 'BUBUR',  icon: '🥣', fairPrice: 15000, sessions: ['pagi'] },
      { id: 'sereal',       name: 'Sereal',         code: 'SEREAL', icon: '🥣', fairPrice: 11000, sessions: ['pagi'] },
      { id: 'biskuit',      name: 'Biskuit',        code: 'BISKUIT',icon: '🍪', fairPrice: 10000, sessions: ['pagi', 'sore'] },
      { id: 'sandwich',     name: 'Sandwich',       code: 'SANDW',  icon: '🥪', fairPrice: 16000, sessions: ['pagi'] },
      { id: 'buah_potong',  name: 'Buah Potong',    code: 'BUAH',   icon: '🍉', fairPrice: 11000, sessions: ['pagi'] },

      { id: 'nasi',         name: 'Nasi',           code: 'NASI',   icon: '🍛', fairPrice: 18000, sessions: ['siang', 'malam'] },
      { id: 'ayam',         name: 'Ayam',           code: 'AYAM',   icon: '🍗', fairPrice: 20000, sessions: ['siang', 'malam'] },
      { id: 'daging',       name: 'Daging',         code: 'DAGING', icon: '🥩', fairPrice: 32000, sessions: ['siang', 'malam'] },
      { id: 'mie',          name: 'Mie',            code: 'MIE',    icon: '🍜', fairPrice: 16000, sessions: ['siang', 'malam'] },
      { id: 'bakso',        name: 'Bakso',          code: 'BAKSO',  icon: '🍲', fairPrice: 18000, sessions: ['siang', 'malam'] },
      { id: 'kentang',      name: 'Kentang Goreng', code: 'KENTANG',icon: '🍟', fairPrice: 13000, sessions: ['siang', 'sore'] },
      { id: 'burger',       name: 'Burger',         code: 'BURGER', icon: '🍔', fairPrice: 22000, sessions: ['siang'] },
      { id: 'pizza',        name: 'Pizza',          code: 'PIZZA',  icon: '🍕', fairPrice: 25000, sessions: ['siang'] },
      { id: 'sayur_rebus',  name: 'Sayur Rebus',    code: 'SAYUR',  icon: '🥦', fairPrice: 12000, sessions: ['siang'] },
      { id: 'seafood',      name: 'Seafood',        code: 'SEAFOOD',icon: '🦐', fairPrice: 30000, sessions: ['siang', 'malam'] },

      { id: 'puding',       name: 'Puding',         code: 'PUDING', icon: '🍮', fairPrice: 11000, sessions: ['sore', 'malam'] },
      { id: 'sosis',        name: 'Sosis',          code: 'SOSIS',  icon: '🌭', fairPrice: 13000, sessions: ['sore', 'malam'] },
      { id: 'permen_kapas', name: 'Permen Kapas',   code: 'PERMEN', icon: '☁️', fairPrice: 9000,  sessions: ['sore'] },
      { id: 'dimsum',       name: 'Dimsum',         code: 'DIMSUM', icon: '🥟', fairPrice: 17000, sessions: ['sore', 'malam'] },
      { id: 'bakpau',       name: 'Bakpau',         code: 'BAKPAU', icon: '🥯', fairPrice: 10000, sessions: ['sore', 'malam'] },

      { id: 'teh',          name: 'Teh',            code: 'TEH',    icon: '🧋', fairPrice: 9000,  sessions: ['pagi', 'siang', 'sore', 'malam'] },
      { id: 'kopi',         name: 'Kopi',           code: 'KOPI',   icon: '☕', fairPrice: 10000, sessions: ['pagi', 'sore', 'malam'] },
      { id: 'susu',         name: 'Susu',           code: 'SUSU',   icon: '🥛', fairPrice: 10000, sessions: ['pagi', 'malam'] },
      { id: 'es_batu',      name: 'Es Batu',        code: 'ESBATU', icon: '🧊', fairPrice: 4000,  sessions: ['siang'] },
      { id: 'jahe',         name: 'Jahe',           code: 'JAHE',   icon: '🫚', fairPrice: 11000, sessions: ['malam'] },
      { id: 'lemon',        name: 'Lemon',          code: 'LEMON',  icon: '🍋', fairPrice: 10000, sessions: ['siang', 'sore'] },
      { id: 'air_putih',    name: 'Air Putih',      code: 'AIR',    icon: '💧', fairPrice: 5000,  sessions: ['pagi', 'siang', 'malam'] },
      { id: 'soda',         name: 'Soda',           code: 'SODA',   icon: '🥤', fairPrice: 12000, sessions: ['siang', 'sore'] },
      { id: 'yogurt',       name: 'Yogurt',         code: 'YOGURT', icon: '🍨', fairPrice: 13000, sessions: ['sore'] },
      { id: 'jus_buah',     name: 'Jus Buah',       code: 'JUS',    icon: '🥭', fairPrice: 13000, sessions: ['siang', 'sore'] },
      { id: 'air_isotonik', name: 'Air Isotonik',   code: 'ISOTON', icon: '⚡', fairPrice: 10000, sessions: ['siang'] }
    ];

    /* ---------- 3. CURHAT PROMPTS & SENTIMENT DICTIONARY ---------- */
    const CURHAT_LINES = [
      'Skripsiku direvisi terus hari ini, rasanya capek banget...',
      'Kerjaan di kantor numpuk banget, untung mampir ke sini.',
      'Hujan begini bikin keinget seseorang yang sudah jauh.',
      'Hari ini aku gagal presentasi di depan bos, agak down nih.',
      'Lagi bingung mau lanjut kerja atau kuliah lagi ya...',
      'Dompet lagi tipis banget akhir bulan, tapi tetap pengen ngopi.'
    ];

    const POSITIVE_WORDS = [
      'semangat', 'sabar', 'keren', 'hebat', 'gapapa', 'gakpapa', 'tenang', 'bisa',
      'kuat', 'semoga', 'maaf', 'terima kasih', 'makasih', 'selamat', 'bagus',
      'mantap', 'pelan', 'istirahat', 'nikmati', 'senang', 'bahagia', 'lancar',
      'sukses', 'jangan menyerah', 'baik', 'hangat', 'lucu', 'oke', 'sip'
    ];

    const NEGATIVE_WORDS = [
      'bodoh', 'jelek', 'bodo', 'males', 'gatau', 'ribet', 'pergi', 'diem',
      'bacot', 'lebay', 'dasar', 'payah', 'malas', 'benci', 'salahmu', 'tolol',
      'goblok', 'anjing', 'bangsat', 'berisik', 'gangguan', 'gak peduli', 'masa bodo',
      'cengeng', 'lemah', 'nyebelin', 'keluar', 'sial'
    ];

    function analyzeSentiment(text) {
      const lower = text.toLowerCase().trim();
      if (!lower) return 'neutral';
      const hasNeg = NEGATIVE_WORDS.some(w => lower.includes(w));
      if (hasNeg) return 'negative';
      const hasPos = POSITIVE_WORDS.some(w => lower.includes(w));
      if (hasPos) return 'positive';
      return 'neutral';
    }

    /* ---------- 4. 6 MULTI-LEVEL UPGRADES (LV 1 TO LV 5) ---------- */
    const UPGRADE_DEFS = [
      { id: 'plant',      name: 'Tanaman Monstera',    icon: '🪴', baseCost: 35000, desc: 'Kesabaran tamu turun lebih lambat',      buffUnit: '-% drain/Lv' },
      { id: 'chalkboard', name: 'Papan Tulis Kapur',   icon: '📋', baseCost: 40000, desc: 'Toleransi harga menu lebih tinggi',      buffUnit: '+% toleransi/Lv' },
      { id: 'keyboard',   name: 'Keyboard Mekanik',    icon: '⌨️', baseCost: 45000, desc: 'Bonus kas setiap pesanan selesai ketik', buffUnit: '+Rp 1.500/Lv' },
      { id: 'espresso',   name: 'Mesin Kopi Espresso', icon: '☕', baseCost: 55000, desc: 'Pengali tip pelanggan makin besar',      buffUnit: '+20% tip/Lv' },
      { id: 'lamp',       name: 'Lampu Gantung Hangat',icon: '💡', baseCost: 50000, desc: 'Bonus tip saat menanggapi curhat',       buffUnit: '+Rp 2.000/Lv' },
      { id: 'bookshelf',  name: 'Rak Buku Cozy',       icon: '📚', baseCost: 60000, desc: 'Bonus reputasi per tamu puas',           buffUnit: '+1 rep/Lv' }
    ];

    const CUSTOMER_ARCHETYPES = [
      { id: 1, name: 'Raka (Mahasiswa)', avatar: '🧑‍💻', trait: 'Sabar', patienceMod: 1.2, tipChance: 0.3, priceTol: 1.15, groupBias: 'solo' },
      { id: 2, name: 'Bu Sari (Arisan)', avatar: '👩‍🦱', trait: 'Rombongan', patienceMod: 0.9, tipChance: 0.4, priceTol: 1.25, groupBias: 'group' },
      { id: 3, name: 'Pak Budi (Kantor)', avatar: '👨‍💼', trait: 'Tepat Waktu', patienceMod: 0.85, tipChance: 0.3, priceTol: 1.2, groupBias: 'solo' },
      { id: 4, name: 'Clara (Vlogger)', avatar: '🤳', trait: 'Bonus Rep!', patienceMod: 0.9, tipChance: 0.5, priceTol: 1.4, groupBias: 'solo', isVlogger: true },
      { id: 5, name: 'Kakek Darmo', avatar: '👴', trait: 'Sangat Sabar', patienceMod: 1.4, tipChance: 0.35, priceTol: 1.05, groupBias: 'solo' },
      { id: 6, name: 'Sultan Malik', avatar: '🤵', trait: 'Tip Besar', patienceMod: 1.0, tipChance: 0.9, priceTol: 1.6, groupBias: 'solo', bigTipper: true },
      { id: 7, name: 'Pak Slamet (Musafir)', avatar: '🧺', trait: 'Minta Gratis', patienceMod: 1.3, tipChance: 0, priceTol: 1.0, groupBias: 'solo', isCharity: true },
      { id: 8, name: 'Bang Jago (Kurir)', avatar: '🛵', trait: 'Takeaway', patienceMod: 0.85, tipChance: 0.25, priceTol: 1.1, groupBias: 'takeaway' },
      { id: 9, name: 'Dinda (SMA)', avatar: '👧', trait: 'Hemat', patienceMod: 1.1, tipChance: 0.2, priceTol: 1.0, groupBias: 'group' },
      { id: 10, name: 'Mbak Maya', avatar: '👩‍🎨', trait: 'Ramah', patienceMod: 1.15, tipChance: 0.45, priceTol: 1.25, groupBias: 'solo' }
    ];

    const SESSIONS = ['pagi', 'siang', 'sore', 'malam'];
    const SESSION_META = {
      pagi:  { label: 'Sesi Pagi',  icon: '🌅', sky: 'sky-pagi' },
      siang: { label: 'Sesi Siang', icon: '☀️', sky: 'sky-siang' },
      sore:  { label: 'Sesi Sore',  icon: '🌇', sky: 'sky-sore' },
      malam: { label: 'Sesi Malam', icon: '🌙', sky: 'sky-malam' }
    };

    /* ---------- 5. MAIN GAME ENGINE ---------- */
    const Game = {
      state: {
        day: 1,
        startSessionPref: 'pagi',
        currentSessionIdx: 0,
        money: 150000,
        reputation: 50,
        secretCode: 'GIVORS26',
        charityBonusCustomers: 0,
        items: [],
        upgrades: [],
        tables: [
          { id: 1, name: 'Jendela 1', cap: 2, status: 'clean', occupant: null, timer: 0 },
          { id: 2, name: 'Jendela 2', cap: 2, status: 'clean', occupant: null, timer: 0 },
          { id: 3, name: 'Tengah 3',  cap: 4, status: 'clean', occupant: null, timer: 0 },
          { id: 4, name: 'Tengah 4',  cap: 4, status: 'clean', occupant: null, timer: 0 }
        ],
        sessionStats: { income: 0, customers: 0, charity: 0 }
      },

      runtime: {
        sessionTimeLeft: SESSION_DURATION,
        loopInterval: null,
        spawnTimeout: null,
        currentCustomer: null,
        step: 'idle', // idle | charity | seating | typing | curhat | payment
        smallTalkAsked: false,
        selectedTableId: null,
        typingIndex: 0,
        curhatDone: false,
        voucherApplied: false,
        discountAmount: 0,
        finalBill: 0,
        cashGiven: 0,
        changeExpected: 0,
        orderBag: [],
        checkedExtras: { alatMakan: false, tisu: false, takeaway: false }
      },

      init() {
        this.state.items = CATALOG_ITEMS.map(i => ({ ...i, price: i.fairPrice }));
        this.state.upgrades = UPGRADE_DEFS.map(u => ({ ...u, level: 0 }));
        try {
          if (localStorage.getItem(SAVE_KEY)) {
            document.getElementById('btn-continue').disabled = false;
          }
        } catch (e) {}
      },

      getUpgradeLevel(id) {
        const u = this.state.upgrades.find(x => x.id === id);
        return u ? u.level : 0;
      },

      getUpgradeCost(u) {
        return Math.round(u.baseCost * Math.pow(1.65, u.level));
      },

      getSessionItems(key = SESSIONS[this.state.currentSessionIdx]) {
        return this.state.items.filter(i => i.sessions.includes(key));
      },

      getPriceStatus(item) {
        const ratio = item.price / item.fairPrice;
        if (ratio <= 0.85) return { label: 'Murah', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
        if (ratio <= 1.2)  return { label: 'Wajar', badge: 'bg-[#DCE8D8] text-[#4A6B4E] border-[#7A9E7E]' };
        return { label: 'Mahal', badge: 'bg-rose-100 text-rose-700 border-rose-300' };
      },

      // Shuffle Bag guarantees EVERY single item in the active session is ordered before repeating
      refillOrderBag(sessionKey) {
        const bag = [...this.getSessionItems(sessionKey)];
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        this.runtime.orderBag = bag;
      },

      drawNextOrderItem(sessionKey) {
        if (!this.runtime.orderBag || this.runtime.orderBag.length === 0) {
          this.refillOrderBag(sessionKey);
        }
        return this.runtime.orderBag.pop();
      },

      setStartTime(timeKey) {
        AudioEngine.playClick(600);
        this.state.startSessionPref = timeKey;
        document.getElementById('menu-window').className = `sky-window sky-${timeKey} w-full h-32 rounded-3xl border-4 border-[#5D3F28] shadow-inner mb-5 flex items-end justify-center pb-2.5 relative`;
        document.querySelectorAll('#option-time-buttons button').forEach(btn => {
          btn.className = btn.dataset.time === timeKey
            ? 'btn-bouncy py-2 rounded-xl border-2 font-display font-bold text-xs bg-[#7A9E7E] text-white border-[#4A6B4E]'
            : 'btn-bouncy py-2 rounded-xl border-2 font-display font-bold text-xs bg-[#F4EBE0] text-[#4A3321] border-[#D7C2A8]';
        });
      },

      startNewGame() {
        AudioEngine.playSuccess();
        const codeInput = document.getElementById('input-secret-setup').value.trim().toUpperCase();
        this.state.secretCode = codeInput || 'GIVORS26';
        this.state.day = 1;
        this.state.money = 150000;
        this.state.reputation = 50;
        this.state.charityBonusCustomers = 0;
        this.state.currentSessionIdx = SESSIONS.indexOf(this.state.startSessionPref);
        this.state.items = CATALOG_ITEMS.map(i => ({ ...i, price: i.fairPrice }));
        this.state.upgrades = UPGRADE_DEFS.map(u => ({ ...u, level: 0 }));
        this.resetTables();
        this.beginSession();
      },

      continueGame() {
        try {
          const raw = localStorage.getItem(SAVE_KEY);
          if (!raw) return;
          AudioEngine.playSuccess();
          this.state = JSON.parse(raw);
          this.resetTables();
          this.beginSession();
          UI.toast('Save v6 berhasil dimuat!', 'success');
        } catch (e) {
          UI.toast('Gagal memuat save.', 'error');
        }
      },

      saveToLocal() {
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
          document.getElementById('btn-continue').disabled = false;
          UI.toast('Progres tersimpan!', 'success');
        } catch (e) {}
      },

      resetTables() {
        this.state.tables.forEach(t => { t.status = 'clean'; t.occupant = null; t.timer = 0; });
      },

      beginSession() {
        UI.showScreen('screen-game');
        const key = SESSIONS[this.state.currentSessionIdx];
        const meta = SESSION_META[key];

        this.state.sessionStats = { income: 0, customers: 0, charity: 0 };
        this.runtime.sessionTimeLeft = SESSION_DURATION;
        this.runtime.currentCustomer = null;
        this.runtime.step = 'idle';
        this.refillOrderBag(key);

        document.getElementById('game-window').className = `sky-window ${meta.sky} rounded-3xl border-4 border-[#5D3F28] shadow-lg p-4 min-h-[295px] flex flex-col justify-between relative`;
        document.getElementById('window-stars').classList.toggle('hidden', key !== 'malam');
        document.getElementById('hud-session-icon').textContent = meta.icon;
        document.getElementById('hud-session-name').textContent = meta.label;
        document.getElementById('weather-icon').textContent = key === 'malam' ? '✨' : '☀️';
        document.getElementById('weather-text').textContent = key === 'malam' ? 'Malam Berbintang' : 'Cerah Hangat';

        this.updateTimerDisplay();
        this.updateHUD();
        UI.renderTables();
        UI.renderActiveMenuPills();
        UI.renderCustomerStage();
        UI.renderPOS();

        clearInterval(this.runtime.loopInterval);
        this.runtime.loopInterval = setInterval(() => this.tick(), 1000);
        clearTimeout(this.runtime.spawnTimeout);
        this.runtime.spawnTimeout = setTimeout(() => this.spawnCustomer(), 900);
      },

      updateTimerDisplay() {
        const m = String(Math.floor(this.runtime.sessionTimeLeft / 60)).padStart(2, '0');
        const s = String(this.runtime.sessionTimeLeft % 60).padStart(2, '0');
        document.getElementById('hud-timer').textContent = `${m}:${s}`;
      },

      tick() {
        this.runtime.sessionTimeLeft = Math.max(0, this.runtime.sessionTimeLeft - 1);
        this.updateTimerDisplay();

        let tableChanged = false;
        this.state.tables.forEach(t => {
          if (t.status === 'occupied') {
            t.timer--;
            if (t.timer <= 0) {
              t.status = 'dirty'; t.occupant = null; tableChanged = true;
              UI.toast(`${t.name} perlu dilap!`, 'info');
            }
          }
        });
        if (tableChanged) UI.renderTables();

        if (this.runtime.currentCustomer && this.runtime.step !== 'idle') {
          const plantLv = this.getUpgradeLevel('plant');
          const drainBase = Math.max(0.7, 2.0 - plantLv * 0.22);
          const drain = drainBase / this.runtime.currentCustomer.archetype.patienceMod;
          this.runtime.currentCustomer.patience = Math.max(0, this.runtime.currentCustomer.patience - drain);
          UI.updatePatienceBar();
          if (this.runtime.currentCustomer.patience <= 0) {
            AudioEngine.playError();
            UI.toast(`${this.runtime.currentCustomer.archetype.name} pergi karena lama menunggu!`, 'error');
            this.state.reputation = Math.max(0, this.state.reputation - 4);
            this.finishCustomer();
          }
        }

        if (this.runtime.sessionTimeLeft <= 0) {
          this.endSessionToBreak();
        }
      },

      spawnCustomer() {
        if (this.runtime.sessionTimeLeft <= 3 || this.runtime.currentCustomer) return;
        const key = SESSIONS[this.state.currentSessionIdx];
        const menu = this.getSessionItems(key);

        const chalkLv = this.getUpgradeLevel('chalkboard');
        const tolBoost = chalkLv * 0.08;
        const avgRatio = menu.reduce((a, b) => a + b.price / b.fairPrice, 0) / menu.length;
        const arch = CUSTOMER_ARCHETYPES[Math.floor(Math.random() * CUSTOMER_ARCHETYPES.length)];

        if (!arch.isCharity && avgRatio > (arch.priceTol + tolBoost) && this.state.charityBonusCustomers <= 0) {
          UI.toast(`${arch.name} merasa harga agak mahal.`, 'error');
          this.runtime.spawnTimeout = setTimeout(() => this.spawnCustomer(), 2200);
          return;
        }
        if (this.state.charityBonusCustomers > 0) this.state.charityBonusCustomers--;

        const count = arch.isCharity ? 1 : (Math.floor(Math.random() * 4) + 1);
        const orders = [];
        for (let i = 0; i < count; i++) {
          const picked = this.drawNextOrderItem(key);
          if (picked) orders.push({ ...picked });
        }

        let partySize = 1;
        let isTakeaway = arch.groupBias === 'takeaway' && Math.random() < 0.55;
        if (!isTakeaway && !arch.isCharity) {
          if (arch.groupBias === 'group' && count >= 2) partySize = Math.floor(Math.random() * 3) + 2;
          else if (count >= 3) partySize = Math.random() < 0.35 ? 1 : (Math.floor(Math.random() * 3) + 2);
          else if (count === 2) partySize = Math.random() < 0.5 ? 1 : 2;
        }

        // Optional Extra Requests: Alat Makan, Tisu, Takeaway
        const extraReqs = {
          alatMakan: !arch.isCharity && Math.random() < 0.45,
          tisu: !arch.isCharity && Math.random() < 0.45,
          takeaway: isTakeaway
        };

        // Occasional Curhat (~40% chance)
        const hasCurhat = !arch.isCharity && Math.random() < 0.4;
        const curhatText = hasCurhat ? CURHAT_LINES[Math.floor(Math.random() * CURHAT_LINES.length)] : null;

        const totalBill = arch.isCharity ? 0 : orders.reduce((s, o) => s + o.price, 0);
        const needsVoucher = !arch.isCharity && totalBill >= 50000;

        this.runtime.currentCustomer = {
          archetype: arch,
          orders,
          partySize,
          isTakeaway,
          extraReqs,
          curhatText,
          totalBill,
          needsVoucher,
          patience: avgRatio <= 0.85 ? 100 : 94
        };

        this.runtime.smallTalkAsked = false;
        this.runtime.selectedTableId = null;
        this.runtime.typingIndex = 0;
        this.runtime.curhatDone = false;
        this.runtime.voucherApplied = false;
        this.runtime.discountAmount = 0;
        this.runtime.finalBill = totalBill;
        this.runtime.checkedExtras = { alatMakan: false, tisu: false, takeaway: false };
        this.runtime.step = arch.isCharity ? 'charity' : 'seating';

        AudioEngine.playClick(440, 'triangle', 0.12);
        UI.renderCustomerStage();
        UI.renderTables();
        UI.renderPOS();
      },

      askSmallTalk() {
        const cust = this.runtime.currentCustomer;
        if (!cust || this.runtime.smallTalkAsked) return;
        AudioEngine.playClick(640);
        this.runtime.smallTalkAsked = true;
        cust.patience = Math.min(100, cust.patience + 8);
        UI.updatePatienceBar();
        UI.renderCustomerStage();
        UI.renderPOS();
      },

      handleCharityDecision(giveFree) {
        if (giveFree) {
          AudioEngine.playSuccess();
          this.state.reputation += 6;
          this.state.charityBonusCustomers += 2;
          this.state.sessionStats.charity++;
          this.state.sessionStats.customers++;
          UI.toast('Sedekah tercatat! +6 Reputasi & +2 Tamu Ekstra!', 'success');
        } else {
          AudioEngine.playClick(340);
          UI.toast('Kamu menolak dengan sopan.', 'info');
        }
        this.updateHUD();
        this.finishCustomer();
      },

      assignTable(tableId) {
        const cust = this.runtime.currentCustomer;
        if (!cust || this.runtime.step !== 'seating') return;

        if (tableId === 'takeaway') {
          if (!cust.isTakeaway) {
            AudioEngine.playError();
            cust.patience = Math.max(0, cust.patience - 10);
            UI.toast('Tamu ingin Dine-in! Pilih meja.', 'error');
            UI.updatePatienceBar();
            return;
          }
          AudioEngine.playSuccess();
          this.runtime.selectedTableId = 'takeaway';
          this.runtime.checkedExtras.takeaway = true;
          this.runtime.step = 'typing';
          UI.renderTables();
          UI.renderPOS();
          return;
        }

        const table = this.state.tables.find(t => t.id === Number(tableId));
        if (!table) return;
        if (table.status === 'dirty') { this.cleanTable(table.id); return; }
        if (table.status !== 'clean') {
          AudioEngine.playError(); UI.toast(`${table.name} sedang terisi!`, 'error'); return;
        }
        if (cust.isTakeaway) {
          AudioEngine.playError(); UI.toast('Tamu minta Takeaway!', 'error'); return;
        }
        if (table.cap < cust.partySize) {
          AudioEngine.playError();
          cust.patience = Math.max(0, cust.patience - 12);
          UI.toast(`Kapasitas kurang! Butuh meja untuk ${cust.partySize} orang.`, 'error');
          UI.updatePatienceBar();
          return;
        }

        AudioEngine.playSuccess();
        this.runtime.selectedTableId = table.id;
        this.runtime.step = 'typing';
        UI.renderTables();
        UI.renderPOS();
      },

      cleanTable(tableId) {
        const table = this.state.tables.find(t => t.id === Number(tableId));
        if (!table || table.status !== 'dirty') return;
        AudioEngine.playClick(720);
        table.status = 'clean';
        UI.renderTables();
        UI.toast(`${table.name} bersih! ✨`, 'success');
      },

      // FIXED TYPING: Requires exact case-insensitive match AND explicit Enter/Kirim submission!
      submitOrderTyping() {
        const cust = this.runtime.currentCustomer;
        if (!cust || this.runtime.step !== 'typing') return;

        const inp = document.getElementById('pos-typing-input');
        const typed = (inp ? inp.value : '').trim().toUpperCase();
        if (!typed) {
          UI.toast('Ketik nama atau kode menu terlebih dahulu!', 'info');
          return;
        }

        const targetOrder = cust.orders[this.runtime.typingIndex];
        if (typed === targetOrder.name.toUpperCase() || typed === targetOrder.code.toUpperCase()) {
          AudioEngine.playSuccess();
          cust.patience = Math.min(100, cust.patience + 4);
          UI.updatePatienceBar();
          this.runtime.typingIndex++;

          if (this.runtime.typingIndex >= cust.orders.length) {
            if (cust.curhatText && !this.runtime.curhatDone) {
              this.runtime.step = 'curhat';
              UI.toast('Tamu sedang curhat nih, coba balas!', 'info');
            } else {
              this.preparePaymentStep();
            }
          }
          UI.renderPOS();
        } else {
          AudioEngine.playError();
          cust.patience = Math.max(0, cust.patience - 5);
          UI.updatePatienceBar();
          UI.toast(`Belum tepat! Ketik "${targetOrder.name}" atau "${targetOrder.code}".`, 'error');
        }
      },

      // FREE-REPLY CURHAT WITH INDONESIAN SENTIMENT DETECTION
      submitCurhatReply() {
        const cust = this.runtime.currentCustomer;
        if (!cust || this.runtime.step !== 'curhat') return;
        const inp = document.getElementById('pos-curhat-input');
        const reply = (inp ? inp.value : '').trim();
        if (!reply) {
          UI.toast('Tulis balasan dulu untuk tamu ya!', 'info');
          return;
        }

        const sentiment = analyzeSentiment(reply);
        this.runtime.curhatDone = true;

        if (sentiment === 'negative') {
          AudioEngine.playError();
          this.state.reputation = Math.max(0, this.state.reputation - 5);
          UI.toast('Balasanmu menyakiti hati tamu! Mereka batal beli dan pergi.', 'error');
          this.updateHUD();
          this.finishCustomer();
          return;
        }

        AudioEngine.playSuccess();
        if (sentiment === 'positive') {
          const lampBonus = 2000 * this.getUpgradeLevel('lamp');
          const curhatTip = 5000 + lampBonus;
          this.state.money += curhatTip;
          this.state.sessionStats.income += curhatTip;
          this.state.reputation += 3;
          cust.patience = Math.min(100, cust.patience + 15);
          UI.toast(`Balasan hangat! Tamu senang & memberi tip +Rp ${curhatTip.toLocaleString('id-ID')}`, 'success');
        } else {
          cust.patience = Math.min(100, cust.patience + 6);
          UI.toast('Tamu menghargai kamu sudah mau mendengarkan.', 'info');
        }

        this.updateHUD();
        this.preparePaymentStep();
        UI.renderPOS();
      },

      toggleExtraRequest(key) {
        AudioEngine.playClick(600);
        this.runtime.checkedExtras[key] = !this.runtime.checkedExtras[key];
      },

      preparePaymentStep() {
        const cust = this.runtime.currentCustomer;
        this.runtime.step = 'payment';
        this.recalculateBill();
      },

      recalculateBill() {
        const cust = this.runtime.currentCustomer;
        if (!cust) return;
        const discount = this.runtime.voucherApplied ? Math.round(cust.totalBill * 0.2) : 0;
        this.runtime.discountAmount = discount;
        this.runtime.finalBill = cust.totalBill - discount;

        const bill = this.runtime.finalBill;
        const payOptions = [bill, Math.ceil(bill / 10000) * 10000, Math.ceil(bill / 50000) * 50000, 100000];
        const valid = payOptions.filter(p => p >= bill);
        this.runtime.cashGiven = valid[Math.floor(Math.random() * valid.length)];
        this.runtime.changeExpected = this.runtime.cashGiven - bill;
      },

      // WORKING 20% VOUCHER DISCOUNT
      applyVoucherCode() {
        const cust = this.runtime.currentCustomer;
        if (!cust || this.runtime.voucherApplied) return;
        if (!cust.needsVoucher) {
          UI.toast('Voucher hanya berlaku untuk belanja ≥ Rp 50.000.', 'info');
          return;
        }
        const inp = document.getElementById('pos-voucher-input');
        const code = (inp ? inp.value : '').trim().toUpperCase();
        if (code === this.state.secretCode) {
          AudioEngine.playSuccess();
          this.runtime.voucherApplied = true;
          this.recalculateBill();
          this.state.reputation += 3;
          UI.toast(`VOUCHER -20% AKTIF! Diskon Rp ${this.runtime.discountAmount.toLocaleString('id-ID')}`, 'success');
          UI.renderPOS();
        } else {
          AudioEngine.playError();
          UI.toast('Kode rahasia salah!', 'error');
        }
      },

      peekSecretCode() {
        AudioEngine.playClick(320);
        UI.toast(`Kode Rahasiamu: [ ${this.state.secretCode} ]`, 'info');
        if (this.runtime.currentCustomer) {
          this.runtime.currentCustomer.patience = Math.max(0, this.runtime.currentCustomer.patience - 8);
          UI.updatePatienceBar();
        }
      },

      submitPayment(changeInputVal) {
        const cust = this.runtime.currentCustomer;
        if (!cust || this.runtime.step !== 'payment') return;
        const userChange = parseInt(changeInputVal || '0', 10);
        if (userChange !== this.runtime.changeExpected) {
          AudioEngine.playError();
          cust.patience = Math.max(0, cust.patience - 12);
          UI.updatePatienceBar();
          UI.toast('Nominal kembalian belum tepat!', 'error');
          return;
        }

        // Evaluate extra requests (Alat Makan, Tisu, Takeaway)
        let extraBonus = 0;
        let missedAny = false;
        if (cust.extraReqs.alatMakan) {
          if (this.runtime.checkedExtras.alatMakan) extraBonus += 2000;
          else missedAny = true;
        }
        if (cust.extraReqs.tisu) {
          if (this.runtime.checkedExtras.tisu) extraBonus += 1500;
          else missedAny = true;
        }
        if (cust.extraReqs.takeaway) {
          if (this.runtime.checkedExtras.takeaway) extraBonus += 1000;
          else missedAny = true;
        }

        const espressoLv = this.getUpgradeLevel('espresso');
        const tipMult = 1 + espressoLv * 0.2;
        let tip = 0;
        if (!missedAny && Math.random() < cust.archetype.tipChance && cust.patience > 45) {
          tip = Math.round((cust.archetype.bigTipper ? 15000 : 5000) * tipMult);
        }

        const kbBonus = 1500 * this.getUpgradeLevel('keyboard');
        const totalEarned = this.runtime.finalBill + tip + kbBonus + extraBonus;

        this.state.money += totalEarned;
        this.state.sessionStats.income += totalEarned;
        this.state.sessionStats.customers++;

        let repGain = missedAny ? 0 : (cust.patience > 60 ? 3 : 1);
        repGain += this.getUpgradeLevel('bookshelf');
        if (cust.archetype.isVlogger && cust.patience > 50 && !missedAny) repGain += 5;
        this.state.reputation += repGain;

        if (this.runtime.selectedTableId && this.runtime.selectedTableId !== 'takeaway') {
          const tbl = this.state.tables.find(t => t.id === this.runtime.selectedTableId);
          if (tbl) { tbl.status = 'occupied'; tbl.occupant = cust.archetype.avatar; tbl.timer = 18; }
        }

        AudioEngine.playSuccess();
        let msg = `Lunas! +Rp ${totalEarned.toLocaleString('id-ID')}`;
        if (missedAny) msg += ' (Permintaan ekstra terlewat!)';
        UI.toast(msg, missedAny ? 'info' : 'success');

        this.updateHUD();
        UI.renderTables();
        this.finishCustomer();
      },

      finishCustomer() {
        this.runtime.currentCustomer = null;
        this.runtime.step = 'idle';
        UI.renderCustomerStage();
        UI.renderTables();
        UI.renderPOS();
        clearTimeout(this.runtime.spawnTimeout);
        this.runtime.spawnTimeout = setTimeout(() => this.spawnCustomer(), 1300);
      },

      forceEndSession() {
        AudioEngine.playClick();
        this.endSessionToBreak();
      },

      // AUTO-CASH ACTIVE ORDER ON SESSION END
      endSessionToBreak() {
        clearInterval(this.runtime.loopInterval);
        clearTimeout(this.runtime.spawnTimeout);

        const activeCust = this.runtime.currentCustomer;
        if (activeCust && !activeCust.archetype.isCharity && this.runtime.step !== 'idle') {
          const autoAmount = this.runtime.finalBill > 0 ? this.runtime.finalBill : activeCust.totalBill;
          if (autoAmount > 0) {
            this.state.money += autoAmount;
            this.state.sessionStats.income += autoAmount;
            this.state.sessionStats.customers++;
            UI.toast(`Sesi selesai! Uang pesanan aktif otomatis masuk: Rp ${autoAmount.toLocaleString('id-ID')}`, 'success');
          }
        }
        this.runtime.currentCustomer = null;

        const prevSession = SESSIONS[this.state.currentSessionIdx];
        this.state.currentSessionIdx = (this.state.currentSessionIdx + 1) % SESSIONS.length;
        if (prevSession === 'malam') this.state.day++;

        const nextKey = SESSIONS[this.state.currentSessionIdx];
        const nextMeta = SESSION_META[nextKey];

        document.getElementById('break-money').textContent = `Rp ${this.state.money.toLocaleString('id-ID')}`;
        document.getElementById('stat-session-income').textContent = `Rp ${this.state.sessionStats.income.toLocaleString('id-ID')}`;
        document.getElementById('stat-session-customers').textContent = `${this.state.sessionStats.customers}`;
        document.getElementById('stat-session-charity').textContent = `${this.state.sessionStats.charity}`;
        document.getElementById('stat-next-session').textContent = `${nextMeta.label.replace('Sesi ', '')} ${nextMeta.icon}`;

        this.saveToLocal();
        UI.renderBreakMenu();
        UI.renderBreakUpgrades();
        UI.showScreen('screen-break');
      },

      startNextSession() {
        AudioEngine.playSuccess();
        this.beginSession();
      },

      updatePrice(itemId, delta) {
        const item = this.state.items.find(i => i.id === itemId);
        if (!item) return;
        AudioEngine.playClick(580);
        item.price = Math.max(2000, item.price + delta);
        UI.renderBreakMenu();
      },

      buyUpgrade(id) {
        const upg = this.state.upgrades.find(u => u.id === id);
        if (!upg || upg.level >= 5) return;
        const cost = this.getUpgradeCost(upg);
        if (this.state.money < cost) {
          AudioEngine.playError();
          UI.toast('Saldo kas belum cukup!', 'error');
          return;
        }
        AudioEngine.playSuccess();
        this.state.money -= cost;
        upg.level++;
        document.getElementById('break-money').textContent = `Rp ${this.state.money.toLocaleString('id-ID')}`;
        UI.renderBreakUpgrades();
        UI.toast(`${upg.name} naik ke Level ${upg.level}!`, 'success');
      },

      updateHUD() {
        document.getElementById('hud-day').textContent = `Hari ${this.state.day}`;
        document.getElementById('hud-money').textContent = `Rp ${this.state.money.toLocaleString('id-ID')}`;
        document.getElementById('hud-rep').textContent = `★ ${this.state.reputation}`;
        document.getElementById('decor-badges').innerHTML = this.state.upgrades
          .filter(u => u.level > 0)
          .map(u => `<span class="bg-[#FFFDF9]/90 px-2 py-0.5 rounded-full text-[10px] font-bold border border-[#D7C2A8]">${u.icon}Lv${u.level}</span>`)
          .join('');
      }
    };

    /* ---------- 6. UI RENDERER ---------- */
    const UI = {
      breakMenuFilter: 'next',

      openTutorialBook() {
        AudioEngine.playClick();
        const codeEl = document.getElementById('book-secret-code');
        const setupInput = document.getElementById('input-secret-setup');
        if (codeEl) codeEl.textContent = Game.state.secretCode || (setupInput ? setupInput.value.toUpperCase() : 'GIVORS26');
        this.toggleModal('modal-tutorial-book', true);
      },

      showScreen(id) {
        ['screen-menu', 'screen-game', 'screen-break'].forEach(s => document.getElementById(s).classList.add('hidden'));
        const el = document.getElementById(id);
        el.classList.remove('hidden', 'animate-pop');
        void el.offsetWidth;
        el.classList.add('animate-pop');
      },

      returnToMenu() {
        AudioEngine.playClick();
        clearInterval(Game.runtime.loopInterval);
        clearTimeout(Game.runtime.spawnTimeout);
        Game.saveToLocal();
        this.showScreen('screen-menu');
      },

      toggleModal(id, show) {
        AudioEngine.playClick();
        document.getElementById(id).classList.toggle('hidden', !show);
      },

      toast(msg, type = 'info') {
        const box = document.getElementById('toast-container');
        const colors = {
          success: 'bg-[#4A6B4E] border-[#8BB18F] text-white',
          error: 'bg-[#9E3B33] border-[#E07A70] text-white',
          info: 'bg-[#5D3F28] border-[#C7A882] text-amber-50'
        };
        const d = document.createElement('div');
        d.className = `animate-pop px-3.5 py-2 rounded-2xl border-2 shadow-lg text-xs font-semibold pointer-events-auto ${colors[type] || colors.info}`;
        d.textContent = msg;
        box.appendChild(d);
        setTimeout(() => {
          d.style.opacity = '0'; d.style.transform = 'translateY(-8px)'; d.style.transition = 'all 0.25s ease';
          setTimeout(() => d.remove(), 260);
        }, 3200);
      },

      updatePatienceBar() {
        const cust = Game.runtime.currentCustomer;
        const bar = document.getElementById('patience-bar');
        const lbl = document.getElementById('patience-label');
        if (!cust) {
          bar.style.width = '100%'; bar.className = 'h-full bg-[#6A906E] rounded-full transition-all duration-300';
          lbl.textContent = 'Siaga'; return;
        }
        const pct = Math.round(cust.patience);
        bar.style.width = `${pct}%`; lbl.textContent = `${pct}%`;
        bar.className = pct > 55 ? 'h-full bg-[#6A906E] rounded-full' : (pct > 25 ? 'h-full bg-amber-500 rounded-full' : 'h-full bg-rose-600 rounded-full');
      },

      renderCustomerStage() {
        const stage = document.getElementById('customer-stage');
        const cust = Game.runtime.currentCustomer;
        this.updatePatienceBar();
        if (!cust) {
          stage.innerHTML = `<div class="bg-[#FFFDF9]/85 border-2 border-[#DFCBB3] rounded-2xl p-4 text-center max-w-sm mx-auto"><div class="text-2xl animate-float">🔔</div><div class="font-display font-bold text-sm text-[#4A3321]">Menunggu Pelanggan...</div></div>`;
          return;
        }
        const { archetype, orders, isTakeaway, partySize, totalBill, needsVoucher, extraReqs } = cust;
        let dialogue = '';
        if (archetype.isCharity) {
          dialogue = `"Permisi Kak... boleh minta <b>1 ${orders[0].name}</b> saja?"`;
        } else if (Game.runtime.smallTalkAsked) {
          dialogue = isTakeaway
            ? `"Ini saya <b>bungkus (Takeaway)</b> aja ya Kak!"`
            : `"Untuk <b>${partySize} orang</b>! Tolong carikan meja ya."`;
        } else {
          dialogue = `"Halo! Saya pesan ${orders.map(o => `<b>${o.name}</b>`).join(', ')} ya!"`;
        }

        const reqBadges = [];
        if (extraReqs.alatMakan) reqBadges.push('🍴 Alat Makan');
        if (extraReqs.tisu) reqBadges.push('🧻 Tisu');
        if (extraReqs.takeaway) reqBadges.push('🛍️ Takeaway');

        stage.innerHTML = `
          <div class="animate-pop bg-[#FFFDF9]/95 border-3 border-[#6E4D34] rounded-2xl p-3.5 shadow-xl">
            <div class="flex items-start gap-3">
              <div class="w-12 h-12 rounded-2xl bg-[#DCE8D8] border-2 border-[#7A9E7E] flex items-center justify-center text-3xl shrink-0">${archetype.avatar}</div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-1">
                  <h4 class="font-display font-bold text-sm sm:text-base text-[#4A3321] truncate">${archetype.name}</h4>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFE4D4] text-[#5D3F28]">${archetype.trait}</span>
                </div>
                <div class="mt-1.5 bg-[#F6EFE6] border border-[#DEC9AE] rounded-xl px-2.5 py-1.5 text-xs text-[#3D2818]">${dialogue}</div>
                <div class="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                  <div class="flex flex-wrap gap-1">
                    ${orders.map(o => `<span class="bg-white border border-[#D4BFA4] px-1.5 py-0.5 rounded-lg text-[11px] font-bold">${o.icon} ${o.name}</span>`).join('')}
                    ${!archetype.isCharity ? `<span class="bg-[#DCE8D8] text-[#4A6B4E] px-2 py-0.5 rounded-lg text-[11px] font-bold">Rp ${totalBill.toLocaleString('id-ID')}</span>` : ''}
                    ${needsVoucher ? `<span class="bg-amber-200 text-amber-900 px-2 py-0.5 rounded-lg text-[11px] font-bold">🎟️ Voucher -20%</span>` : ''}
                    ${reqBadges.map(r => `<span class="bg-sky-100 text-sky-900 border border-sky-300 px-2 py-0.5 rounded-lg text-[10px] font-bold">${r}</span>`).join('')}
                  </div>
                  ${!archetype.isCharity && !Game.runtime.smallTalkAsked ? `<button onclick="Game.askSmallTalk()" class="btn-bouncy bg-[#6A906E] text-white text-[11px] font-bold px-2.5 py-1 rounded-xl">💬 Berapa org?</button>` : ''}
                </div>
              </div>
            </div>
          </div>
        `;
      },

      renderTables() {
        const grid = document.getElementById('tables-grid');
        const panel = document.getElementById('panel-tables');
        const isSeating = Game.runtime.step === 'seating' && Game.runtime.currentCustomer && !Game.runtime.currentCustomer.isTakeaway;
        panel.classList.toggle('ring-4', Boolean(isSeating));
        panel.classList.toggle('ring-[#7A9E7E]/60', Boolean(isSeating));

        grid.innerHTML = Game.state.tables.map(t => {
          const isClean = t.status === 'clean', isDirty = t.status === 'dirty', isOcc = t.status === 'occupied';
          const isSel = Game.runtime.selectedTableId === t.id;
          let badge = '', style = '', act = '';
          if (isSel) { badge = '✓ Dipilih'; style = 'bg-[#DCE8D8] border-[#4A6B4E] ring-2 ring-[#4A6B4E]'; }
          else if (isClean) {
            badge = isSeating ? 'Pilih!' : 'Siap';
            style = `bg-[#FAF6F0] border-[#D4C0A5] ${isSeating ? 'ring-2 ring-[#6A906E] table-pulse' : ''}`;
            act = `onclick="Game.assignTable(${t.id})"`;
          } else if (isDirty) {
            badge = 'LAP!'; style = 'bg-rose-50 border-rose-300'; act = `onclick="Game.cleanTable(${t.id})"`;
          } else {
            badge = `${t.timer}d`; style = 'bg-amber-50 border-amber-300 opacity-85';
          }
          return `
            <button type="button" ${act} class="btn-bouncy border-2 rounded-2xl p-2.5 flex flex-col justify-between min-h-[86px] w-full ${style}">
              <div class="flex justify-between w-full text-[11px] font-bold"><span>${t.name}</span><span class="bg-white px-1 rounded border border-[#E2D1BC]">1-${t.cap}</span></div>
              <div class="text-lg my-0.5">${isOcc ? t.occupant : (isDirty ? '🍽️' : '🪑')}</div>
              <div class="text-[10px] font-bold text-[#4A6B4E]">${badge}</div>
            </button>
          `;
        }).join('');
      },

      renderPOS() {
        const ws = document.getElementById('pos-workspace');
        const cust = Game.runtime.currentCustomer;
        const step = Game.runtime.step;

        if (!cust || step === 'idle') {
          ws.innerHTML = `<div class="my-auto text-center py-8 text-[#8C6D53]"><div class="text-3xl mb-1">🧾</div><div class="font-display font-bold text-sm">Kasir Siaga</div></div>`;
          return;
        }

        if (step === 'charity') {
          ws.innerHTML = `
            <div class="my-auto space-y-3 text-center animate-pop">
              <div class="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full inline-block">🤝 Tamu Membutuhkan</div>
              <p class="text-xs text-[#4A3321]"><b>${cust.archetype.name}</b> minta <b>1 ${cust.orders[0].name}</b> gratis.</p>
              <div class="grid grid-cols-2 gap-2">
                <button onclick="Game.handleCharityDecision(true)" class="btn-bouncy tactile-sage py-2.5 font-display font-bold text-xs">💚 Beri Gratis</button>
                <button onclick="Game.handleCharityDecision(false)" class="btn-bouncy bg-[#EFE4D4] border-2 border-[#CBB394] rounded-2xl py-2.5 font-display font-bold text-xs">Tolak Sopan</button>
              </div>
            </div>
          `;
          return;
        }

        if (step === 'seating') {
          ws.innerHTML = `
            <div class="space-y-3 animate-pop my-auto">
              <span class="bg-[#6A906E] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">1. Pilih Meja / Takeaway</span>
              <button onclick="Game.assignTable('takeaway')" class="btn-bouncy tactile-amber w-full py-3 font-display font-bold text-sm">🛍️ Pilih Takeaway</button>
              <div class="text-xs text-center bg-[#EFE4D4] rounded-xl py-2 font-semibold text-[#5D3F28]">👈 Atau klik kartu Meja (1–4 Org) di kiri</div>
            </div>
          `;
          return;
        }

        if (step === 'typing') {
          const item = cust.orders[Game.runtime.typingIndex];
          ws.innerHTML = `
            <div class="space-y-3 animate-pop my-auto">
              <div class="flex justify-between items-center">
                <span class="bg-[#6A906E] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">2. Ketik Pesanan</span>
                <span class="text-xs font-bold">${Game.runtime.typingIndex + 1} / ${cust.orders.length}</span>
              </div>
              <div class="bg-white border-2 border-[#D4BFA4] rounded-2xl p-3 text-center">
                <div class="text-2xl">${item.icon}</div>
                <div class="text-[11px] text-[#8C6D53]">Kode: <b>${item.code}</b></div>
                <div class="font-display font-bold text-xl tracking-wider text-[#4A3321]">${item.name.toUpperCase()}</div>
              </div>
              <div class="flex gap-2">
                <input id="pos-typing-input" type="text" autocomplete="off"
                  onkeydown="if(event.key==='Enter') Game.submitOrderTyping()"
                  placeholder="Ketik lalu tekan Enter..."
                  class="flex-1 px-3 py-2.5 rounded-xl border-2 border-[#6A906E] bg-white font-display font-bold text-sm uppercase text-[#4A3321] focus:outline-none" />
                <button onclick="Game.submitOrderTyping()" class="btn-bouncy tactile-sage px-4 py-2.5 font-display font-bold text-xs">Kirim</button>
              </div>
            </div>
          `;
          setTimeout(() => document.getElementById('pos-typing-input')?.focus(), 30);
          return;
        }

        if (step === 'curhat') {
          ws.innerHTML = `
            <div class="space-y-2.5 animate-pop my-auto">
              <span class="bg-indigo-600 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">💬 Tamu Curhat</span>
              <div class="bg-white border-2 border-indigo-200 rounded-xl p-2.5 text-xs italic text-[#3D2818]">"${cust.curhatText}"</div>
              <textarea id="pos-curhat-input" rows="2" placeholder="Balas sesuka hatimu (yang ramah ya)..."
                onkeydown="if(event.key==='Enter' && !event.shiftKey){ event.preventDefault(); Game.submitCurhatReply(); }"
                class="w-full px-3 py-2 rounded-xl border-2 border-[#6A906E] bg-white text-xs focus:outline-none"></textarea>
              <button onclick="Game.submitCurhatReply()" class="btn-bouncy tactile-sage w-full py-2 font-display font-bold text-xs">Kirim Balasan</button>
            </div>
          `;
          setTimeout(() => document.getElementById('pos-curhat-input')?.focus(), 30);
          return;
        }

        if (step === 'payment') {
          const ex = Game.runtime.checkedExtras;
          ws.innerHTML = `
            <div class="space-y-2 animate-pop">
              <div class="flex justify-between items-center">
                <span class="bg-[#6A906E] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">3. Pembayaran</span>
                ${Game.runtime.voucherApplied ? `<span class="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">VOUCHER -20% AKTIF</span>` : ''}
              </div>

              <!-- Extra Requests Checkboxes -->
              <div class="flex flex-wrap gap-1.5">
                <label class="flex items-center gap-1 bg-white border border-[#DEC9AE] rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">
                  <input type="checkbox" ${ex.alatMakan ? 'checked' : ''} onchange="Game.toggleExtraRequest('alatMakan')" /> 🍴 Alat Makan
                </label>
                <label class="flex items-center gap-1 bg-white border border-[#DEC9AE] rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">
                  <input type="checkbox" ${ex.tisu ? 'checked' : ''} onchange="Game.toggleExtraRequest('tisu')" /> 🧻 Tisu
                </label>
                <label class="flex items-center gap-1 bg-white border border-[#DEC9AE] rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">
                  <input type="checkbox" ${ex.takeaway ? 'checked' : ''} onchange="Game.toggleExtraRequest('takeaway')" /> 🛍️ Takeaway
                </label>
              </div>

              <!-- Voucher Input if eligible -->
              ${cust.needsVoucher && !Game.runtime.voucherApplied ? `
                <div class="flex gap-1.5">
                  <input id="pos-voucher-input" type="text" placeholder="Kode Voucher (-20%)"
                    onkeydown="if(event.key==='Enter') Game.applyVoucherCode()"
                    class="flex-1 px-2.5 py-1.5 rounded-xl border-2 border-amber-400 bg-white text-xs font-mono uppercase focus:outline-none" />
                  <button onclick="Game.applyVoucherCode()" class="btn-bouncy tactile-amber px-3 py-1.5 text-[11px] font-bold">Pakai</button>
                </div>
              ` : ''}

              <div class="bg-white border border-[#DEC9AE] rounded-xl p-2 text-xs space-y-0.5">
                <div class="flex justify-between"><span>Subtotal:</span><span class="font-mono">Rp ${cust.totalBill.toLocaleString('id-ID')}</span></div>
                ${Game.runtime.voucherApplied ? `<div class="flex justify-between text-emerald-700 font-bold"><span>Diskon 20%:</span><span class="font-mono">-Rp ${Game.runtime.discountAmount.toLocaleString('id-ID')}</span></div>` : ''}
                <div class="flex justify-between font-bold text-sm border-t border-dashed pt-1"><span>Tagihan:</span><span class="font-mono">Rp ${Game.runtime.finalBill.toLocaleString('id-ID')}</span></div>
                <div class="flex justify-between font-bold text-sm text-[#4A6B4E]"><span>Tunai Tamu:</span><span class="font-mono">Rp ${Game.runtime.cashGiven.toLocaleString('id-ID')}</span></div>
              </div>

              <div class="flex gap-2">
                <input id="pos-change-input" type="number" step="500" placeholder="Kembalian (0 jika pas)"
                  onkeydown="if(event.key==='Enter') Game.submitPayment(this.value)"
                  class="flex-1 px-3 py-2 rounded-xl border-2 border-[#6A906E] bg-white font-mono font-bold text-sm focus:outline-none" />
                <button onclick="Game.submitPayment(document.getElementById('pos-change-input').value)" class="btn-bouncy tactile-sage px-4 py-2 font-display font-bold text-xs">Lunas ✓</button>
              </div>
            </div>
          `;
          setTimeout(() => document.getElementById('pos-change-input')?.focus(), 30);
        }
      },

      renderActiveMenuPills() {
        const items = Game.getSessionItems();
        document.getElementById('active-menu-count').textContent = `${items.length} Menu`;
        document.getElementById('pos-menu-pills').innerHTML = items.map(i =>
          `<span class="bg-[#F3E9DC] border border-[#DCC6AB] px-1.5 py-0.5 rounded text-[10px] font-semibold">${i.icon} ${i.name}</span>`
        ).join('');
      },

      switchBreakTab(tabId) {
        AudioEngine.playClick();
        ['tab-menu', 'tab-upgrades'].forEach(id => document.getElementById(id).classList.add('hidden'));
        document.getElementById(tabId).classList.remove('hidden');
        ['btn-tab-menu', 'btn-tab-upgrades'].forEach(b => {
          document.getElementById(b).className = (b === `btn-${tabId}`)
            ? 'btn-bouncy px-4 py-2 rounded-xl font-display font-bold text-sm bg-[#6A906E] text-white shadow'
            : 'btn-bouncy px-4 py-2 rounded-xl font-display font-bold text-sm bg-[#EFE4D4] text-[#4A3321]';
        });
      },

      setBreakMenuFilter(f) {
        AudioEngine.playClick();
        this.breakMenuFilter = f;
        document.querySelectorAll('#break-session-filter button').forEach(btn => {
          btn.className = btn.dataset.filter === f
            ? 'btn-bouncy bg-[#4A6B4E] text-white px-2.5 py-1 rounded-full font-bold text-[11px]'
            : 'btn-bouncy bg-white text-[#3A543D] px-2.5 py-1 rounded-full font-bold text-[11px]';
        });
        this.renderBreakMenu();
      },

      renderBreakMenu() {
        const list = document.getElementById('break-menu-list');
        const nextKey = SESSIONS[Game.state.currentSessionIdx];
        const items = this.breakMenuFilter === 'all' ? Game.state.items : Game.getSessionItems(nextKey);
        list.innerHTML = items.map(item => {
          const ps = Game.getPriceStatus(item);
          return `
            <div class="card-bouncy bg-[#FAF5EE] border-2 border-[#DFCBB3] rounded-2xl p-2.5 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-xl">${item.icon}</span>
                <div class="min-w-0">
                  <div class="flex items-center gap-1">
                    <span class="font-display font-bold text-xs truncate">${item.name}</span>
                    <span class="text-[10px] font-bold px-1.5 rounded-full border ${ps.badge}">${ps.label}</span>
                  </div>
                  <div class="text-[10px] text-[#7A5B43]">Wajar: Rp ${item.fairPrice.toLocaleString('id-ID')}</div>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button onclick="Game.updatePrice('${item.id}', -1000)" class="btn-bouncy w-7 h-7 rounded-lg bg-[#E6D7C3] font-bold text-xs">−</button>
                <span class="font-mono font-bold text-[11px] w-16 text-center bg-white border border-[#DEC9AE] rounded py-1">Rp ${item.price.toLocaleString('id-ID')}</span>
                <button onclick="Game.updatePrice('${item.id}', 1000)" class="btn-bouncy w-7 h-7 rounded-lg bg-[#E6D7C3] font-bold text-xs">+</button>
              </div>
            </div>
          `;
        }).join('');
      },

      renderBreakUpgrades() {
        const list = document.getElementById('break-upgrades-list');
        list.innerHTML = Game.state.upgrades.map(u => {
          const isMax = u.level >= 5;
          const cost = Game.getUpgradeCost(u);
          return `
            <div class="card-bouncy bg-[#FAF5EE] border-2 ${u.level > 0 ? 'border-[#6A906E]' : 'border-[#DFCBB3]'} rounded-2xl p-3.5 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-2xl">${u.icon}</span>
                  <span class="bg-[#DCE8D8] text-[#4A6B4E] text-[10px] font-bold px-2 py-0.5 rounded-full">Lv ${u.level} / 5</span>
                </div>
                <h4 class="font-display font-bold text-sm text-[#4A3321]">${u.name}</h4>
                <p class="text-[11px] text-[#7A5B43] mt-0.5">${u.desc} (${u.buffUnit})</p>
              </div>
              <button onclick="Game.buyUpgrade('${u.id}')" ${isMax ? 'disabled' : ''} class="btn-bouncy mt-3 w-full py-2 font-display font-bold text-xs ${isMax ? 'bg-[#DCE8D8] text-[#4A6B4E] rounded-xl' : 'tactile-sage'}">
                ${isMax ? '✓ LEVEL MAKSIMAL' : `Upgrade • Rp ${cost.toLocaleString('id-ID')}`}
              </button>
            </div>
          `;
        }).join('');
      }
    };

    window.addEventListener('DOMContentLoaded', () => Game.init());
