// Unseen Chorus v2 — resident storage for world.html and admin.html (PLAN §8-1: IndexedDB,
// localStorage holds only ~5 MB per origin). One record per resident, ~200 bytes:
// { id, stem, tag, color, createdAt, seed, bw, pair, star }. No images, no faces.
const DB = 'unseen-chorus', STORE = 'residents', VERSION = 1, LEGACY_KEY = 'uc-residents';

function req(r){ return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }

/** const store = await openStore(); await store.loadAll(); store.saveAll(list); */
export async function openStore(){
  let db = null;
  try {
    db = await new Promise((ok, no) => {
      const r = indexedDB.open(DB, VERSION);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
  } catch (e){ console.warn('IndexedDB unavailable, using localStorage', e); }

  const legacy = () => { try { return JSON.parse(localStorage.getItem(LEGACY_KEY) || '[]'); } catch (_){ return []; } };
  const tx = mode => db.transaction(STORE, mode).objectStore(STORE);

  return {
    kind: db ? 'indexeddb' : 'localstorage',
    async loadAll(){
      if (!db) return legacy();
      let list = await req(tx('readonly').getAll());
      // first run after v0.3 / v0.4: move the localStorage residents over once
      if (!list.length){ const old = legacy().filter(r => r.stem).map(residentRecord); if (old.length){ await this.replaceAll(old); localStorage.removeItem(LEGACY_KEY); list = old; } }
      return list.sort((a, b) => Date.parse(a.createdAt || 0) - Date.parse(b.createdAt || 0));
    },
    async replaceAll(list){
      if (!db){ try { localStorage.setItem(LEGACY_KEY, JSON.stringify(list)); } catch (_){} return; }
      const s = db.transaction(STORE, 'readwrite'), os = s.objectStore(STORE);
      os.clear(); for (const r of list) os.put(r);
      await new Promise((ok, no) => { s.oncomplete = ok; s.onerror = () => no(s.error); });
    },
    async put(r){ if (!db) return this.replaceAll([...legacy().filter(x => x.id !== r.id), r]); await req(tx('readwrite').put(r)); },
    async remove(id){ if (!db) return this.replaceAll(legacy().filter(x => x.id !== id)); await req(tx('readwrite').delete(id)); },
    async clear(){ if (!db){ localStorage.removeItem(LEGACY_KEY); return; } await req(tx('readwrite').clear()); },
  };
}

/** clean copy of a resident for storage (drops runtime fields like pid / landAt) */
export function residentRecord(r){
  return { id: r.id, stem: r.stem || null, tag: r.tag || null, color: r.color, createdAt: r.createdAt, seed: r.seed, bw: r.bw || null, pair: r.pair || null, star: !!r.star,
    // Version B
    name: r.name || null, code: r.code || null, no: r.no || null, shirt: r.shirt || null, accent: r.accent || null, hair: r.hair || null, motion: r.motion || null, met: r.met || [] };
}
