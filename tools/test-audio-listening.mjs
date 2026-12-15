import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/51-audio-listening.js', import.meta.url), 'utf8');
const usage = new Map();
function fakeIndexedDB() {
  return {
    open(name) {
      assert.equal(name, 'hv-exam-audio-limit-v1');
      const req = {};
      queueMicrotask(() => {
        const db = {
          objectStoreNames: { contains: () => true },
          close() {},
          transaction(storeName) {
            assert.equal(storeName, 'usage');
            const tx = { error: null, objectStore() {
              return {
                get(key) {
                  const request = {};
                  queueMicrotask(() => {
                    request.result = usage.get(key) || null;
                    request.onsuccess?.();
                    tx.oncomplete?.();
                  });
                  return request;
                },
                put(value) {
                  usage.set(value.key, value);
                  queueMicrotask(() => tx.oncomplete?.());
                }
              };
            } };
            return tx;
          }
        };
        req.result = db;
        req.onsuccess?.();
      });
      return req;
    }
  };
}
class FakeNode {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.style = {};
    this.attributes = {};
    this.listeners = {};
    this.textContent = '';
    this.className = '';
    this.disabled = false;
    this.paused = true;
    this.ended = false;
    this.currentTime = 0;
    this.duration = 120;
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  appendChild(node) { this.children.push(node); return node; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  insertAdjacentElement(_position, node) { this.children.push(node); if (this.onInsert) this.onInsert(node); }
  emit(name) { if (this.listeners[name]) this.listeners[name](); }
  async play() { this.paused = false; this.ended = false; this.emit('play'); }
  pause() { this.paused = true; this.emit('pause'); }
  findByClass(name) {
    if (String(this.className).split(/\s+/).includes(name)) return this;
    for (const child of this.children) { const found = child.findByClass?.(name); if (found) return found; }
    return null;
  }
}
const root = new FakeNode('div');
const intro = new FakeNode('div');
intro.className = 'hv-runner-intro';
intro.insertAdjacentElement = (_position, panel) => { root.audioPanel = panel; };
root.querySelector = selector => selector === '.hv-runner-intro' ? intro : selector === '.hv-runner-audio' ? (root.audioPanel || null) : null;
const document = {
  head: { appendChild() {} },
  documentElement: null,
  getElementById(id) { return id === 'hvQuizAttempt' ? root : null; },
  querySelector() { return null; },
  createElement(tag) { return new FakeNode(tag); }
};
const window = {
  indexedDB: fakeIndexedDB(),
  location: { href: 'https://hub.example/app', origin: 'https://hub.example' },
  currentUser: { studentId: 'STU-001' },
  console,
  URL
};
const context = { window, document, URL, Promise, Map, Set, Array, String, Number, Math, Date, console, currentUser: window.currentUser };
vm.runInNewContext(source, context, { filename: '51-audio-listening.js' });
const api = window.HVExamAudioListening;
assert.ok(api, 'audio API should install');

const cfg = api.normalizeConfig({ enabled: true, url: 'https://cdn.example/listening.mp3', max_plays: 2, title: 'Part 1' });
assert.equal(cfg.enabled, true);
assert.equal(cfg.max_plays, 2);
assert.equal(cfg.title, 'Part 1');
assert.equal(api.normalizeConfig({ enabled: true, url: 'javascript:alert(1)' }).enabled, false);
assert.equal(api.safeAudioUrl('data:audio/mpeg;base64,AAAA'), '');
assert.equal(api.safeAudioUrl('blob:https://hub.example/local-audio'), '', 'blob URLs must not be persisted as assignment configuration');
assert.equal(api.safeAudioUrl('https://cdn.example/a.mp3'), 'https://cdn.example/a.mp3');

const key = api.attemptKey('ASG-01', 'ATTEMPT-01');
assert.equal(key, 'STU-001::ASG-01::ATTEMPT-01');
assert.equal(await api.readUsage(key), null);
const firstPlay = await api.consumePlay(key, 2);
assert.deepEqual({ ok: firstPlay.ok, plays: firstPlay.plays }, { ok: true, plays: 1 });
const secondPlay = await api.consumePlay(key, 2);
assert.deepEqual({ ok: secondPlay.ok, plays: secondPlay.plays }, { ok: true, plays: 2 });
const blockedPlay = await api.consumePlay(key, 2);
assert.deepEqual({ ok: blockedPlay.ok, plays: blockedPlay.plays }, { ok: false, plays: 2 }, 'third play must be atomically blocked');
const saved = await api.readUsage(key);
assert.equal(saved.plays, 2);
assert.equal(saved.max_plays, 2);
await api.writeUsage(key, 99, 2);
assert.equal((await api.readUsage(key)).plays, 2, 'usage should clamp to two plays');

window.hvExamAttemptSeed = 'ATTEMPT-UI';
const assignment = { id: 'ASG-UI', exam_config: { audio_listening: { enabled: true, url: 'https://cdn.example/ui.mp3', max_plays: 1, title: 'Listening UI' } } };
assert.equal(await api.mountRunnerAudio(assignment), true, 'runner audio control should mount');
const button = root.audioPanel.findByClass('hv-runner-audio-play');
const audio = root.audioPanel.children.find(node => node.tagName === 'audio');
assert.ok(button && audio, 'audio player and play button should exist');
await button.listeners.click();
assert.equal((await api.readUsage(api.attemptKey('ASG-UI', 'ATTEMPT-UI'))).plays, 1);
audio.pause();
assert.equal(button.disabled, false, 'pause must preserve resume ability after the play count is consumed');
await button.listeners.click();
assert.equal((await api.readUsage(api.attemptKey('ASG-UI', 'ATTEMPT-UI'))).plays, 1, 'resume must not consume another play');
audio.ended = true;
audio.paused = true;
audio.emit('ended');
assert.equal(button.disabled, true, 'a completed audio with the play limit reached must lock replay');
console.log('PASS: Audio Listening config, atomic per-attempt play limits, pause/resume semantics, and Exam Runner control.');
