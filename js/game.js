let state = JSON.parse(JSON.stringify(defaultState));

function getShardMultiplier() { return 1 + (state.timeShards || 0) * 0.5; }
function getSpeedMultiplier() {
    return (1 + state.upgrades.oil * 0.20 + state.upgrades.turboSpring * 0.15) * getShardMultiplier();
}
function getCashMultiplier() {
    return (1 + state.upgrades.multiplier * 0.25 + state.upgrades.chronosVault * 0.10) * getShardMultiplier();
}
function getFlipMultiplier() {
    return (1 + state.upgrades.flipPower * 0.30) * getShardMultiplier();
}
function getCustomerMultiplier() {
    return (1 + state.upgrades.magnet * 0.20) * getShardMultiplier();
}
function getPendingShards() {
    if (state.totalCashEarned < 50000) return 0;
    return Math.floor(Math.sqrt(state.totalCashEarned / 50000));
}
function getUpgradeCost(def) {
    const lvl = state.upgrades[def.id] || 0;
    return Math.floor(def.baseCost * Math.pow(def.costMult, lvl));
}
function formatTime(sec) {
    if (sec < 60) return `${sec.toFixed(1)}s`;
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(0).padStart(2, '0');
    return `${m}m ${s}s`;
}
function formatNum(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return Math.floor(num).toLocaleString();
}

function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    const colors = {
        info: 'bg-slate-800 border-white/15 text-white',
        success: 'bg-emerald-950/95 border-emerald-500/50 text-emerald-300',
        gold: 'bg-amber-950/95 border-amber-500/50 text-amber-300',
        error: 'bg-rose-950/95 border-rose-500/50 text-rose-300'
    };
    toast.className = `pointer-events-auto border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold shadow-xl backdrop-blur-md transition-all duration-300 translate-y-2 opacity-0 ${colors[type]}`;
    toast.textContent = msg;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.remove('translate-y-2', 'opacity-0'));
    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, 2600);
}

function spawnFloatText(x, y, text, color = '#10B981') {
    const el = document.createElement('div');
    el.className = 'floating-text font-mono text-sm sm:text-base';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 900);
}

function generateCustomer() {
    const profile = CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)];
    const scale = Math.max(1, state.watches.length * 2.2);
    const targetSeconds = Math.floor((20 + Math.random() * 35) * scale);
    const payout = Math.floor(targetSeconds * 1.15 * getCustomerMultiplier());
    return { id: 'c_' + Math.random().toString(36).slice(2, 9), name: profile.name, role: profile.role, icon: profile.icon, reqSeconds: targetSeconds, payout };
}

function ensureCustomers() {
    while (state.customers.length < 4) state.customers.push(generateCustomer());
}

function getQuestProgress(q) {
    if (q.type === 'watchCount') return state.watches.length;
    return state[q.type] || 0;
}

function renderHUD() {
    document.getElementById('hud-seconds').textContent = state.seconds.toFixed(1);
    document.getElementById('hud-cash').textContent = '$' + formatNum(state.cash);
    let totalRate = 0;
    const speedMult = getSpeedMultiplier();
    state.watches.forEach(w => { if (w.running) totalRate += WATCH_TIERS[w.tier].baseRate * speedMult; });
    document.getElementById('hud-rate').textContent = `${totalRate.toFixed(1)}/s`;
    document.getElementById('badge-watches').textContent = state.watches.length;

    const shardsEl = document.getElementById('hud-shards');
    const pending = getPendingShards();
    shardsEl.textContent = pending > 0 ? `${state.timeShards || 0} (+${pending})` : (state.timeShards || 0);

    const readyCustomers = state.customers.filter(c => state.seconds >= c.reqSeconds).length;
    const cBadge = document.getElementById('badge-customers');
    cBadge.textContent = readyCustomers;
    cBadge.classList.toggle('hidden', readyCustomers === 0);

    const hasQuest = QUEST_DEFS.some(q => !state.questsClaimed.includes(q.id) && getQuestProgress(q) >= q.goal);
    document.getElementById('badge-quests').classList.toggle('hidden', !hasQuest);
}

