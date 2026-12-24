const WATCH_TIERS = [
    { name: 'Plastic Gym Timer', baseRate: 1.0, clickTime: 0.6, clickCash: 2, cost: 0, color: 'text-slate-300', ring: '#94a3b8' },
    { name: 'Brass Field Watch', baseRate: 2.0, clickTime: 1.2, clickCash: 5, cost: 120, color: 'text-amber-400', ring: '#f59e0b' },
    { name: 'Chrono-Diver 300', baseRate: 4.5, clickTime: 2.4, clickCash: 14, cost: 850, color: 'text-cyan-400', ring: '#06b6d4' },
    { name: 'Swiss Tourbillon', baseRate: 11.0, clickTime: 5.5, clickCash: 38, cost: 4800, color: 'text-emerald-400', ring: '#10b981' },
    { name: 'Quantum Atomic', baseRate: 28.0, clickTime: 13.0, clickCash: 110, cost: 24000, color: 'text-purple-400', ring: '#a855f7' },
    { name: 'Celestial Pulsar', baseRate: 75.0, clickTime: 32.0, clickCash: 320, cost: 120000, color: 'text-rose-400', ring: '#f43f5e' }
];

const CUSTOMER_NAMES = [
    { name: 'Chef Marco', role: 'Pasta Timer', icon: '👨‍🍳' },
    { name: 'Coach Jenkins', role: 'Sprint Trials', icon: '🏃' },
    { name: 'Dr. Vance', role: 'Lab Synthesis', icon: '🧪' },
    { name: 'DJ Nova', role: 'Beat Drop Sync', icon: '🎧' },
    { name: 'Astra', role: 'Rocket Burn', icon: '🚀' },
    { name: 'Master Li', role: 'Tea Steep', icon: '🍵' },
    { name: 'Baroness Von Tick', role: 'Opera Cue', icon: '🎭' },
    { name: 'Max Turbo', role: 'Pit Stop', icon: '🏎️' }
];

const defaultState = {
    seconds: 0,
    cash: 0,
    totalSecondsEarned: 0,
    totalCashEarned: 0,
    timeShards: 0,
    customersServed: 0,
    minigamesPlayed: 0,
    nextWatchId: 2,
    watches: [{ id: 1, tier: 0, elapsed: 0, running: true }],
    customers: [],
    upgrades: {
        oil: 0,
        multiplier: 0,
        magnet: 0,
        flipPower: 0,
        turboSpring: 0,
        chronosVault: 0,
        autoCash: 0
    },
    questsClaimed: [],
    lastSave: Date.now()
};

const UPGRADE_DEFS = [
    { id: 'oil', name: 'Synthetic Watch Oil', desc: 'Increases passive ticking speed by +20% per level.', icon: '🛢️', baseCost: 75, costMult: 2.35, maxLevel: 20 },
    { id: 'multiplier', name: 'Golden Escapement', desc: 'Increases Cash Out payouts from watches by +25% per level.', icon: '⚙️', baseCost: 120, costMult: 2.45, maxLevel: 20 },
    { id: 'flipPower', name: 'Kinetic Flip Hammers', desc: 'Boosts Time & Cash gained each time you flip-click a watch by +30% per level.', icon: '⚡', baseCost: 160, costMult: 2.3, maxLevel: 20 },
    { id: 'turboSpring', name: 'Mainspring Overdrive', desc: 'Adds +15% speed to all tiers and raises long-run bonus ceiling.', icon: '🌀', baseCost: 420, costMult: 2.5, maxLevel: 15 },
    { id: 'magnet', name: 'VIP Lounge', desc: 'Increases Customer order payouts by +20% per level.', icon: '💎', baseCost: 250, costMult: 2.6, maxLevel: 15 },
    { id: 'chronosVault', name: 'Chronos Vault', desc: 'Adds +10% passive cash interest on Cash Outs per level.', icon: '🏦', baseCost: 900, costMult: 2.55, maxLevel: 12 },
    { id: 'autoCash', name: 'Auto-Reset Lever', desc: 'Automatically cashes out & restarts any watch reaching 30s elapsed.', icon: '🤖', baseCost: 3500, costMult: 1, maxLevel: 1 }
];

const QUEST_DEFS = [
    { id: 'q1', title: 'First Tick', desc: 'Accumulate 60 total seconds.', goal: 60, type: 'totalSecondsEarned', reward: 40 },
    { id: 'q2', title: 'Pocket Change', desc: 'Earn $250 total cash.', goal: 250, type: 'totalCashEarned', reward: 100 },
    { id: 'q3', title: 'Dual Chronograph', desc: 'Own 2 stopwatches.', goal: 2, type: 'watchCount', reward: 120 },
    { id: 'q4', title: 'People Pleaser', desc: 'Serve 5 customers.', goal: 5, type: 'customersServed', reward: 220 },
    { id: 'q5', title: 'Arcade Enthusiast', desc: 'Play 3 timing mini-games.', goal: 3, type: 'minigamesPlayed', reward: 180 },
    { id: 'q6', title: 'Time Lord Apprentice', desc: 'Accumulate 5,000 total seconds.', goal: 5000, type: 'totalSecondsEarned', reward: 1200 },
    { id: 'q7', title: 'Master Horologist', desc: 'Own 6 stopwatches across tiers.', goal: 6, type: 'watchCount', reward: 2500 },
    { id: 'q8', title: 'Quantum Collector', desc: 'Earn $50,000 total cash to unlock Time Warp.', goal: 50000, type: 'totalCashEarned', reward: 5000 }
];
