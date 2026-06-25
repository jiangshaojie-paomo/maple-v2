/* ============================================================
 * MAPLE_CVD 图表组件
 * 环形图、横向条形图、折线图、生存曲线、分组柱状图
 * 全部使用 SVG，无第三方依赖
 * ============================================================ */
const Charts = (function () {

  /* ===== 环形图 ===== */
  function donut(data, size = 170) {
    const total = data.reduce((s, d) => s + (d.value || 0), 0) || 1;
    const cx = size / 2, cy = size / 2, r = size / 2 - 16, w = 22, c = 2 * Math.PI * r;
    let acc = 0;
    const segs = data.map(d => {
      const frac = (d.value || 0) / total;
      const s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${w}"
        stroke-dasharray="${frac * c} ${c - frac * c}" stroke-dashoffset="${-acc * c}"
        transform="rotate(-90 ${cx} ${cy})" stroke-linecap="butt"/>`;
      acc += frac; return s;
    }).join('');
    return `<div class="donut"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EFF1F4" stroke-width="${w}"/>
      ${segs}
      <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="26" font-weight="700" fill="#222">${total}</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="11" fill="#999">总数</text>
    </svg></div>`;
  }

  /* ===== 横向条形图 ===== */
  function bars(data, opts = {}) {
    const max = opts.max || Math.max(1, ...data.map(d => d.value));
    const rows = data.map(d => {
      const pct = Math.max(0, d.value / max) * 100;
      return `<div class="bar-row">
        <span class="bar-label">${esc(d.label)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${d.color||'linear-gradient(90deg,#4C8DFF,#2D6CDF)'}"></div></div>
        <span class="bar-val">${d.value}${opts.suffix || ''}${d.n != null ? ` · n=${d.n}` : ''}</span>
      </div>`;
    }).join('');
    return `<div class="bars">${rows}</div>`;
  }

  /* ===== 折线图（体重趋势 / 评分趋势）===== */
  function line(series, opts = {}) {
    const w = opts.width || 320, h = opts.height || 180, pad = { l: 32, r: 12, t: 14, b: 26 };
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    const allX = [], allY = [];
    series.forEach(s => s.points.forEach(p => { allX.push(p.x); allY.push(p.y); }));
    if (!allX.length) return emptyChart('暂无数据');
    const xMin = Math.min(...allX), xMax = Math.max(...allX) || xMin + 1;
    const yMin = opts.yMin != null ? opts.yMin : Math.min(...allY);
    const yMax = opts.yMax != null ? opts.yMax : Math.max(...allY) || 1;
    const yRange = yMax - yMin || 1;
    const sx = x => pad.l + (x - xMin) / (xMax - xMin || 1) * iw;
    const sy = y => pad.t + ih - (y - yMin) / yRange * ih;

    // Y 轴刻度
    const yTicks = [];
    for (let i = 0; i <= 4; i++) {
      const v = yMin + yRange * i / 4;
      yTicks.push(`<line x1="${pad.l}" y1="${sy(v)}" x2="${w-pad.r}" y2="${sy(v)}" stroke="#F0F2F5" stroke-width="1"/>
        <text x="${pad.l-6}" y="${sy(v)+3}" text-anchor="end" font-size="9" fill="#9AA1AC">${v.toFixed(opts.yDecimals!=null?opts.yDecimals:1)}</text>`);
    }
    // X 轴刻度（时间）
    const xTicks = [];
    const xStep = (xMax - xMin) / 4;
    for (let i = 0; i <= 4; i++) {
      const v = xMin + xStep * i;
      const lbl = opts.xFormatter ? opts.xFormatter(v) : new Date(v).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'});
      xTicks.push(`<text x="${sx(v)}" y="${h-8}" text-anchor="middle" font-size="9" fill="#9AA1AC">${esc(lbl)}</text>`);
    }
    // 折线
    const paths = series.map(s => {
      const pts = s.points.map(p => `${sx(p.x)},${sy(p.y)}`).join(' ');
      const dots = s.points.map(p => `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="3" fill="${s.color}" stroke="#fff" stroke-width="1.5"/>`).join('');
      return `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots}`;
    }).join('');

    return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px">
      ${yTicks.join('')}${xTicks.join('')}
      <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h-pad.b}" stroke="#D5D9DF" stroke-width="1"/>
      ${paths}
    </svg>`;
  }

  /* ===== 分组柱状图（按组别对比评分）===== */
  function groupedBars(groups, opts = {}) {
    const w = opts.width || 320, h = opts.height || 180, pad = { l: 28, r: 12, t: 14, b: 28 };
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    const max = opts.max || 4;
    const n = groups.length;
    if (!n) return emptyChart('暂无数据');
    const bw = iw / n * 0.6;
    const gap = iw / n;
    const yTicks = [];
    for (let i = 0; i <= 4; i++) {
      const v = max * i / 4;
      yTicks.push(`<line x1="${pad.l}" y1="${pad.t+ih-ih*i/4}" x2="${w-pad.r}" y2="${pad.t+ih-ih*i/4}" stroke="#F0F2F5" stroke-width="1"/>
        <text x="${pad.l-6}" y="${pad.t+ih-ih*i/4+3}" text-anchor="end" font-size="9" fill="#9AA1AC">${v}</text>`);
    }
    const bars = groups.map((g, i) => {
      const x = pad.l + gap * i + (gap - bw) / 2;
      const bh = (g.value / max) * ih;
      const y = pad.t + ih - bh;
      return `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${g.color||'#2D6CDF'}"/>
        <text x="${x+bw/2}" y="${y-4}" text-anchor="middle" font-size="10" font-weight="600" fill="#3A4250">${g.value}${opts.suffix||''}</text>
        <text x="${x+bw/2}" y="${h-10}" text-anchor="middle" font-size="9" fill="#6B7280">${esc(g.label)}</text>
        ${g.n!=null?`<text x="${x+bw/2}" y="${h-2}" text-anchor="middle" font-size="8" fill="#9AA1AC">n=${g.n}</text>`:''}`;
    }).join('');
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px">${yTicks.join('')}${bars}</svg>`;
  }

  /* ===== 生存曲线（Kaplan-Meier 简化版）===== */
  function survivalCurve(data, opts = {}) {
    // data: [{ label, color, points: [{t, survival}] }]
    const w = opts.width || 320, h = opts.height || 180, pad = { l: 32, r: 12, t: 14, b: 28 };
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    const allT = [];
    data.forEach(s => s.points.forEach(p => allT.push(p.t)));
    if (!allT.length) return emptyChart('暂无数据');
    const tMax = Math.max(...allT, 1);
    const sx = t => pad.l + t / tMax * iw;
    const sy = s => pad.t + ih - s * ih;
    const grid = [];
    for (let i = 0; i <= 4; i++) {
      grid.push(`<line x1="${pad.l}" y1="${pad.t+ih*i/4}" x2="${w-pad.r}" y2="${pad.t+ih*i/4}" stroke="#F0F2F5"/>
        <text x="${pad.l-6}" y="${pad.t+ih*i/4+3}" text-anchor="end" font-size="9" fill="#9AA1AC">${(100-25*i)}%</text>`);
      const tv = tMax * i / 4;
      grid.push(`<text x="${sx(tv)}" y="${h-10}" text-anchor="middle" font-size="9" fill="#9AA1AC">${Math.round(tv)}h</text>`);
    }
    const paths = data.map(s => {
      const pts = s.points.map(p => `${sx(p.t)},${sy(p.survival)}`).join(' ');
      return `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round"/>`;
    }).join('');
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px">${grid.join('')}${paths}</svg>`;
  }

  function emptyChart(msg) {
    return `<div class="empty-inline">${esc(msg)}</div>`;
  }

  return { donut, bars, line, groupedBars, survivalCurve };
})();
