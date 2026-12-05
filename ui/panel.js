/**
 * panel.js — Aerial glass Chinese HUD
 */
import { STAGES, METHODS } from '../plant/stages.js';

const CLARITY = [0.32, 0.42, 0.55, 0.7, 0.82, 0.9, 0.96, 1.0];

export function initUI({ onSelectStage, onAutoTour, onOverview }) {
  const stageList = document.getElementById('stage-list');
  const detailTitle = document.getElementById('detail-title');
  const detailAnno = document.getElementById('detail-anno');
  const detailBody = document.getElementById('detail-body');
  const detailMethod = document.getElementById('detail-method');
  const detailChip = document.getElementById('detail-chip');
  const methodLegend = document.getElementById('method-legend');
  const tooltip = document.getElementById('tooltip');
  const btnTour = document.getElementById('btn-tour');
  const btnOverview = document.getElementById('btn-overview');
  const btnClose = document.getElementById('btn-close-panel');
  const sidePanel = document.getElementById('side-panel');
  const statSelected = document.getElementById('stat-selected');
  const statStages = document.getElementById('stat-stages');
  const statClarity = document.getElementById('stat-clarity');
  const clarityFill = document.getElementById('clarity-fill');
  const detailClarity = document.getElementById('detail-clarity');

  if (statStages) statStages.textContent = String(STAGES.length);

  stageList.replaceChildren();
  STAGES.forEach((s) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-btn';
    btn.dataset.index = String(s.index);
    btn.innerHTML = `<span class="dot" aria-hidden="true"></span><span class="idx">${s.index + 1}</span><span class="name">${s.name}</span>`;
    btn.addEventListener('click', () => {
      onSelectStage(s.index);
      showStage(s.index);
    });
    stageList.appendChild(btn);
  });

  methodLegend.replaceChildren();
  const head = document.createElement('div');
  head.className = 'legend-head';
  head.textContent = '净化程度由低到高';
  methodLegend.appendChild(head);

  const maxDeg = Math.max(...METHODS.map((m) => m.degree));
  METHODS.forEach((m) => {
    const row = document.createElement('div');
    row.className = 'legend-row' + (m.infoOnly ? ' info-only' : '');
    const pct = Math.round((m.degree / maxDeg) * 100);
    row.innerHTML = `
      <div class="meta">
        <strong>${m.name}</strong>
        <p>${m.desc}</p>
      </div>
      <span class="legend-bar" title="${m.degree}/${maxDeg}"><i style="width:${pct}%"></i></span>
    `;
    methodLegend.appendChild(row);
  });

  function setActiveButton(index) {
    stageList.querySelectorAll('.stage-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.index) === index);
    });
  }

  function showStage(index) {
    const s = STAGES[index];
    if (!s) return;
    setActiveButton(index);
    detailTitle.textContent = s.name;
    detailAnno.textContent = s.annotation;
    detailBody.textContent = s.detail;
    if (detailChip) {
      detailChip.hidden = false;
      detailChip.textContent = `第 ${index + 1} 段`;
    }
    if (statSelected) statSelected.textContent = s.short || s.name;
    const c = CLARITY[index] ?? 0.5;
    if (statClarity) statClarity.textContent = `${Math.round(c * 100)}%`;
    if (detailClarity) {
      detailClarity.hidden = false;
      if (clarityFill) clarityFill.style.width = `${Math.round(c * 100)}%`;
    }
    if (s.method) {
      detailMethod.hidden = false;
      detailMethod.textContent = `相关方法 · ${s.method}`;
    } else {
      detailMethod.hidden = true;
    }
    sidePanel.hidden = false;
    sidePanel.classList.add('open');
  }

  function hidePanel() {
    sidePanel.classList.remove('open');
    sidePanel.hidden = true;
    setActiveButton(-1);
    if (statSelected) statSelected.textContent = '—';
    if (statClarity) statClarity.textContent = '—';
    if (detailChip) detailChip.hidden = true;
    if (detailClarity) detailClarity.hidden = true;
  }

  btnClose?.addEventListener('click', () => {
    hidePanel();
    onSelectStage(-1);
  });

  btnOverview?.addEventListener('click', () => {
    hidePanel();
    onSelectStage(-1);
    onOverview?.();
  });

  let touring = false;
  btnTour?.addEventListener('click', () => {
    touring = !touring;
    btnTour.classList.toggle('active', touring);
    btnTour.classList.toggle('btn-primary', touring);
    btnTour.classList.toggle('btn-ghost', !touring);
    btnTour.textContent = touring ? '停止巡游' : '自动巡游';
    onAutoTour(touring);
  });

  function showTooltip(text, x, y) {
    if (!tooltip) return;
    tooltip.textContent = text;
    tooltip.style.left = `${x + 14}px`;
    tooltip.style.top = `${y + 14}px`;
    tooltip.hidden = false;
  }

  function hideTooltip() {
    if (tooltip) tooltip.hidden = true;
  }

  return {
    showStage,
    hidePanel,
    setActiveButton,
    showTooltip,
    hideTooltip,
    setTouring(v) {
      touring = v;
      if (btnTour) {
        btnTour.classList.toggle('active', touring);
        btnTour.classList.toggle('btn-primary', touring);
        btnTour.classList.toggle('btn-ghost', !touring);
        btnTour.textContent = touring ? '停止巡游' : '自动巡游';
      }
    },
  };
}

export { CLARITY };
