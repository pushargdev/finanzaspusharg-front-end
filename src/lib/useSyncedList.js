import { useCallback, useEffect, useRef, useState } from 'react';

const isMongoId = (id) => /^[a-f0-9]{24}$/i.test(String(id));
const norm = (x) => ({ ...x, id: x._id || x.id });
const readLocal = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};

// A list kept in localStorage and mirrored to the API when the endpoint exists.
// Until the backend ships the endpoint, data stays on this device only; once it answers,
// items created offline are uploaded once and the server becomes the source of truth.
// With { persist: false } nothing is written to localStorage (used for the vault's plain-text secrets).
export function useSyncedList(storageKey, api, { persist = true } = {}) {
  const [items, setItems] = useState(() => (persist ? readLocal(storageKey) : []));
  const [remote, setRemote] = useState(false);
  const inflight = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    if (persist) localStorage.setItem(storageKey, JSON.stringify(items));
    else localStorage.removeItem(storageKey);
  }, [storageKey, items, persist]);

  // One reload at a time, so offline items are never uploaded twice (StrictMode runs effects twice).
  const reload = useCallback(() => {
    inflight.current ||= (async () => {
      let data;
      try {
        data = await api.list();
      } catch {
        setRemote(false);
        return;
      }
      if (!Array.isArray(data)) return;
      const server = data.map(norm);
      const pending = itemsRef.current.filter((x) => !isMongoId(x.id));
      for (const item of pending) {
        try {
          const { id, ...body } = item;
          server.unshift(norm(await api.create(body)));
        } catch {
          server.unshift(item); // keep it locally, retry on next load
        }
      }
      setItems(server);
      setRemote(true);
    })().finally(() => {
      inflight.current = null;
    });
    return inflight.current;
  }, [api, storageKey]);

  useEffect(() => {
    reload();
  }, [reload]);

  const add = useCallback(
    async (item) => {
      const local = { ...item, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
      setItems((prev) => [local, ...prev]);
      if (!remote) return local;
      try {
        const { id, ...body } = local;
        const saved = norm(await api.create(body));
        setItems((prev) => prev.map((x) => (x.id === local.id ? saved : x)));
        return saved;
      } catch {
        return local; // uploaded on the next reload
      }
    },
    [api, remote]
  );

  const update = useCallback(
    async (id, patch) => {
      setItems((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));
      if (remote && isMongoId(id)) {
        try {
          await api.update(id, patch);
        } catch (err) {
          console.error(`No se pudo guardar el cambio en ${storageKey}:`, err);
        }
      }
    },
    [api, remote, storageKey]
  );

  const remove = useCallback(
    async (id) => {
      setItems((prev) => prev.filter((x) => x.id !== id));
      if (remote && isMongoId(id)) {
        try {
          await api.remove(id);
        } catch (err) {
          console.error(`No se pudo borrar en ${storageKey}:`, err);
        }
      }
    },
    [api, remote, storageKey]
  );

  return { items, add, update, remove, remote, reload };
}
