(() => {
  const skies = new Map();
  let supported;
  function available() {
    if (!window.THREE) return false;
    if (supported !== undefined) return supported;
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      supported = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch (e) { supported = false; }
    return supported;
  }

  function environment(colors) {
    const key = colors.join(",");
    if (!skies.has(key)) {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 32;
      const ctx = canvas.getContext("2d");
      const gradient = ctx.createLinearGradient(0, 0, 0, 32);
      colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 32);
      skies.set(key, canvas);
    }
    const texture = new THREE.CanvasTexture(skies.get(key));
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function animate(el, clock, render) {
    let visible = !window.IntersectionObserver;
    let raf = 0;
    function tick(now) {
      raf = requestAnimationFrame(tick);
      render(now);
    }
    function refresh() {
      if (!visible || document.hidden || window.__WI_3D_PAUSED === true ||
          document.documentElement.getAttribute("data-wi-3d-off") === "1") {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf) {
        const elapsed = clock.elapsedTime;
        clock.getDelta();
        clock.elapsedTime = elapsed;
        raf = requestAnimationFrame(tick);
      }
    }
    const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].intersectionRatio >= 0.02;
      refresh();
    }, { threshold: 0.02 });
    if (observer) observer.observe(el);
    const attrs = new MutationObserver(refresh);
    attrs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-wi-3d-off"] });
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("wi:3d-pause-check", refresh);
    refresh();
    return () => {
      cancelAnimationFrame(raf);
      if (observer) observer.disconnect();
      attrs.disconnect();
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("wi:3d-pause-check", refresh);
    };
  }
  window.wiRefresh3dPause = () => window.dispatchEvent(new Event("wi:3d-pause-check"));
  window.WIStage = { animate, environment, available };
})();