function renderWatchesTable() {
    const tbody = document.getElementById('watches-table-body');
    tbody.innerHTML = '';
    const speedMult = getSpeedMultiplier();
    const flipMult = getFlipMultiplier();

    WATCH_TIERS.forEach((tier, tierIdx) => {
        const units = state.watches.filter(w => w.tier === tierIdx);
        const stored = units.reduce((sum, w) => sum + w.elapsed, 0);
        const canBuy = state.cash >= tier.cost;
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-white/[0.03] transition';
        tr.innerHTML = `
            <td class="py-2.5 px-4 font-bold ${tier.color}">${tier.name}</td>
            <td class="py-2.5 px-3 font-mono">${units.length}</td>
            <td class="py-2.5 px-3 font-mono text-cyan-300">+${(tier.baseRate * speedMult).toFixed(1)}s/s</td>
            <td class="py-2.5 px-3 font-mono text-amber-300">+${(tier.clickTime * flipMult).toFixed(1)}s / +$${Math.floor(tier.clickCash * flipMult)}</td>
            <td class="py-2.5 px-3 font-mono text-slate-300">${formatTime(stored)}</td>
            <td class="py-2.5 px-4 text-right">
                <button onclick="buyWatchTier(${tierIdx})" class="btn-tactile px-3 py-1.5 rounded-lg text-xs font-extrabold ${canBuy ? 'bg-amber-500 hover:bg-amber-400 text-obsidian' : 'bg-slate-800 text-slate-500'}" ${!canBuy ? 'disabled' : ''}>
                    +1 ($${formatNum(tier.cost)})
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function renderWatches() {
    renderWatchesTable();
    const grid = document.getElementById('watches-grid');
    grid.innerHTML = '';

    state.watches.forEach(w => {
        const tier = WATCH_TIERS[w.tier];
        const rate = tier.baseRate * getSpeedMultiplier();
        const cashValue = Math.floor(w.elapsed * 0.45 * getCashMultiplier());
        const pct = Math.min(100, (w.elapsed / 30) * 100);
        const strokeDash = 251.2;
        const strokeOffset = strokeDash - (strokeDash * pct) / 100;

        const card = document.createElement('div');
        card.className = `watch-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${w.running ? 'active' : ''}`;
        card.dataset.watchId = w.id;
        card.innerHTML = `
            <div class="flex items-start justify-between">
                <div>
                    <div class="text-[10px] font-mono uppercase tracking-widest text-slate-400">Unit #${w.id}</div>
                    <h3 class="font-bold text-sm sm:text-base ${tier.color}">${tier.name}</h3>
                </div>
                <span class="font-mono text-xs bg-black/30 px-2 py-1 rounded-lg text-cyan-300 font-bold">+${rate.toFixed(1)}s/s</span>
            </div>
            <div onclick="flipAndCollectWatch(${w.id}, event)" title="Click to Flip, Move & Collect Time + Cash!" class="relative flex items-center justify-center py-2 cursor-pointer active:scale-95 transition-transform">
                <svg class="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="7"></circle>
                    <circle class="watch-ring transition-all duration-150" cx="50" cy="50" r="40" fill="none" stroke="${tier.ring}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${strokeDash}" stroke-dashoffset="${strokeOffset}"></circle>
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center">
                    <span class="watch-time font-mono font-extrabold text-xl text-white">${formatTime(w.elapsed)}</span>
                    <span class="watch-val text-[11px] font-mono font-bold text-emerald-400">$${cashValue}</span>
                    <span class="text-[9px] font-mono text-amber-400/90 uppercase tracking-wider mt-0.5">Flip +${(tier.clickTime * getFlipMultiplier()).toFixed(1)}s &amp; $${Math.floor(tier.clickCash * getFlipMultiplier())}</span>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
                <button onclick="toggleWatch(${w.id})" class="btn-tactile py-2 rounded-xl text-xs font-extrabold ${w.running ? 'bg-slate-700 hover:bg-slate-600 text-amber-300' : 'bg-emerald-500 hover:bg-emerald-400 text-obsidian'}">${w.running ? '⏸ PAUSE' : '▶ RUN'}</button>
                <button onclick="cashOutWatch(${w.id}, event)" class="btn-tactile bg-amber-500 hover:bg-amber-400 text-obsidian py-2 rounded-xl text-xs font-extrabold" ${w.elapsed < 1 ? 'disabled' : ''}>💰 CASH OUT</button>
            </div>
        `;
        grid.appendChild(card);
    });

    const buyBtn = document.getElementById('btn-buy-watch');
    const info = document.getElementById('next-watch-info');
    const nextTierIndex = Math.min(state.watches.length, WATCH_TIERS.length - 1);
    const nextTier = WATCH_TIERS[nextTierIndex];
    buyBtn.disabled = state.cash < nextTier.cost;
    info.textContent = `Add ${nextTier.name} (${nextTier.baseRate}s/s) — Cost: $${formatNum(nextTier.cost)}`;
}

function updateWatchDisplays() {
    const cashMult = getCashMultiplier();
    state.watches.forEach(w => {
        const card = document.querySelector(`[data-watch-id="${w.id}"]`);
        if (!card) return;
        const timeEl = card.querySelector('.watch-time');
        const valEl = card.querySelector('.watch-val');
        const ringEl = card.querySelector('.watch-ring');
        const cashBtn = card.querySelector('button[onclick^="cashOutWatch"]');
        const cashVal = Math.floor(w.elapsed * 0.45 * cashMult);
        if (timeEl) timeEl.textContent = formatTime(w.elapsed);
        if (valEl) valEl.textContent = '$' + formatNum(cashVal);
        if (ringEl) ringEl.style.strokeDashoffset = 251.2 - (251.2 * Math.min(100, (w.elapsed / 30) * 100)) / 100;
        if (cashBtn) cashBtn.disabled = w.elapsed < 1;
    });
}

function renderCustomers() {
    const grid = document.getElementById('customers-grid');
    grid.innerHTML = '';
    ensureCustomers();
    state.customers.forEach(c => {
        const canServe = state.seconds >= c.reqSeconds;
        const card = document.createElement('div');
        card.className = `watch-card rounded-2xl p-4 flex items-center justify-between gap-3 ${canServe ? 'border-emerald-500/50' : ''}`;
        card.innerHTML = `
            <div class="flex items-center gap-3">
                <div class="w-12 h-12 rounded-2xl bg-slate-800 border border-white/10 flex items-center justify-center text-2xl shrink-0">${c.icon}</div>
                <div>
                    <h3 class="font-bold text-white text-sm sm:text-base">${c.name}</h3>
                    <p class="text-xs text-slate-400">${c.role}</p>
                    <div class="flex items-center gap-2 mt-1">
                        <span class="text-xs font-mono font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-md">Needs ${c.reqSeconds}s</span>
                        <span class="text-xs font-mono font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-md">Pays $${formatNum(c.payout)}</span>
                    </div>
                </div>
            </div>
            <button onclick="serveCustomer('${c.id}', event)" class="btn-tactile shrink-0 px-3.5 py-2.5 rounded-xl text-xs font-extrabold ${canServe ? 'bg-emerald-500 hover:bg-emerald-400 text-obsidian' : 'bg-slate-800 text-slate-500'}" ${!canServe ? 'disabled' : ''}>${canServe ? 'SERVE' : 'NEED TIME'}</button>
        `;
        grid.appendChild(card);
    });
}

function renderUpgrades() {
    const tierGrid = document.getElementById('tier-upgrades-grid');
    tierGrid.innerHTML = '';
    WATCH_TIERS.forEach((tier, idx) => {
        const count = state.watches.filter(w => w.tier === idx).length;
        const canAfford = state.cash >= tier.cost;
        const card = document.createElement('div');
        card.className = 'watch-card rounded-2xl p-4 flex flex-col justify-between gap-3';
        card.innerHTML = `
            <div>
                <div class="flex items-center justify-between mb-1">
                    <span class="text-xs font-mono text-slate-400">TIER ${idx + 1}</span>
                    <span class="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-white/10 text-amber-300">OWNED: ${count}</span>
                </div>
                <h4 class="font-bold text-sm sm:text-base ${tier.color}">${tier.name}</h4>
                <p class="text-xs text-slate-400 mt-1">${tier.baseRate}s/s • Flip: +${tier.clickTime}s &amp; $${tier.clickCash}</p>
            </div>
            <button onclick="buyWatchTier(${idx})" class="w-full btn-tactile py-2.5 rounded-xl text-xs font-extrabold ${canAfford ? 'bg-amber-500 hover:bg-amber-400 text-obsidian' : 'bg-slate-800 text-slate-500'}" ${!canAfford ? 'disabled' : ''}>ADD UNIT — $${formatNum(tier.cost)}</button>
        `;
        tierGrid.appendChild(card);
    });

    const grid = document.getElementById('upgrades-grid');
    grid.innerHTML = '';
    UPGRADE_DEFS.forEach(def => {
        const lvl = state.upgrades[def.id] || 0;
        const isMax = lvl >= def.maxLevel;
        const cost = getUpgradeCost(def);
        const canAfford = state.cash >= cost && !isMax;
        const card = document.createElement('div');
        card.className = 'watch-card rounded-2xl p-4 flex flex-col justify-between gap-3';
        card.innerHTML = `
            <div>
                <div class="flex items-center justify-between mb-2">
                    <span class="text-2xl">${def.icon}</span>
                    <span class="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-white/10 text-amber-300">LVL ${lvl} / ${def.maxLevel}</span>
                </div>
                <h3 class="font-bold text-white text-sm sm:text-base">${def.name}</h3>
                <p class="text-xs text-slate-400 mt-1">${def.desc}</p>
            </div>
            <button onclick="buyUpgrade('${def.id}')" class="w-full btn-tactile py-2.5 rounded-xl text-xs font-extrabold ${isMax ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : canAfford ? 'bg-amber-500 hover:bg-amber-400 text-obsidian' : 'bg-slate-800 text-slate-500'}" ${!canAfford ? 'disabled' : ''}>${isMax ? 'MAXED OUT' : `BUY — $${formatNum(cost)}`}</button>
        `;
        grid.appendChild(card);
    });
}

function renderQuests() {
    const list = document.getElementById('quests-list');
    list.innerHTML = '';
    QUEST_DEFS.forEach(q => {
        const claimed = state.questsClaimed.includes(q.id);
        const prog = getQuestProgress(q);
        const pct = Math.min(100, (prog / q.goal) * 100);
        const ready = prog >= q.goal && !claimed;
        const row = document.createElement('div');
        row.className = `watch-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${ready ? 'border-amber-400/60' : ''}`;
        row.innerHTML = `
            <div class="flex-1 space-y-1.5">
                <div class="flex items-center gap-2">
                    <h3 class="font-bold text-white text-sm sm:text-base">${q.title}</h3>
                    <span class="text-xs font-mono text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-md">+$${q.reward}</span>
                </div>
                <p class="text-xs text-slate-400">${q.desc}</p>
                <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div class="h-full transition-all duration-300 ${claimed ? 'bg-emerald-500' : 'bg-amber-400'}" style="width: ${pct}%"></div>
                </div>
                <div class="text-[10px] font-mono text-slate-400">${Math.min(Math.floor(prog), q.goal)} / ${q.goal}</div>
            </div>
            <button onclick="claimQuest('${q.id}')" class="btn-tactile shrink-0 px-4 py-2 rounded-xl text-xs font-extrabold ${claimed ? 'bg-slate-800 text-emerald-400' : ready ? 'bg-amber-500 hover:bg-amber-400 text-obsidian' : 'bg-slate-800 text-slate-500'}" ${!ready ? 'disabled' : ''}>${claimed ? '✓ CLAIMED' : ready ? 'CLAIM REWARD' : 'IN PROGRESS'}</button>
        `;
        list.appendChild(row);
    });
}

window.buyWatchTier = function(tierIdx) {
    const tier = WATCH_TIERS[tierIdx];
    if (!tier || state.cash < tier.cost) { Sound.playError(); return; }
    state.cash -= tier.cost;
    const id = state.nextWatchId || (state.watches.length + 1);
    state.nextWatchId = id + 1;
    state.watches.push({ id, tier: tierIdx, elapsed: 0, running: true });
    Sound.playUpgrade();
    showToast(`Added ${tier.name} #${id}!`, 'gold');
    saveGame();
    renderWatches();
    if (!document.getElementById('tab-upgrades').classList.contains('hidden')) renderUpgrades();
    renderHUD();
};

window.toggleWatch = function(id) {
    const w = state.watches.find(x => x.id === id);
    if (!w) return;
    w.running = !w.running;
    Sound.playClick();
    renderWatches();
};

window.flipAndCollectWatch = function(id, ev) {
    const w = state.watches.find(x => x.id === id);
    if (!w) return;
    const tier = WATCH_TIERS[w.tier];
    const flipMult = getFlipMultiplier();
    const gainSec = tier.clickTime * flipMult;
    const gainCash = Math.max(1, Math.floor(tier.clickCash * flipMult));

    w.elapsed += gainSec;
    state.seconds += gainSec;
    state.totalSecondsEarned += gainSec;
    state.cash += gainCash;
    state.totalCashEarned += gainCash;

    const card = document.querySelector(`[data-watch-id="${id}"]`);
    if (card) {
        const dx = (Math.random() * 28 - 14).toFixed(0) + 'px';
        const dy = (Math.random() * 20 - 14).toFixed(0) + 'px';
        card.style.setProperty('--flip-x', dx);
        card.style.setProperty('--flip-y', dy);
        card.classList.remove('watch-flip-move');
        void card.offsetWidth;
        card.classList.add('watch-flip-move');
    }

    Sound.playClick();
    if (ev) spawnFloatText(ev.clientX - 28, ev.clientY - 22, `+${gainSec.toFixed(1)}s  +$${gainCash}`, '#FBBF24');
    updateWatchDisplays();
    renderHUD();
};

window.cashOutWatch = function(id, ev) {
    const w = state.watches.find(x => x.id === id);
    if (!w || w.elapsed < 1) return;
    const isLongRun = w.elapsed >= 30;
    const payout = Math.floor(w.elapsed * 0.45 * getCashMultiplier() * (isLongRun ? 1.5 : 1));
    state.cash += payout;
    state.totalCashEarned += payout;
    w.elapsed = 0;
    Sound.playCash();
    if (ev) spawnFloatText(ev.clientX - 20, ev.clientY - 20, `+$${formatNum(payout)}${isLongRun ? ' (1.5x!)' : ''}`, '#FBBF24');
    showToast(`Cashed out $${formatNum(payout)}${isLongRun ? ' — 1.5x Long-Run Bonus!' : ''}`, isLongRun ? 'gold' : 'success');
    saveGame();
    updateWatchDisplays();
    renderHUD();
};

window.serveCustomer = function(id, ev) {
    const idx = state.customers.findIndex(c => c.id === id);
    if (idx === -1) return;
    const c = state.customers[idx];
    if (state.seconds < c.reqSeconds) { Sound.playError(); return; }
    state.seconds -= c.reqSeconds;
    state.cash += c.payout;
    state.totalCashEarned += c.payout;
    state.customersServed++;
    state.customers.splice(idx, 1);
    ensureCustomers();
    Sound.playCash();
    if (ev) spawnFloatText(ev.clientX - 20, ev.clientY - 20, `+$${c.payout}`, '#10B981');
    showToast(`Served ${c.name}! Earned $${formatNum(c.payout)}`, 'success');
    saveGame();
    renderCustomers();
    renderHUD();
};

window.buyUpgrade = function(id) {
    const def = UPGRADE_DEFS.find(u => u.id === id);
    if (!def) return;
    const lvl = state.upgrades[id] || 0;
    const cost = getUpgradeCost(def);
    if (lvl >= def.maxLevel || state.cash < cost) return;
    state.cash -= cost;
    state.upgrades[id] = lvl + 1;
    Sound.playUpgrade();
    showToast(`Upgraded ${def.name} to LVL ${lvl + 1}!`, 'gold');
    saveGame();
    renderUpgrades();
    renderWatches();
    renderHUD();
};

window.claimQuest = function(id) {
    const q = QUEST_DEFS.find(x => x.id === id);
    if (!q || state.questsClaimed.includes(id) || getQuestProgress(q) < q.goal) return;
    state.questsClaimed.push(id);
    state.cash += q.reward;
    state.totalCashEarned += q.reward;
    Sound.playCash();
    showToast(`Quest Complete: ${q.title} (+$${q.reward})`, 'gold');
    saveGame();
    renderQuests();
    renderHUD();
};

function saveGame() {
    try { state.lastSave = Date.now(); localStorage.setItem('THE_STOPWATCH_SAVE', JSON.stringify(state)); } catch (e) {}
}

function loadGame() {
    try {
        const raw = localStorage.getItem('THE_STOPWATCH_SAVE');
        if (raw) {
            const parsed = JSON.parse(raw);
            state = Object.assign({}, defaultState, parsed);
            state.upgrades = Object.assign({}, defaultState.upgrades, parsed.upgrades || {});
            state.nextWatchId = Math.max(state.nextWatchId || 1, state.watches.length + 1);
        }
    } catch (e) {}
    ensureCustomers();
}

function bindUI() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            Sound.playClick();
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const target = btn.dataset.tab;
            document.querySelectorAll('main > section').forEach(sec => sec.classList.toggle('hidden', sec.id !== `tab-${target}`));
            if (target === 'watches') renderWatches();
            if (target === 'customers') renderCustomers();
            if (target === 'upgrades') renderUpgrades();
            if (target === 'quests') renderQuests();
        });
    });

    document.getElementById('btn-track').addEventListener('click', () => Sound.cycleTrack());

    document.getElementById('btn-mute').addEventListener('click', () => {
        Sound.muted = !Sound.muted;
        document.getElementById('mute-icon').textContent = Sound.muted ? '🔇' : '🔊';
        if (!Sound.muted) Sound.startMusic();
        else { try { Tone.Transport.pause(); } catch (e) {} }
    });

    const modal = document.getElementById('prestige-modal');
    document.getElementById('btn-prestige').addEventListener('click', () => {
        document.getElementById('modal-shards').textContent = state.timeShards || 0;
        document.getElementById('modal-pending').textContent = getPendingShards();
        modal.classList.remove('hidden');
    });
    document.getElementById('close-prestige').addEventListener('click', () => modal.classList.add('hidden'));
    document.getElementById('confirm-prestige').addEventListener('click', () => {
        const pending = getPendingShards();
        if (pending <= 0) { Sound.playError(); showToast('Need $50,000 lifetime cash to warp.', 'error'); return; }
        const keepShards = (state.timeShards || 0) + pending;
        state = JSON.parse(JSON.stringify(defaultState));
        state.timeShards = keepShards;
        ensureCustomers();
        modal.classList.add('hidden');
        Sound.playCash();
        showToast(`Time Warp complete! +${pending} Shards`, 'gold');
        saveGame();
        renderWatches();
        renderHUD();
    });

    document.getElementById('btn-buy-watch').addEventListener('click', () => {
        const nextTierIdx = Math.min(state.watches.length, WATCH_TIERS.length - 1);
        window.buyWatchTier(nextTierIdx);
    });

    document.getElementById('btn-start-all').addEventListener('click', () => {
        let started = 0;
        state.watches.forEach(w => { if (!w.running) { w.running = true; started++; } });
        Sound.playClick();
        if (started > 0) showToast(`Started ${started} stopwatch${started > 1 ? 'es' : ''}!`, 'success');
        renderWatches();
    });

    document.getElementById('btn-cash-all').addEventListener('click', () => {
        let totalPayout = 0, cashedCount = 0;
        const baseMult = getCashMultiplier();
        state.watches.forEach(w => {
            if (w.elapsed >= 1) {
                const isLongRun = w.elapsed >= 30;
                totalPayout += Math.floor(w.elapsed * 0.45 * baseMult * (isLongRun ? 1.5 : 1));
                w.elapsed = 0;
                cashedCount++;
            }
        });
        if (cashedCount > 0) {
            state.cash += totalPayout;
            state.totalCashEarned += totalPayout;
            Sound.playCash();
            showToast(`Cashed all ${cashedCount} watches for $${formatNum(totalPayout)}!`, 'gold');
            saveGame();
            updateWatchDisplays();
            renderHUD();
        } else {
            Sound.playError();
            showToast('No watches have at least 1.0s to cash out.', 'info');
        }
    });

    document.getElementById('btn-refresh-customers').addEventListener('click', () => {
        if (state.cash < 50) { Sound.playError(); showToast('Need $50 to call new clients.', 'error'); return; }
        state.cash -= 50;
        state.customers = [];
        ensureCustomers();
        Sound.playClick();
        renderCustomers();
        renderHUD();
    });
}

