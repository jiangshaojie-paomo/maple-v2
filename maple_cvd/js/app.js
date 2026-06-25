/* ============================================================
 * MAPLE_CVD 主应用 v3.0.0
 * MAnagement PLatform for animal Experiments on CerebroVascular Diseases
 * 模块：首页 / 动物档案 / 任务 / 数据 / 设置
 * ============================================================ */

/* ===================== 配置 ===================== */
const CFG = {
  steps: [
    { key: 'surgery',  name: '造模手术',     offsetH: 0,  color: '#7C5CFC', icon: '🔬' },
    { key: 'score24',  name: '24h 神经评分', offsetH: 24, color: '#2D6CDF', icon: '📋' },
    { key: 'score48',  name: '48h 神经评分', offsetH: 48, color: '#2D6CDF', icon: '📋' },
    { key: 'score72',  name: '72h 神经评分', offsetH: 72, color: '#2D6CDF', icon: '📋' },
    { key: 'endpoint', name: '终点取材',     offsetH: 96, color: '#E8590C', icon: '🧪' }
  ],
  species: ['大鼠', '小鼠', '兔', '豚鼠'],
  strain: {
    '大鼠': ['SD', 'Wistar', 'F344'],
    '小鼠': ['C57BL/6', 'BALB/c', 'ICR', 'KM', 'nude'],
    '兔': ['新西兰白兔', '日本大耳白兔'],
    '豚鼠': ['Hartley']
  },
  sex: ['雄', '雌'],
  group: ['假手术组', '模型组', '低剂量组', '中剂量组', '高剂量组', '阳性对照组'],
  source: ['维通利华', '斯贝福', '集萃药康', '自繁', '其他'],
  anesthesia: ['异氟烷', '戊巴比妥钠', '水合氯醛', '氯胺酮/赛拉嗪'],
  suture: ['2632A4', '2636A4', 'L3800', '自制'],
  endpointMethod: ['TTC 染色', '灌注取脑', '处死取材'],
  deathReason: ['麻醉死亡', '术中出血', '蛛网膜下腔出血', '术后衰竭', '未知'],
  excludeReason: ['造模失败', '评分不达标', '感染', '体重不符', '其他'],
  taskType: ['评分', '体重', '给药', '行为学', '取材', '观察', '其他']
};

const NEURO = [
  { v: 0, label: '0 分 — 无神经功能缺损', short: '0' },
  { v: 1, label: '1 分 — 提尾左前肢屈曲', short: '1' },
  { v: 2, label: '2 分 — 行走时向左侧旋转', short: '2' },
  { v: 3, label: '3 分 — 行走时向左侧倾倒', short: '3' },
  { v: 4, label: '4 分 — 意识丧失无自发行走', short: '4' }
];

const STATUS_LABEL = { pending:'待造模', active:'实验中', completed:'已完成', dead:'死亡', excluded:'已排除' };
const STATUS_COLOR = { pending:'#9AA1AC', active:'#2D6CDF', completed:'#2F9E44', dead:'#E03131', excluded:'#6B7280' };

/* ===================== 路由 ===================== */
const routes = {
  '/home':     { title: 'MAPLE_CVD', render: renderHome },
  '/animals':  { title: '动物档案',   render: renderAnimals },
  '/animal':   { title: '动物详情',   render: renderAnimalDetail, sub: true },
  '/tasks':    { title: '任务面板',   render: renderTasks },
  '/data':     { title: '数据分析',   render: renderData },
  '/settings': { title: '设置',       render: renderSettings, sub: true }
};

function currentRoute() {
  const h = location.hash.slice(1) || '/home';
  const parts = h.split('/');
  const key = '/' + parts[1];
  const r = routes[key] || routes['/home'];
  return { route: r, params: parts.slice(2) };
}

function render() {
  const { route, params } = currentRoute();
  document.getElementById('appTitle').textContent = route.title;
  document.getElementById('btnBack').hidden = !route.sub;
  document.querySelectorAll('.tabbar a').forEach(a => {
    a.classList.toggle('active', a.dataset.tab === routeKey());
  });
  const view = document.getElementById('view');
  view.innerHTML = route.render(params);
  view.scrollTop = 0;
  if (route.after) route.after(params);
}

function routeKey() {
  const h = location.hash.slice(1) || '/home';
  return h.split('/')[1];
}

/* ===================== 首页 ===================== */
function renderHome() {
  const animals = Store.animals();
  const stats = Store.stats();
  const todayTasks = Store.tasksByDate(Date.now());
  const overdue = Store.overdueTasks();
  const upcoming = Store.upcomingTasks(3);
  const recentLogs = Store.logs().slice(0, 5);
  const recentAnimals = [...animals].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,3);

  const activeCount = animals.filter(a => a.status === 'active').length;
  const completedCount = animals.filter(a => a.status === 'completed').length;
  const progress = animals.length ? (completedCount / animals.length) : 0;

  return `
    <section class="hero">
      <div class="hero-bg"></div>
      <div class="hero-content">
        <div class="hero-greet">
          <div>
            <div class="hero-date">${fmtFull(Date.now())}</div>
            <div class="hero-sub">${Store.settings().operator ? '操作员：' + esc(Store.settings().operator) : '欢迎使用 MAPLE_CVD'}</div>
          </div>
          <div class="hero-ring">
            ${progressRing(progress, 64, '#fff', 'rgba(255,255,255,.25)')}
            <div class="hero-ring-text">
              <b>${Math.round(progress*100)}%</b>
              <span>完成</span>
            </div>
          </div>
        </div>
        <div class="hero-stats">
          <div class="hs-item"><b>${stats.total}</b><span>总数</span></div>
          <div class="hs-item"><b>${stats.active}</b><span>实验中</span></div>
          <div class="hs-item"><b>${todayTasks.length}</b><span>今日任务</span></div>
          <div class="hs-item"><b style="color:#FFD4A8">${overdue.length}</b><span>逾期</span></div>
        </div>
      </div>
    </section>

    ${overdue.length ? `
    <section class="alert-banner" data-nav="#/tasks">
      <div class="alert-icon">⚠️</div>
      <div class="alert-text">
        <b>${overdue.length} 项任务已逾期</b>
        <span>点击查看并处理</span>
      </div>
      <div class="alert-arrow">›</div>
    </section>` : ''}

    <section class="section">
      <div class="section-head">
        <h3>今日任务 <span class="count">${todayTasks.length}</span></h3>
        <a data-nav="#/tasks">全部 ›</a>
      </div>
      ${todayTasks.length ? `
        <div class="timeline">
          ${todayTasks.slice(0,4).map(t => {
            const a = Store.animal(t.animalId);
            return `
            <div class="tl-item" data-action="open-task" data-id="${t.id}">
              <div class="tl-dot" style="background:${t.color}"></div>
              <div class="tl-time">${fmtTime(t.due)}</div>
              <div class="tl-body">
                <div class="tl-title">${esc(t.name)}</div>
                <div class="tl-sub">${esc(a?.code||'')} · ${relTimeShort(t.due)}</div>
              </div>
              <div class="tl-check" data-action="quick-done" data-id="${t.id}" data-stop="1">✓</div>
            </div>`;
          }).join('')}
        </div>
      ` : `<div class="empty-mini">今日暂无任务，享受片刻宁静 🌿</div>`}
    </section>

    <section class="section">
      <div class="section-head"><h3>快捷操作</h3></div>
      <div class="quick-grid">
        <button class="quick-btn" data-action="new-animal">
          <span class="qb-ico" style="background:var(--primary-bg);color:var(--primary)">＋</span>
          <span>新建动物</span>
        </button>
        <button class="quick-btn" data-action="batch-create">
          <span class="qb-ico" style="background:var(--success-bg);color:var(--success)">≣</span>
          <span>批量建档</span>
        </button>
        <button class="quick-btn" data-action="scan-code">
          <span class="qb-ico" style="background:var(--purple-bg);color:var(--purple)">⌕</span>
          <span>查找动物</span>
        </button>
        <button class="quick-btn" data-action="export-data">
          <span class="qb-ico" style="background:var(--warn-bg);color:var(--warn)">⇩</span>
          <span>导出数据</span>
        </button>
      </div>
    </section>

    ${upcoming.length ? `
    <section class="section">
      <div class="section-head"><h3>即将到来</h3></div>
      <div class="upcoming-list">
        ${upcoming.slice(0,3).map(t => {
          const a = Store.animal(t.animalId);
          return `
          <div class="up-item" data-action="open-task" data-id="${t.id}">
            <div class="up-bar" style="background:${t.color}"></div>
            <div class="up-main">
              <div class="up-title">${esc(t.name)}</div>
              <div class="up-sub">${esc(a?.code||'')} · ${relTime(t.due)}</div>
            </div>
            <div class="up-tag">${esc(a?.group||'')}</div>
          </div>`;
        }).join('')}
      </div>
    </section>` : ''}

    ${recentAnimals.length ? `
    <section class="section">
      <div class="section-head">
        <h3>最近添加</h3>
        <a data-nav="#/animals">全部 ›</a>
      </div>
      <div class="recent-list">
        ${recentAnimals.map(a => `
          <div class="recent-item" data-action="open-animal" data-id="${a.id}">
            <div class="recent-code">${esc(a.code)}</div>
            <div class="recent-info">
              <div class="recent-name">${esc(a.species)} · ${esc(a.strain)} · ${esc(a.sex)}</div>
              <div class="recent-sub">${esc(a.group)} · ${STATUS_LABEL[a.status]||a.status}</div>
            </div>
            <div class="recent-arrow">›</div>
          </div>
        `).join('')}
      </div>
    </section>` : ''}

    ${recentLogs.length ? `
    <section class="section">
      <div class="section-head"><h3>最近活动</h3></div>
      <div class="log-list">
        ${recentLogs.map(l => `
          <div class="log-item">
            <span class="log-time">${fmtTime(l.time)}</span>
            <span class="log-text">${esc(l.text)}</span>
          </div>
        `).join('')}
      </div>
    </section>` : ''}

    ${!animals.length ? `
      <section class="empty-hero">
        <div class="empty-icon">🐭</div>
        <h3>开始您的第一个实验</h3>
        <p>MAPLE_CVD 帮您管理 tMCAO 等脑血管病动物实验的全流程</p>
        <button class="btn-primary" data-action="new-animal">＋ 新建动物档案</button>
        <button class="btn-text" data-action="demo-data">加载示例数据体验</button>
      </section>
    ` : ''}
  `;
}

