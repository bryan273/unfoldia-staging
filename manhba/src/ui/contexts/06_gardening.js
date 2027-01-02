/**
 * 06_gardening (GARDENING_UI)
 * Dược Viên workflow ("Muc Co, Anh Ngoc, Den Hon"):
 * - >= 44x44px 5-tool wheel (hoe, seeds, wateringCan, weeding, shears)
 * - Seed pouch selector with live InnSimulation seed counts
 * - Plot selector across terraced beds (plot_01..12) & lakeside spirit herb shore nodes
 * - Floating plot status card (tilled/seeded/moisture/growth%/stage/weeds/ready)
 * - Localized gardening:error feedback & real harvest inventory delta toast
 * - Preserves worldClock timeScale = 1.0, free player movement & camera
 */

export const GARDENING_CONTEXT_ID = 'GARDENING_UI';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/06_gardening',
  contextId: GARDENING_CONTEXT_ID,
  phase: 'VS-M3 / P2-2B',
  responsibility: 'Herb garden 5-tool wheel, seed & plot selectors, error feedback, and harvest delta sync',
});

const TOOLS = Object.freeze([
  { id: 'hoe', nameKey: 'garden_tool_hoe', fallback: 'Iron Hoe' },
  { id: 'seeds', nameKey: 'garden_tool_seeds', fallback: 'Seed Pouch' },
  { id: 'wateringCan', nameKey: 'garden_tool_wateringCan', fallback: 'Watering Can' },
  { id: 'weeding', nameKey: 'garden_tool_weeding', fallback: 'Weed Hook' },
  { id: 'shears', nameKey: 'garden_tool_shears', fallback: 'Harvest Shears' },
]);

const SEEDS = Object.freeze([
  { id: 'nguyet_lien', nameKey: 'ing_nguyet_lien', fallback: 'Moon Lotus' },
  { id: 'le_bi_ngan', nameKey: 'ing_le_bi_ngan', fallback: 'Tear Spider-Lily' },
  { id: 'lien_tam', nameKey: 'ing_lien_tam', fallback: 'Lotus Heart' },
]);

const DEFAULT_PLOT_IDS = Object.freeze(
  Array.from({ length: 12 }, (_, i) => `plot_${String(i + 1).padStart(2, '0')}`)
);

const ERROR_KEY_MAP = Object.freeze({
  NOT_TILLED: { key: 'sys.garden.err_not_tilled', fb: 'Till the soil with the Iron Hoe before planting seeds.' },
  ALREADY_SEEDED: { key: 'sys.garden.err_already_seeded', fb: 'This bed already has a growing herb.' },
  NOT_READY: { key: 'sys.garden.err_not_ready', fb: 'The herb is not ready to harvest yet.' },
  NO_SEEDS: { key: 'sys.garden.err_no_seeds', fb: 'No seeds of this kind remain in your satchel.' },
  PLOT_NOT_FOUND: { key: 'sys.garden.err_plot_not_found', fb: 'Selected plot could not be found.' },
});

function resolveGrowthStageKey(plot) {
  if (!plot) return 'garden_stage_untilled';
  if (plot.readyToHarvest || plot.growth >= 100) return 'garden_stage_harvest';
  if (!plot.tilled) return 'garden_stage_untilled';
  if (!plot.seedId) return 'garden_stage_tilled';
  if (plot.growth >= 55) return 'garden_stage_budding';
  return 'garden_stage_sprout';
}

function resolveGuidanceKey(plot) {
  if (!plot) return { key: 'sys.garden.status_needs_hoe', fb: 'Untilled: use Iron Hoe first' };
  if (plot.readyToHarvest || plot.growth >= 100) {
    return { key: 'sys.garden.status_ready', fb: 'Ready: use Harvest Shears' };
  }
  if (!plot.tilled) {
    return { key: 'sys.garden.status_needs_hoe', fb: 'Untilled: use Iron Hoe first' };
  }
  if (!plot.seedId) {
    return { key: 'sys.garden.status_needs_seed', fb: 'Tilled: select Seed Pouch to plant' };
  }
  return { key: 'sys.garden.status_growing', fb: `Growing (${Math.round(plot.growth || 0)}%)` };
}

