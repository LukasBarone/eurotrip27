// Armazenamento local no aparelho (IndexedDB). Nada sai do celular.
window.DB = (() => {
  let dbp;
  function open() {
    if (!dbp) dbp = new Promise((resolve, reject) => {
      const r = indexedDB.open('eurotrip2027', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('files')) {
          const f = d.createObjectStore('files', { keyPath: 'id' });
          f.createIndex('itemId', 'itemId');
        }
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    return dbp;
  }
  const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function store(name, mode) {
    const d = await open();
    return d.transaction(name, mode).objectStore(name);
  }
  return {
    async get(key) { return req((await store('kv', 'readonly')).get(key)); },
    async set(key, val) { return req((await store('kv', 'readwrite')).put(val, key)); },
    async addFile(rec) { return req((await store('files', 'readwrite')).put(rec)); },
    async getFile(id) { return req((await store('files', 'readonly')).get(id)); },
    async deleteFile(id) { return req((await store('files', 'readwrite')).delete(id)); },
    async filesFor(itemId) { return req((await store('files', 'readonly')).index('itemId').getAll(itemId)); },
    async allFiles() { return req((await store('files', 'readonly')).getAll()); },
    async clearFiles() { return req((await store('files', 'readwrite')).clear()); }
  };
})();