/* ===================== 动物档案 ===================== */
function renderAnimals() {
  const animals = Store.animals();
  const groups = [...new Set(animals.map(a => a.group))].filter(Boolean);
  const statuses = ['pending','active','completed','dead','excluded'];

  return `
    <div class="page-toolbar">
      <div class="search-box">
        <span class="sb-ico">⌕</span>
        <input type="search" id="animalSearch" placeholder="搜索编号 / 品系 / 组别" value="${esc(state.animalSearch||'')}">
      </div>
      <button class="icon-btn" data-action="new-animal">＋</button>
    </div>

    <div class="filter-row">
      <div class="chip-row">
        <button class="chip ${!state.animalStatusFilter?'active':''}" data-action="filter-status" data-val="">全部 ${animals.length}</button>
        ${statuses.map(s => {
          const c = animals.filter(a => a.status === s).length;
          return c ? `<button class="chip ${state.animalStatusFilter===s?'active':''}" data-action="filter-status" data-val="${s}">${STATUS_LABEL[s]} ${c}</button>` : '';
        }).join('')}
      </div>
    </div>

    ${groups.length ? `
    <div class="filter-row">
      <div class="chip-row">
        <button class="chip sm ${!state.animalGroupFilter?'active':''}" data-action="filter-group" data-val="">全部组别</button>
        ${groups.map(g => `<button class="chip sm ${state.animalGroupFilter===g?'active':''}" data-action="filter-group" data-val="${esc(g)}">${esc(g)}</button>`).join('')}
      </div>
    </div>` : ''}

    <div class="list-toolbar" id="listToolbar" hidden>
      <label class="select-all"><input type="checkbox" data-action="select-all"> 全选</label>
      <span class="sel-count">已选 <b id="selCount">0</b></span>
      <div class="sel-actions">
        <button data-action="batch-group">分组</button>
        <button data-action="batch-delete">删除</button>
        <button data-action="batch-cancel">取消</button>
      </div>
    </div>

    <div class="animal-list" id="animalList">
      ${renderAnimalItems(animals)}
    </div>

    ${!animals.length ? `
      <div class="empty-block">
        <div class="empty-icon">🐭</div>
        <h3>暂无动物档案</h3>
        <p>点击右上角"＋"新建第一只动物</p>
      </div>
    ` : ''}
  `;
}

function renderAnimalItems(animals) {
  let list = animals;
  if (state.animalSearch) {
    const q = state.animalSearch.toLowerCase();
    list = list.filter(a => [a.code,a.species,a.strain,a.group,a.notes].some(v => String(v||'').toLowerCase().includes(q)));
  }
  if (state.animalStatusFilter) list = list.filter(a => a.status === state.animalStatusFilter);
  if (state.animalGroupFilter) list = list.filter(a => a.group === state.animalGroupFilter);
  list = [...list].sort((a,b) => (b.createdAt||0) - (a.createdAt||0));

  if (!list.length) return `<div class="empty-mini">无匹配结果</div>`;

  return list.map(a => {
    const step = nextStep(a);
    const due = step ? (a.modelTime ? a.modelTime + step.offsetH*36e5 : null) : null;
    const overdue = due && due < Date.now() && a.status === 'active';
    return `
      <div class="animal-card ${state.selected.has(a.id)?'selected':''}" data-action="open-animal" data-id="${a.id}">
        <label class="ac-check" data-stop="1">
          <input type="checkbox" data-action="select-animal" data-id="${a.id}" ${state.selected.has(a.id)?'checked':''}>
        </label>
        <div class="ac-status" style="background:${STATUS_COLOR[a.status]||'#9AA1AC'}"></div>
        <div class="ac-main">
          <div class="ac-row1">
            <span class="ac-code">${esc(a.code)}</span>
            <span class="ac-tag" style="background:${groupColor(a.group)};color:#fff">${esc(a.group||'未分组')}</span>
          </div>
          <div class="ac-row2">
            ${esc(a.species)} · ${esc(a.strain)} · ${esc(a.sex)} · ${a.weight?esc(a.weight)+'g':'—'}
          </div>
          <div class="ac-row3">
            ${step ? `
              <span class="ac-step ${overdue?'overdue':''}">
                <span class="ac-step-ico">${step.icon}</span>
                <span>${step.name}</span>
                <span class="ac-step-time">${due?relTimeShort(due):'待造模'}</span>
              </span>
            ` : `<span class="ac-step done">✓ ${STATUS_LABEL[a.status]||a.status}</span>`}
          </div>
        </div>
        <div class="ac-arrow">›</div>
      </div>
    `;
  }).join('');
}

function groupColor(g) {
  const map = { '假手术组':'#9AA1AC', '模型组':'#E03131', '低剂量组':'#2D6CDF', '中剂量组':'#7C5CFC', '高剂量组':'#E8590C', '阳性对照组':'#2F9E44' };
  return map[g] || '#6B7280';
}