export function createGardeningContext({ kernel, i18n, uiRouter } = {}) {
  let wrapEl = null;
  let unsubs = [];

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null, params = null) => getI18n()?.t?.(key, fb ?? key, params) || fb || key;

  return {
    id: GARDENING_CONTEXT_ID,
    cameraRig: null,
    lockPlayerMovement: false,
    timeScale: 1.0,
    freezeMainWorldPass: false,
    mount(payload = null, router = uiRouter) {
      const mountTarget = router?.rootElement;
      if (!mountTarget) return;

      const getSim = () =>
        payload?.innSimulation ||
        kernel?.sharedInnSimulation ||
        kernel?.activeRegion?.innSimulation ||
        null;

      const getCtrl = () =>
        payload?.gardeningController ||
        kernel?.activeRegion?.gardeningController ||
        null;

      const wrap = document.createElement('div');
      wrap.className = 'v3-context-layer v3-gardening-layer';
      wrap.dataset.contextId = GARDENING_CONTEXT_ID;

      const plotData = payload?.plot || payload;
      let activeTool = payload?.activeTool || 'hoe';
      let activeSeed = payload?.activeSeed || plotData?.seedId || 'nguyet_lien';
      let currentPlot = {
        plotId: plotData?.plotId || 'plot_01',
        tilled: Boolean(plotData?.tilled),
        seedId: plotData?.seedId || null,
        growth: plotData?.growth ?? 0,
        moisture: plotData?.moisture ?? 68,
        hasWeeds: Boolean(plotData?.hasWeeds),
        readyToHarvest: Boolean(plotData?.readyToHarvest),
        isSpiritHerbShore: Boolean(plotData?.isSpiritHerbShore),
      };

      // Snapshot initial herb inventory counts to detect real harvest deltas
      const prevHerbCounts = {};
      const initialSim = getSim();
      if (initialSim && typeof initialSim.getItemCount === 'function') {
        for (const s of SEEDS) {
          prevHerbCounts[s.id] = initialSim.getItemCount(s.id);
        }
      }

      // 1. Top-left compact seed pouch bar with live seed counts
      const seedBar = document.createElement('div');
      seedBar.className = 'v3-lacquer-panel v3-gardening-seeds v3-interactive';

      const gardenTitle = document.createElement('span');
      gardenTitle.className = 'v3-nameplate v3-gardening-title';
      seedBar.appendChild(gardenTitle);

      const seedButtons = [];
      for (const seed of SEEDS) {
        const sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.className = `v3-plaque-btn v3-gardening-seed-btn${seed.id === activeSeed ? ' is-active' : ' is-secondary'}`;
        sBtn.dataset.seed = seed.id;
        const nameSpan = document.createElement('span');
        nameSpan.className = 'v3-gardening-seed-name';
        const countSpan = document.createElement('span');
        countSpan.className = 'v3-gardening-seed-count';
        sBtn.appendChild(nameSpan);
        sBtn.appendChild(countSpan);

        sBtn.addEventListener('click', () => {
          activeSeed = seed.id;
          for (const item of seedButtons) {
            const isSel = item.def.id === activeSeed;
            item.btn.classList?.toggle?.('is-active', isSel);
            item.btn.classList?.toggle?.('is-secondary', !isSel);
          }
          kernel?.eventBus?.emit?.('ui:garden-seed-selected', { seedId: activeSeed });
        });
        seedButtons.push({ btn: sBtn, nameSpan, countSpan, def: seed });
        seedBar.appendChild(sBtn);
      }

      // 2. Bottom-left 5-tool wheel (>= 44x44px)
      const wheel = document.createElement('div');
      wheel.className = 'v3-lacquer-panel v3-gardening-wheel v3-interactive';
      const toolButtons = [];

      for (const tool of TOOLS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `v3-plaque-btn v3-gardening-tool-btn${tool.id === activeTool ? ' is-active' : ''}`;
        btn.dataset.tool = tool.id;
        btn.addEventListener('click', () => {
          activeTool = tool.id;
          for (const entry of toolButtons) {
            entry.btn.classList?.toggle?.('is-active', entry.def.id === activeTool);
          }
          kernel?.eventBus?.emit?.('ui:garden-tool-selected', { toolId: activeTool });
        });
        toolButtons.push({ btn, def: tool });
        wheel.appendChild(btn);
      }

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'v3-close-seal v3-gardening-close';
      closeBtn.dataset.action = 'close_gardening';
      closeBtn.addEventListener('click', () => router?.pop?.());
      wheel.appendChild(closeBtn);

      // 3. Feedback banner (gardening:error or harvest toast)
      const feedbackBanner = document.createElement('div');
      feedbackBanner.className = 'v3-error-banner v3-gardening-feedback v3-interactive';
      feedbackBanner.dataset.gardenFeedback = 'true';
      feedbackBanner.style.display = 'none';

      const showFeedback = (text, tone = 'error') => {
        feedbackBanner.textContent = text;
        feedbackBanner.className = tone === 'success'
          ? 'v3-celadon-pill v3-gardening-feedback is-success v3-interactive'
          : 'v3-error-banner v3-gardening-feedback is-error v3-interactive';
        feedbackBanner.dataset.feedbackTone = tone;
        feedbackBanner.style.display = 'flex';
      };

      // 4. Bottom-right floating plot selector & status card
      const card = document.createElement('aside');
      card.className = 'v3-scroll-panel v3-gardening-plot-card v3-interactive';

      const selectorRow = document.createElement('div');
      selectorRow.className = 'v3-gardening-plot-selector';

      const prevPlotBtn = document.createElement('button');
      prevPlotBtn.type = 'button';
      prevPlotBtn.className = 'v3-ink-tab v3-gardening-plot-nav';
      prevPlotBtn.dataset.action = 'prev_plot';
      prevPlotBtn.textContent = '<';

      const plotSelect = document.createElement('select');
      plotSelect.className = 'v3-gardening-plot-select';
      plotSelect.dataset.action = 'select_plot';

      const nextPlotBtn = document.createElement('button');
      nextPlotBtn.type = 'button';
      nextPlotBtn.className = 'v3-ink-tab v3-gardening-plot-nav';
      nextPlotBtn.dataset.action = 'next_plot';
      nextPlotBtn.textContent = '>';

      selectorRow.appendChild(prevPlotBtn);
      selectorRow.appendChild(plotSelect);
      selectorRow.appendChild(nextPlotBtn);

      const cardTitle = document.createElement('h4');
      cardTitle.className = 'v3-title-ink v3-gardening-card-title';

      const stats = document.createElement('p');
      stats.className = 'v3-gardening-stats';

      const weedsLine = document.createElement('p');
      weedsLine.className = 'v3-gardening-weeds';

      const guideLine = document.createElement('p');
      guideLine.className = 'v3-gardening-guide';

      const softlockHint = document.createElement('p');
      softlockHint.className = 'v3-gardening-guide is-softlock-hint';
      softlockHint.dataset.gardenSoftlockHint = 'true';
      softlockHint.style.display = 'none';

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'v3-plaque-btn v3-gardening-apply-btn';
      applyBtn.dataset.action = 'apply_garden_tool';
      applyBtn.addEventListener('click', () => {
        feedbackBanner.style.display = 'none';
        const ctrl = getCtrl();
        if (ctrl && typeof ctrl.useTool === 'function') {
          const res = ctrl.useTool(activeTool, currentPlot.plotId, { seedId: activeSeed });
          if (res?.ok && res.harvestedItemId) {
            const itemName = t(`ing_${res.harvestedItemId}`, res.harvestedItemId);
            showFeedback(
              t('sys.garden.harvest_toast', `Harvested ${res.yieldCount || 1}x ${itemName} into Satchel.`, {
                qty: res.yieldCount || 1,
                item: itemName,
              }),
              'success'
            );
          }
          return;
        }
        kernel?.eventBus?.emit?.('ui:garden-action', {
          toolId: activeTool,
          plotId: currentPlot.plotId,
          seedId: activeSeed,
        });
      });

      const getAvailablePlotIds = () => {
        const ctrl = getCtrl();
        const all = ctrl?.getAllPlots?.();
        if (Array.isArray(all) && all.length > 0) {
          return all.map((p) => p.plotId);
        }
        const ids = [...DEFAULT_PLOT_IDS];
        if (currentPlot.plotId && !ids.includes(currentPlot.plotId)) {
          ids.unshift(currentPlot.plotId);
        }
        return ids;
      };

      const switchPlotById = (plotId) => {
        if (!plotId) return;
        const ctrl = getCtrl();
        if (ctrl && typeof ctrl.setActivePlot === 'function') {
          const next = ctrl.setActivePlot(plotId);
          if (next) {
            renderPlot(next);
            return;
          }
        }
        currentPlot = { ...currentPlot, plotId };
        renderPlot(currentPlot);
      };

      const stepPlot = (delta) => {
        const ids = getAvailablePlotIds();
        if (ids.length === 0) return;
        const idx = ids.indexOf(currentPlot.plotId);
        const nextIdx = idx === -1 ? 0 : (idx + delta + ids.length) % ids.length;
        switchPlotById(ids[nextIdx]);
      };

      prevPlotBtn.addEventListener('click', () => stepPlot(-1));
      nextPlotBtn.addEventListener('click', () => stepPlot(1));
      plotSelect.addEventListener('change', (ev) => {
        const val = ev?.target?.value || plotSelect.value;
        if (val) switchPlotById(val);
      });

      const populatePlotOptions = () => {
        const ids = getAvailablePlotIds();
        plotSelect.innerHTML = '';
        plotSelect.setAttribute?.('aria-label', t('sys.garden.select_plot', 'Select Plot'));
        for (const id of ids) {
          const opt = document.createElement('option');
          opt.value = id;
          opt.textContent = id.startsWith('spirit_')
            ? `${t('garden_spirit_shore', 'Spirit Herb')} (${id.replace('spirit_', '')})`
            : id;
          if (id === currentPlot.plotId) {
            opt.selected = true;
          }
          plotSelect.appendChild(opt);
        }
        plotSelect.value = currentPlot.plotId;
      };

      const refreshSeedsAndLabels = () => {
        gardenTitle.textContent = t('garden_title', 'Sansheng Herb Garden');
        closeBtn.textContent = t('garden_stow_tools', 'Stow Tools');
        applyBtn.textContent = t('garden_apply_tool', 'Tend This Bed');

        for (const entry of toolButtons) {
          entry.btn.textContent = t(entry.def.nameKey, entry.def.fallback);
        }

        const sim = getSim();
        let hasAnySeeds = !sim || typeof sim.getItemCount !== 'function';
        for (const item of seedButtons) {
          item.nameSpan.textContent = t(item.def.nameKey, item.def.fallback);
          if (sim && typeof sim.getItemCount === 'function') {
            const count = sim.getItemCount(`seed_${item.def.id}`);
            if (count > 0) hasAnySeeds = true;
            item.countSpan.textContent = ` (${count})`;
            item.btn.classList?.toggle?.('is-empty-seed', count <= 0);
          } else {
            item.countSpan.textContent = '';
          }
        }
        if (hasAnySeeds) {
          softlockHint.style.display = 'none';
        } else {
          softlockHint.textContent = t(
            'sys.garden.zero_seeds_hint',
            'All seed pouches empty: harvest regrowing lakeside spirit herbs with Shears at 0 seed cost, or brew Pantry herbs in the Kitchen.'
          );
          softlockHint.style.display = 'block';
        }
      };

      const renderPlot = (plot) => {
        if (!plot) return;
        currentPlot = { ...currentPlot, ...plot };
        if (plotSelect.value !== currentPlot.plotId) {
          plotSelect.value = currentPlot.plotId;
        }

        const bedLabel = currentPlot.isSpiritHerbShore
          ? t('garden_spirit_shore', 'Lakeside Spirit Herb')
          : `${t('garden_bed_label', 'Herb Bed')} ${currentPlot.plotId}`;
        cardTitle.textContent = payload?.bedName || bedLabel;

        const stageLabel = payload?.stage || t(resolveGrowthStageKey(currentPlot), 'Sprouting');
        const herbName = currentPlot.seedId ? t(`ing_${currentPlot.seedId}`, currentPlot.seedId) : '-';
        stats.textContent = `${t('garden_moisture_label', 'Moisture')}: ${Math.round(currentPlot.moisture)}% | ${t('garden_growth_label', 'Growth')}: ${Math.round(currentPlot.growth)}% | ${stageLabel} (${herbName})`;
        weedsLine.textContent = currentPlot.hasWeeds
          ? t('garden_weeds_yes', 'Weeds: Needs clearing')
          : t('garden_weeds_no', 'Weeds: Clear');

        const guide = resolveGuidanceKey(currentPlot);
        guideLine.textContent = t(guide.key, guide.fb, { pct: Math.round(currentPlot.growth || 0) });
      };

      populatePlotOptions();
      refreshSeedsAndLabels();
      renderPlot(currentPlot);

      card.appendChild(selectorRow);
      card.appendChild(cardTitle);
      card.appendChild(stats);
      card.appendChild(weedsLine);
      card.appendChild(guideLine);
      card.appendChild(softlockHint);
      card.appendChild(applyBtn);

      if (kernel?.eventBus && typeof kernel.eventBus.on === 'function') {
        unsubs.push(
          kernel.eventBus.on('gardening:plot-updated', (updated) => {
            if (updated?.plotId && updated.plotId !== currentPlot.plotId) {
              // Follow active plot if controller switched it
              const ctrlActive = getCtrl()?.activePlotId;
              if (ctrlActive && ctrlActive !== updated.plotId) return;
            }
            renderPlot(updated);
          }),
          kernel.eventBus.on('gardening:error', (err) => {
            if (!err?.reason) return;
            const mapped = ERROR_KEY_MAP[err.reason];
            const msg = mapped ? t(mapped.key, mapped.fb) : err.reason;
            showFeedback(msg, 'error');
          }),
          kernel.eventBus.on('inn:inventory-changed', (evt) => {
            refreshSeedsAndLabels();
            if (evt?.itemId && prevHerbCounts[evt.itemId] !== undefined) {
              const prev = prevHerbCounts[evt.itemId];
              const next = Number(evt.qty) || 0;
              prevHerbCounts[evt.itemId] = next;
              if (next > prev) {
                const delta = next - prev;
                const itemName = t(`ing_${evt.itemId}`, evt.itemId);
                showFeedback(
                  t('sys.garden.harvest_toast', `Harvested ${delta}x ${itemName} into Satchel.`, {
                    qty: delta,
                    item: itemName,
                  }),
                  'success'
                );
              }
            }
          }),
          kernel.eventBus.on('i18n:locale-changed', () => {
            populatePlotOptions();
            refreshSeedsAndLabels();
            renderPlot(currentPlot);
          })
        );
      }

      wrap.appendChild(seedBar);
      wrap.appendChild(wheel);
      wrap.appendChild(feedbackBanner);
      wrap.appendChild(card);
      mountTarget.appendChild(wrap);
      wrapEl = wrap;
    },
    unmount() {
      for (const unsub of unsubs) {
        if (typeof unsub === 'function') unsub();
      }
      unsubs = [];
      if (wrapEl && wrapEl.parentNode) {
        wrapEl.parentNode.removeChild(wrapEl);
      }
      wrapEl = null;
    },
  };
}
