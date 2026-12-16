// No credentials in snapshots or messages. Cached profile data is never proof.
export function createIdentity(vm) {
  const account = window.UnfoldiaAccountV2;
  let epoch=0, state=Object.freeze({status:"pending"});
  const listeners=new Set();
  function publish(value) {
    state=Object.freeze({...value, epoch, pending:value.status==="pending", verified:value.status==="verified"});
    for (const fn of [...listeners]) fn(state);
  }
  async function verify() {
    const stamp=++epoch;
    publish({status:"pending"});
    try {
      const token=account.getToken();
      if (!token) {
        const {guestOwner}=await import("./episode/store.js");
        const owner=await guestOwner();
        if (stamp!==epoch) return;
        if (account.getToken()) return verify();
        publish({status:"guest",owner});
        return;
      }
      const result=await account.refreshMe();
      if (stamp!==epoch) return;
      if (!result?.user?.id || token!==account.getToken()) throw Error();
      publish({status:"verified", id:result.user.id, owner:"u:"+result.user.id,
        name:account.displayName(result.user),
        username:String(result.user.username||"").trim().toLowerCase()});
    } catch {
      if (stamp===epoch) publish({status:"unavailable"});
    }
  }
  async function signOut() {
    ++epoch;
    publish({status:"pending"});
    try { await vm.uaSignOut(); } finally { verify(); }
  }
  window.addEventListener("wi:account-change",verify);
  window.addEventListener("storage",e=>{
    if (!e.key || ["pe-session","unfoldia_session"].includes(e.key)) verify();
  });
  window.addEventListener("focus",()=>{ if (state.status!=="guest" || account.getToken()) verify(); });
  vm.$watch("ua.user",user=>{
    if (user?.id!==state.id && state.status!=="pending") verify();
  });
  verify();
  return Object.freeze({snapshot:()=>state,subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    verify,signOut});
}
