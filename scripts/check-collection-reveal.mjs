import assert from 'node:assert/strict';
import { observeCollectionReveal } from '../src/lib/collection-reveal.ts';

function setup({ reduced = false, noObserver = false, badObserver = false, badAnimation = false, focused = false } = {}) {
  const calls = [], observers = [], listeners = new Set();
  const media = { matches: reduced, addEventListener: (_, f) => listeners.add(f), removeEventListener: (_, f) => listeners.delete(f) };
  const make = (key, cat = null) => ({
    dataset: { revealKey: key },
    // Hidden-style mutations are forbidden by this fallback contract.
    style: new Proxy({}, { set() { throw Error('Content must not be hidden'); } }),
    contains: () => focused,
    querySelector: () => cat,
    animate(frames, options) {
      if (badAnimation) throw Error('Animation unavailable');
      const call = { key, frames, options, cancelled: false };
      calls.push(call);
      return { finished: new Promise(() => {}), cancel() { call.cancelled = true; } };
    },
  });
  const cat = make('cat'), card = make('deck:one'), note = make('practice', cat);
  const items = [card, note], root = { querySelectorAll: () => items };
  class Observer {
    constructor(callback) {
      if (badObserver) throw Error('Observer unavailable');
      this.callback = callback; this.observed = []; this.disconnected = false; observers.push(this);
    }
    observe(item) { this.observed.push(item); }
    unobserve(item) { this.observed = this.observed.filter(e => e !== item); }
    disconnect() { this.disconnected = true; }
    enter(item) { this.callback([{ target: item, isIntersecting: true }]); }
  }
  globalThis.window = { matchMedia: () => media, IntersectionObserver: noObserver ? undefined : Observer };
  globalThis.document = { activeElement: null };
  return { run: observeCollectionReveal, root, card, note, cat, calls, observers, media, listeners };
}

let checks = 0;
{
  const h = setup(), seen = new Set(), cleanup = h.run(h.root, seen), o = h.observers[0];
  assert.equal(h.calls.length, 0); // Waiting offscreen never hides or animates content.
  o.enter(h.note);
  assert.equal(h.calls.length, 2);
  assert.equal(h.calls[0].options.duration, 650);
  assert.equal(h.calls[0].frames[0].opacity, 0);
  assert.equal(h.calls[0].frames[0].transform, 'translateY(20px)');
  assert.equal(h.calls[0].frames[1].opacity, 1);
  assert.equal(h.calls[1].frames[0].transform, 'translateY(12px)');
  o.enter(h.note); assert.equal(h.calls.length, 2);
  assert.equal(h.calls[1].options.duration, 650);
  o.enter(h.card);
  assert.equal(h.calls[2].options.duration, 500);
  assert.equal(h.calls[2].frames[0].transform, 'translateY(12px)'); checks++;
  cleanup(); assert.ok(h.calls.every(c => c.cancelled)); assert.equal(h.listeners.size, 0); checks++;
  const cleanup2 = h.run(h.root, seen);
  assert.ok(!h.observers[1].observed.includes(h.note)); cleanup2(); checks++;
}
{
  const h = setup({ reduced: true }), seen = new Set(); h.run(h.root, seen)();
  assert.equal(h.observers.length, 0); assert.equal(h.calls.length, 0); assert.equal(seen.size, 2); checks++;
}
{
  const h = setup(), cleanup = h.run(h.root, new Set()); h.observers[0].enter(h.note);
  h.media.matches = true; h.listeners.forEach(f => f());
  assert.ok(h.observers[0].disconnected); assert.ok(h.calls.every(c => c.cancelled)); cleanup(); checks++;
}
for (const options of [{ noObserver: true }, { badObserver: true }, { badAnimation: true }, { focused: true }]) {
  const h = setup(options), cleanup = h.run(h.root, new Set());
  if (h.observers[0]) h.observers[0].enter(h.note);
  assert.equal(h.calls.length, 0); cleanup(); checks++;
}
console.log(`${checks} behavioral checks passed (once-only, cleanup, reduced motion, API failures, keyboard focus).`);
