// No credentials in snapshots or messages. Optimistic cached profile avoids blocking UI;
// background refreshMe() verifies with a 2.5s timeout and silent focus re-checks.
function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout")), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

export function createIdentity(vm) {
  const account = window.UnfoldiaAccountV2;
  let epoch = 0;
  let state = Object.freeze({ status: "pending" });
  const listeners = new Set();

  function publish(value) {
    state = Object.freeze({
      ...value,
      epoch,
      pending: value.status === "pending",
      verified: value.status === "verified",
    });
    for (const fn of [...listeners]) fn(state);
  }

  function sameIdentity(a, b) {
    return (
      a.status === b.status &&
      a.owner === b.owner &&
      a.id === b.id &&
      a.name === b.name &&
      a.username === b.username
    );
  }

  // Derive optimistic initial state if account already has cached user in memory.
  function tryOptimisticVerified(token) {
    const u = vm?.ua?.user;
    if (token && u?.id) {
      return {
        status: "verified",
        id: u.id,
        owner: "u:" + u.id,
        name: account.displayName(u),
        username: String(u.username || "").trim().toLowerCase(),
      };
    }
    return null;
  }

  async function verify(opts = {}) {
    const silent = !!opts.silent;
    const stamp = ++epoch;
    const token = account.getToken();

    if (!silent) {
      const opt = tryOptimisticVerified(token);
      if (opt) {
        if (!sameIdentity(state, opt)) publish(opt);
      } else {
        publish({ status: "pending" });
      }
    }

    try {
      if (!token) {
        const { guestOwner } = await import("./episode/store.js");
        const owner = await guestOwner();
        if (stamp !== epoch) return;
        if (account.getToken()) return verify({ silent });
        const next = { status: "guest", owner };
        if (!silent || !sameIdentity(state, next)) publish(next);
        return;
      }

      const result = await withTimeout(account.refreshMe(), 2500);
      if (stamp !== epoch) return;
      if (!result?.user?.id || token !== account.getToken()) throw Error("invalid");
      const next = {
        status: "verified",
        id: result.user.id,
        owner: "u:" + result.user.id,
        name: account.displayName(result.user),
        username: String(result.user.username || "").trim().toLowerCase(),
      };
      if (!silent || !sameIdentity(state, next)) publish(next);
    } catch {
      if (stamp !== epoch) return;
      // On silent focus re-check or timeout with an already valid state, keep current view alive.
      if (silent && ["verified", "guest"].includes(state.status)) return;
      const opt = tryOptimisticVerified(account.getToken());
      if (opt) {
        if (!sameIdentity(state, opt)) publish(opt);
        return;
      }
      if (!account.getToken()) {
        try {
          const { guestOwner } = await import("./episode/store.js");
          const owner = await guestOwner();
          if (stamp === epoch) publish({ status: "guest", owner });
          return;
        } catch {}
      }
      publish({ status: "unavailable" });
    }
  }

  async function signOut() {
    ++epoch;
    publish({ status: "pending" });
    try {
      await vm.uaSignOut();
    } finally {
      verify();
    }
  }

  window.addEventListener("wi:account-change", () => verify());
  window.addEventListener("storage", (e) => {
    if (!e.key || ["pe-session", "unfoldia_session"].includes(e.key)) verify();
  });
  window.addEventListener("focus", () => {
    if (state.status !== "guest" || account.getToken()) verify({ silent: true });
  });
  vm.$watch("ua.user", (user) => {
    if (user?.id !== state.id && state.status !== "pending") verify();
  });

  verify();
  return Object.freeze({
    snapshot: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    verify,
    signOut,
  });
}