/* ===================== 动物详情 ===================== */
function renderAnimalDetail(params) {
  const id = params[0];
  const a = Store.animal(id);
  if (!a) return `<div class="empty-block"><div class="empty-icon">？</div><h3>动物不存在</h3><button class="btn-primary" data-nav="#/animals">返回列表</button></div>`;

  const step = nextStep(a);
  const due = step && a.modelTime ? a.modelTime + step.offsetH*36e5 : null;
  const records = a.records || {};
  const customTasks = Store.customTasksByAnimal(a.id);
  const timeline = buildAnimalTimeline(a);

  return `
    <div class="detail-hero" style="background:linear-gradient(135deg, ${groupColor(a.group)}, ${shadeColor(groupColor(a.group), -20)})">
      <div class="dh-row">
        <div class="dh-code">${esc(a.code)}</div>
        <span class="dh-status" style="background:rgba(255,255,255,.2);color:#fff">${STATUS_LABEL[a.status]||a.status}</span>
      </div>
      <div class="dh-info">${esc(a.species)} · ${esc(a.strain)} · ${esc(a.sex)} · ${a.weight?esc(a.weight)+'g':'—'}</div>
      <div class="dh-group">${esc(a.group||'未分组')}</div>
    </div>

    ${step && a.status === 'active' ? `
      <section class="section">
        <div class="next-step-card">
          <div class="ns-label">下一步</div>
          <div class="ns-row">
            <div class="ns-ico" style="background:${step.color}">${step.icon}</div>
            <div class="ns-main">
              <div class="ns-name">${step.name}</div>
              <div class="ns-time ${due && due < Date.now() ? 'overdue' : ''}">${due ? (due < Date.now() ? '已逾期 · ' : '计划于 ') + fmtDateTime(due) : '待造模后计算'}</div>
            </div>
            <button class="btn-primary sm" data-action="do-step" data-id="${a.id}" data-step="${step.key}">执行</button>
          </div>
        </div>
      </section>
    ` : ''}

    <section class="section">
      <div class="section-head"><h3>实验流程</h3></div>
      <div class="flow-track">
        ${timeline.map((t, i) => `
          <div class="ft-item ${t.done?'done':t.current?'current':''}">
            <div class="ft-dot" style="${t.done?`background:${t.color}`:t.current?`background:${t.color};box-shadow:0 0 0 4px ${t.color}33`:''}">${t.done?'✓':t.icon}</div>
            ${i < timeline.length - 1 ? `<div class="ft-line ${t.done?'done':''}"></div>` : ''}
            <div class="ft-content">
              <div class="ft-name">${t.name}</div>
              <div class="ft-time">${t.time || (t.current ? '进行中' : '未开始')}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    ${customTasks.length ? `
      <section class="section">
        <div class="section-head"><h3>自定义任务 <span class="count">${customTasks.length}</span></h3></div>
        <div class="task-list">
          ${customTasks.map(t => `
            <div class="task-item ${t.done?'done':''}" data-action="open-task" data-id="${t.id}">
              <div class="t-dot" style="background:${t.color}"></div>
              <div class="t-main">
                <div class="t-name">${esc(t.name)}</div>
                <div class="t-sub">${t.done?'已完成':relTime(t.due)}</div>
              </div>
              ${!t.done ? `<button class="t-check" data-action="quick-done" data-id="${t.id}" data-stop="1">✓</button>` : ''}
            </div>
          `).join('')}
        </div>
      </section>
    ` : ''}

    <section class="section">
      <div class="section-head"><h3>档案信息</h3></div>
      <div class="info-list">
        <div class="info-row"><span>出生日期</span><b>${a.birthDate?fmtDate(a.birthDate):'—'}</b></div>
        <div class="info-row"><span>来源</span><b>${esc(a.source||'—')}</b></div>
        <div class="info-row"><span>体重</span><b>${a.weight?esc(a.weight)+' g':'—'}</b></div>
        <div class="info-row"><span>造模时间</span><b>${a.modelTime?fmtDateTime(a.modelTime):'—'}</b></div>
        ${records.surgery ? `
          <div class="info-row"><span>麻醉方式</span><b>${esc(records.surgery.anesthesia||'—')}</b></div>
          <div class="info-row"><span>栓线型号</span><b>${esc(records.surgery.suture||'—')}</b></div>
          <div class="info-row"><span>栓线插入深度</span><b>${records.surgery.depth?esc(records.surgery.depth)+' mm':'—'}</b></div>
        ` : ''}
        ${a.deathReason ? `<div class="info-row"><span>死亡原因</span><b>${esc(a.deathReason)}</b></div>` : ''}
        ${a.excludeReason ? `<div class="info-row"><span>排除原因</span><b>${esc(a.excludeReason)}</b></div>` : ''}
      </div>
    </section>

    ${a.notes ? `
      <section class="section">
        <div class="section-head"><h3>备注</h3></div>
        <div class="notes-box">${esc(a.notes)}</div>
      </section>
    ` : ''}

    <section class="section">
      <div class="action-grid">
        ${a.status === 'pending' ? `<button class="action-btn primary" data-action="do-step" data-id="${a.id}" data-step="surgery">🔬 开始造模</button>` : ''}
        <button class="action-btn" data-action="add-task" data-id="${a.id}">＋ 自定义任务</button>
        <button class="action-btn" data-action="edit-animal" data-id="${a.id}">✎ 编辑档案</button>
        ${a.status === 'active' ? `<button class="action-btn warn" data-action="mark-dead" data-id="${a.id}">标记死亡</button>` : ''}
        ${a.status !== 'excluded' && a.status !== 'completed' ? `<button class="action-btn" data-action="mark-exclude" data-id="${a.id}">排除动物</button>` : ''}
        <button class="action-btn danger" data-action="delete-animal" data-id="${a.id}">删除档案</button>
      </div>
    </section>
  `;
}

function buildAnimalTimeline(a) {
  const records = a.records || {};
  return CFG.steps.map(s => {
    const r = records[s.key];
    const done = !!r || (s.key === 'surgery' && a.modelTime);
    const current = !done && nextStep(a) && nextStep(a).key === s.key;
    let time = '';
    if (s.key === 'surgery' && a.modelTime) time = fmtDateTime(a.modelTime);
    else if (r && r.time) time = fmtDateTime(r.time);
    return { ...s, done, current, time };
  });
}

function shadeColor(hex, percent) {
  const num = parseInt(hex.replace('#',''), 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + percent));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + percent));
  const b = Math.max(0, Math.min(255, (num & 0xff) + percent));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

/* ===================== 任务面板 ===================== */
function renderTasks() {
  const allTasks = Store.allTasks();
  const overdue = allTasks.filter(t => !t.done && t.due && t.due < startOfDay(Date.now()));
  const today = allTasks.filter(t => !t.done && isToday(t.due));
  const upcoming = allTasks.filter(t => !t.done && t.due && t.due > endOfDay(Date.now())).sort((a,b)=>a.due-b.due);
  const done = allTasks.filter(t => t.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).slice(0,10);

  return `
    <div class="page-toolbar">
      <div class="task-tabs">
        ${segmented('taskTab', [
          { value: 'all', label: `全部 ${allTasks.length}` },
          { value: 'today', label: `今日 ${today.length}` },
          { value: 'overdue', label: `逾期 ${overdue.length}` },
          { value: 'done', label: `已完成 ${allTasks.filter(t=>t.done).length}` }
        ], state.taskTab || 'all')}
      </div>
    </div>

    <div class="filter-row">
      <div class="chip-row">
        <button class="chip sm ${!state.taskTypeFilter?'active':''}" data-action="filter-task-type" data-val="">全部类型</button>
        ${CFG.taskType.map(t => {
          const c = allTasks.filter(x => x.type === t).length;
          return c ? `<button class="chip sm ${state.taskTypeFilter===t?'active':''}" data-action="filter-task-type" data-val="${t}">${t} ${c}</button>` : '';
        }).join('')}
      </div>
    </div>

    <div id="taskList">
      ${renderTaskList({ overdue, today, upcoming, done })}
    </div>

    <button class="fab" data-action="add-task-global">＋</button>
  `;
}

function renderTaskList({ overdue, today, upcoming, done }) {
  const tab = state.taskTab || 'all';
  let html = '';

  const filterFn = t => !state.taskTypeFilter || t.type === state.taskTypeFilter;

  if (tab === 'all' || tab === 'overdue') {
    const items = overdue.filter(filterFn);
    if (items.length) {
      html += `<section class="section">
        <div class="section-head"><h3 style="color:var(--danger)">⚠️ 逾期 <span class="count">${items.length}</span></h3></div>
        ${items.map(t => taskCard(t)).join('')}
      </section>`;
    }
  }
  if (tab === 'all' || tab === 'today') {
    const items = today.filter(filterFn);
    if (items.length) {
      html += `<section class="section">
        <div class="section-head"><h3>今日 <span class="count">${items.length}</span></h3></div>
        ${items.map(t => taskCard(t)).join('')}
      </section>`;
    } else if (tab === 'today') {
      html += `<div class="empty-block"><div class="empty-icon">☀️</div><h3>今日无任务</h3></div>`;
    }
  }
  if (tab === 'all' || tab === 'today' || tab === 'overdue') {
    const items = upcoming.filter(filterFn).slice(0, tab === 'all' ? 8 : 20);
    if (items.length) {
      html += `<section class="section">
        <div class="section-head"><h3>即将到来 <span class="count">${upcoming.filter(filterFn).length}</span></h3></div>
        ${items.map(t => taskCard(t)).join('')}
      </section>`;
    }
  }
  if (tab === 'all' || tab === 'done') {
    const items = done.filter(filterFn);
    if (items.length) {
      html += `<section class="section">
        <div class="section-head"><h3>已完成 <span class="count">${allTasks.filter(t=>t.done).length}</span></h3></div>
        ${items.map(t => taskCard(t)).join('')}
      </section>`;
    }
  }
  if (!html) html = `<div class="empty-block"><div class="empty-icon">📋</div><h3>暂无任务</h3><p>点击右下角"+"添加自定义任务</p></div>`;
  return html;
}

/* 任务卡：精简动物信息，聚焦任务本身 */
function taskCard(t) {
  const a = Store.animal(t.animalId);
  const isOverdue = !t.done && t.due && t.due < startOfDay(Date.now());
  const isToday = !t.done && isToday(t.due);
  return `
    <div class="task-card ${t.done?'done':''} ${isOverdue?'overdue':''}" data-action="open-task" data-id="${t.id}">
      <div class="tc-bar" style="background:${t.color}"></div>
      <div class="tc-body">
        <div class="tc-row1">
          <span class="tc-ico">${t.icon||'📋'}</span>
          <span class="tc-name">${esc(t.name)}</span>
          ${t.custom ? `<span class="tc-badge">自定义</span>` : ''}
        </div>
        <div class="tc-row2">
          <span class="tc-code">${esc(a?.code||'已删除')}</span>
          <span class="tc-sep">·</span>
          <span class="tc-time ${isOverdue?'overdue':isToday?'today':''}">${t.done ? '已完成 · ' + fmtTime(t.doneAt) : relTime(t.due)}</span>
        </div>
      </div>
      ${!t.done ? `<button class="tc-check" data-action="quick-done" data-id="${t.id}" data-stop="1">✓</button>` : ''}
    </div>
  `;
}

/* ===================== 数据分析 ===================== */
function renderData() {
  const animals = Store.animals();
  const stats = Store.stats();

  const groupData = CFG.group.map(g => ({
    name: g, value: animals.filter(a => a.group === g).length, color: groupColor(g)
  })).filter(d => d.value > 0);

  const statusData = [
    { name: '实验中', value: stats.active, color: '#2D6CDF' },
    { name: '已完成', value: stats.completed, color: '#2F9E44' },
    { name: '待造模', value: stats.pending, color: '#9AA1AC' },
    { name: '死亡', value: stats.dead, color: '#E03131' },
    { name: '已排除', value: stats.excluded, color: '#6B7280' }
  ].filter(d => d.value > 0);

  // 评分趋势：按组别聚合 24/48/72h 平均分
  const scoreData = CFG.group.filter(g => animals.some(a => a.group === g)).map(g => {
    const groupAnimals = animals.filter(a => a.group === g);
    const avg = key => {
      const vals = groupAnimals.map(a => a.records?.[key]?.score).filter(v => v != null && v !== '');
      return vals.length ? vals.reduce((s,v)=>s+Number(v),0)/vals.length : 0;
    };
    return {
      label: g, color: groupColor(g),
      points: [
        { x: 24, y: avg('score24') },
        { x: 48, y: avg('score48') },
        { x: 72, y: avg('score72') }
      ]
    };
  }).filter(d => d.points.some(p => p.y > 0));

  // 体重趋势
  const weightData = CFG.group.filter(g => animals.some(a => a.group === g)).map(g => {
    const groupAnimals = animals.filter(a => a.group === g);
    const avg = key => {
      const vals = groupAnimals.map(a => a.records?.[key]?.weight).filter(v => v != null && v !== '');
      return vals.length ? vals.reduce((s,v)=>s+Number(v),0)/vals.length : 0;
    };
    return {
      label: g, color: groupColor(g),
      points: [
        { x: 0, y: avg('surgery') || groupAnimals.reduce((s,a)=>s+(Number(a.weight)||0),0)/(groupAnimals.length||1) },
        { x: 24, y: avg('score24') },
        { x: 48, y: avg('score48') },
        { x: 72, y: avg('score72') }
      ].filter(p => p.y > 0)
    };
  }).filter(d => d.points.length >= 2);

  // 生存曲线
  const survivalData = CFG.group.filter(g => animals.some(a => a.group === g)).map(g => {
    const groupAnimals = animals.filter(a => a.group === g);
    const total = groupAnimals.length;
    const dead = groupAnimals.filter(a => a.status === 'dead');
    const timepoints = [0, 24, 48, 72, 96];
    const points = timepoints.map(t => {
      const died = dead.filter(a => {
        const dt = (a.deathTime || a.updatedAt || 0) - (a.modelTime || 0);
        return dt > 0 && dt <= t * 36e5;
      }).length;
      return { t, survival: (total - died) / total };
    });
    return { label: g, color: groupColor(g), points };
  });

  return `
    <section class="section">
      <div class="stats-grid">
        <div class="stat-card"><b>${stats.total}</b><span>总数</span></div>
        <div class="stat-card"><b style="color:var(--primary)">${stats.active}</b><span>实验中</span></div>
        <div class="stat-card"><b style="color:var(--success)">${stats.completed}</b><span>已完成</span></div>
        <div class="stat-card"><b style="color:var(--danger)">${stats.dead}</b><span>死亡</span></div>
      </div>
    </section>

    ${groupData.length ? `
    <section class="section">
      <div class="section-head"><h3>组别分布</h3></div>
      <div class="chart-card">
        <div class="chart-flex">
          ${Charts.donut(groupData)}
          <div class="legend">
            ${groupData.map(d => `
              <div class="legend-item">
                <span class="legend-dot" style="background:${d.color}"></span>
                <span class="legend-label">${esc(d.name)}</span>
                <span class="legend-val">${d.value}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </section>` : ''}

    ${statusData.length ? `
    <section class="section">
      <div class="section-head"><h3>状态分布</h3></div>
      <div class="chart-card">
        <div class="chart-flex">
          ${Charts.donut(statusData)}
          <div class="legend">
            ${statusData.map(d => `
              <div class="legend-item">
                <span class="legend-dot" style="background:${d.color}"></span>
                <span class="legend-label">${esc(d.name)}</span>
                <span class="legend-val">${d.value}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </section>` : ''}

    ${scoreData.length ? `
    <section class="section">
      <div class="section-head"><h3>神经评分趋势</h3><span class="chart-sub">各组 24/48/72h 平均分</span></div>
      <div class="chart-card">
        ${Charts.line(scoreData, { xLabel:'时间 (h)', yLabel:'评分', yMax:4 })}
        <div class="legend legend-inline">
          ${scoreData.map(d => `<div class="legend-item"><span class="legend-dot" style="background:${d.color}"></span><span class="legend-label">${esc(d.label)}</span></div>`).join('')}
        </div>
      </div>
    </section>` : ''}

    ${weightData.length ? `
    <section class="section">
      <div class="section-head"><h3>体重变化趋势</h3><span class="chart-sub">各组平均体重 (g)</span></div>
      <div class="chart-card">
        ${Charts.line(weightData, { xLabel:'时间 (h)', yLabel:'体重 (g)' })}
        <div class="legend legend-inline">
          ${weightData.map(d => `<div class="legend-item"><span class="legend-dot" style="background:${d.color}"></span><span class="legend-label">${esc(d.label)}</span></div>`).join('')}
        </div>
      </div>
    </section>` : ''}

    ${survivalData.length ? `
    <section class="section">
      <div class="section-head"><h3>生存曲线</h3><span class="chart-sub">各组 96h 生存率</span></div>
      <div class="chart-card">
        ${Charts.survivalCurve(survivalData)}
        <div class="legend legend-inline">
          ${survivalData.map(d => `<div class="legend-item"><span class="legend-dot" style="background:${d.color}"></span><span class="legend-label">${esc(d.label)}</span></div>`).join('')}
        </div>
      </div>
    </section>` : ''}

    <section class="section">
      <div class="section-head"><h3>数据管理</h3></div>
      <div class="action-list">
        <button class="action-row" data-action="export-data"><span>⇩ 导出 CSV</span><span class="ar-arrow">›</span></button>
        <button class="action-row" data-action="export-json"><span>⇩ 导出 JSON 备份</span><span class="ar-arrow">›</span></button>
        <button class="action-row" data-action="import-data"><span>⇧ 导入备份</span><span class="ar-arrow">›</span></button>
        <button class="action-row" data-action="demo-data"><span>★ 加载示例数据</span><span class="ar-arrow">›</span></button>
        <button class="action-row danger" data-action="clear-data"><span>🗑 清空所有数据</span><span class="ar-arrow">›</span></button>
      </div>
    </section>

    ${!animals.length ? `<div class="empty-block"><div class="empty-icon">📊</div><h3>暂无数据</h3><p>添加动物档案后即可查看分析</p></div>` : ''}
  `;
}

/* ===================== 设置 ===================== */
function renderSettings() {
  const s = Store.settings();
  const templates = Store.templates();

  return `
    <section class="section">
      <div class="section-head"><h3>外观</h3></div>
      <div class="setting-block">
        <div class="setting-label">主题模式</div>
        ${segmented('theme', [
          { value: 'auto', label: '跟随系统' },
          { value: 'light', label: '浅色' },
          { value: 'dark', label: '深色' }
        ], s.theme)}
      </div>
      <div class="setting-block">
        <div class="setting-label">APP 图标</div>
        <div class="icon-grid">
          ${['a','b','c','d','e'].map(i => `
            <button class="icon-opt ${s.iconSet===i?'active':''}" data-action="set-icon" data-icon="${i}">
              <img src="./assets/icons/icon-design-${i}.svg" alt="${i}">
            </button>
          `).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h3>实验信息</h3></div>
      <div class="setting-block">
        <div class="setting-label">操作员</div>
        <input type="text" class="text-input" id="setOperator" value="${esc(s.operator||'')}" placeholder="输入操作员姓名">
      </div>
      <div class="setting-block">
        <label class="switch-row">
          <div>
            <div class="setting-label">启用默认协议</div>
            <div class="setting-desc">自动生成 24/48/72h 评分与 96h 取材任务</div>
          </div>
          <div class="switch ${s.defaultProtocol?'on':''}" data-action="toggle-protocol"></div>
        </label>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h3>任务模板</h3>
        <button class="btn-text sm" data-action="add-template">＋ 新建</button>
      </div>
      <div class="setting-desc" style="padding:0 14px 8px">启用后，新建动物时自动生成对应任务</div>
      <div class="tpl-list">
        ${templates.map(t => `
          <div class="tpl-item">
            <div class="tpl-item-main">
              <span class="tpl-ico" style="background:${t.color}22;color:${t.color}">${t.icon||'📋'}</span>
              <div>
                <b>${esc(t.name)}</b>
                <span>造模后 ${t.offsetH}h</span>
              </div>
            </div>
            <div class="tpl-item-actions">
              <div class="switch ${t.enabled?'on':''}" data-action="toggle-template" data-id="${t.id}"></div>
              <button class="icon-btn sm" data-action="edit-template" data-id="${t.id}">✎</button>
              <button class="icon-btn sm" data-action="del-template" data-id="${t.id}">🗑</button>
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h3>数据管理</h3></div>
      <div class="action-list">
        <button class="action-row" data-action="export-json"><span>⇩ 导出备份</span><span class="ar-arrow">›</span></button>
        <button class="action-row" data-action="import-data"><span>⇧ 导入备份</span><span class="ar-arrow">›</span></button>
        <button class="action-row danger" data-action="clear-data"><span>🗑 清空所有数据</span><span class="ar-arrow">›</span></button>
      </div>
    </section>

    <section class="section">
      <div class="about">
        <div class="about-logo"><img src="./assets/icons/icon-design-${s.iconSet}.svg" alt="logo"></div>
        <div class="about-info">
          <b>MAPLE_CVD</b>
          <span>脑血管病动物实验管理平台</span>
          <span class="ver">版本 ${Store.version()}</span>
        </div>
      </div>
      <div class="about-desc">
        MAnagement PLatform for animal Experiments on CerebroVascular Diseases.
        面向 tMCAO 等脑血管病动物实验的全流程管理工具，支持动物档案管理、实验流程追踪、任务调度提醒与数据可视化分析。
      </div>
    </section>
  `;
}

/* ===================== 状态 ===================== */
const state = {
  animalSearch: '',
  animalStatusFilter: '',
  animalGroupFilter: '',
  taskTab: 'all',
  taskTypeFilter: '',
  selected: new Set(),
  selectMode: false
};

/* ===================== 工具函数 ===================== */
function nextStep(a) {
  if (a.status !== 'active') return null;
  const records = a.records || {};
  for (const s of CFG.steps) {
    if (s.key === 'surgery') continue;
    if (!records[s.key]) return s;
  }
  return null;
}

function startOfDay(ts) { const d = new Date(ts); d.setHours(0,0,0,0); return d.getTime(); }
function endOfDay(ts) { const d = new Date(ts); d.setHours(23,59,59,999); return d.getTime(); }
function isToday(ts) { return ts && ts >= startOfDay(Date.now()) && ts <= endOfDay(Date.now()); }

/* ===================== 动作分发 ===================== */
function handleAction(action, data) {
  const actions = {
    'new-animal': () => modalNewAnimal(),
    'batch-create': () => modalBatchCreate(),
    'scan-code': () => { go('#/animals'); setTimeout(()=>document.getElementById('animalSearch')?.focus(), 100); },
    'export-data': () => exportCSV(),
    'export-json': () => exportJSON(),
    'import-data': () => importJSON(),
    'demo-data': () => loadDemo(),
    'clear-data': () => confirmClear(),
    'open-animal': () => go('#/animal/' + data.id),
    'open-task': () => modalTaskDetail(data.id),
    'quick-done': () => quickDone(data.id),
    'do-step': () => modalDoStep(data.id, data.step),
    'edit-animal': () => modalNewAnimal(data.id),
    'add-task': () => modalAddTask(data.id),
    'add-task-global': () => modalAddTask(),
    'mark-dead': () => modalMarkDead(data.id),
    'mark-exclude': () => modalMarkExclude(data.id),
    'delete-animal': () => confirmDeleteAnimal(data.id),
    'filter-status': () => { state.animalStatusFilter = data.val; render(); },
    'filter-group': () => { state.animalGroupFilter = data.val; render(); },
    'filter-task-type': () => { state.taskTypeFilter = data.val; render(); },
    'select-animal': () => toggleSelect(data.id),
    'select-all': () => selectAll(),
    'batch-group': () => modalBatchGroup(),
    'batch-delete': () => confirmBatchDelete(),
    'batch-cancel': () => cancelSelect(),
    'add-template': () => modalTemplate(),
    'edit-template': () => modalTemplate(data.id),
    'del-template': () => confirmDelTemplate(data.id),
    'toggle-template': () => Store.toggleTemplate(data.id),
    'toggle-protocol': () => { Store.updateSettings({ defaultProtocol: !Store.settings().defaultProtocol }); render(); },
    'set-icon': () => { Store.updateSettings({ iconSet: data.icon }); applyIcon(); render(); Toast('图标已切换'); },
    'set-theme': () => { Store.updateSettings({ theme: data.val }); applyTheme(); }
  };
  if (actions[action]) actions[action]();
}

/* ===================== 模态框：新建/编辑动物 ===================== */
function modalNewAnimal(editId) {
  const a = editId ? Store.animal(editId) : null;
  const s = a || {};
  Modal.open({
    title: editId ? '编辑动物档案' : '新建动物档案',
    body: `
      <div class="form">
        <div class="form-row">
          <label>编号 *</label>
          <input type="text" id="f_code" value="${esc(s.code||'')}" placeholder="如 R001" class="text-input">
        </div>
        <div class="form-row">
          <label>物种 *</label>
          ${combo('f_species', CFG.species, s.species||'大鼠')}
        </div>
        <div class="form-row">
          <label>品系 *</label>
          <select id="f_strain" class="text-input">
            ${(CFG.strain[s.species||'大鼠']||[]).map(r => `<option ${r===s.strain?'selected':''}>${r}</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <label>性别</label>
          ${segmented('f_sex', CFG.sex.map(x=>({value:x,label:x})), s.sex||'雄')}
        </div>
        <div class="form-row">
          <label>组别</label>
          ${combo('f_group', CFG.group, s.group||'')}
        </div>
        <div class="form-row">
          <label>体重 (g)</label>
          <input type="number" id="f_weight" value="${s.weight||''}" placeholder="如 280" class="text-input">
        </div>
        <div class="form-row">
          <label>出生日期</label>
          <input type="date" id="f_birth" value="${s.birthDate?new Date(s.birthDate).toISOString().slice(0,10):''}" class="text-input">
        </div>
        <div class="form-row">
          <label>来源</label>
          ${combo('f_source', CFG.source, s.source||'')}
        </div>
        <div class="form-row">
          <label>备注</label>
          <textarea id="f_notes" class="text-input" rows="2">${esc(s.notes||'')}</textarea>
        </div>
      </div>
    `,
    actions: [
      { text: '取消', plain: true },
      { text: editId ? '保存' : '创建', primary: true, onClick: () => {
        const code = val('f_code');
        if (!code) { Toast('请输入编号'); return false; }
        const data = {
          code,
          species: val('f_species'),
          strain: val('f_strain'),
          sex: state._sex || s.sex || '雄',
          group: val('f_group'),
          weight: val('f_weight'),
          birthDate: val('f_birth') ? new Date(val('f_birth')).getTime() : null,
          source: val('f_source'),
          notes: val('f_notes')
        };
        if (editId) { Store.updateAnimal(editId, data); Toast('已保存'); }
        else { Store.addAnimal(data); Toast('已创建'); }
        return true;
      }}
    ]
  });
  // 物种切换更新品系
  setTimeout(() => {
    bindSegmented('f_sex', v => state._sex = v);
    document.getElementById('f_species').addEventListener('change', e => {
      const strains = CFG.strain[e.target.value] || [];
      document.getElementById('f_strain').innerHTML = strains.map(r => `<option>${r}</option>`).join('');
    });
  }, 0);
}

function val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }

/* ===================== 模态框：批量建档 ===================== */
function modalBatchCreate() {
  Modal.open({
    title: '批量建档',
    body: `
      <div class="form">
        <div class="form-row">
          <label>编号前缀</label>
          <input type="text" id="b_prefix" value="R" class="text-input">
        </div>
        <div class="form-row">
          <label>起始编号</label>
          <input type="number" id="b_start" value="1" class="text-input">
        </div>
        <div class="form-row">
          <label>数量</label>
          <input type="number" id="b_count" value="10" class="text-input">
        </div>
        <div class="form-row">
          <label>物种</label>
          ${combo('b_species', CFG.species, '大鼠')}
        </div>
        <div class="form-row">
          <label>品系</label>
          <select id="b_strain" class="text-input">${CFG.strain['大鼠'].map(r=>`<option>${r}</option>`).join('')}</select>
        </div>
        <div class="form-row">
          <label>性别</label>
          ${segmented('b_sex', CFG.sex.map(x=>({value:x,label:x})), '雄')}
        </div>
        <div class="form-row">
          <label>组别</label>
          ${combo('b_group', CFG.group, '模型组')}
        </div>
        <div class="form-row">
          <label>体重范围 (g)</label>
          <div style="display:flex;gap:8px;align-items:center">
            <input type="number" id="b_wmin" value="260" class="text-input" placeholder="最小">
            <span>~</span>
            <input type="number" id="b_wmax" value="300" class="text-input" placeholder="最大">
          </div>
        </div>
      </div>
    `,
    actions: [
      { text: '取消', plain: true },
      { text: '批量创建', primary: true, onClick: () => {
        const prefix = val('b_prefix') || 'R';
        const start = parseInt(val('b_start')) || 1;
        const count = parseInt(val('b_count')) || 1;
        const wmin = parseFloat(val('b_wmin')) || 250;
        const wmax = parseFloat(val('b_wmax')) || 300;
        const data = {
          species: val('b_species'),
          strain: val('b_strain'),
          sex: state._bsex || '雄',
          group: val('b_group')
        };
        for (let i = 0; i < count; i++) {
          Store.addAnimal({
            ...data,
            code: prefix + String(start + i).padStart(3, '0'),
            weight: Math.round(wmin + Math.random() * (wmax - wmin))
          });
        }
        Toast(`已创建 ${count} 只动物`);
        return true;
      }}
    ]
  });
  setTimeout(() => {
    bindSegmented('b_sex', v => state._bsex = v);
    document.getElementById('b_species').addEventListener('change', e => {
      document.getElementById('b_strain').innerHTML = (CFG.strain[e.target.value]||[]).map(r=>`<option>${r}</option>`).join('');
    });
  }, 0);
}

/* ===================== 模态框：执行步骤 ===================== */
function modalDoStep(animalId, stepKey) {
  const a = Store.animal(animalId);
  const step = CFG.steps.find(s => s.key === stepKey);
  if (!a || !step) return;

  let body = '';
  if (step.key === 'surgery') {
    body = `
      <div class="form">
        <div class="form-row">
          <label>造模时间</label>
          <input type="datetime-local" id="s_time" value="${toLocalInput(Date.now())}" class="text-input">
        </div>
        <div class="form-row">
          <label>麻醉方式</label>
          ${combo('s_anes', CFG.anesthesia, '异氟烷')}
        </div>
        <div class="form-row">
          <label>栓线型号</label>
          ${combo('s_suture', CFG.suture, '2632A4')}
        </div>
        <div class="form-row">
          <label>插入深度 (mm)</label>
          <input type="number" id="s_depth" value="18" step="0.5" class="text-input">
        </div>
        <div class="form-row">
          <label>体重 (g)</label>
          <input type="number" id="s_weight" value="${a.weight||''}" class="text-input">
        </div>
      </div>
    `;
  } else if (step.key.startsWith('score')) {
    body = `
      <div class="form">
        <div class="form-row">
          <label>评分时间</label>
          <input type="datetime-local" id="s_time" value="${toLocalInput(Date.now())}" class="text-input">
        </div>
        <div class="form-row">
          <label>神经功能评分</label>
          ${segmented('s_score', NEURO.map(n=>({value:n.v,label:n.short})), 0)}
        </div>
        <div class="form-row">
          <label>体重 (g)</label>
          <input type="number" id="s_weight" value="${a.weight||''}" class="text-input">
        </div>
        <div class="form-row">
          <label>备注</label>
          <textarea id="s_notes" class="text-input" rows="2" placeholder="如：左侧前肢屈曲明显"></textarea>
        </div>
      </div>
    `;
  } else if (step.key === 'endpoint') {
    body = `
      <div class="form">
        <div class="form-row">
          <label>取材时间</label>
          <input type="datetime-local" id="s_time" value="${toLocalInput(Date.now())}" class="text-input">
        </div>
        <div class="form-row">
          <label>取材方式</label>
          ${combo('s_method', CFG.endpointMethod, 'TTC 染色')}
        </div>
        <div class="form-row">
          <label>梗死面积比 (%)</label>
          <input type="number" id="s_infarct" step="0.1" class="text-input" placeholder="如 32.5">
        </div>
        <div class="form-row">
          <label>备注</label>
          <textarea id="s_notes" class="text-input" rows="2"></textarea>
        </div>
      </div>
    `;
  }

  Modal.open({
    title: step.icon + ' ' + step.name,
    body,
    actions: [
      { text: '取消', plain: true },
      { text: '保存记录', primary: true, onClick: () => {
        const time = fromLocalInput(val('s_time'));
        const record = { time };
        if (step.key === 'surgery') {
          record.anesthesia = val('s_anes');
          record.suture = val('s_suture');
          record.depth = val('s_depth');
          record.weight = val('s_weight');
          Store.startModel(animalId, time, record);
        } else if (step.key.startsWith('score')) {
          record.score = state._score != null ? state._score : 0;
          record.weight = val('s_weight');
          record.notes = val('s_notes');
          Store.addRecord(animalId, step.key, record);
        } else if (step.key === 'endpoint') {
          record.method = val('s_method');
          record.infarct = val('s_infarct');
          record.notes = val('s_notes');
          Store.completeAnimal(animalId, record);
        }
        Toast('记录已保存');
        return true;
      }}
    ]
  });
  setTimeout(() => {
    if (step.key.startsWith('score')) bindSegmented('s_score', v => state._score = parseInt(v));
  }, 0);
}

/* ===================== 模态框：添加自定义任务 ===================== */
function modalAddTask(animalId) {
  const animals = Store.animals();
  const templates = Store.templates().filter(t => t.enabled);

  Modal.open({
    title: '添加自定义任务',
    body: `
      <div class="form">
        ${!animalId ? `
        <div class="form-row">
          <label>关联动物 *</label>
          <select id="t_animal" class="text-input">
            ${animals.map(a => `<option value="${a.id}">${esc(a.code)} · ${esc(a.group||'')}</option>`).join('')}
          </select>
        </div>` : ''}
        <div class="form-row">
          <label>任务名称 *</label>
          <input type="text" id="t_name" class="text-input" placeholder="如 给药 / 体重监测">
        </div>
        <div class="form-row">
          <label>任务类型</label>
          ${combo('t_type', CFG.taskType, '观察')}
        </div>
        <div class="form-row">
          <label>计划时间</label>
          <input type="datetime-local" id="t_time" value="${toLocalInput(Date.now() + 24*36e5)}" class="text-input">
        </div>
        <div class="form-row">
          <label>备注</label>
          <textarea id="t_notes" class="text-input" rows="2"></textarea>
        </div>
        ${templates.length ? `
        <div class="form-row">
          <label>从模板快速创建</label>
          <div class="tpl-quick">
            ${templates.map(t => `<button class="tpl-chip" data-action="apply-tpl" data-name="${esc(t.name)}" data-offset="${t.offsetH}">${t.icon||'📋'} ${esc(t.name)}</button>`).join('')}
          </div>
        </div>` : ''}
      </div>
    `,
    actions: [
      { text: '取消', plain: true },
      { text: '添加', primary: true, onClick: () => {
        const name = val('t_name');
        const aid = animalId || val('t_animal');
        if (!name) { Toast('请输入任务名称'); return false; }
        if (!aid) { Toast('请选择动物'); return false; }
        Store.addCustomTask({
          animalId: aid,
          name,
          type: val('t_type'),
          due: fromLocalInput(val('t_time')),
          notes: val('t_notes')
        });
        Toast('任务已添加');
        return true;
      }}
    ]
  });
  setTimeout(() => {
    document.querySelectorAll('[data-action="apply-tpl"]').forEach(b => {
      b.onclick = e => {
        e.stopPropagation();
        document.getElementById('t_name').value = b.dataset.name;
        const due = Date.now() + parseInt(b.dataset.offset) * 36e5;
        document.getElementById('t_time').value = toLocalInput(due);
      };
    });
  }, 0);
}

/* ===================== 模态框：任务详情 ===================== */
function modalTaskDetail(taskId) {
  const t = Store.findTask(taskId);
  if (!t) { Toast('任务不存在'); return; }
  const a = Store.animal(t.animalId);

  Modal.open({
    title: '任务详情',
    body: `
      <div class="task-detail">
        <div class="td-header" style="border-left:4px solid ${t.color}">
          <div class="td-name">${t.icon||'📋'} ${esc(t.name)}</div>
          <div class="td-type">${esc(t.type||'任务')}</div>
        </div>
        <div class="info-list">
          <div class="info-row"><span>关联动物</span><b>${esc(a?.code||'已删除')}</b></div>
          <div class="info-row"><span>组别</span><b>${esc(a?.group||'—')}</b></div>
          <div class="info-row"><span>计划时间</span><b>${fmtDateTime(t.due)}</b></div>
          <div class="info-row"><span>状态</span><b style="color:${t.done?'var(--success)':'var(--warn)'}">${t.done?'已完成':'待完成'}</b></div>
          ${t.doneAt ? `<div class="info-row"><span>完成时间</span><b>${fmtDateTime(t.doneAt)}</b></div>` : ''}
          ${t.notes ? `<div class="info-row"><span>备注</span><b>${esc(t.notes)}</b></div>` : ''}
        </div>
        ${a ? `<button class="btn-text" data-action="open-animal" data-id="${a.id}" data-close="1" style="margin-top:12px">查看动物档案 ›</button>` : ''}
      </div>
    `,
    actions: t.done ? [
      { text: '关闭', plain: true },
      { text: '取消完成', onClick: () => { Store.unfinishTask(taskId); Toast('已取消完成'); return true; } }
    ] : [
      { text: '删除', danger: true, onClick: () => { Store.deleteTask(taskId); Toast('已删除'); return true; } },
      { text: '标记完成', primary: true, onClick: () => { Store.finishTask(taskId); Toast('已完成'); return true; } }
    ]
  });
  setTimeout(() => {
    const close = document.querySelector('[data-close="1"]');
    if (close) close.onclick = () => { Modal.close(); go('#/animal/' + close.dataset.id); };
  }, 0);
}

function quickDone(taskId) {
  Store.finishTask(taskId);
  Toast('✓ 已完成');
  render();
}

/* ===================== 模态框：标记死亡/排除 ===================== */
function modalMarkDead(animalId) {
  Modal.open({
    title: '标记死亡',
    body: `
      <div class="form">
        <div class="form-row">
          <label>死亡时间</label>
          <input type="datetime-local" id="d_time" value="${toLocalInput(Date.now())}" class="text-input">
        </div>
        <div class="form-row">
          <label>死亡原因</label>
          ${combo('d_reason', CFG.deathReason, '术后衰竭')}
        </div>
        <div class="form-row">
          <label>备注</label>
          <textarea id="d_notes" class="text-input" rows="2"></textarea>
        </div>
      </div>
    `,
    actions: [
      { text: '取消', plain: true },
      { text: '确认', danger: true, onClick: () => {
        Store.markDead(animalId, {
          time: fromLocalInput(val('d_time')),
          reason: val('d_reason'),
          notes: val('d_notes')
        });
        Toast('已标记死亡');
        return true;
      }}
    ]
  });
}

function modalMarkExclude(animalId) {
  Modal.open({
    title: '排除动物',
    body: `
      <div class="form">
        <div class="form-row">
          <label>排除原因</label>
          ${combo('e_reason', CFG.excludeReason, '造模失败')}
        </div>
        <div class="form-row">
          <label>备注</label>
          <textarea id="e_notes" class="text-input" rows="2"></textarea>
        </div>
      </div>
    `,
    actions: [
      { text: '取消', plain: true },
      { text: '确认排除', danger: true, onClick: () => {
        Store.markExcluded(animalId, {
          reason: val('e_reason'),
          notes: val('e_notes')
        });
        Toast('已排除');
        return true;
      }}
    ]
  });
}

/* ===================== 模态框：任务模板 ===================== */
function modalTemplate(editId) {
  const t = editId ? Store.templates().find(x => x.id === editId) : null;
  const colors = ['#2D6CDF','#7C5CFC','#2F9E44','#E8590C','#E03131','#1098AD','#F08C00'];

  Modal.open({
    title: editId ? '编辑模板' : '新建任务模板',
    body: `
      <div class="form">
        <div class="form-row">
          <label>模板名称 *</label>
          <input type="text" id="tp_name" value="${esc(t?.name||'')}" class="text-input" placeholder="如 体重监测">
        </div>
        <div class="form-row">
          <label>任务类型</label>
          ${combo('tp_type', CFG.taskType, t?.type||'观察')}
        </div>
        <div class="form-row">
          <label>触发时间（造模后小时数）*</label>
          <input type="number" id="tp_offset" value="${t?.offsetH||12}" class="text-input">
        </div>
        <div class="form-row">
          <label>图标</label>
          <div class="icon-picker">
            ${['📋','⚖','💊','🎯','🏊','🔬','🧪','💉','📊','👁'].map(i => `<button class="ip-btn ${t?.icon===i?'active':''}" data-icon="${i}">${i}</button>`).join('')}
          </div>
        </div>
        <div class="form-row">
          <label>颜色</label>
          <div class="color-picker">
            ${colors.map(c => `<button class="cp-btn ${t?.color===c?'active':''}" data-color="${c}" style="background:${c}"></button>`).join('')}
          </div>
        </div>
        <div class="form-row">
          <label class="switch-row">
            <div><div class="setting-label">启用</div><div class="setting-desc">启用后新建动物自动生成此任务</div></div>
            <div class="switch ${t?.enabled?'on':''}" id="tp_enabled"></div>
          </label>
        </div>
      </div>
    `,
    actions: [
      { text: '取消', plain: true },
      { text: '保存', primary: true, onClick: () => {
        const name = val('tp_name');
        if (!name) { Toast('请输入名称'); return false; }
        const data = {
          name,
          type: val('tp_type'),
          offsetH: parseInt(val('tp_offset')) || 0,
          icon: state._tp_icon || '📋',
          color: state._tp_color || '#2D6CDF',
          enabled: state._tp_enabled != null ? state._tp_enabled : (t?.enabled || false)
        };
        if (editId) Store.updateTemplate(editId, data);
        else Store.addTemplate(data);
        Toast('已保存');
        return true;
      }}
    ]
  });
  setTimeout(() => {
    state._tp_icon = t?.icon || '📋';
    state._tp_color = t?.color || '#2D6CDF';
    state._tp_enabled = t?.enabled || false;
    document.querySelectorAll('.ip-btn').forEach(b => b.onclick = () => {
      document.querySelectorAll('.ip-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); state._tp_icon = b.dataset.icon;
    });
    document.querySelectorAll('.cp-btn').forEach(b => b.onclick = () => {
      document.querySelectorAll('.cp-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); state._tp_color = b.dataset.color;
    });
    document.getElementById('tp_enabled').onclick = function() {
      state._tp_enabled = !state._tp_enabled;
      this.classList.toggle('on');
    };
  }, 0);
}

/* ===================== 确认对话框 ===================== */
function confirmDeleteAnimal(id) {
  const a = Store.animal(id);
  Modal.open({
    title: '删除动物档案',
    body: `<p style="text-align:center;padding:20px 0;color:var(--muted)">确认删除 <b style="color:var(--fg)">${esc(a?.code||'')}</b> 吗？<br>此操作不可恢复。</p>`,
    actions: [
      { text: '取消', plain: true },
      { text: '删除', danger: true, onClick: () => { Store.deleteAnimal(id); Toast('已删除'); go('#/animals'); return true; } }
    ]
  });
}

function confirmBatchDelete() {
  if (!state.selected.size) { Toast('请先选择'); return; }
  Modal.open({
    title: '批量删除',
    body: `<p style="text-align:center;padding:20px 0;color:var(--muted)">确认删除选中的 <b style="color:var(--fg)">${state.selected.size}</b> 只动物吗？</p>`,
    actions: [
      { text: '取消', plain: true },
      { text: '删除', danger: true, onClick: () => {
        state.selected.forEach(id => Store.deleteAnimal(id));
        state.selected.clear(); state.selectMode = false;
        Toast('已删除'); go('#/animals'); return true;
      }}
    ]
  });
}

function confirmClear() {
  Modal.open({
    title: '清空所有数据',
    body: `<p style="text-align:center;padding:20px 0;color:var(--danger)">⚠️ 此操作将清空所有动物档案、任务记录与日志，且不可恢复。</p>`,
    actions: [
      { text: '取消', plain: true },
      { text: '确认清空', danger: true, onClick: () => { Store.clear(); Toast('已清空'); go('#/home'); return true; } }
    ]
  });
}

function confirmDelTemplate(id) {
  Modal.open({
    title: '删除模板',
    body: `<p style="text-align:center;padding:20px 0;color:var(--muted)">确认删除此任务模板？</p>`,
    actions: [
      { text: '取消', plain: true },
      { text: '删除', danger: true, onClick: () => { Store.deleteTemplate(id); Toast('已删除'); return true; } }
    ]
  });
}

function modalBatchGroup() {
  if (!state.selected.size) { Toast('请先选择'); return; }
  Modal.open({
    title: '批量分组',
    body: `<div class="form"><div class="form-row"><label>组别</label>${combo('bg_group', CFG.group, '')}</div></div>`,
    actions: [
      { text: '取消', plain: true },
      { text: '应用', primary: true, onClick: () => {
        const g = val('bg_group');
        if (!g) { Toast('请选择组别'); return false; }
        state.selected.forEach(id => Store.updateAnimal(id, { group: g }));
        state.selected.clear(); state.selectMode = false;
        Toast('已分组'); go('#/animals'); return true;
      }}
    ]
  });
}

/* ===================== 选择模式 ===================== */
function toggleSelect(id) {
  if (state.selected.has(id)) state.selected.delete(id);
  else state.selected.add(id);
  state.selectMode = state.selected.size > 0;
  document.getElementById('listToolbar').hidden = !state.selectMode;
  document.getElementById('selCount').textContent = state.selected.size;
  render();
}

function selectAll() {
  const animals = Store.animals();
  if (state.selected.size === animals.length) {
    state.selected.clear();
  } else {
    animals.forEach(a => state.selected.add(a.id));
  }
  state.selectMode = state.selected.size > 0;
  render();
}

function cancelSelect() {
  state.selected.clear();
  state.selectMode = false;
  render();
}

/* ===================== 数据导入导出 ===================== */
function exportCSV() {
  const csv = Store.exportCSV();
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  download(blob, `MAPLE_CVD_${new Date().toISOString().slice(0,10)}.csv`);
  Toast('CSV 已导出');
}

function exportJSON() {
  const data = Store.exportJSON();
  const blob = new Blob([data], { type: 'application/json' });
  download(blob, `MAPLE_CVD_backup_${new Date().toISOString().slice(0,10)}.json`);
  Toast('备份已导出');
}

function importJSON() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json';
  input.onchange = () => {
    const file = input.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        Store.import(reader.result);
        Toast('导入成功'); render();
      } catch (e) { Toast('导入失败：' + e.message); }
    };
    reader.readAsText(file);
  };
  input.click();
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

function loadDemo() {
  const groups = ['假手术组','模型组','低剂量组','中剂量组','高剂量组'];
  const now = Date.now();
  groups.forEach((g, gi) => {
    for (let i = 0; i < 4; i++) {
      const code = `R${String(gi*4+i+1).padStart(3,'0')}`;
      const modelTime = now - (72 - gi*6) * 36e5;
      const a = Store.addAnimal({
        code, species: '大鼠', strain: 'SD', sex: i%2?'雌':'雄', group: g,
        weight: 260 + Math.floor(Math.random()*40), source: '维通利华',
        birthDate: now - 90*864e5, notes: ''
      });
      if (g !== '假手术组') {
        Store.startModel(a.id, modelTime, {
          anesthesia: '异氟烷', suture: '2632A4', depth: '18', weight: a.weight, time: modelTime
        });
        // 添加评分记录
        const baseScore = g === '模型组' ? 3 : (g === '低剂量组' ? 2 : 1);
        if (now - modelTime >= 24*36e5) Store.addRecord(a.id, 'score24', { time: modelTime+24*36e5, score: baseScore, weight: a.weight-10 });
        if (now - modelTime >= 48*36e5) Store.addRecord(a.id, 'score48', { time: modelTime+48*36e5, score: Math.max(0,baseScore-1), weight: a.weight-15 });
        if (now - modelTime >= 72*36e5) Store.addRecord(a.id, 'score72', { time: modelTime+72*36e5, score: Math.max(0,baseScore-1), weight: a.weight-18 });
      } else {
        Store.startModel(a.id, modelTime, { anesthesia:'异氟烷', suture:'2632A4', depth:'18', weight:a.weight, time:modelTime });
        if (now - modelTime >= 24*36e5) Store.addRecord(a.id, 'score24', { time: modelTime+24*36e5, score: 0, weight: a.weight-5 });
        if (now - modelTime >= 48*36e5) Store.addRecord(a.id, 'score48', { time: modelTime+48*36e5, score: 0, weight: a.weight-8 });
        if (now - modelTime >= 72*36e5) Store.addRecord(a.id, 'score72', { time: modelTime+72*36e5, score: 0, weight: a.weight-10 });
      }
    }
  });
  Toast('示例数据已加载');
  go('#/home');
}

/* ===================== 主题与图标 ===================== */
function applyTheme() {
  const s = Store.settings();
  const dark = s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}
function applyIcon() {
  const s = Store.settings();
  const link = document.querySelector('link[rel="icon"]');
  const apple = document.querySelector('link[rel="apple-touch-icon"]');
  const path = `./assets/icons/icon-design-${s.iconSet}.svg`;
  if (link) link.href = path;
  if (apple) apple.href = path;
}

function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

/* ===================== 事件绑定 ===================== */
document.addEventListener('click', e => {
  const nav = e.target.closest('[data-nav]'); if (nav) { go(nav.dataset.nav); return; }
  const act = e.target.closest('[data-action]'); if (act) {
    e.stopPropagation();
    handleAction(act.dataset.action, act.dataset);
    return;
  }
});

// 搜索框输入
document.addEventListener('input', e => {
  if (e.target.id === 'animalSearch') {
    state.animalSearch = e.target.value;
    const list = document.getElementById('animalList');
    if (list) list.innerHTML = renderAnimalItems(Store.animals());
  }
});

// 任务分段切换
document.addEventListener('click', e => {
  const seg = e.target.closest('.seg-control[data-name="taskTab"] .seg-btn');
  if (seg) {
    state.taskTab = seg.dataset.val;
    setTimeout(render, 0);
  }
  const themeSeg = e.target.closest('.seg-control[data-name="theme"] .seg-btn');
  if (themeSeg) {
    Store.updateSettings({ theme: themeSeg.dataset.val });
    applyTheme();
  }
});

window.addEventListener('hashchange', render);
document.getElementById('btnBack').addEventListener('click', () => { history.length > 1 ? history.back() : go('#/animals'); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

// 注册 Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// 启动
applyTheme();
applyIcon();
if (!location.hash) location.hash = '#/home';
render();
