const genders = ["female", "male", "non_binary", "undisclosed"];
export function validateChapterRules(story, ch, check) {
  const scenes = new Map(ch.scenes.map((n) => [n.sceneId, n]));
  const actors = new Map(story.cast.map((n) => [n.id, n]));
  const known = (list, key) => Array.isArray(list) && list.includes(key);
  const flags = story.flags || [],
    items = story.items || [],
    facts = story.facts || [];
  function predicate(p, depth = 1) {
    if (!p || depth > 8 || Array.isArray(p)) return false;
    const keys = {
      all: ["children"],
      any: ["children"],
      not: ["child"],
      hasFlag: ["id"],
      hasItem: ["id"],
      knows: ["actor", "id"],
      routeIs: ["actor", "route"],
      axisAtLeast: ["actor", "axis", "value"],
      playerIs: ["gender"],
    }[p.type];
    if (
      !Array.isArray(keys) ||
      Object.keys(p).some((k) => k !== "type" && !keys.includes(k))
    )
      return false;
    switch (p.type) {
      case "all":
      case "any":
        return (
          Array.isArray(p.children) &&
          p.children.length > 0 &&
          p.children.every((c) => predicate(c, depth + 1))
        );
      case "not":
        return predicate(p.child, depth + 1);
      case "hasFlag":
        return known(flags, p.id);
      case "hasItem":
        return known(items, p.id);
      case "knows":
        return actors.has(p.actor) && known(facts, p.id);
      case "routeIs":
        return known(actors.get(p.actor)?.supportedRoutes, p.route);
      case "playerIs":
        return genders.includes(p.gender);
      case "axisAtLeast":
        return (
          known(actors.get(p.actor)?.relationshipDimensions, p.axis) &&
          Number.isSafeInteger(p.value) &&
          Math.abs(p.value) <= 100
        );
    }
    return false;
  }
  function effects(value) {
    if (!value || typeof value !== "object" || Array.isArray(value))
      return false;
    return Object.entries(value).every(([key, list]) => {
      if (key === "flags" || key === "items")
        return (
          Array.isArray(list) &&
          list.every((x) => known(key === "flags" ? flags : items, x))
        );
      if (key === "knowledge")
        return Object.entries(list).every(
          ([actor, ids]) =>
            actors.has(actor) &&
            Array.isArray(ids) &&
            ids.every((x) => known(facts, x)),
        );
      if (key === "relationships")
        return Object.entries(list).every(([actor, deltas]) =>
          Object.entries(deltas).every(
            ([axis, d]) =>
              known(actors.get(actor)?.relationshipDimensions, axis) &&
              Number.isSafeInteger(d) &&
              Math.abs(d) <= 100,
          ),
        );
      return false;
    });
  }
  for (const scene of scenes.values()) {
    for (const node of [
      ...scene.beats,
      ...(scene.choices || []),
      ...(scene.hotspots || []),
    ]) {
      if ("condition" in node)
        check(predicate(node.condition), node.id + ".condition");
      if ("effects" in node) check(effects(node.effects), node.id + ".effects");
      if (node.delayed)
        check(
          !!node.delayed.id &&
            scenes.has(node.delayed.sceneId) &&
            predicate(node.delayed.condition) &&
            effects(node.delayed.effects),
          node.id + ".delayed",
        );
    }
    if (scene.sceneType === "major_decision")
      check(scene.choices?.length >= 2, scene.sceneId + ".decision");
  }
}
