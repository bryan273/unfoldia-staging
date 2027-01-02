// Non-destructive 3-stage consequence sidecar weaver for flagship W2 stories.
// Applies Stage 1 (immediate reaction + flag/stat/rel wiring), Stage 2 (mid-chapter
// character memory callback), and Stage 3 (multi-chapter payoff) at runtime while
// preserving 100% comic panel coverage (intentional_reuse) and 4-language (vi/id/en/zh)
// localization parity.

export const CONSEQUENCE_OVERLAY_STORIES = Object.freeze(
  new Set(["w2_ct_02", "w2_ct_03", "w2_s06", "w2_w2_016", "w2_w2_020"]),
);

export function hasConsequenceOverlayStory(storyId) {
  return typeof storyId === "string" && CONSEQUENCE_OVERLAY_STORIES.has(storyId);
}

function mergeFlagBundle(existing, additions) {
  if (!additions || typeof additions !== "object") return existing;
  const out = {};
  if (typeof existing === "string") {
    out[existing] = true;
  } else if (Array.isArray(existing)) {
    for (const item of existing) {
      if (typeof item === "string") out[item] = true;
      else if (item && typeof item === "object") {
        const key = item.flag ?? item.id;
        if (typeof key === "string") out[key] = item.value ?? true;
      }
    }
  } else if (existing && typeof existing === "object") {
    Object.assign(out, existing);
  }
  for (const [k, v] of Object.entries(additions)) {
    if (typeof k === "string" && k) out[k] = v;
  }
  return out;
}

function mergeStatDeltas(existing, additions) {
  if (!additions || typeof additions !== "object") return existing;
  const out = {};
  if (Array.isArray(existing)) {
    for (const item of existing) {
      const k = item?.stat ?? item?.id;
      const d = item?.delta ?? item?.value;
      if (typeof k === "string" && Number.isFinite(d)) out[k] = (out[k] || 0) + d;
    }
  } else if (existing && typeof existing === "object") {
    for (const [k, v] of Object.entries(existing)) {
      if (Number.isFinite(v)) out[k] = v;
    }
  }
  for (const [k, v] of Object.entries(additions)) {
    if (typeof k === "string" && Number.isFinite(v) && v !== 0) {
      out[k] = (out[k] || 0) + v;
    }
  }
  return out;
}

function mergeRelDeltas(existing, additions) {
  if (!additions || typeof additions !== "object") return existing;
  const out = {};
  const addEntry = (npc, axis, delta) => {
    if (typeof npc !== "string" || typeof axis !== "string" || !Number.isFinite(delta) || delta === 0) return;
    if (!out[npc]) out[npc] = {};
    out[npc][axis] = (out[npc][axis] || 0) + delta;
  };
  if (Array.isArray(existing)) {
    for (const item of existing) {
      addEntry(item?.npc ?? item?.npcId ?? item?.id, item?.axis, item?.delta ?? item?.value);
    }
  } else if (existing && typeof existing === "object") {
    for (const [npc, axes] of Object.entries(existing)) {
      if (!axes || typeof axes !== "object") continue;
      for (const [axis, val] of Object.entries(axes)) {
        addEntry(npc, axis, val);
      }
    }
  }
  for (const [npc, axes] of Object.entries(additions)) {
    if (!axes || typeof axes !== "object") continue;
    for (const [axis, val] of Object.entries(axes)) {
      addEntry(npc, axis, val);
    }
  }
  return out;
}

function resolveInheritedVisuals(scene, anchorIdx) {
  const nodes = Array.isArray(scene?.nodes) ? scene.nodes : [];
  const anchor = nodes[anchorIdx] || null;
  let cgId = anchor?.cgId || null;
  let stageCgId = anchor?.stageCgId || null;
  let bgId = anchor?.bgId || scene?.defaultBgId || null;

  if (!cgId && !stageCgId) {
    for (let i = anchorIdx - 1; i >= 0; i--) {
      const n = nodes[i];
      if (n?.cgId || n?.stageCgId) {
        cgId = n.cgId || null;
        stageCgId = n.stageCgId || null;
        if (!bgId && n.bgId) bgId = n.bgId;
        break;
      }
    }
  }
  if (!cgId && !stageCgId) {
    for (let i = anchorIdx + 1; i < nodes.length; i++) {
      const n = nodes[i];
      if (n?.cgId || n?.stageCgId) {
        cgId = n.cgId || null;
        stageCgId = n.stageCgId || null;
        if (!bgId && n.bgId) bgId = n.bgId;
        break;
      }
    }
  }
  return { cgId, stageCgId, bgId };
}

function getLangFieldForCode(lang) {
  if (lang === "id") return "textId";
  if (lang === "en") return "textEn";
  if (lang === "zh") return "textZh";
  return "textVi";
}

