export function graph(ch, vertical = false) {
  const nodes = ch.scenes.map((s, i) => ({
    ...s,
    i,
    incoming: [],
    edges: [],
    depth: 0,
  }));
  const map = new Map(nodes.map((n) => [n.sceneId, n])),
    errors = [],
    edges = [];
  const fail = (n, code) => errors.push({ sceneId: n?.sceneId, code });
  if (nodes.length !== map.size || !map.has(ch.startSceneId))
    fail(nodes[0], "start");
  for (const n of nodes) {
    const targets = new Set(),
      outputs = new Set();
    const options = n.choices || [];
    if (
      +!!options.length + +!!n.nextSceneId + +!!n.outcome !== 1 ||
      options.length === 1
    )
      fail(n, "exits");
    for (const c of [
      ...options,
      ...(n.nextSceneId ? [{ targetSceneId: n.nextSceneId }] : []),
    ]) {
      const to = map.get(c.targetSceneId);
      if (!to) {
        fail(n, "target");
        continue;
      }
      const result = to.beats.map((b) => b.text.trim().toLowerCase()).join(" ");
      if (targets.has(to) || outputs.has(result)) fail(n, "duplicate");
      targets.add(to);
      outputs.add(result);
      const edge = {
        from: n,
        to,
        label: c.label || "",
        delayed: !!(c.delayed || c.delayedConsequenceNote),
      };
      edges.push(edge);
      n.edges.push(edge);
      to.incoming.push(edge);
    }
  }
  const reachable = new Set();
  function visit(n) {
    if (!n || reachable.has(n)) return;
    reachable.add(n);
    n.edges.forEach((e) => visit(e.to));
  }
  visit(map.get(ch.startSceneId));
  const ready = nodes.filter((n) => !n.incoming.length),
    layers = [];
  for (const n of nodes) n.left = n.incoming.length;
  while (ready.length) {
    const n = ready.shift();
    n.done = true;
    for (const { to } of n.edges) {
      to.depth = Math.max(to.depth, n.depth + 1);
      if (!--to.left) ready.push(to);
    }
  }
  const last = Math.max(
    0,
    ...nodes.filter((n) => n.done && reachable.has(n)).map((n) => n.depth),
  );
  for (const n of nodes) {
    if (!n.done || !reachable.has(n)) {
      fail(n, !n.done ? "cycle" : "unreachable");
      n.depth = last + 1;
    }
    if (n.incoming.length > 1) {
      const descendants = new Set();
      function collect(m) {
        if (descendants.has(m)) return;
        descendants.add(m);
        m.edges.forEach((e) => collect(e.to));
      }
      collect(n);
      const callback = map.get(n.merge?.callbackSceneId);
      if (
        !n.merge?.reason?.trim() ||
        !descendants.has(callback) ||
        callback === n
      )
        fail(n, "merge");
    }
    const row = (layers[n.depth] ??= []).push(n) - 1;
    n.x = 20 + (vertical ? row : n.depth) * 208;
    n.y = 20 + (vertical ? n.depth : row) * (vertical ? 124 : 88);
  }
  return {
    nodes,
    edges,
    errors,
    width: Math.max(200, ...nodes.map((n) => n.x + 176)),
    height: Math.max(120, ...nodes.map((n) => n.y + 84)),
  };
}
export function drawGraph(host, model, vertical, selected, select, zoom = 1) {
  const svg = (name, attrs = {}, text = "") => {
    let e = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (let [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    e.textContent = text;
    return e;
  };
  const { width, height, nodes, edges } = model;
  const box = document.createElement("div");
  box.style.cssText =
    "position:relative;width:" +
    width +
    "px;height:" +
    height +
    "px;zoom:" +
    zoom;
  const layer = svg("svg", {
    role: "img",
    "aria-labelledby": "graph-title graph-desc",
    width,
    height,
  });
  layer.append(
    svg("title", { id: "graph-title" }, "Chapter paths"),
    svg(
      "desc",
      { id: "graph-desc" },
      edges.map((e) => e.from.sceneId + " to " + e.to.sceneId).join(", "),
    ),
  );
  const list = document.createElement("ol");
  list.className = "node-controls";
  for (const { from: a, to: b, label, delayed } of edges) {
    const x = a.x + (vertical ? 76 : 152),
      y = a.y + (vertical ? 60 : 30),
      u = b.x + (vertical ? 76 : 0),
      v = b.y + (vertical ? 0 : 30);
    const path = svg("path", {
      d:
        "M" +
        x +
        " " +
        y +
        " C" +
        (vertical ? [x, y + 36, u, v - 36] : [x + 30, y, u - 30, v]).join(" ") +
        " " +
        u +
        " " +
        v,
      stroke: delayed ? "#f7c96b" : "#83b8a5",
      "stroke-width": 2,
      "stroke-dasharray": delayed ? "5 4" : "none",
      fill: "none",
    });
    path.append(svg("title", {}, label));
    layer.append(path);
    if (label)
      layer.append(
        svg(
          "text",
          {
            x: (x + u) / 2,
            y: (y + v) / 2 - 5,
            "text-anchor": "middle",
            fill: "#fff4de",
            "font-size": 12,
          },
          label.length > 7
            ? String(a.edges.findIndex((e) => e.to === b) + 1)
            : label,
        ),
      );
  }
  for (const n of nodes) {
    const li = document.createElement("li"),
      b = document.createElement("button");
    b.type = "button";
    b.textContent =
      (n.incoming.length > 1 ? "⇉ " + n.incoming.length + " · " : "") +
      n.sceneId;
    b.setAttribute("aria-pressed", String(n.sceneId === selected));
    b.setAttribute(
      "aria-label",
      [
        b.textContent,
        n.merge?.reason,
        ...n.edges.map((e, i) =>
          [
            e.label,
            e.to.sceneId,
            JSON.stringify(n.choices?.[i]?.condition),
          ].join(" "),
        ),
      ].join(" "),
    );
    b.onclick = () => select(n.sceneId);
    b.onkeydown = (e) => {
      let d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -1, ArrowDown: 1 }[
        e.key
      ];
      if (d) {
        e.preventDefault();
        list.children[
          (n.i + d + nodes.length) % nodes.length
        ].firstChild.focus();
      }
    };
    li.style.cssText = "position:absolute;left:" + n.x + "px;top:" + n.y + "px";
    li.append(b);
    list.append(li);
  }
  box.append(layer, list);
  host.replaceChildren(box);
}
