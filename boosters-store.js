// Booster counts shared by the shop, the level popup and the game board (saved in this browser)
const BoosterStore = {
  key: 'bring-the-sun.boosters.v1',
  get() {
    try {
      const o = JSON.parse(localStorage.getItem(this.key));
      if (o && typeof o === 'object') return { hammer: Math.max(0, +o.hammer || 0), spear: Math.max(0, +o.spear || 0), chain: Math.max(0, +o.chain || 0) };
    } catch {}
    return { hammer: 3, spear: 1, chain: 0 };
  },
  set(o) { try { localStorage.setItem(this.key, JSON.stringify(o)); } catch {} }
};