function registerConsequenceStrings(state, textKey, item, { cleanViFn, replaceMcFn }) {
  if (!state || !textKey || !item) return;
  const storyId = state.meta?.storyId;
  if (typeof item.textVi === "string" && item.textVi) {
    const baseVi = typeof replaceMcFn === "function" ? replaceMcFn(item.textVi, true) : item.textVi;
    state.localeMap[textKey] =
      typeof cleanViFn === "function" ? cleanViFn(baseVi, { storyId, key: textKey }) : baseVi;
  }
  if (!state._consequenceLocaleStrings) {
    state._consequenceLocaleStrings = { id: {}, en: {}, zh: {} };
  }
  for (const lang of ["id", "en", "zh"]) {
    const field = getLangFieldForCode(lang);
    const val = item[field];
    if (typeof val === "string" && val) {
      const normalized = typeof replaceMcFn === "function" ? replaceMcFn(val, true) : val;
      state._consequenceLocaleStrings[lang][textKey] = normalized;
      if (state.localeOverlays?.[lang]?.strings) {
        state.localeOverlays[lang].strings[textKey] = normalized;
      }
    }
  }
}

export function mergeConsequenceOverlayIntoLocale(state, lang, overlayObj, replaceMcFn = null) {
  if (!state || !lang || lang === "vi" || !overlayObj?.strings) return 0;
  let merged = 0;
  const cached = state._consequenceLocaleStrings?.[lang];
  if (cached && typeof cached === "object") {
    for (const [k, v] of Object.entries(cached)) {
      if (typeof v === "string" && v) {
        overlayObj.strings[k] = v;
        merged++;
      }
    }
  }
  const sidecar = state.consequenceOverlay;
  if (!sidecar || !Array.isArray(sidecar.arcs)) return merged;
  const field = getLangFieldForCode(lang);
  const put = (key, rawVal) => {
    if (typeof rawVal !== "string" || !rawVal) return;
    const normalized = typeof replaceMcFn === "function" ? replaceMcFn(rawVal, true) : rawVal;
    if (overlayObj.strings[key] !== normalized) {
      overlayObj.strings[key] = normalized;
      merged++;
    }
  };
  for (const arc of sidecar.arcs) {
    const s1 = arc?.stage1_immediate;
    if (s1?.choiceNodeId && Array.isArray(s1.options)) {
      s1.options.forEach((opt, idx) => {
        put(`${s1.choiceNodeId}.cs1_${idx}.text`, opt?.reactionNode?.[field]);
      });
    }
    const s2 = arc?.stage2_callback;
    if (s2?.anchorNodeId && Array.isArray(s2.variants)) {
      s2.variants.forEach((variant, idx) => {
        put(`${s2.anchorNodeId}.cs2_${idx}.text`, variant?.[field]);
      });
    }
    const s3 = arc?.stage3_payoff;
    if (s3?.anchorNodeId && Array.isArray(s3.variants)) {
      s3.variants.forEach((variant, idx) => {
        put(`${s3.anchorNodeId}.cs3_${idx}.text`, variant?.[field]);
      });
    }
  }
  return merged;
}

function redirectIncomingPointers(chapterObj, targetNodeId, newNodeId) {
  if (!chapterObj || !targetNodeId || !newNodeId || targetNodeId === newNodeId) return;
  for (const sc of chapterObj.scenes || []) {
    for (const nd of sc.nodes || []) {
      if (nd.nodeId === newNodeId) continue;
      if (nd.nextNodeId === targetNodeId) {
        nd.nextNodeId = newNodeId;
      }
      if (Array.isArray(nd.choices)) {
        for (const c of nd.choices) {
          if (c.nextNodeId === targetNodeId) {
            c.nextNodeId = newNodeId;
          }
        }
      }
    }
  }
}

