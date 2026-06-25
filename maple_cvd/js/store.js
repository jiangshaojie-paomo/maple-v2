/* ============================================================
 * MAPLE_CVD 数据层 v3.0.0
 * MAnagement PLatform for animal Experiments on CerebroVascular Diseases
 * 基于 localStorage 封装，结构化存储动物档案、任务、模板、日志、设置
 * ============================================================ */
const Store = (function () {
  const KEY = 'MAPLE_CVD_V3';
  let db = load();

  /* 标准 tMCAO 协议步骤 */
  const PROTOCOL = [
    { key: 'surgery',  name: '造模手术',     offsetH: 0,  color: '#7C5CFC', icon: '🔬' },
    { key: 'score24',  name: '24h 神经评分', offsetH: 24, color: '#2D6CDF', icon: '📋' },
    { key: 'score48',  name: '48h 神经评分', offsetH: 48, color: '#2D6CDF', icon: '📋' },
    { key: 'score72',  name: '72h 神经评分', offsetH: 72, color: '#2D6CDF', icon: '📋' },
    { key: 'endpoint', name: '终点取材',     offsetH: 96, color: '#E8590C', icon: '🧪' }
  ];

  function defaults() {
    return {
      version: '3.0.0',
      updatedAt: Date.now(),
      animals: [],
      taskTemplates: [
        { id: 'tpl_weight',  name: '体重监测', offsetH: 12,  color: '#1098AD', icon: '⚖',  fields: ['weight'], enabled: false },
        { id: 'tpl_drug',    name: '给药记录', offsetH: 24,  color: '#F08C00', icon: '💊', fields: ['dose','route'], enabled: false },
        { id: 'tpl_rotarod', name: '转棒实验', offsetH: 168, color: '#7C5CFC', icon: '🎯', fields: ['latency'], enabled: false },
        { id: 'tpl_mwm',     name: '水迷宫',   offsetH: 216, color: '#E8590C', icon: '🏊', fields: ['latency','distance'], enabled: false }
      ],
      customTasks: [],
      logs: [],
      settings: {
        theme: 'auto',
        iconSet: 'a',
        defaultProtocol: true,
        remindOverdue: true,
        operator: ''
      }
    };
  }

  function load() {
    try {
      const r = localStorage.getItem(KEY);
      if (r) {
        const d = JSON.parse(r);
        const base = defaults();
        return Object.assign(base, d, {
          settings: Object.assign(base.settings, d.settings || {}),
          taskTemplates: (d.taskTemplates && d.taskTemplates.length) ? d.taskTemplates : base.taskTemplates,
          customTasks: d.customTasks || [],
          logs: d.logs || []
        });
      }
    } catch (e) { console.warn('load failed', e); }
    return defaults();
  }

  function persist() {
    db.updatedAt = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('persist failed', e); }
  }

  function uid(prefix) { return (prefix || 'A') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  function log(action, target, detail) {
    db.logs.unshift({ id: uid('L'), action, target, detail: detail || '', time: Date.now() });
    if (db.logs.length > 200) db.logs.length = 200;
  }

  /* ===== 任务生成：根据动物状态机 + 自定义任务 ===== */
  function buildTasksForAnimal(a) {
    const tasks = [];
    const s = db.settings;
    // 1. 标准协议任务
    if (s.defaultProtocol && a.modelTime) {
      PROTOCOL.forEach(step => {
        const due = a.modelTime + step.offsetH * 3600e3;
        const rec = (a.records || {})[step.key];
        tasks.push({
          id: `${a.id}_${step.key}`,
          animalId: a.id,
          animalCode: a.code,
          animalGroup: a.group,
          animalStatus: a.status,
          stepKey: step.key,
          name: step.name,
          icon: step.icon,
          color: step.color,
          type: 'protocol',
          due,
          done: !!(rec && rec.done),
          doneTime: rec ? rec.time : null,
          record: rec || null
        });
      });
    }
    // 2. 自定义任务（全局 + 单只动物）
    db.customTasks.filter(t => t.animalId === a.id).forEach(t => {
      const tpl = db.taskTemplates.find(x => x.id === t.tplId);
      tasks.push({
        id: t.id,
        animalId: a.id,
        animalCode: a.code,
        animalGroup: a.group,
        animalStatus: a.status,
        stepKey: 'custom',
        name: t.name,
        icon: (tpl && tpl.icon) || t.icon || '📌',
        color: (tpl && tpl.color) || t.color || '#7C5CFC',
        type: 'custom',
        due: t.due,
        done: !!t.done,
        doneTime: t.doneTime,
        record: t.data || null,
        note: t.note || ''
      });
    });
    return tasks;
  }

  function allTasks() {
    const list = [];
    db.animals.forEach(a => buildTasksForAnimal(a).forEach(t => list.push(t)));
    return list;
  }

  return {
    /* ===== 动物档案 ===== */
    animals() { return db.animals.slice(); },
    animal(id) { return db.animals.find(a => a.id === id) || null; },
    addAnimal(data) {
      const a = Object.assign({
        id: uid('A'),
        createdAt: Date.now(),
        status: 'pending',
        modelTime: null,
        records: {},
        notes: ''
      }, data);
      db.animals.push(a);
      log('add', a.code || a.id, '新建档案');
      persist();
      return a;
    },
    updateAnimal(id, patch) {
      const a = this.animal(id); if (!a) return null;
      Object.assign(a, patch);
      persist();
      return a;
    },
    deleteAnimal(id) {
      const a = this.animal(id);
      db.animals = db.animals.filter(x => x.id !== id);
      db.customTasks = db.customTasks.filter(t => t.animalId !== id);
      if (a) log('delete', a.code || id, '删除档案');
      persist();
    },
    deleteAnimals(ids) {
      const s = new Set(ids);
      db.animals = db.animals.filter(a => !s.has(a.id));
      db.customTasks = db.customTasks.filter(t => !s.has(t.animalId));
      log('batch-delete', ids.length + '项', '批量删除');
      persist();
    },
    startModel(id, time, record) {
      const a = this.animal(id); if (!a) return null;
      a.modelTime = time;
      a.status = 'active';
      a.records = a.records || {};
      a.records.surgery = Object.assign({ done: true, time: Date.now() }, record || {});
      log('surgery', a.code, '开始造模');
      persist();
      return a;
    },
    addRecord(id, key, rec) {
      const a = this.animal(id); if (!a) return null;
      a.records = a.records || {};
      a.records[key] = Object.assign({ done: true, time: Date.now() }, rec);
      // 自动推进状态
      if (key === 'endpoint') a.status = 'completed';
      log('record', a.code, '记录: ' + key);
      persist();
      return a;
    },
    completeAnimal(id, record) {
      const a = this.animal(id); if (!a) return null;
      a.status = 'completed';
      a.records = a.records || {};
      a.records.endpoint = Object.assign({ done: true, time: Date.now() }, record || {});
      log('complete', a.code, '终点取材');
      persist();
      return a;
    },
    markDead(id, data) {
      const a = this.animal(id); if (!a) return null;
      a.status = 'dead';
      if (data) Object.assign(a, data);
      log('dead', a.code, '标记死亡');
      persist();
      return a;
    },
    markExcluded(id, data) {
      const a = this.animal(id); if (!a) return null;
      a.status = 'excluded';
      if (data) Object.assign(a, data);
      log('exclude', a.code, '标记排除');
      persist();
      return a;
    },
    setGroup(id, group) {
      const a = this.animal(id); if (!a) return null;
      a.group = group;
      persist();
      return a;
    },
    setGroups(ids, group) {
      ids.forEach(id => { const a = this.animal(id); if (a) a.group = group; });
      log('batch-group', ids.length + '项', '分组: ' + group);
      persist();
    },

    /* ===== 任务 ===== */
    tasksByDate(ts) {
      const day = new Date(ts); day.setHours(0,0,0,0);
      const next = day.getTime() + 864e5;
      return allTasks().filter(t => t.due >= day.getTime() && t.due < next);
    },
    allTasks() {
      return allTasks();
    },
    overdueTasks() {
      const now = Date.now();
      return allTasks().filter(t => !t.done && t.due < now);
    },
    upcomingTasks(days) {
      const now = Date.now();
      const end = now + (days || 7) * 864e5;
      return allTasks().filter(t => !t.done && t.due >= now && t.due <= end)
        .sort((a, b) => a.due - b.due);
    },
    todayTasks() {
      return this.tasksByDate(Date.now()).sort((a, b) => a.due - b.due);
    },
    findTask(taskId) {
      // 协议任务 id = animalId_stepKey
      if (taskId.indexOf('_') > 0) {
        const [animalId, stepKey] = taskId.split('_');
        const a = this.animal(animalId);
        if (!a) return null;
        const tasks = buildTasksForAnimal(a);
        return tasks.find(t => t.id === taskId) || null;
      }
      // 自定义任务
      const t = db.customTasks.find(x => x.id === taskId);
      if (!t) return null;
      const a = this.animal(t.animalId);
      const tpl = db.taskTemplates.find(x => x.id === t.tplId);
      return {
        id: t.id,
        animalId: t.animalId,
        animalCode: a ? a.code : '',
        animalGroup: a ? a.group : '',
        animalStatus: a ? a.status : '',
        stepKey: 'custom',
        name: t.name,
        icon: (tpl && tpl.icon) || t.icon || '📌',
        color: (tpl && tpl.color) || t.color || '#7C5CFC',
        type: 'custom',
        due: t.due,
        done: !!t.done,
        doneTime: t.doneTime,
        record: t.data || null,
        note: t.note || '',
        fields: (tpl && tpl.fields) || []
      };
    },
    finishTask(taskId, data) {
      // 协议任务
      if (taskId.indexOf('_') > 0) {
        const [animalId, stepKey] = taskId.split('_');
        const a = this.animal(animalId); if (!a) return;
        a.records = a.records || {};
        a.records[stepKey] = Object.assign({ done: true, time: Date.now() }, data || {});
        if (stepKey === 'endpoint') a.status = 'completed';
        log('task-done', a.code, '完成: ' + stepKey);
        persist();
        return;
      }
      // 自定义任务
      const t = db.customTasks.find(x => x.id === taskId);
      if (!t) return;
      t.done = true; t.doneTime = Date.now();
      if (data) t.data = Object.assign(t.data || {}, data);
      log('task-done', t.name, '完成自定义任务');
      persist();
    },
    unfinishTask(taskId) {
      if (taskId.indexOf('_') > 0) {
        const [animalId, stepKey] = taskId.split('_');
        const a = this.animal(animalId); if (!a) return;
        a.records = a.records || {};
        delete a.records[stepKey];
        if (stepKey === 'endpoint' && a.status === 'completed') a.status = 'active';
        persist();
        return;
      }
      const t = db.customTasks.find(x => x.id === taskId);
      if (!t) return;
      t.done = false; t.doneTime = null;
      persist();
    },
    deleteTask(taskId) {
      db.customTasks = db.customTasks.filter(t => t.id !== taskId);
      persist();
    },
    addCustomTask(animalId, data) {
      const task = Object.assign({
        id: uid('T'),
        animalId,
        createdAt: Date.now(),
        done: false,
        doneTime: null,
        data: {},
        note: ''
      }, data);
      db.customTasks.push(task);
      log('task-add', task.name, '添加自定义任务');
      persist();
      return task;
    },
    customTasksByAnimal(animalId) {
      return db.customTasks.filter(t => t.animalId === animalId);
    },

    /* ===== 任务模板 ===== */
    templates() { return db.taskTemplates.slice(); },
    getTemplate(id) { return db.taskTemplates.find(t => t.id === id) || null; },
    toggleTemplate(id) {
      const t = this.getTemplate(id); if (!t) return;
      t.enabled = !t.enabled;
      persist();
      return t;
    },
    addTemplate(data) {
      const tpl = Object.assign({
        id: uid('tpl'),
        enabled: false,
        color: '#7C5CFC',
        icon: '📌',
        fields: [],
        offsetH: 24
      }, data);
      db.taskTemplates.push(tpl);
      log('tpl-add', tpl.name, '新增任务模板');
      persist();
      return tpl;
    },
    updateTemplate(id, patch) {
      const t = this.getTemplate(id); if (!t) return;
      Object.assign(t, patch);
      persist();
      return t;
    },
    deleteTemplate(id) {
      db.taskTemplates = db.taskTemplates.filter(t => t.id !== id);
      db.customTasks = db.customTasks.filter(t => t.tplId !== id);
      persist();
    },

    /* ===== 统计 ===== */
    stats() {
      const animals = db.animals;
      const total = animals.length;
      const byStatus = { pending: 0, active: 0, completed: 0, dead: 0, excluded: 0 };
      const byGroup = {};
      animals.forEach(a => {
        byStatus[a.status] = (byStatus[a.status] || 0) + 1;
        if (a.group) byGroup[a.group] = (byGroup[a.group] || 0) + 1;
      });
      const tasks = allTasks();
      const doneTasks = tasks.filter(t => t.done).length;
      const totalTasks = tasks.length;
      return {
        total,
        byStatus,
        byGroup,
        pending: byStatus.pending,
        active: byStatus.active,
        completed: byStatus.completed,
        dead: byStatus.dead,
        excluded: byStatus.excluded,
        activeCount: byStatus.active,
        completedCount: byStatus.completed,
        taskProgress: totalTasks ? doneTasks / totalTasks : 0,
        doneTasks,
        totalTasks
      };
    },

    /* ===== 日志 ===== */
    logs() { return db.logs.slice(); },
    clearLogs() { db.logs = []; persist(); },

    /* ===== 设置 ===== */
    settings() { return Object.assign({}, db.settings); },
    updateSettings(patch) { Object.assign(db.settings, patch); persist(); },

    /* ===== 导入导出 ===== */
    exportJSON() { return JSON.stringify(db, null, 2); },
    exportCSV() {
      const headers = ['编号','物种','品系','性别','组别','来源','体重(g)','出生日期','造模时间','状态',
        '24h评分','24h体重','48h评分','48h体重','72h评分','72h体重','梗死体积(%)','取材方式','死亡原因','排除原因','备注'];
      const rows = [headers];
      const sl = { pending:'待造模', active:'实验中', completed:'已完成', dead:'死亡', excluded:'已排除' };
      db.animals.forEach(a => {
        const r = a.records || {};
        rows.push([
          a.code||'', a.species||'', a.strain||'', a.sex||'', a.group||'', a.source||'',
          a.weight||'', a.birthDate||'', a.modelTime?fmtDateTime(a.modelTime):'', sl[a.status]||a.status,
          r.score24?r.score24.score:'', r.score24?r.score24.weight:'',
          r.score48?r.score48.score:'', r.score48?r.score48.weight:'',
          r.score72?r.score72.score:'', r.score72?r.score72.weight:'',
          r.endpoint?r.endpoint.infarct:'', r.endpoint?r.endpoint.method:'',
          a.deathReason||'', a.excludeReason||'', a.notes||''
        ]);
      });
      return rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    },
    import(json) {
      const d = JSON.parse(json);
      if (!d || !Array.isArray(d.animals)) throw new Error('格式不正确');
      const base = defaults();
      db = Object.assign(base, d, {
        settings: Object.assign(base.settings, d.settings || {}),
        taskTemplates: (d.taskTemplates && d.taskTemplates.length) ? d.taskTemplates : base.taskTemplates
      });
      log('import', '全部', '导入数据');
      persist();
    },
    clear() {
      const keep = { taskTemplates: db.taskTemplates, settings: db.settings };
      db = defaults();
      db.taskTemplates = keep.taskTemplates;
      db.settings = keep.settings;
      log('clear', '全部', '清空数据');
      persist();
    },
    version() { return db.version; },
    protocol() { return PROTOCOL.slice(); }
  };
})();

/* 格式化辅助（避免循环依赖） */
function fmtDateTime(ts){if(!ts)return'—';const d=new Date(ts),p=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;}
