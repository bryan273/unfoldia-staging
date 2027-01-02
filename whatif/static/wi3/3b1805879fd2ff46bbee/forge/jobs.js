import {
  requireThat,
  planBody,
  chapterBody,
  digest,
  validatePlan,
  transport,
  canonical,
} from "./contracts.js";
import { validateContinuity, buildPackage } from "./continuity.js";

export function invalidate(d) {
  if (d.chapters.length || d.approved)
    d.history.push({
      approved: d.approved,
      chapters: d.chapters,
      portrait: d.portrait,
      name: d.name,
      continuity: d.continuity,
    });
  d.chapters = [];
  delete d.approved;
  delete d.portrait;
  delete d.continuity;
  delete d.job;
}
export async function approve(d, hash) {
  const version = d.versions.at(-1);
  requireThat(
    version?.hash === hash &&
      (await digest(version.data)) === hash &&
      canonical(d.form) === canonical(version.form),
    "stale",
  );
  d.approved = hash;
  d.step = 3;
}
export async function promoteChapter(d, j) {
  requireThat(
    j.owner === d.owner &&
      d.id === j.draftId &&
      d.job === j.key &&
      j.approved === d.approved &&
      j.stage === "chapter" &&
      j.status === "validating",
    "stale",
  );
  const body = chapterBody(d);
  requireThat(
    (await digest(body)) === j.inputHash &&
      (await digest(j.response)) === j.outputHash,
    "stale",
  );
  const data = validateContinuity(j.response, body);
  const pkg = buildPackage(d, data, j.outputHash);
  d.generatedName = d.name;
  d.chapters.push({
    hash: j.outputHash,
    chapter: pkg.chapters.at(-1),
    package: pkg,
    job: j.key,
  });
  j.status = "ready";
  return pkg;
}
const flights = new Set();
export const requestPlan = (repo, d, options) =>
  request(repo, d, "plan", options);
export const requestChapter = (repo, d, options) =>
  request(repo, d, "chapter", options);
function request(repo, d, stage, options) {
  if (!globalThis.navigator?.locks) return execute(repo, d, stage, options);
  return navigator.locks.request(
    "wi3-forge:" + d.id,
    { ifAvailable: true },
    (lock) => {
      requireThat(lock, "pending");
      return execute(repo, d, stage, options);
    },
  );
}
async function execute(
  repo,
  d,
  stage,
  { signal, consent, revisionNote, retry = false, base, progress = () => {} },
) {
  repo.guard();
  requireThat(
    repo.owner === d.owner && consent === true && signal && !signal.aborted,
    "consent",
  );
  const body = stage === "plan" ? planBody(d, revisionNote) : chapterBody(d);
  const approved = d.approved || null;
  if (stage === "plan" && revisionNote !== undefined) {
    const previousVersion = d.versions.at(-1);
    requireThat(
      previousVersion.hash === (await digest(previousVersion.data)),
      "stale",
    );
  }
  if (stage === "chapter")
    requireThat(
      (await digest(d.versions.at(-1).data)) === approved &&
        canonical(d.form) === canonical(d.versions.at(-1).form),
      "approval",
    );
  const inputHash = await digest(body),
    parent = await digest(body.playerState || d.versions.at(-1)?.hash || null);
  const key = await digest([
    repo.namespace,
    d.owner,
    d.id,
    inputHash,
    approved,
    body.chapterNumber || 0,
    parent,
    stage,
  ]);
  const previous = await repo.job(key);
  if (previous?.status === "needs_review" && d.versions.at(-1)?.job === key) {
    d.step = 2;
    await repo.save(d);
    return previous;
  }
  requireThat(!flights.has(key), "pending");
  requireThat(
    !previous ||
      (previous.draftId === d.id &&
        retry &&
        !(previous.retryAt > Date.now()) &&
        !["ready", "needs_review"].includes(previous.status)),
    "retry",
  );
  const j = {
    key,
    draftId: d.id,
    owner: d.owner,
    approved,
    parent,
    inputHash,
    input: body,
    stage,
    retries: previous ? previous.retries + 1 : 0,
    status: "queued",
  };
  const save = async (status) => {
    repo.guard();
    j.status = status;
    await repo.save(d, j);
    progress(status);
  };
  const check = () => {
    repo.guard();
    signal.throwIfAborted();
    requireThat(d.job === key && (d.approved || null) === approved, "stale");
  };
  flights.add(key);
  try {
    d.job = key;
    await save("queued");
    check();
    if (previous?.status === "validating" && previous.response) {
      requireThat(
        (await digest(previous.response)) === previous.outputHash,
        "stale",
      );
      j.response = previous.response;
    } else {
      await save("requesting");
      check();
      j.response = await transport(stage, body, signal, base);
    }
    check();
    j.outputHash = await digest(j.response);
    await save("validating");
    check();
    const next = structuredClone(d);
    if (stage === "chapter") await promoteChapter(next, j);
    else {
      const data = validatePlan(j.response, body.playerPrefs);
      if (data.needsFollowUp) {
        next.questions = data.followUpQuestions;
        next.form.answers = [];
        next.step = 1;
      } else {
        const hash = await digest(data);
        requireThat(hash !== next.versions.at(-1)?.hash, "unchanged");
        invalidate(next);
        next.job = key;
        next.versions.push({
          hash,
          data,
          prefs: body.playerPrefs,
          form: structuredClone(next.form),
          job: key,
          parent: next.versions.at(-1)?.hash || null,
        });
        delete next.questions;
        delete next.note;
        next.step = 2;
      }
      j.status = "needs_review";
    }
    check();
    await repo.save(next, j);
    for (const k of Object.keys(d)) if (!(k in next)) delete d[k];
    Object.assign(d, next);
    progress(j.status);
    return j;
  } catch (e) {
    repo.guard();
    j.error = signal.aborted
      ? "canceled"
      : e.name === "TimeoutError"
        ? "timeout"
        : e instanceof SyntaxError
          ? "json"
          : e instanceof TypeError
            ? "network"
            : /^[a-z0-9_]{1,40}$/i.test(e.message)
              ? e.message
              : "invalid";
    j.retryAt = e.retryAt || 0;
    if (d.rev && j.error !== "stale")
      await save(signal.aborted ? "canceled" : "failed");
    throw Error(j.error);
  } finally {
    flights.delete(key);
  }
}
