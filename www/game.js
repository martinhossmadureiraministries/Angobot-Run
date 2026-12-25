(() => {
  "use strict";

  const W = 960;
  const H = 540;
  const GROUND = 470;
  const SAVE_KEY = "angobot-run-save-v1";
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const SKINS = [
    { id: "entregador", name: "Entregador", desc: "O clássico AngoBot a correr com a encomenda. Perfeito para começar.", cost: 0, img: "assets/entregador.webp", flip: true, muzzleY: -84 },
    { id: "campeao", name: "Campeão", desc: "A correr a erguer o troféu. Para quem nunca desiste da corrida.", cost: 250, img: "assets/campeao.webp", flip: false, muzzleY: -98 },
    { id: "construtor", name: "Construtor", desc: "Capacete laranja e blueprint na mão: constrói o futuro a correr.", cost: 450, img: "assets/construtor.webp", flip: false, muzzleY: -78 },
    { id: "anunciador", name: "Anunciador", desc: "Megafone carregado! O ataque transforma-se numa onda sonora.", cost: 700, img: "assets/anunciador.webp", flip: false, muzzleY: -112 }
  ];

  const POWERS = [
    { id: "shield", icon: "⛨", name: "Escudo Beta", cost: 300, desc: "Começa cada corrida com um escudo de energia que absorve um impacto." },
    { id: "molas", icon: "🦘", name: "Super Molas", cost: 400, desc: "Saltos mais altos e duplo salto mais forte para passar barreiras grandes." },
    { id: "ima", icon: "🧲", name: "Ímã de Kwanzas", cost: 500, desc: "As moedas próximas são atraídas até ao AngoBot como por magia digital." },
    { id: "bateria", icon: "🔋", name: "Bateria Extra", cost: 600, desc: "Começa a corrida com +1 coração de energia. Dura mais tempo na estrada." },
    { id: "raio", icon: "⚡", name: "Raio Duplo", cost: 800, desc: "Dispara dois raios de energia ao mesmo tempo. Robôs descontrolados, atenção!" }
  ];

  const ZONES = [
    { id: "cuito", name: "Ruas do Cuito", req: 0, desc: "O ponto de partida: ruas do Cuito de dia, perfeito para aprender.", skyTop: "#67c7f7", skyMid: "#aee5ff", skyBottom: "#e8fbff", sun: "#ffdf6b", far: "#8db4cf", building: "#5f7f9e", buildingDark: "#3d5b78", ground: "#405266", road: "#263241", accent: "#ff7a1a", celestial: "sun" },
    { id: "mercado", name: "Mercado do Cuito", req: 800, desc: "Pôr-do-sol ao fim da tarde, movimento e novas entregas no mercado.", skyTop: "#5f5fc4", skyMid: "#ff8a5c", skyBottom: "#ffd29d", sun: "#ff9448", far: "#82658e", building: "#65496e", buildingDark: "#453252", ground: "#4b3b4c", road: "#2c2434", accent: "#ffd23f", celestial: "sun" },
    { id: "noite", name: "Noite Digital", req: 2000, desc: "A cidade acende as luzes néon. Mais rápida, mais exigente.", skyTop: "#020617", skyMid: "#0b2440", skyBottom: "#164e63", sun: "#e2e8f0", far: "#1e3a5f", building: "#132f4c", buildingDark: "#0a1d33", ground: "#1d3448", road: "#111c2a", accent: "#39e6ff", celestial: "moon" },
    { id: "holo", name: "Zona Holográfica", req: 4000, desc: "O futuro da AngoBot Digital: hologramas, energia e velocidade máxima.", skyTop: "#2e1065", skyMid: "#6d28d9", skyBottom: "#06b6d4", sun: "#67e8f9", far: "#5b4b8a", building: "#34265e", buildingDark: "#211743", ground: "#372b5c", road: "#1b1538", accent: "#f0abfc", celestial: "planet" }
  ];

  const SIGNS = ["ANGOBOT", "CUITO", "BIÉ", "ENTREGAS", "KWANZA", "APPS", "JOGOS", "DIGITAL"];

  function defaultSave() {
    return {
      bank: 0,
      best: 0,
      skin: "entregador",
      ownedSkins: ["entregador"],
      ownedPowers: [],
      activePowers: [],
      zone: "cuito",
      sound: true
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = { ...defaultSave(), ...JSON.parse(raw) };
      if (!Array.isArray(parsed.ownedSkins) || !parsed.ownedSkins.includes("entregador")) parsed.ownedSkins = ["entregador"];
      if (!SKINS.some(s => s.id === parsed.skin) || !parsed.ownedSkins.includes(parsed.skin)) parsed.skin = "entregador";
      if (!Array.isArray(parsed.ownedPowers)) parsed.ownedPowers = [];
      if (!Array.isArray(parsed.activePowers)) parsed.activePowers = [];
      parsed.activePowers = parsed.activePowers.filter(id => parsed.ownedPowers.includes(id)).slice(0, 3);
      if (!ZONES.some(z => z.id === parsed.zone)) parsed.zone = "cuito";
      parsed.bank = Math.max(0, Math.floor(Number(parsed.bank) || 0));
      parsed.best = Math.max(0, Math.floor(Number(parsed.best) || 0));
      return parsed;
    } catch {
      return defaultSave();
    }
  }

  let save = loadSave();
  let selectedZoneId = save.zone;
  let mode = "menu";
  let shopReturn = "menu";
  let dpr = 1;

  let elapsed = 0;
  let worldX = 0;
  let speed = 0;
  let distance = 0;
  let score = 0;
  let runCoins = 0;
  let deliveries = 0;
  let enemiesDown = 0;
  let spawnTimer = 1;
  let dustTimer = 0;
  let shake = 0;
  let damageFlash = 0;
  let bonusScore = 0;
  let lastHUD = "";
  let runStartBest = save.best;
  let runStartUnlocked = new Set(ZONES.filter(isZoneUnlocked).map(z => z.id));

  let player = null;
  let obstacles = [];
  let enemies = [];
  let pickups = [];
  let projectiles = [];
  let particles = [];
  let floatingTexts = [];

  const input = { duck: false, attack: false };
  const images = {};
  [...SKINS.map(s => s.img), "assets/mao.webp", "assets/presente.webp"].forEach(src => {
    const img = new Image();
    img.src = src;
    images[src] = img;
  });

  const $ = id => document.getElementById(id);
  const ui = {
    hud: $("hud"), touch: $("touchControls"), desktopHint: $("desktopHint"),
    menu: $("menuOverlay"), shop: $("shopOverlay"), pause: $("pauseOverlay"), over: $("gameOverOverlay"),
    menuCoins: $("menuCoins"), menuBest: $("menuBest"), menuZone: $("menuZone"), menuMascot: $("menuMascot"),
    zoneChips: $("zoneChips"), skinGrid: $("skinGrid"), powerGrid: $("powerGrid"), zoneGrid: $("zoneGrid"),
    shopCoins: $("shopCoins"), hearts: $("hearts"), score: $("scoreHud"), distance: $("distanceHud"), coins: $("coinsHud"),
    soundBtn: $("soundBtn"), toast: $("toast"), howto: $("howToPlay"),
    resultDistance: $("resultDistance"), resultScore: $("resultScore"), resultCoins: $("resultCoins"),
    resultDeliveries: $("resultDeliveries"), resultEnemies: $("resultEnemies"), resultBest: $("resultBest"),
    gameOverTitle: $("gameOverTitle"), gameOverMessage: $("gameOverMessage"), unlockList: $("unlockList")
  };

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
  }
  function isZoneUnlocked(zone) { return save.best >= zone.req; }
  function zoneById(id) { return ZONES.find(z => z.id === id) || ZONES[0]; }
  function currentZone() {
    const z = zoneById(selectedZoneId);
    return isZoneUnlocked(z) ? z : ZONES[0];
  }
  function skinById(id) { return SKINS.find(s => s.id === id) || SKINS[0]; }
  function currentSkin() { return skinById(save.skin); }
  function hasPower(id) { return save.ownedPowers.includes(id) && save.activePowers.includes(id); }
  function maxHearts() { return hasPower("bateria") ? 4 : 3; }
  function fmt(n) { return Math.floor(n).toLocaleString("pt-PT"); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function aabb(a, b, pad = 0) {
    return a.x < b.x + b.w - pad && a.x + a.w > b.x + pad && a.y < b.y + b.h - pad && a.y + a.h > b.y + pad;
  }

  /* ---------- Áudio sintetizado ---------- */
  let audioCtx = null;
  let masterGain = null;
  function ensureAudio() {
    if (!save.sound) return null;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.5;
        masterGain.connect(audioCtx.destination);
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch { return null; }
  }
  function tone(freq, endFreq, dur = 0.12, type = "square", vol = 0.12, delay = 0) {
    if (!ensureAudio()) return;
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(masterGain);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noiseBurst(dur = 0.18, vol = 0.18) {
    if (!ensureAudio()) return;
    const t = audioCtx.currentTime;
    const buffer = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = audioCtx.createBufferSource(); src.buffer = buffer;
    const gain = audioCtx.createGain(); gain.gain.value = vol;
    const filter = audioCtx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 900;
    src.connect(filter); filter.connect(gain); gain.connect(masterGain); src.start(t);
  }
  const sfx = {
    click: () => tone(620, 820, 0.07, "square", 0.07),
    jump: () => tone(330, 720, 0.16, "square", 0.11),
    doubleJump: () => { tone(520, 940, 0.15, "square", 0.11); tone(780, 1180, 0.12, "triangle", 0.08, 0.03); },
    coin: () => { tone(950, 950, 0.06, "triangle", 0.1); tone(1420, 1420, 0.1, "triangle", 0.09, 0.05); },
    power: () => { tone(520, 520, 0.08, "triangle", 0.1); tone(780, 780, 0.08, "triangle", 0.1, 0.07); tone(1180, 1180, 0.14, "triangle", 0.1, 0.14); },
    shoot: () => tone(980, 180, 0.13, "sawtooth", 0.1),
    explosion: () => { noiseBurst(0.22, 0.22); tone(180, 45, 0.22, "square", 0.13); },
    hurt: () => { tone(260, 70, 0.22, "sawtooth", 0.16); noiseBurst(0.12, 0.12); },
    shield: () => tone(440, 880, 0.2, "triangle", 0.14),
    heart: () => { tone(660, 660, 0.09, "sine", 0.13); tone(990, 990, 0.16, "sine", 0.13, 0.08); }
  };

  /* ---------- UI / Loja ---------- */
  let toastTimer = null;
  function toast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.remove("hidden");
    ui.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove("show"), 2600);
  }

  function showOverlay(name) {
    ui.menu.classList.toggle("hidden", name !== "menu");
    ui.shop.classList.toggle("hidden", name !== "shop");
    ui.pause.classList.toggle("hidden", name !== "pause");
    ui.over.classList.toggle("hidden", name !== "over");
  }
  function updateChrome() {
    const inGame = mode === "playing" || mode === "paused";
    ui.hud.classList.toggle("hidden", !inGame);
    ui.touch.classList.toggle("hidden", mode !== "playing");
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    ui.desktopHint.classList.toggle("hidden", !(finePointer && mode === "playing"));
  }
  function setMode(next) {
    mode = next;
    document.body.dataset.mode = next;
    updateChrome();
    if (next === "menu") showOverlay("menu");
    if (next === "paused") showOverlay("pause");
    if (next === "over") showOverlay("over");
    if (next === "playing") showOverlay(null);
  }

  function renderMenu() {
    ui.menuCoins.textContent = `Kz ${fmt(save.bank)}`;
    ui.menuBest.textContent = `${fmt(save.best)} m`;
    ui.menuZone.textContent = currentZone().name;
    ui.menuMascot.src = currentSkin().img;
    ui.menuMascot.alt = `Skin ${currentSkin().name} do mascote AngoBot`;
    ui.zoneChips.innerHTML = ZONES.map(z => {
      const unlocked = isZoneUnlocked(z);
      const selected = currentZone().id === z.id;
      const label = unlocked ? z.name : `🔒 ${z.name} • ${fmt(z.req)} m`;
      return `<button type="button" class="zone-chip ${selected ? "selected" : ""} ${unlocked ? "" : "locked"}" data-zone="${z.id}">${label}</button>`;
    }).join("");
    ui.zoneChips.querySelectorAll("[data-zone]").forEach(btn => {
      btn.addEventListener("click", () => selectZone(btn.dataset.zone, true));
    });
    ui.soundBtn.textContent = save.sound ? "🔊" : "🔇";
    ui.soundBtn.setAttribute("aria-label", save.sound ? "Desligar o som" : "Ligar o som");
  }

  function zoneSwatchStyle(z) {
    return `background:linear-gradient(180deg, ${z.skyTop} 0%, ${z.skyMid} 58%, ${z.skyBottom} 100%)`;
  }

  function renderShop() {
    ui.shopCoins.textContent = fmt(save.bank);
    ui.skinGrid.innerHTML = SKINS.map(s => {
      const owned = save.ownedSkins.includes(s.id);
      const selected = save.skin === s.id;
      let action;
      if (selected) action = `<button class="shop-action equipped" type="button" disabled>✓ Equipado</button>`;
      else if (owned) action = `<button class="shop-action" type="button" data-skin="${s.id}">Usar skin</button>`;
      else action = `<button class="shop-action buy" type="button" data-skin="${s.id}" ${save.bank < s.cost ? "disabled" : ""}>Comprar • Kz ${fmt(s.cost)}</button>`;
      return `<article class="card ${selected ? "selected" : ""} ${owned ? "" : "locked"}">
        <img src="${s.img}" alt="Skin ${s.name}" class="${s.flip ? "skin-flip" : ""}" loading="lazy" />
        <h4>${s.name}</h4><p>${s.desc}</p>
        <div class="price">${s.cost === 0 ? "Incluída" : `Kz ${fmt(s.cost)}`}</div>${action}</article>`;
    }).join("");

    ui.powerGrid.innerHTML = POWERS.map(p => {
      const owned = save.ownedPowers.includes(p.id);
      const active = save.activePowers.includes(p.id);
      let action;
      if (owned && active) action = `<button class="shop-action equipped" type="button" data-power="${p.id}">✓ Ativado</button>`;
      else if (owned) action = `<button class="shop-action" type="button" data-power="${p.id}">Ativar</button>`;
      else action = `<button class="shop-action buy" type="button" data-power="${p.id}" ${save.bank < p.cost ? "disabled" : ""}>Comprar • Kz ${fmt(p.cost)}</button>`;
      return `<article class="card ${active ? "selected" : ""}">
        <div class="power-icon" aria-hidden="true">${p.icon}</div>
        <h4>${p.name}</h4><p>${p.desc}</p>
        <div class="price">${owned ? "Comprado" : `Kz ${fmt(p.cost)}`}</div>${action}</article>`;
    }).join("");

    ui.zoneGrid.innerHTML = ZONES.map(z => {
      const unlocked = isZoneUnlocked(z);
      const selected = currentZone().id === z.id;
      const action = selected
        ? `<button class="shop-action equipped" type="button" disabled>✓ Zona atual</button>`
        : unlocked
          ? `<button class="shop-action" type="button" data-zone="${z.id}">Jogar nesta zona</button>`
          : `<button class="shop-action" type="button" disabled>🔒 ${fmt(z.req)} m de recorde</button>`;
      return `<article class="card ${selected ? "selected" : ""} ${unlocked ? "" : "locked"}">
        <div class="zone-swatch" style="${zoneSwatchStyle(z)}"></div>
        <h4>${z.name}</h4><p>${z.desc}</p>
        <div class="req">${unlocked ? "Desbloqueada" : `Requer ${fmt(z.req)} m`}</div>${action}</article>`;
    }).join("");

    ui.skinGrid.querySelectorAll("[data-skin]").forEach(btn => btn.addEventListener("click", () => buyOrSelectSkin(btn.dataset.skin)));
    ui.powerGrid.querySelectorAll("[data-power]").forEach(btn => btn.addEventListener("click", () => buyOrTogglePower(btn.dataset.power)));
    ui.zoneGrid.querySelectorAll("[data-zone]").forEach(btn => btn.addEventListener("click", () => selectZone(btn.dataset.zone, true)));
  }

  function renderAllUI() { renderMenu(); renderShop(); }

  function selectZone(id, announce = false) {
    const zone = zoneById(id);
    if (!isZoneUnlocked(zone)) {
      toast(`🔒 ${zone.name} desbloqueia aos ${fmt(zone.req)} m de recorde.`);
      sfx.click();
      return;
    }
    selectedZoneId = id;
    save.zone = id;
    persist();
    renderMenu(); renderShop();
    if (announce) { toast(`Zona selecionada: ${zone.name}`); sfx.click(); }
  }

  function buyOrSelectSkin(id) {
    const skin = skinById(id);
    if (save.ownedSkins.includes(id)) {
      save.skin = id;
      persist(); renderAllUI();
      toast(`Skin equipada: ${skin.name}`);
      sfx.power();
      return;
    }
    if (save.bank < skin.cost) { toast("Kwanzas insuficientes. Apanha mais moedas na corrida!"); return; }
    save.bank -= skin.cost;
    save.ownedSkins.push(id);
    save.skin = id;
    persist(); renderAllUI();
    toast(`Skin desbloqueada: ${skin.name}!`);
    sfx.power();
  }

  function buyOrTogglePower(id) {
    const power = POWERS.find(p => p.id === id);
    if (!power) return;
    if (!save.ownedPowers.includes(id)) {
      if (save.bank < power.cost) { toast("Kwanzas insuficientes para este poder."); return; }
      save.bank -= power.cost;
      save.ownedPowers.push(id);
      if (save.activePowers.length < 3) save.activePowers.push(id);
      persist(); renderAllUI();
      toast(save.activePowers.includes(id) ? `Poder ativado: ${power.name}` : `${power.name} comprado. Ativa até 3 poderes.`);
      sfx.power();
      return;
    }
    if (save.activePowers.includes(id)) {
      save.activePowers = save.activePowers.filter(x => x !== id);
      toast(`${power.name} desativado.`);
    } else {
      if (save.activePowers.length >= 3) { toast("Já tens 3 poderes ativos. Desativa um para equipar outro."); return; }
      save.activePowers.push(id);
      toast(`Poder ativado: ${power.name}`);
    }
    persist(); renderAllUI(); sfx.click();
  }

  function openShop(from) {
    shopReturn = from;
    if (mode === "playing") mode = "paused";
    renderShop();
    showOverlay("shop");
    updateChrome();
    sfx.click();
  }
  function closeShop() {
    if (shopReturn === "pause") { setMode("paused"); }
    else if (shopReturn === "gameover") { setMode("over"); }
    else if (shopReturn === "playing") { setMode("playing"); }
    else { setMode("menu"); }
    renderAllUI();
  }

  function goMenu() {
    resetAttract();
    setMode("menu");
    renderAllUI();
  }

  /* ---------- Jogador e entidades ---------- */
  function createPlayer(runStart = true) {
    return {
      x: 150,
      y: GROUND,
      vy: 0,
      grounded: true,
      coyote: 0,
      jumpsUsed: 0,
      hearts: maxHearts(),
      shield: runStart && hasPower("shield"),
      invuln: 0,
      attackCd: 0,
      attackFlash: 0,
      runCycle: 0
    };
  }

  function resetAttract() {
    player = createPlayer(false);
    obstacles = []; enemies = []; pickups = []; projectiles = []; particles = []; floatingTexts = [];
    speed = 165; worldX = 0; distance = 0; score = 0; bonusScore = 0; runCoins = 0; deliveries = 0; enemiesDown = 0;
    damageFlash = 0; shake = 0;
  }

  function resetRun() {
    const zone = currentZone();
    player = createPlayer(true);
    obstacles = []; enemies = []; pickups = []; projectiles = []; particles = []; floatingTexts = [];
    worldX = 0; distance = 0; score = 0; bonusScore = 0; runCoins = 0; deliveries = 0; enemiesDown = 0;
    speed = (zone.id === "holo" ? 365 : zone.id === "noite" ? 350 : 335);
    spawnTimer = 0.85;
    damageFlash = 0; shake = 0;
    runStartBest = save.best;
    runStartUnlocked = new Set(ZONES.filter(isZoneUnlocked).map(z => z.id));
    input.duck = false; input.attack = false;
    coinLine(W + 160, GROUND - 48, 5);
  }

  function startGame() {
    ensureAudio(); sfx.click();
    resetRun();
    setMode("playing");
    toast(`${currentZone().name} — boa entrega, AngoBot!`);
    renderHUD(true);
  }

  function pauseGame() {
    if (mode !== "playing") return;
    setMode("paused");
    sfx.click();
  }
  function resumeGame() {
    if (mode !== "paused") return;
    ui.shop.classList.add("hidden");
    setMode("playing");
    sfx.click();
  }

  function playerBox() {
    const ducking = input.duck && player.grounded;
    const h = ducking ? 62 : 112;
    return { x: player.x - 24, y: player.y - h, w: 48, h };
  }
  function playerCenter() { return { x: player.x, y: player.y - 72 }; }

  function addPickup(kind, x, y, value = 1) {
    const sizes = { coin: [26, 26], bigcoin: [38, 38], cell: [36, 26], heart: [34, 32], package: [44, 38] };
    const [w, h] = sizes[kind] || [26, 26];
    pickups.push({ kind, x, y, w, h, value, phase: Math.random() * Math.PI * 2, vx: 0, vy: 0, magnet: false });
  }
  function coinLine(x, y, n = 5, spacing = 42) {
    for (let i = 0; i < n; i++) addPickup(i === 2 ? "bigcoin" : "coin", x + i * spacing, y, i === 2 ? 5 : 1);
  }
  function coinArc(x, baseY = GROUND - 54, peak = 132, n = 6, spacing = 46) {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      const y = baseY - Math.sin(t * Math.PI) * peak;
      addPickup(i === Math.floor(n / 2) ? "bigcoin" : "coin", x + i * spacing, y, i === Math.floor(n / 2) ? 5 : 1);
    }
  }

  function addObstacle(kind, x, extra = {}) {
    const defs = {
      cone: { w: 44, h: 48 },
      caixa: { w: 58, h: 64 },
      caixa2: { w: 58, h: 104 },
      barreira: { w: 104, h: 58 },
      placa: { w: 154, h: 66 }
    };
    const d = defs[kind] || defs.cone;
    const y = kind === "placa" ? 332 : GROUND - d.h;
    obstacles.push({ kind, x, y, w: d.w, h: d.h, phase: Math.random() * 10, hit: false, ...extra });
  }
  function addEnemy(kind, x) {
    if (kind === "drone") {
      enemies.push({ kind, x, y: GROUND - 132, w: 74, h: 44, hp: 1, phase: Math.random() * 10, ownSpeed: 12, hit: false });
    } else {
      const tough = distance > 2400 && Math.random() < 0.3;
      enemies.push({ kind: "robot", x, y: GROUND - 84, w: 58, h: 84, hp: tough ? 2 : 1, phase: Math.random() * 10, ownSpeed: 42, hit: false });
    }
  }

  function spawnPattern() {
    const x = W + 90;
    const r = Math.random();
    const diff = clamp(distance / 3500, 0, 1);

    if (r < 0.16) {
      addObstacle("cone", x);
      coinArc(x - 80, GROUND - 56, 118, 6);
    } else if (r < 0.31) {
      const tall = Math.random() < 0.35 + diff * 0.2;
      addObstacle(tall ? "caixa2" : "caixa", x);
      coinArc(x - 80, GROUND - 60, tall ? 150 : 118, 6);
      if (Math.random() < 0.35) addEnemy("robot", x + 210);
    } else if (r < 0.46) {
      addObstacle("placa", x);
      coinLine(x - 30, GROUND - 34, 6, 44);
      if (Math.random() < 0.3) addEnemy("drone", x + 230);
    } else if (r < 0.60) {
      addEnemy("drone", x);
      coinLine(x - 100, GROUND - 154, 5, 48);
    } else if (r < 0.74) {
      addEnemy("robot", x);
      if (Math.random() < 0.7) addObstacle("cone", x + 190);
      coinArc(x + 250, GROUND - 56, 104, 5);
    } else if (r < 0.87) {
      addObstacle("barreira", x);
      coinArc(x - 70, GROUND - 62, 126, 6);
    } else {
      addObstacle("cone", x);
      addObstacle("caixa", x + 190);
      coinArc(x - 70, GROUND - 58, 132, 8, 44);
    }

    const bonus = Math.random();
    if (bonus < 0.08) addPickup("heart", x + 330, GROUND - 120);
    else if (bonus < 0.26) addPickup("cell", x + 330, GROUND - 96);
    else if (bonus < 0.48) addPickup("package", x + 330, GROUND - 76, 1);

    const gapPx = rand(430, 720) - diff * 90;
    spawnTimer = clamp(gapPx / Math.max(260, speed), 0.55, 1.9);
  }

  function spawnParticles(x, y, color, count = 10, power = 170, life = 0.55, size = 4, gravity = 420) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(power * 0.25, power);
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - power * 0.25,
        life: rand(life * 0.5, life),
        maxLife: life,
        size: rand(size * 0.5, size * 1.4),
        color, gravity
      });
    }
  }
  function spawnDust() {
    particles.push({
      x: player.x - 34 + rand(-8, 8), y: GROUND - 3,
      vx: rand(-170, -70), vy: rand(-55, -8),
      life: rand(0.25, 0.5), maxLife: 0.5, size: rand(3, 8),
      color: "rgba(226,232,240,0.75)", gravity: -60
    });
  }
  function addFloatingText(x, y, text, color = "#ffd23f") {
    floatingTexts.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function tryJump() {
    if (mode !== "playing" || !player) return;
    ensureAudio();
    const jumpPower = hasPower("molas") ? 1060 : 985;
    const doublePower = hasPower("molas") ? 960 : 870;
    if (player.grounded || player.coyote > 0) {
      player.vy = -jumpPower;
      player.grounded = false;
      player.coyote = 0;
      player.jumpsUsed = 1;
      sfx.jump();
      spawnParticles(player.x - 20, player.y, "rgba(255,255,255,0.85)", 7, 100, 0.35, 4, 200);
    } else if (player.jumpsUsed < 2) {
      player.vy = -doublePower;
      player.jumpsUsed = 2;
      sfx.doubleJump();
      spawnParticles(player.x, player.y - 8, "#39e6ff", 14, 150, 0.4, 4, 80);
      addFloatingText(player.x + 18, player.y - 132, "2× SALTO!", "#39e6ff");
    }
  }

  function tryAttack() {
    if (mode !== "playing" || !player || player.attackCd > 0) return;
    ensureAudio();
    const skin = currentSkin();
    const muzzleX = player.x + 66;
    const muzzleY = player.y + skin.muzzleY + 30;
    const shots = hasPower("raio") ? 2 : 1;
    for (let i = 0; i < shots; i++) {
      projectiles.push({
        x: muzzleX - i * 34,
        y: muzzleY - i * 22,
        w: 38, h: 13,
        vx: 950,
        vy: i === 1 ? -35 : 0,
        life: 1.1
      });
    }
    player.attackCd = shots > 1 ? 0.32 : 0.27;
    player.attackFlash = 0.13;
    sfx.shoot();
    spawnParticles(muzzleX, muzzleY, "#39e6ff", 5, 90, 0.22, 3, 0);
  }

  function damagePlayer(source) {
    if (!player || player.invuln > 0 || mode !== "playing") return;
    if (player.shield) {
      player.shield = false;
      player.invuln = 1.3;
      shake = 9; damageFlash = 0.7;
      spawnParticles(player.x, player.y - 74, "#39e6ff", 26, 240, 0.6, 5, 120);
      addFloatingText(player.x + 26, player.y - 150, "ESCUDO!", "#39e6ff");
      sfx.shield();
      if (source) source.hit = true;
      return;
    }
    player.hearts -= 1;
    player.invuln = 1.45;
    shake = 13; damageFlash = 1;
    spawnParticles(player.x, player.y - 72, "#ff3d5e", 24, 250, 0.55, 5, 300);
    sfx.hurt();
    renderHUD(true);
    if (source) source.hit = true;
    if (player.hearts <= 0) endGame();
    else toast("Ai! O AngoBot perdeu energia. Cuidado!");
  }

  function destroyEnemy(enemy, byProjectile = true) {
    enemy.hit = true;
    enemiesDown += 1;
    const cx = enemy.x + enemy.w / 2;
    const cy = enemy.y + enemy.h / 2;
    spawnParticles(cx, cy, "#ff7a1a", 22, 260, 0.6, 5, 350);
    spawnParticles(cx, cy, "#39e6ff", 14, 180, 0.45, 4, 120);
    addFloatingText(cx, enemy.y - 14, "+75", "#ffb25e");
    if (Math.random() < 0.45) addPickup("coin", cx - 13, cy - 13, 1);
    if (byProjectile) sfx.explosion();
  }

  function destroyObstacle(ob) {
    ob.hit = true;
    bonusScore += 30;
    const cx = ob.x + ob.w / 2;
    const cy = ob.y + ob.h / 2;
    spawnParticles(cx, cy, "#ffb25e", 16, 210, 0.5, 5, 420);
    addFloatingText(cx, ob.y - 12, "+30", "#ffffff");
  }

  function collectPickup(p) {
    p.collected = true;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    if (p.kind === "coin" || p.kind === "bigcoin") {
      runCoins += p.value;
      save.bank += p.value;
      spawnParticles(cx, cy, "#ffd23f", p.kind === "bigcoin" ? 12 : 6, 130, 0.35, 4, 100);
      addFloatingText(cx, p.y - 8, `+Kz ${p.value}`, "#ffd23f");
      sfx.coin();
      persist();
    } else if (p.kind === "cell") {
      bonusScore += 100;
      player.attackCd = Math.min(player.attackCd, 0.02);
      spawnParticles(cx, cy, "#39e6ff", 16, 170, 0.45, 4, 80);
      addFloatingText(cx, p.y - 10, "+ENERGIA", "#39e6ff");
      sfx.power();
    } else if (p.kind === "package") {
      deliveries += 1;
      spawnParticles(cx, cy, "#ff7a1a", 20, 200, 0.55, 5, 180);
      addFloatingText(cx, p.y - 12, "ENTREGA!", "#ffb25e");
      sfx.power();
    } else if (p.kind === "heart") {
      if (player.hearts < maxHearts()) {
        bonusScore += 60;
        player.hearts += 1;
        addFloatingText(cx, p.y - 12, "+1 ♥", "#ff5d7a");
      } else {
        bonusScore += 160;
        addFloatingText(cx, p.y - 12, "+PONTOS", "#ff5d7a");
      }
      spawnParticles(cx, cy, "#ff5d7a", 16, 160, 0.45, 4, 60);
      sfx.heart();
    }
    renderHUD(true);
  }

  function endGame() {
    mode = "over";
    const finalDistance = Math.floor(distance);
    const isRecord = finalDistance > save.best;
    if (isRecord) save.best = finalDistance;
    persist();

    const newZones = ZONES.filter(z => isZoneUnlocked(z) && !runStartUnlocked.has(z.id));
    ui.resultDistance.textContent = `${fmt(finalDistance)} m`;
    ui.resultScore.textContent = fmt(score);
    ui.resultCoins.textContent = `Kz ${fmt(runCoins)}`;
    ui.resultDeliveries.textContent = fmt(deliveries);
    ui.resultEnemies.textContent = fmt(enemiesDown);
    ui.resultBest.textContent = `${fmt(save.best)} m`;

    if (finalDistance >= 4000) ui.gameOverTitle.textContent = "Lenda do Cuito!";
    else if (finalDistance >= 2000) ui.gameOverTitle.textContent = "Corrida de outro nível!";
    else if (finalDistance >= 800) ui.gameOverTitle.textContent = "Muito bem, AngoBot!";
    else ui.gameOverTitle.textContent = "Boa corrida!";

    ui.gameOverMessage.textContent = isRecord
      ? `Novo recorde pessoal: ${fmt(finalDistance)} m. A bateria acabou, mas a entrega continua na memória!`
      : "O AngoBot ficou sem energia, mas as encomendas do Cuito não podem esperar. Tenta outra vez!";

    if (newZones.length) {
      ui.unlockList.innerHTML = newZones.map(z => `<div class="unlock-item">🎉 Nova zona desbloqueada: <strong>${z.name}</strong> — já podes selecioná-la no menu e na loja!</div>`).join("");
      ui.unlockList.classList.remove("hidden");
    } else {
      ui.unlockList.innerHTML = "";
      ui.unlockList.classList.add("hidden");
    }

    renderAllUI();
    setTimeout(() => { if (mode === "over") setMode("over"); }, 450);
    sfx.explosion();
  }

  /* ---------- Atualização ---------- */
  function updateParticles(dt) {
    for (const p of particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }
    particles = particles.filter(p => p.life > 0);
    for (const t of floatingTexts) { t.life -= dt; t.y -= 42 * dt; }
    floatingTexts = floatingTexts.filter(t => t.life > 0);
  }

  function update(dt) {
    const zone = currentZone();
    const speedCap = zone.id === "holo" ? 800 : zone.id === "noite" ? 760 : 720;
    speed = Math.min(speedCap, speed + dt * (4.5 + distance * 0.0018));
    worldX += speed * dt;
    distance = worldX / 18;
    score = Math.floor(distance * 3 + runCoins * 25 + deliveries * 125 + enemiesDown * 75 + bonusScore);

    player.runCycle += dt * (7 + speed * 0.012);
    player.attackCd = Math.max(0, player.attackCd - dt);
    player.attackFlash = Math.max(0, player.attackFlash - dt);
    player.invuln = Math.max(0, player.invuln - dt);
    player.coyote = Math.max(0, player.coyote - dt);
    shake = Math.max(0, shake - dt * 32);
    damageFlash = Math.max(0, damageFlash - dt * 2.2);

    const wasGrounded = player.grounded;
    const gravity = (input.duck && player.vy > 0 ? 3900 : 2600);
    player.vy += gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= GROUND) {
      player.y = GROUND;
      player.vy = 0;
      if (!wasGrounded) spawnParticles(player.x, GROUND, "rgba(255,255,255,0.8)", 8, 110, 0.3, 4, 160);
      player.grounded = true;
      player.jumpsUsed = 0;
      player.coyote = 0.1;
    } else {
      if (wasGrounded && player.vy >= 0) player.coyote = Math.max(player.coyote, 0.09);
      player.grounded = false;
    }

    if (player.grounded && !input.duck) {
      dustTimer -= dt;
      if (dustTimer <= 0) { spawnDust(); dustTimer = 0.07; }
    }
    if (input.attack) tryAttack();

    spawnTimer -= dt;
    if (spawnTimer <= 0) spawnPattern();

    for (const ob of obstacles) ob.x -= speed * dt;
    for (const en of enemies) {
      en.x -= (speed + (en.ownSpeed || 0)) * dt;
      en.phase += dt * 8;
    }
    const pBox = playerBox();
    const pc = playerCenter();

    for (const p of pickups) {
      p.x -= speed * dt;
      if ((p.kind === "coin" || p.kind === "bigcoin") && hasPower("ima")) {
        const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
        const dx = pc.x - cx, dy = pc.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < 195 && d > 1) {
          p.x += (dx / d) * 560 * dt;
          p.y += (dy / d) * 560 * dt;
          p.magnet = true;
        }
      }
      if (!p.collected && aabb(pBox, p, 5)) collectPickup(p);
    }

    for (const pr of projectiles) {
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      spawnParticles(pr.x + 4, pr.y + pr.h / 2, "#39e6ff", 1, 25, 0.18, 2, 0);
      for (const en of enemies) {
        if (en.hit || pr.dead) continue;
        if (aabb(pr, en, 2)) {
          pr.dead = true;
          en.hp -= 1;
          spawnParticles(en.x + en.w / 2, en.y + en.h / 2, "#ffffff", 8, 160, 0.3, 3, 80);
          if (en.hp <= 0) destroyEnemy(en);
          else { addFloatingText(en.x + en.w / 2, en.y - 8, "CRACK!", "#ffffff"); sfx.click(); }
        }
      }
      if (!pr.dead) {
        for (const ob of obstacles) {
          if (ob.hit || pr.dead || ob.kind === "placa") continue;
          if (aabb(pr, ob, 2)) { pr.dead = true; destroyObstacle(ob); sfx.explosion(); }
        }
      }
    }
    projectiles = projectiles.filter(p => !p.dead && p.life > 0 && p.x < W + 80);

    for (const ob of obstacles) {
      if (ob.hit) continue;
      if (aabb(pBox, ob, 8)) {
        damagePlayer(ob);
        if (ob.kind === "placa") {
          ob.hit = true;
          addFloatingText(player.x + 30, player.y - 140, "BAIXA!", "#ff5d7a");
        }
      }
    }
    for (const en of enemies) {
      if (en.hit) continue;
      const eBox = { ...en };
      if (en.kind === "drone") eBox.y += Math.sin(elapsed * 5 + en.phase) * 7;
      if (aabb(pBox, eBox, 10)) damagePlayer(en);
    }

    obstacles = obstacles.filter(o => !o.hit && o.x + o.w > -80);
    enemies = enemies.filter(e => !e.hit && e.x + e.w > -90);
    pickups = pickups.filter(p => !p.collected && p.x + p.w > -60 && p.y < H + 40);
    updateParticles(dt);
    renderHUD();
  }

  /* ---------- HUD ---------- */
  function renderHUD(force = false) {
    if (!player) return;
    const heartsText = "♥".repeat(Math.max(0, player.hearts)) + "♡".repeat(Math.max(0, maxHearts() - player.hearts));
    const key = `${player.hearts}|${Math.floor(score)}|${Math.floor(distance)}|${runCoins}`;
    if (!force && key === lastHUD) return;
    lastHUD = key;
    ui.hearts.innerHTML = [...heartsText].map(ch => `<span class="${ch === "♥" ? "" : "lost"}">${ch}</span>`).join("");
    ui.score.textContent = fmt(score);
    ui.distance.textContent = `${fmt(distance)} m`;
    ui.coins.textContent = fmt(runCoins);
  }

  /* ---------- Desenho ---------- */
  function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawBackground(zone) {
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND);
    grad.addColorStop(0, zone.skyTop);
    grad.addColorStop(0.55, zone.skyMid);
    grad.addColorStop(1, zone.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Sol / lua / planeta
    ctx.save();
    if (zone.celestial === "moon") {
      ctx.fillStyle = zone.sun;
      ctx.beginPath(); ctx.arc(798, 88, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = zone.skyTop;
      ctx.beginPath(); ctx.arc(816, 78, 30, 0, Math.PI * 2); ctx.fill();
    } else if (zone.celestial === "planet") {
      ctx.strokeStyle = zone.sun;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(792, 92, 70, 20, -0.25, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = zone.sun;
      ctx.beginPath(); ctx.arc(792, 88, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#a855f7";
      ctx.beginPath(); ctx.arc(780, 78, 9, 0, Math.PI * 2); ctx.fill();
    } else {
      const sunY = zone.id === "mercado" ? 150 : 92;
      const sunX = zone.id === "mercado" ? 760 : 802;
      const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 95);
      glow.addColorStop(0, "rgba(255,255,255,0.85)");
      glow.addColorStop(0.35, zone.sun + "aa");
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(sunX, sunY, 95, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = zone.sun;
      ctx.beginPath(); ctx.arc(sunX, sunY, zone.id === "mercado" ? 42 : 36, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Nuvens suaves
    ctx.save();
    ctx.fillStyle = zone.id === "cuito" || zone.id === "mercado" ? "rgba(255,255,255,0.75)" : "rgba(148,197,255,0.20)";
    const cloudSeg = 330;
    const cloudOff = (worldX * 0.12) % cloudSeg;
    const cloudStart = Math.floor((worldX * 0.12) / cloudSeg) - 1;
    for (let k = 0; k < 5; k++) {
      const i = cloudStart + k;
      const cx = i * cloudSeg - cloudOff + seeded(i) * 140;
      const cy = 54 + seeded(i + 90) * 96;
      const s = 0.7 + seeded(i + 40) * 0.7;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52 * s, 17 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34 * s, cy + 3, 38 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 38 * s, cy + 4, 34 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Montanhas ao longe
    ctx.save();
    ctx.fillStyle = zone.far;
    ctx.globalAlpha = zone.id === "cuito" ? 0.55 : 0.75;
    const seg = 190;
    const off = (worldX * 0.18) % seg;
    const start = Math.floor((worldX * 0.18) / seg) - 1;
    ctx.beginPath();
    ctx.moveTo(-20, GROUND - 42);
    for (let k = 0; k <= 8; k++) {
      const i = start + k;
      const x = i * seg - off;
      const peak = 120 + seeded(i * 3 + 1) * 105;
      ctx.lineTo(x + seg * 0.5, GROUND - 42 - peak);
      ctx.lineTo(x + seg, GROUND - 42 - seeded(i * 5 + 2) * 28);
    }
    ctx.lineTo(W + 20, GROUND - 42);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // Edifícios
    const bSeg = 148;
    const bOff = (worldX * 0.38) % bSeg;
    const bStart = Math.floor((worldX * 0.38) / bSeg) - 1;
    for (let k = 0; k < 9; k++) {
      const i = bStart + k;
      const bx = i * bSeg - bOff + seeded(i * 7) * 18;
      const bh = 132 + seeded(i * 11 + 4) * 150;
      const bw = 104 + seeded(i * 13 + 8) * 38;
      const by = GROUND - 58 - bh;
      ctx.fillStyle = seeded(i) > 0.5 ? zone.building : zone.buildingDark;
      roundRect(bx, by, bw, bh + 58, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.13)";
      ctx.fillRect(bx, by, bw, 5);
      // Janelas
      const cols = 3, rows = 5;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const lit = seeded(i * 31 + c * 7 + r * 13) > (zone.id === "cuito" ? 0.62 : 0.38);
          ctx.fillStyle = lit ? (zone.id === "cuito" ? "rgba(255,240,170,0.85)" : zone.accent) : "rgba(255,255,255,0.13)";
          ctx.fillRect(bx + 14 + c * 30, by + 18 + r * 28, 16, 18);
        }
      }
      // Letreiros
      if (seeded(i * 17 + 3) > 0.45) {
        const label = SIGNS[Math.abs(i) % SIGNS.length];
        ctx.save();
        ctx.font = "900 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = zone.accent;
        ctx.shadowColor = zone.accent;
        ctx.shadowBlur = zone.id === "cuito" ? 0 : 12;
        ctx.fillText(label, bx + bw / 2, by + 174);
        ctx.restore();
      }
    }

    // Postes / luzes próximas
    const lSeg = 270;
    const lOff = (worldX * 0.66) % lSeg;
    const lStart = Math.floor((worldX * 0.66) / lSeg) - 1;
    ctx.save();
    ctx.strokeStyle = "rgba(10,25,40,0.72)"; ctx.lineWidth = 5;
    for (let k = 0; k < 6; k++) {
      const i = lStart + k;
      const lx = i * lSeg - lOff + 40;
      ctx.beginPath(); ctx.moveTo(lx, GROUND - 4); ctx.lineTo(lx, GROUND - 150); ctx.lineTo(lx + 34, GROUND - 150); ctx.stroke();
      ctx.fillStyle = zone.accent;
      ctx.shadowColor = zone.accent; ctx.shadowBlur = zone.id === "cuito" ? 0 : 16;
      ctx.beginPath(); ctx.arc(lx + 38, GROUND - 146, 6, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    // Chão / estrada
    ctx.fillStyle = zone.ground;
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(0, GROUND, W, 5);
    ctx.fillStyle = zone.road;
    ctx.fillRect(0, GROUND + 16, W, H - GROUND - 16);
    const dashOff = worldX % 96;
    ctx.fillStyle = zone.id === "cuito" ? "rgba(255,255,255,0.72)" : zone.accent + "cc";
    for (let x = -dashOff; x < W + 96; x += 96) {
      roundRect(x, GROUND + 42, 52, 7, 4); ctx.fill();
    }
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = 2;
    const crackOff = (worldX * 0.85) % 210;
    const crackStart = Math.floor((worldX * 0.85) / 210) - 1;
    for (let k = 0; k < 7; k++) {
      const i = crackStart + k;
      const cx = i * 210 - crackOff + seeded(i * 19) * 90;
      ctx.beginPath();
      ctx.moveTo(cx, GROUND + 30 + seeded(i) * 28);
      ctx.lineTo(cx + 24, GROUND + 38 + seeded(i + 4) * 22);
      ctx.lineTo(cx + 42, GROUND + 34 + seeded(i + 8) * 30);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPickup(p) {
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2 + Math.sin(elapsed * 4 + p.phase) * 3;
    ctx.save();
    ctx.translate(cx, cy);
    if (p.kind === "coin" || p.kind === "bigcoin") {
      const r = p.kind === "bigcoin" ? 18 : 13;
      const squeeze = 0.32 + 0.68 * Math.abs(Math.cos(elapsed * 5 + p.phase));
      ctx.scale(squeeze, 1);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
      g.addColorStop(0, "#fff3a6"); g.addColorStop(0.55, "#ffd23f"); g.addColorStop(1, "#f59e0b");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(146,64,14,0.8)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#92400e"; ctx.font = `1000 ${p.kind === "bigcoin" ? 14 : 11}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("Kz", 0, 1);
    } else if (p.kind === "cell") {
      ctx.fillStyle = "#0ea5e9";
      roundRect(-18, -11, 32, 22, 5); ctx.fill();
      ctx.fillStyle = "#67e8f9"; ctx.fillRect(14, -6, 6, 12);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(2, -8); ctx.lineTo(-6, 2); ctx.lineTo(0, 2); ctx.lineTo(-3, 9); ctx.lineTo(7, -1); ctx.lineTo(1, -1); ctx.closePath(); ctx.fill();
    } else if (p.kind === "package") {
      ctx.fillStyle = "#b7793f"; roundRect(-21, -16, 42, 33, 4); ctx.fill();
      ctx.fillStyle = "#d99a55"; ctx.fillRect(-21, -16, 42, 8);
      ctx.fillStyle = "#ff7a1a"; ctx.fillRect(-4, -16, 8, 33);
      ctx.strokeStyle = "rgba(80,40,8,0.55)"; ctx.lineWidth = 2; ctx.strokeRect(-21, -16, 42, 33);
    } else if (p.kind === "heart") {
      ctx.fillStyle = "#ff3d5e";
      ctx.beginPath();
      ctx.moveTo(0, 13);
      ctx.bezierCurveTo(-18, -2, -14, -16, -5, -16);
      ctx.bezierCurveTo(-1, -16, 0, -12, 0, -9);
      ctx.bezierCurveTo(0, -12, 1, -16, 5, -16);
      ctx.bezierCurveTo(14, -16, 18, -2, 0, 13);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath(); ctx.arc(-6, -8, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawObstacle(ob) {
    ctx.save();
    if (ob.kind === "cone") {
      ctx.fillStyle = "#7c2d12"; roundRect(ob.x - 3, GROUND - 8, ob.w + 6, 9, 3); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ob.x + ob.w / 2, ob.y + 3);
      ctx.lineTo(ob.x + ob.w - 3, GROUND - 5);
      ctx.lineTo(ob.x + 3, GROUND - 5);
      ctx.closePath();
      ctx.fillStyle = "#ff7a1a"; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillRect(ob.x, ob.y + 22, ob.w, 9);
      ctx.fillRect(ob.x, ob.y + 36, ob.w, 6);
      ctx.restore();
    } else if (ob.kind === "caixa" || ob.kind === "caixa2") {
      const levels = ob.kind === "caixa2" ? 2 : 1;
      for (let i = 0; i < levels; i++) {
        const y = GROUND - (i + 1) * 52 - (levels === 1 ? 12 : 0);
        const yy = levels === 1 ? ob.y : GROUND - (i + 1) * 52;
        ctx.fillStyle = "#a9713d"; roundRect(ob.x, yy, ob.w, 52, 5); ctx.fill();
        ctx.strokeStyle = "#6b3f18"; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = "rgba(80,40,8,0.55)"; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ob.x + 7, yy + 45); ctx.lineTo(ob.x + ob.w - 7, yy + 7);
        ctx.moveTo(ob.x + ob.w - 7, yy + 45); ctx.lineTo(ob.x + 7, yy + 7);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.fillRect(ob.x + 5, yy + 5, ob.w - 10, 5);
      }
    } else if (ob.kind === "barreira") {
      ctx.fillStyle = "#334155";
      ctx.fillRect(ob.x + 10, GROUND - 48, 8, 48);
      ctx.fillRect(ob.x + ob.w - 18, GROUND - 48, 8, 48);
      ctx.save();
      roundRect(ob.x, ob.y + 4, ob.w, 30, 7); ctx.clip();
      for (let i = -1; i < 7; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#ff7a1a" : "#ffffff";
        ctx.save();
        ctx.translate(ob.x + i * 24, ob.y);
        ctx.rotate(0.5);
        ctx.fillRect(0, -8, 13, 58);
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(15,23,42,0.65)"; ctx.lineWidth = 2;
      roundRect(ob.x, ob.y + 4, ob.w, 30, 7); ctx.stroke();
      ctx.fillStyle = "#0f172a"; ctx.font = "1000 12px system-ui"; ctx.textAlign = "center";
      ctx.fillText("CUIDADO", ob.x + ob.w / 2, ob.y - 5);
    } else if (ob.kind === "placa") {
      ctx.strokeStyle = "rgba(15,23,42,0.78)"; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ob.x + 24, -5); ctx.lineTo(ob.x + 24, ob.y + 2);
      ctx.moveTo(ob.x + ob.w - 24, -5); ctx.lineTo(ob.x + ob.w - 24, ob.y + 2);
      ctx.stroke();
      const g = ctx.createLinearGradient(0, ob.y, 0, ob.y + ob.h);
      g.addColorStop(0, "#ffb25e"); g.addColorStop(1, "#ff6a00");
      ctx.fillStyle = g;
      roundRect(ob.x, ob.y, ob.w, ob.h, 12); ctx.fill();
      ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 4; ctx.stroke();
      // seta para baixo
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(ob.x + ob.w / 2 - 15, ob.y + 18);
      ctx.lineTo(ob.x + ob.w / 2 + 15, ob.y + 18);
      ctx.lineTo(ob.x + ob.w / 2 + 15, ob.y + 36);
      ctx.lineTo(ob.x + ob.w / 2 + 28, ob.y + 36);
      ctx.lineTo(ob.x + ob.w / 2, ob.y + 56);
      ctx.lineTo(ob.x + ob.w / 2 - 28, ob.y + 36);
      ctx.lineTo(ob.x + ob.w / 2 - 15, ob.y + 36);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#241000"; ctx.font = "1000 13px system-ui"; ctx.textAlign = "center";
      ctx.fillText("BAIXA!", ob.x + ob.w / 2, ob.y - 8);
      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.arc(ob.x + 14, ob.y + 12, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ob.x + ob.w - 14, ob.y + 12, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawEnemy(en) {
    ctx.save();
    if (en.kind === "robot") {
      const cx = en.x + en.w / 2;
      const legSwing = Math.sin(en.phase) * 8;
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 10, en.y + 58); ctx.lineTo(cx - 16 + legSwing, GROUND - 5);
      ctx.moveTo(cx + 12, en.y + 58); ctx.lineTo(cx + 18 - legSwing, GROUND - 5);
      ctx.stroke();
      ctx.fillStyle = "#ff7a1a";
      ctx.beginPath(); ctx.ellipse(cx - 16 + legSwing, GROUND - 5, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 18 - legSwing, GROUND - 5, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      const g = ctx.createLinearGradient(0, en.y + 16, 0, en.y + 66);
      g.addColorStop(0, "#334155"); g.addColorStop(1, "#0f172a");
      ctx.fillStyle = g; roundRect(en.x + 7, en.y + 17, en.w - 14, 48, 12); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.2)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ff3d5e";
      ctx.beginPath(); ctx.arc(cx - 8, en.y + 34, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 8, en.y + 34, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ff3d5e"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 10, en.y + 50); ctx.lineTo(cx + 10, en.y + 46); ctx.stroke();
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(en.x + 9, en.y + 28); ctx.lineTo(en.x - 3, en.y + 48 + legSwing * 0.4);
      ctx.moveTo(en.x + en.w - 9, en.y + 28); ctx.lineTo(en.x + en.w + 3, en.y + 48 - legSwing * 0.4);
      ctx.stroke();
      ctx.strokeStyle = "#64748b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, en.y + 16); ctx.lineTo(cx, en.y + 3); ctx.stroke();
      ctx.fillStyle = "#ff3d5e"; ctx.beginPath(); ctx.arc(cx, en.y + 2, 4, 0, Math.PI * 2); ctx.fill();
      if (en.hp > 1) {
        ctx.fillStyle = "#ffd23f"; ctx.font = "1000 11px system-ui"; ctx.textAlign = "center";
        ctx.fillText("♥♥", cx, en.y - 8);
      }
    } else {
      const bobY = Math.sin(elapsed * 5 + en.phase) * 7;
      const cx = en.x + en.w / 2;
      const cy = en.y + en.h / 2 + bobY;
      ctx.strokeStyle = "rgba(15,23,42,0.85)"; ctx.lineWidth = 4; ctx.lineCap = "round";
      const spin = Math.sin(elapsed * 42 + en.phase) * 16;
      ctx.beginPath();
      ctx.moveTo(en.x - 10, cy - 16); ctx.lineTo(en.x + 20, cy - 10);
      ctx.moveTo(en.x + en.w + 10, cy - 16); ctx.lineTo(en.x + en.w - 20, cy - 10);
      ctx.stroke();
      ctx.strokeStyle = "rgba(226,232,240,0.9)"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(en.x - 14 + spin * 0.2, cy - 18); ctx.lineTo(en.x + 2 + spin * 0.2, cy - 18);
      ctx.moveTo(en.x + en.w - 2 - spin * 0.2, cy - 18); ctx.lineTo(en.x + en.w + 14 - spin * 0.2, cy - 18);
      ctx.stroke();
      const g = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, 42);
      g.addColorStop(0, "#475569"); g.addColorStop(1, "#0f172a");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(cx, cy, 37, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff3d5e";
      ctx.shadowColor = "#ff3d5e"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(cx - 8, cy + 3, 7, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#39e6ff";
      ctx.beginPath(); ctx.arc(cx + 18, cy - 4, 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#334155"; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 17); ctx.lineTo(cx - 18, cy + 27);
      ctx.moveTo(cx + 14, cy + 17); ctx.lineTo(cx + 18, cy + 27);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShadow(entityX, entityY, w, groundY = GROUND) {
    const h = clamp(1 - Math.max(0, groundY - entityY) / 360, 0.25, 1);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.25 * h})`;
    ctx.beginPath();
    ctx.ellipse(entityX, groundY + 8, w * 0.42 * h + 8, 8 * h + 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFallbackBot() {
    ctx.fillStyle = "#0f2440";
    ctx.beginPath(); ctx.arc(0, -112, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#39e6ff";
    roundRect(-18, -124, 10, 24, 5); ctx.fill();
    roundRect(8, -124, 10, 24, 5); ctx.fill();
    ctx.fillStyle = "#ff7a1a";
    roundRect(-34, -58, 68, 58, 14); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "1000 24px system-ui"; ctx.textAlign = "center";
    ctx.fillText("A", 0, -20);
  }

  function drawPlayer() {
    if (!player) return;
    const skin = currentSkin();
    const img = images[skin.img];
    const ducking = input.duck && player.grounded && mode === "playing";
    drawShadow(player.x, player.y, 74);

    ctx.save();
    const blink = player.invuln > 0 && Math.floor(elapsed * 14) % 2 === 0;
    ctx.globalAlpha = blink ? 0.35 : 1;
    const bob = player.grounded && !ducking ? Math.abs(Math.sin(player.runCycle)) * 5 : 0;
    ctx.translate(player.x, player.y - bob);
    let tilt = 0;
    if (!player.grounded) tilt = clamp(player.vy / 3400, -0.17, 0.24);
    else if (ducking) tilt = -0.1;
    else tilt = Math.sin(player.runCycle) * 0.035;
    ctx.rotate(tilt);
    if (img && img.complete && img.naturalWidth > 0) {
      const visualH = ducking ? 122 : 170;
      const visualW = visualH * (img.naturalWidth / img.naturalHeight);
      let squash = 1;
      if (ducking) squash = 0.62;
      else if (!player.grounded) squash = 1 + clamp(Math.abs(player.vy) / 9000, 0, 0.07);
      else squash = 1 + Math.sin(player.runCycle * 2) * 0.022;
      ctx.scale(skin.flip ? -1 : 1, squash);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, -visualW / 2, -visualH, visualW, visualH);
    } else {
      drawFallbackBot();
    }
    ctx.restore();

    // Flash do ataque / megafone
    if (player.attackFlash > 0) {
      const mx = player.x + 72;
      const my = player.y + skin.muzzleY + 30 + (ducking ? 28 : 0);
      ctx.save();
      ctx.strokeStyle = skin.id === "anunciador" ? "#39e6ff" : "#ffb25e";
      ctx.fillStyle = "rgba(57,230,255,0.9)";
      ctx.lineWidth = 4; ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const rr = 13 + i * 10 + (0.13 - player.attackFlash) * 40;
        ctx.beginPath();
        ctx.arc(mx, my, rr, -0.75, 0.75);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if (player.shield) {
      ctx.save();
      ctx.strokeStyle = "rgba(57,230,255,0.85)";
      ctx.fillStyle = "rgba(57,230,255,0.10)";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#39e6ff"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(player.x, player.y - 76, 80, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function drawProjectile(pr) {
    ctx.save();
    const g = ctx.createLinearGradient(pr.x, pr.y, pr.x + pr.w, pr.y);
    g.addColorStop(0, "rgba(57,230,255,0)");
    g.addColorStop(0.5, "#39e6ff");
    g.addColorStop(1, "#ffffff");
    ctx.fillStyle = g;
    ctx.shadowColor = "#39e6ff"; ctx.shadowBlur = 12;
    roundRect(pr.x, pr.y, pr.w, pr.h, 7); ctx.fill();
    ctx.fillStyle = "#ff7a1a";
    ctx.beginPath(); ctx.arc(pr.x + pr.w - 6, pr.y + pr.h / 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake) * 0.55);
    const zone = currentZone();
    drawBackground(zone);

    for (const p of pickups) drawPickup(p);
    for (const ob of obstacles) drawObstacle(ob);
    for (const en of enemies) drawEnemy(en);
    for (const pr of projectiles) drawProjectile(pr);
    drawPlayer();

    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    for (const t of floatingTexts) {
      ctx.save();
      ctx.globalAlpha = clamp(t.life / t.maxLife, 0, 1);
      ctx.font = "1000 17px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 4;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    // Linhas de velocidade em alta velocidade
    if (mode === "playing" && speed > 560) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (let i = 0; i < 7; i++) {
        const y = 70 + ((i * 67 + Math.floor(elapsed * 13) * 37) % 300);
        const x = ((i * 173 + elapsed * 900) % (W + 180)) - 90;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 54, y); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    if (damageFlash > 0) {
      ctx.fillStyle = `rgba(255,30,60,${damageFlash * 0.18})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (mode === "playing" && player && player.hearts === 1) {
      const pulse = 0.06 + Math.abs(Math.sin(elapsed * 5)) * 0.06;
      const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78);
      vg.addColorStop(0, "transparent");
      vg.addColorStop(1, `rgba(255,30,60,${pulse})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
  }

  /* ---------- Loop principal ---------- */
  function frame(ts) {
    requestAnimationFrame(frame);
    let dt = (ts - lastTime) / 1000;
    lastTime = ts;
    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.033);
    elapsed += dt;

    if (mode === "playing") {
      update(dt);
    } else if (mode === "menu") {
      worldX += 155 * dt;
      if (player) {
        player.runCycle += dt * 9;
        dustTimer -= dt;
        if (dustTimer <= 0) { spawnDust(); dustTimer = 0.12; }
      }
      updateParticles(dt);
    } else if (mode === "over") {
      worldX += 35 * dt;
      updateParticles(dt);
      damageFlash = Math.max(0, damageFlash - dt * 2);
    }
    render();
  }
  let lastTime = performance.now();

  function fitCanvas() {
    dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------- Entradas ---------- */
  function toggleSound() {
    save.sound = !save.sound;
    persist(); renderMenu(); ensureAudio();
    toast(save.sound ? "Som ligado 🔊" : "Som desligado 🔇");
    if (save.sound) sfx.click();
  }

  window.addEventListener("keydown", e => {
    const codes = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
    if (codes.includes(e.code)) e.preventDefault();
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      if (!e.repeat) tryJump();
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      input.duck = true;
    } else if (e.code === "KeyX" || e.code === "KeyJ") {
      input.attack = true;
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (!ui.shop.classList.contains("hidden")) closeShop();
      else if (mode === "playing") pauseGame();
      else if (mode === "paused") resumeGame();
    } else if (e.code === "Enter") {
      if (mode === "menu") startGame();
      else if (mode === "over") startGame();
      else if (mode === "paused" && ui.shop.classList.contains("hidden")) resumeGame();
    } else if (e.code === "KeyM") {
      toggleSound();
    }
  });
  window.addEventListener("keyup", e => {
    if (e.code === "ArrowDown" || e.code === "KeyS") input.duck = false;
    if (e.code === "KeyX" || e.code === "KeyJ") input.attack = false;
  });
  window.addEventListener("blur", () => { input.duck = false; input.attack = false; });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && mode === "playing") pauseGame();
  });

  function bindHold(element, onDown, onUp) {
    if (!element) return;
    const start = e => {
      e.preventDefault();
      ensureAudio();
      element.classList.add("active");
      try { element.setPointerCapture(e.pointerId); } catch {}
      onDown();
    };
    const end = e => {
      e.preventDefault();
      element.classList.remove("active");
      if (onUp) onUp();
    };
    element.addEventListener("pointerdown", start);
    element.addEventListener("pointerup", end);
    element.addEventListener("pointercancel", end);
    element.addEventListener("lostpointercapture", () => { element.classList.remove("active"); if (onUp) onUp(); });
    element.addEventListener("contextmenu", e => e.preventDefault());
  }
  bindHold($("jumpBtn"), () => tryJump(), null);
  bindHold($("duckBtn"), () => { input.duck = true; }, () => { input.duck = false; });
  bindHold($("attackBtn"), () => { input.attack = true; }, () => { input.attack = false; });

  canvas.addEventListener("pointerdown", e => {
    if (mode !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    if (x > 0.48) tryJump();
    else { input.duck = true; setTimeout(() => { if (mode === "playing") input.duck = false; }, 350); }
  });
  $("stageWrap").addEventListener("contextmenu", e => e.preventDefault());

  $("playBtn").addEventListener("click", startGame);
  $("retryBtn").addEventListener("click", startGame);
  $("shopBtn").addEventListener("click", () => openShop("menu"));
  $("overShopBtn").addEventListener("click", () => openShop("gameover"));
  $("pauseShopBtn").addEventListener("click", () => openShop("pause"));
  $("closeShopBtn").addEventListener("click", closeShop);
  $("howBtn").addEventListener("click", () => { ui.howto.classList.toggle("hidden"); sfx.click(); });
  $("pauseBtn").addEventListener("click", pauseGame);
  $("resumeBtn").addEventListener("click", resumeGame);
  $("pauseRestartBtn").addEventListener("click", startGame);
  $("pauseMenuBtn").addEventListener("click", goMenu);
  $("overMenuBtn").addEventListener("click", goMenu);
  $("soundBtn").addEventListener("click", toggleSound);

  window.addEventListener("resize", fitCanvas);
  window.addEventListener("orientationchange", () => setTimeout(fitCanvas, 80));

  /* ---------- Arranque ---------- */
  if (!isZoneUnlocked(zoneById(selectedZoneId))) selectedZoneId = "cuito";
  bonusScore = 0;
  resetAttract();
  fitCanvas();
  renderAllUI();
  setMode("menu");
  requestAnimationFrame(frame);
})();