export function applyConsequenceOverlayToChapter(chapterObj, state, options = {}) {
  const overlay = state?.consequenceOverlay;
  if (!chapterObj || !overlay || overlay.storyId !== state.meta?.storyId || !Array.isArray(overlay.arcs)) {
    return chapterObj;
  }
  if (!state._consequenceAppliedChapters) {
    state._consequenceAppliedChapters = new Set();
  }
  if (state._consequenceAppliedChapters.has(chapterObj.chapter)) {
    return chapterObj;
  }
  state._consequenceAppliedChapters.add(chapterObj.chapter);

  const cleanViFn = options.cleanViFn;
  const replaceMcFn = options.replaceMcFn;

  for (const arc of overlay.arcs) {
    if (!arc || typeof arc !== "object") continue;

    // Stage 1: Immediate reaction + flag/stat/rel wiring
    const s1 = arc.stage1_immediate;
    if (s1 && s1.chapter === chapterObj.chapter) {
      const scene = (chapterObj.scenes || []).find((sc) => sc.sceneId === s1.sceneId);
      if (scene && Array.isArray(scene.nodes)) {
        const choiceIdx = scene.nodes.findIndex((n) => n.nodeId === s1.choiceNodeId);
        if (choiceIdx >= 0) {
          const choiceNode = scene.nodes[choiceIdx];
          const visuals = resolveInheritedVisuals(scene, choiceIdx);
          const insertedReactions = [];
          (s1.options || []).forEach((opt, idx) => {
            const choice = (choiceNode.choices || []).find((c) => c.id === opt.optionId);
            if (!choice || !opt.reactionNode) return;

            if (opt.addFlags) {
              choice.setFlags = mergeFlagBundle(choice.setFlags, opt.addFlags);
            }
            if (opt.addStatDeltas) {
              choice.statDeltas = mergeStatDeltas(choice.statDeltas, opt.addStatDeltas);
            }
            if (opt.addRelDeltas) {
              choice.relDeltas = mergeRelDeltas(choice.relDeltas, opt.addRelDeltas);
            }

            const reactionNodeId = `${choiceNode.nodeId}.cs1_${idx}`;
            const textKey = `${reactionNodeId}.text`;
            const reactionNode = {
              nodeId: reactionNodeId,
              type: "dialogue",
              speakerId: opt.reactionNode.speakerId || "mc",
              spriteExpression: opt.reactionNode.spriteExpression || "neutral",
              textKey,
              bgId: visuals.bgId,
              ...(visuals.cgId ? { cgId: visuals.cgId } : {}),
              ...(visuals.stageCgId ? { stageCgId: visuals.stageCgId } : {}),
              conditions: { branchOf: { choiceId: choiceNode.nodeId, optionId: opt.optionId } },
              nextNodeId: null,
              _consequenceStage: 1,
              _consequenceArcId: arc.arcId,
            };

            registerConsequenceStrings(state, textKey, opt.reactionNode, { cleanViFn, replaceMcFn });

            if (Array.isArray(choice.outcomeNodeIds) && choice.outcomeNodeIds.length > 0) {
              if (!choice.outcomeNodeIds.includes(reactionNodeId)) {
                choice.outcomeNodeIds = [reactionNodeId, ...choice.outcomeNodeIds];
              }
            } else if (choice.nextNodeId) {
              reactionNode.nextNodeId = choice.nextNodeId;
              choice.nextNodeId = reactionNodeId;
            } else {
              choice.outcomeNodeIds = [reactionNodeId];
            }

            insertedReactions.push(reactionNode);
          });

          if (insertedReactions.length) {
            scene.nodes.splice(choiceIdx + 1, 0, ...insertedReactions);
          }
        }
      }
    }

    // Stage 2 (mid-chapter callback) & Stage 3 (multi-chapter payoff)
    const stagedDefs = [
      { stageNum: 2, def: arc.stage2_callback },
      { stageNum: 3, def: arc.stage3_payoff },
    ];
    for (const { stageNum, def } of stagedDefs) {
      if (!def || def.chapter !== chapterObj.chapter) continue;
      const scene = (chapterObj.scenes || []).find((sc) => sc.sceneId === def.sceneId);
      if (!scene || !Array.isArray(scene.nodes)) continue;
      const anchorIdx = scene.nodes.findIndex((n) => n.nodeId === def.anchorNodeId);
      if (anchorIdx < 0) continue;

      const anchorNode = scene.nodes[anchorIdx];
      const visuals = resolveInheritedVisuals(scene, anchorIdx);
      const insertPos = def.insertPosition === "before" ? "before" : "after";
      const insertedVariants = [];

      (def.variants || []).forEach((variant, vIdx) => {
        if (!variant || typeof variant !== "object") return;
        const variantNodeId = `${anchorNode.nodeId}.cs${stageNum}_${vIdx}`;
        const textKey = `${variantNodeId}.text`;
        const variantNode = {
          nodeId: variantNodeId,
          type: "dialogue",
          speakerId: variant.speakerId || "mc",
          spriteExpression: variant.spriteExpression || "neutral",
          textKey,
          bgId: visuals.bgId,
          ...(visuals.cgId ? { cgId: visuals.cgId } : {}),
          ...(visuals.stageCgId ? { stageCgId: visuals.stageCgId } : {}),
          conditions: variant.conditions || null,
          ...(variant.statDeltas ? { statDeltas: { ...variant.statDeltas } } : {}),
          ...(variant.relDeltas ? { relDeltas: structuredClone(variant.relDeltas) } : {}),
          ...(variant.setFlags ? { setFlags: mergeFlagBundle(null, variant.setFlags) } : {}),
          nextNodeId: insertPos === "after" && anchorNode.nextNodeId ? anchorNode.nextNodeId : null,
          _consequenceStage: stageNum,
          _consequenceArcId: arc.arcId,
        };

        registerConsequenceStrings(state, textKey, variant, { cleanViFn, replaceMcFn });
        insertedVariants.push(variantNode);
      });

      if (insertedVariants.length) {
        if (insertPos === "before") {
          redirectIncomingPointers(chapterObj, anchorNode.nodeId, insertedVariants[0].nodeId);
          scene.nodes.splice(anchorIdx, 0, ...insertedVariants);
        } else {
          if (anchorNode.nextNodeId) {
            anchorNode.nextNodeId = null;
          }
          scene.nodes.splice(anchorIdx + 1, 0, ...insertedVariants);
        }
      }
    }
  }

  return chapterObj;
}
