/**
 * Interactive Arcade Mini-Games:
 * 1. Pendulum Blitz (swinging needle + streak combo multiplier)
 * 2. Gear Rush (12s grid frenzy with gold gears & jam bombs)
 */
const MiniGames = {
    blitz: { active: false, pos: 0, dir: 1, speed: 1.5, hitsLeft: 6, streak: 0, bank: 0, raf: null, last: 0 },
    rush: { active: false, timeLeft: 12, score: 0, cells: [], timer: null, spawnTimer: null },

    init(hooks) {
        this.hooks = hooks;
        this.bindBlitz();
        this.bindRush();
        this.renderRushGrid();
    },

    bindBlitz() {
        const btn = document.getElementById('blitz-btn');
        const needle = document.getElementById('blitz-needle');
        const status = document.getElementById('blitz-status');

        const updateHud = () => {
            document.getElementById('blitz-streak').textContent = this.blitz.streak;
            document.getElementById('blitz-bank').textContent = '$' + this.blitz.bank;
            document.getElementById('blitz-left').textContent = this.blitz.hitsLeft;
        };

        const step = (now) => {
            if (!this.blitz.active) return;
            const dt = Math.min((now - this.blitz.last) / 1000, 0.1);
            this.blitz.last = now;
            this.blitz.pos += this.blitz.dir * this.blitz.speed * dt;
            if (this.blitz.pos >= 1) { this.blitz.pos = 1; this.blitz.dir = -1; }
            if (this.blitz.pos <= 0) { this.blitz.pos = 0; this.blitz.dir = 1; }
            needle.style.left = `${(this.blitz.pos * 96).toFixed(1)}%`;
            this.blitz.raf = requestAnimationFrame(step);
        };

        btn.addEventListener('click', () => {
            if (!this.blitz.active) {
                this.blitz.active = true;
                this.blitz.hitsLeft = 6;
                this.blitz.streak = 0;
                this.blitz.bank = 0;
                this.blitz.speed = 1.45;
                this.blitz.last = performance.now();
                btn.textContent = 'STRIKE GOLD ZONE!';
                btn.classList.replace('from-amber-500', 'from-emerald-500');
                btn.classList.replace('to-orange-500', 'to-teal-500');
                status.textContent = 'Hit inside 38%–62% to stack combos!';
                updateHud();
                Sound.playClick();
                this.blitz.raf = requestAnimationFrame(step);
            } else {
                const pct = this.blitz.pos * 100;
                this.blitz.hitsLeft--;
                if (pct >= 38 && pct <= 62) {
                    this.blitz.streak++;
                    const payout = 35 * this.blitz.streak;
                    this.blitz.bank += payout;
                    this.blitz.speed = Math.min(3.4, this.blitz.speed + 0.22);
                    status.textContent = `CRIT! ${this.blitz.streak}x streak (+$${payout})`;
                    Sound.playUpgrade();
                } else {
                    this.blitz.streak = 0;
                    status.textContent = `Missed at ${pct.toFixed(0)}% — streak reset!`;
                    Sound.playError();
                }
                updateHud();

                if (this.blitz.hitsLeft <= 0) {
                    this.blitz.active = false;
                    cancelAnimationFrame(this.blitz.raf);
                    const bonusSec = Math.max(5, this.blitz.bank * 0.15);
                    this.hooks.onReward(this.blitz.bank, bonusSec, 'Pendulum Blitz');
                    status.textContent = `Finished! Claimed $${this.blitz.bank} & +${bonusSec.toFixed(1)}s`;
                    btn.textContent = 'PLAY BLITZ AGAIN';
                    btn.classList.replace('from-emerald-500', 'from-amber-500');
                    btn.classList.replace('to-teal-500', 'to-orange-500');
                }
            }
        });
    },

    renderRushGrid() {
        const grid = document.getElementById('rush-grid');
        grid.innerHTML = '';
        this.rush.cells = [];
        for (let i = 0; i < 9; i++) {
            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'h-16 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center text-2xl transition active:scale-90';
            cell.dataset.state = 'empty';
            cell.addEventListener('click', () => this.tapRushCell(i));
            grid.appendChild(cell);
            this.rush.cells.push(cell);
        }
    },

    tapRushCell(i) {
        if (!this.rush.active) return;
        const cell = this.rush.cells[i];
        const st = cell.dataset.state;
        if (st === 'gold') {
            this.rush.score += 45;
            cell.dataset.state = 'empty';
            cell.textContent = '';
            cell.className = 'h-16 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center text-2xl';
            Sound.playClick();
            document.getElementById('rush-score').textContent = '$' + this.rush.score;
        } else if (st === 'bomb') {
            this.rush.score = Math.max(0, this.rush.score - 60);
            cell.dataset.state = 'empty';
            cell.textContent = '';
            cell.className = 'h-16 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center text-2xl';
            Sound.playError();
            document.getElementById('rush-score').textContent = '$' + this.rush.score;
        }
    },

    bindRush() {
        const btn = document.getElementById('rush-btn');
        const status = document.getElementById('rush-status');
        const timeEl = document.getElementById('rush-time');
        const scoreEl = document.getElementById('rush-score');

        btn.addEventListener('click', () => {
            if (this.rush.active) return;
            this.rush.active = true;
            this.rush.timeLeft = 12;
            this.rush.score = 0;
            btn.disabled = true;
            scoreEl.textContent = '$0';
            status.textContent = 'Tap ⚙️ gears, dodge 💣 bombs!';
            Sound.playUpgrade();

            const spawn = () => {
                if (!this.rush.active) return;
                this.rush.cells.forEach(c => {
                    c.dataset.state = 'empty';
                    c.textContent = '';
                    c.className = 'h-16 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center text-2xl';
                });
                const count = 2 + Math.floor(Math.random() * 2);
                for (let k = 0; k < count; k++) {
                    const idx = Math.floor(Math.random() * 9);
                    const isBomb = Math.random() < 0.28;
                    const cell = this.rush.cells[idx];
                    cell.dataset.state = isBomb ? 'bomb' : 'gold';
                    cell.textContent = isBomb ? '💣' : '⚙️';
                    cell.className = isBomb
                        ? 'h-16 rounded-xl bg-rose-950/70 border border-rose-500/60 flex items-center justify-center text-2xl animate-pulse'
                        : 'h-16 rounded-xl bg-amber-500/20 border border-amber-400/70 flex items-center justify-center text-2xl';
                }
            };

            spawn();
            this.rush.spawnTimer = setInterval(spawn, 680);
            this.rush.timer = setInterval(() => {
                this.rush.timeLeft -= 0.1;
                timeEl.textContent = Math.max(0, this.rush.timeLeft).toFixed(1) + 's';
                if (this.rush.timeLeft <= 0) {
                    clearInterval(this.rush.timer);
                    clearInterval(this.rush.spawnTimer);
                    this.rush.active = false;
                    btn.disabled = false;
                    btn.textContent = 'START RUSH AGAIN';
                    this.renderRushGrid();
                    const bonusSec = Math.max(4, this.rush.score * 0.12);
                    this.hooks.onReward(this.rush.score, bonusSec, 'Gear Rush');
                    status.textContent = `Rush over! Earned $${this.rush.score} & +${bonusSec.toFixed(1)}s`;
                }
            }, 100);
        });
    }
};
