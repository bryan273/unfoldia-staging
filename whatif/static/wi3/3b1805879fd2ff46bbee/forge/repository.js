import { requireThat } from "./contracts.js";
import { normalizePreferences } from "../catalogue/eligibility.js";

export function session(ctx) {
  const snapshot = ctx.identity.snapshot(),
    owner = snapshot.owner || snapshot.id;
  const namespace =
    location.hostname === "staging.unfoldialab.com"
      ? "stage"
      : location.hostname === "unfoldialab.com"
        ? "prod"
        : location.origin + location.pathname;
  function guard() {
    const current = ctx.identity.snapshot();
    requireThat(
      !ctx.signal?.aborted &&
        owner === (current.owner || current.id) &&
        current.epoch === snapshot.epoch &&
        !current.pending &&
        /^(g|u):[\w-]+$/.test(owner) &&
        (owner.startsWith("g:") || current.verified === true),
      "owner",
    );
  }
  guard();
  return { owner, namespace, guard };
}
export function draft(owner, prefs, lang = "en") {
  return {
    id: "d_" + crypto.randomUUID().replaceAll("-", ""),
    owner,
    rev: 0,
    step: 1,
    versions: [],
    chapters: [],
    history: [],
    name: "",
    form: {
      idea: "",
      role: "",
      tone: "warm",
      genre: "historical",
      chapterTarget: 30,
      prefs: normalizePreferences(prefs),
      lang,
    },
    studio: [],
  };
}
// W4 owns the schema and the partition. Never create or upgrade a database here.
export async function openRepository(ctx) {
  const scope = session(ctx),
    { guard, owner, namespace } = scope;
  requireThat(ctx.store?.read, "pending");
  const snap = await ctx.store.read();
  guard();
  requireThat(
    snap &&
      (!snap.owner || snap.owner === owner) &&
      snap.mode !== "service" &&
      !snap.pending,
    "pending",
  );
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open("wi3", 1);
    req.onupgradeneeded = () => req.transaction.abort();
    req.onerror = req.onblocked = () => reject(Error("storage"));
    req.onsuccess = () => resolve(req.result);
  });
  db.onversionchange = () => db.close();
  ctx.signal?.addEventListener("abort", () => db.close(), { once: true });
  guard();
  const prefix = [namespace, owner, "w5"];
  const channel = new BroadcastChannel("wi3-w5");
  ctx.signal?.addEventListener("abort", () => channel.close(), { once: true });
  function run(writable, fn) {
    guard();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(
        ["bibles", "jobs"],
        writable ? "readwrite" : "readonly",
      );
      const abort = () => tx.abort();
      ctx.signal?.addEventListener("abort", abort, { once: true });
      let result, error;
      function fail(e) {
        error = e;
        tx.abort();
      }
      function get(store, id, callback) {
        const req = id
          ? tx.objectStore(store).get([...prefix, id])
          : tx
              .objectStore(store)
              .getAll(IDBKeyRange.bound(prefix, [...prefix, []]));
        req.onsuccess = () => {
          try {
            guard();
            callback(req.result);
          } catch (e) {
            fail(e);
          }
        };
      }
      function put(store, id, value) {
        guard();
        tx.objectStore(store).put(value, [...prefix, id]);
      }
      tx.onabort = tx.oncomplete = (event) => {
        ctx.signal?.removeEventListener("abort", abort);
        if (event.type === "abort") return reject(error || Error("storage"));
        try {
          guard();
          if (writable) channel.postMessage({ revision: result.rev });
          resolve(result);
        } catch (e) {
          reject(e);
        }
      };
      try {
        fn(get, put, (value) => {
          result = value;
        });
      } catch (e) {
        fail(e);
      }
    });
  }
  function read(store, id) {
    return run(false, (get, put, done) =>
      get(store, id, (v) => {
        requireThat(
          (id ? [v] : v).every((row) => !row || row.owner === owner),
          "owner",
        );
        done(v);
      }),
    );
  }
  return {
    ...scope,
    snap,
    list: () => read("bibles"),
    get: (id) => read("bibles", id),
    job: (id) => read("jobs", id),
    async save(d, j) {
      requireThat(
        d.owner === owner &&
          /^d_[a-f0-9]{32}$/.test(d.id) &&
          (!j || (j.owner === owner && j.draftId === d.id)),
        "owner",
      );
      const next = structuredClone({
        ...d,
        rev: d.rev + 1,
        updated: Date.now(),
      });
      const result = await run(true, (get, put, done) =>
        get("bibles", d.id, (old) => {
          requireThat(
            (old?.rev ?? 0) === d.rev && (!old || old.owner === owner),
            "stale",
          );
          put("bibles", d.id, next);
          if (j) put("jobs", j.key, j);
          done(next);
        }),
      );
      d.rev = result.rev;
      d.updated = result.updated;
      return d;
    },
  };
}