let lastFrameTime = performance.now();
let saveTimer = 0;
function gameLoop(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.5);
    lastFrameTime = now;
    const speedMult = getSpeedMultiplier();
    const cashMult = getCashMultiplier();
    let gainedSec = 0;
    state.watches.forEach(w => {
        if (w.running) {
            const delta = WATCH_TIERS[w.tier].baseRate * speedMult * dt;
            w.elapsed += delta;
            gainedSec += delta;
            if (state.upgrades.autoCash >= 1 && w.elapsed >= 30) {
                const payout = Math.floor(w.elapsed * 0.45 * cashMult * 1.5);
                state.cash += payout;
                state.totalCashEarned += payout;
                w.elapsed = 0;
            }
        }
    });
    if (gainedSec > 0) { state.seconds += gainedSec; state.totalSecondsEarned += gainedSec; }
    updateWatchDisplays();
    renderHUD();
    saveTimer += dt;
    if (saveTimer > 8) { saveTimer = 0; saveGame(); }
    requestAnimationFrame(gameLoop);
}

window.onload = function() {
    loadGame();
    bindUI();
    MiniGames.init({
        onReward: (cash, sec, label) => {
            state.cash += cash;
            state.totalCashEarned += cash;
            state.seconds += sec;
            state.totalSecondsEarned += sec;
            state.minigamesPlayed++;
            Sound.playCash();
            showToast(`${label}: +$${formatNum(cash)} & +${sec.toFixed(1)}s`, 'gold');
            saveGame();
            renderHUD();
        }
    });
    renderWatches();
    renderHUD();
    requestAnimationFrame(gameLoop);
};
