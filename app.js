/**
 * app.js
 * 页面逻辑。阶段1：主题切换 + 页面初始化。
 * 任务渲染等核心交互将在后续阶段逐步加入。
 */
(function () {
  'use strict';

  /* ========== 主题切换 ========== */
  const themeToggle = document.getElementById('themeToggle');
  const STORE_THEME_KEY = 'taskBoard/theme';

  // 读取已保存的主题偏好，默认浅色
  let isDark = localStorage.getItem(STORE_THEME_KEY) === 'dark';

  function applyTheme() {
    document.body.classList.toggle('dark', isDark);
    themeToggle.textContent = isDark ? '☀️' : '🌙';
  }

  themeToggle.addEventListener('click', () => {
    isDark = !isDark;
    localStorage.setItem(STORE_THEME_KEY, isDark ? 'dark' : 'light');
    applyTheme();
  });

  /* ========== 表单模式切换：单次/持续 ========== */
  const modeInputs = document.querySelectorAll('input[name="mode"]');
  const dueField = document.getElementById('dueField');

  function updateDueField() {
    const selected = document.querySelector('input[name="mode"]:checked').value;
    // 单次事项需要选择日期；持续跟进项不需要（每天都跟进）
    dueField.style.display = selected === 'once' ? '' : 'none';
  }
  modeInputs.forEach(input => input.addEventListener('change', updateDueField));

  /* ========== 今日问候：日期 + 昵称 + 时段问候 ========== */
  const NAME_KEY = 'taskBoard/name';
  const greetingLine = document.getElementById('greetingLine');
  const todayDateEl = document.getElementById('todayDate');
  const nameEditBtn = document.getElementById('nameEditBtn');

  // 获取当前昵称
  function getName() {
    return localStorage.getItem(NAME_KEY) || '';
  }

  // 根据小时返回时段问候
  function greetingByHour(h) {
    if (h >= 5 && h < 11) return '早上好';
    if (h >= 11 && h < 13) return '中午好';
    if (h >= 13 && h < 18) return '下午好';
    return '晚上好';
  }

  // 星期中文字
  const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

  // 渲染问候区域
  function renderGreeting() {
    const now = new Date();
    const name = getName();
    const greeting = greetingByHour(now.getHours());
    greetingLine.textContent = name
      ? `${name}，${greeting} 👋`
      : `${greeting} 👋`;
    todayDateEl.textContent =
      `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · 星期${WEEK[now.getDay()]}`;
  }

  // 编辑/设置昵称
  nameEditBtn.addEventListener('click', () => {
    const input = prompt('请输入你的姓名或昵称：', getName());
    if (input === null) return; // 取消
    const name = input.trim();
    if (name) {
      localStorage.setItem(NAME_KEY, name);
    } else {
      localStorage.removeItem(NAME_KEY);
    }
    renderGreeting();
  });

  /* ========== 新增事项 ========== */
  const addForm = document.getElementById('addForm');
  const titleInput = document.getElementById('title');
  const dueDateInput = document.getElementById('dueDate');

  addForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = titleInput.value.trim();
    if (!title) {
      alert('请输入事项名称');
      return;
    }

    const mode = document.querySelector('input[name="mode"]:checked').value;
    const priority = document.querySelector('input[name="priority"]:checked').value;
    const dueDate = dueDateInput.value;

    // 单次事项必须选择跟进日期
    if (mode === 'once' && !dueDate) {
      alert('单次事项请选择跟进日期');
      return;
    }

    const task = {
      id: TaskBoard.genId(),
      title,
      mode,
      priority,
      dueDate: mode === 'once' ? dueDate : null,
      createdAt: Date.now(),
      done: false,
      doneAt: null,
      lastFollowUp: null, // 持续跟进项的上次跟进日期
    };

    TaskBoard.add(task);
    addForm.reset();

    // 重置回默认选项再刷新模式字段显示
    updateDueField();
    alert('事项已添加 ✅');
    renderToday();
  });

  /* ========== 工作台渲染 ========== */
  // 获取当天本地日期，格式 YYYY-MM-DD
  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // 优先级权重：高>中>低，用于排序
  function priorityWeight(p) {
    return { high: 0, medium: 1, low: 2 }[p] ?? 1;
  }

  // 渲染今日工作台
  function renderToday() {
    const list = document.getElementById('todayList');
    const empty = document.getElementById('todayEmpty');
    const tasks = TaskBoard.getAll();

    // 今日应跟进：未完成的任务
    // 单次事项：dueDate <= 今天；持续跟进项：每天都跟进
    const today = todayStr();
    const todayTasks = tasks.filter(t => {
      if (t.done) return false;
      if (t.mode === 'daily') return true;
      return t.dueDate && t.dueDate <= today;
    });

    // 按优先级排序（红>黄>绿）
    todayTasks.sort((a, b) => priorityWeight(a.priority) - priorityWeight(b.priority));

    list.innerHTML = '';
    if (todayTasks.length === 0) {
      empty.style.display = '';
    } else {
      empty.style.display = 'none';
      todayTasks.forEach(task => {
        const li = document.createElement('li');
        li.className = 'task-item';
        li.dataset.id = task.id;
        li.dataset.mode = task.mode;

        const dot = document.createElement('span');
        dot.className = 'priority-dot ' + task.priority;

        const info = document.createElement('div');
        info.className = 'task-info';

        const title = document.createElement('span');
        title.className = 'task-title';
        title.textContent = task.title;

        const meta = document.createElement('span');
        meta.className = 'task-meta';
        if (task.mode === 'once') {
          meta.textContent = '📅 ' + task.dueDate;
        } else {
          // 持续跟进项显示上次跟进日期
          meta.textContent = '🔄 持续跟进' + (task.lastFollowUp ? ' · 上次跟进 ' + task.lastFollowUp : '');
        }

        info.appendChild(title);
        info.appendChild(meta);
        li.appendChild(dot);
        li.appendChild(info);

        // 操作按钮区
        const actions = document.createElement('div');
        actions.className = 'task-actions';

        // 编辑按钮（两种模式都可用）
        const editBtn = document.createElement('button');
        editBtn.className = 'btn btn-edit';
        editBtn.textContent = '✏️';
        editBtn.dataset.action = 'edit';
        editBtn.title = '编辑';
        actions.appendChild(editBtn);

        if (task.mode === 'once') {
          // 单次事项：完成按钮（无需确认）
          const doneBtn = document.createElement('button');
          doneBtn.className = 'btn btn-done';
          doneBtn.textContent = '✓ 完成';
          doneBtn.dataset.action = 'complete-once';
          actions.appendChild(doneBtn);
        } else {
          // 持续跟进项：持续跟进 + 已完成
          const followBtn = document.createElement('button');
          followBtn.className = 'btn btn-follow';
          followBtn.textContent = '✅ 持续跟进';
          followBtn.dataset.action = 'follow-daily';
          actions.appendChild(followBtn);

          const stopBtn = document.createElement('button');
          stopBtn.className = 'btn btn-stop';
          stopBtn.textContent = '🏁 已完成';
          stopBtn.dataset.action = 'complete-daily';
          actions.appendChild(stopBtn);
        }

        li.appendChild(actions);
        list.appendChild(li);
      });
    }
  }

  // 渲染已完成栏
  function renderDone() {
    const list = document.getElementById('doneList');
    const empty = document.getElementById('doneEmpty');
    const tasks = TaskBoard.getAll();

    const doneTasks = tasks
      .filter(t => t.done)
      .sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)); // 新完成的排前面

    list.innerHTML = '';
    if (doneTasks.length === 0) {
      empty.style.display = '';
    } else {
      empty.style.display = 'none';
      const fragment = document.createDocumentFragment();
      doneTasks.forEach(task => {
        const li = document.createElement('li');
        li.className = 'task-item done-item';

        const dot = document.createElement('span');
        dot.className = 'priority-dot ' + task.priority;

        const info = document.createElement('div');
        info.className = 'task-info';

        const title = document.createElement('span');
        title.className = 'task-title done-title';
        title.textContent = task.title;

        const meta = document.createElement('span');
        meta.className = 'task-meta';
        const modeLabel = task.mode === 'once' ? '单次事项' : '持续跟进';
        meta.textContent = `${modeLabel} · 完成于 ${formatTime(task.doneAt)}`;

        info.appendChild(title);
        info.appendChild(meta);
        li.appendChild(dot);
        li.appendChild(info);

        fragment.appendChild(li);
      });
      list.appendChild(fragment);
    }
  }

  // 格式化时间戳为 日期 时:分
  function formatTime(ts) {
    if (!ts) return '-';
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // 完成/停止某项（写入完成时间）
  function completeTask(id) {
    const tasks = TaskBoard.getAll();
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    task.done = true;
    task.doneAt = Date.now();
    TaskBoard.saveAll(tasks);
    renderToday();
    renderDone();
  }

  // 标记持续跟进项"今天继续跟进"
  function followTask(id) {
    const tasks = TaskBoard.getAll();
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    task.lastFollowUp = todayStr();
    TaskBoard.saveAll(tasks);
    renderToday();
  }

  // 点击事件委托：处理列表里的按钮
  const todayList = document.getElementById('todayList');
  todayList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const li = btn.closest('li');
    const id = li.dataset.id;
    const action = btn.dataset.action;

    if (action === 'complete-once') {
      completeTask(id); // 单次事项无需确认
    } else if (action === 'follow-daily') {
      followTask(id);   // 持续跟进：点一下记录今天跟进
    } else if (action === 'complete-daily') {
      // 持续跟进项 -> 已完成：二次确认
      const task = TaskBoard.getAll().find(t => t.id === id);
      if (task && confirm(`确定要结束跟进「${task.title}」吗？`)) {
        completeTask(id);
      }
    } else if (action === 'edit') {
      openEditModal(id);
    }
  });

  /* ========== 编辑事项弹窗 ========== */
  const editModal = document.getElementById('editModal');
  const editTitle = document.getElementById('editTitle');
  const editDate = document.getElementById('editDate');
  const editDateField = document.getElementById('editDueField');
  const editSave = document.getElementById('editSave');
  const editCancel = document.getElementById('editCancel');
  let editingId = null; // 当前正在编辑的任务 id

  // 打开编辑弹窗并填充当前值
  function openEditModal(id) {
    const tasks = TaskBoard.getAll();
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editingId = id;
    editTitle.value = task.title;
    document.querySelector(`input[name="editPriority"][value="${task.priority}"]`).checked = true;

    if (task.mode === 'once') {
      editDateField.style.display = '';
      editDate.value = task.dueDate || '';
    } else {
      editDateField.style.display = 'none';
      editDate.value = '';
    }

    editModal.classList.remove('hidden');
  }

  // 关闭编辑弹窗
  function closeEditModal() {
    editModal.classList.add('hidden');
    editingId = null;
  }

  // 保存编辑
  editSave.addEventListener('click', () => {
    if (!editingId) return;
    const tasks = TaskBoard.getAll();
    const task = tasks.find(t => t.id === editingId);
    if (!task) return;

    const newTitle = editTitle.value.trim();
    if (!newTitle) {
      alert('事项名称不能为空');
      return;
    }
    const newPriority = document.querySelector('input[name="editPriority"]:checked').value;

    task.title = newTitle;
    task.priority = newPriority;
    if (task.mode === 'once') {
      const newDate = editDate.value;
      if (!newDate) {
        alert('单次事项请选择跟进日期');
        return;
      }
      task.dueDate = newDate;
    }

    TaskBoard.saveAll(tasks);
    closeEditModal();
    renderToday();
    renderDone();
  });

  // 取消编辑
  editCancel.addEventListener('click', closeEditModal);
  // 点击遮罩关闭
  editModal.addEventListener('click', (e) => {
    if (e.target === editModal) closeEditModal();
  });

  /* ========== 清空已完成 ========== */
  const clearDoneBtn = document.getElementById('clearDoneBtn');

  clearDoneBtn.addEventListener('click', () => {
    const tasks = TaskBoard.getAll();
    const doneCount = tasks.filter(t => t.done).length;
    if (doneCount === 0) {
      alert('暂时没有可清空的已完成事项');
      return;
    }
    if (confirm(`确定要清空全部 ${doneCount} 条已完成事项吗？此操作不可恢复！`)) {
      const remaining = tasks.filter(t => !t.done);
      TaskBoard.saveAll(remaining);
      renderToday();
      renderDone();
    }
  });

  /* ========== 每日总结图片（Canvas 绘制） ========== */
  const summaryBtn = document.getElementById('summaryBtn');

  // 优先级色值（Canvas 用十六进制）
  const PRIO_COLOR = { high: '#e5484d', medium: '#f5a623', low: '#30a46c' };
  const PRIO_LABEL = { high: '高', medium: '中', low: '低' };

  summaryBtn.addEventListener('click', () => {
    const tasks = TaskBoard.getAll();
    const today = todayStr();

    // 今日待办
    const pending = tasks.filter(t => {
      if (t.done) return false;
      if (t.mode === 'daily') return true;
      return t.dueDate && t.dueDate <= today;
    });

    // 分成单次 / 持续两个板块，各自按优先级排序（红>黄>绿）
    const onceTasks = pending.filter(t => t.mode === 'once').sort((a, b) => priorityWeight(a.priority) - priorityWeight(b.priority));
    const dailyTasks = pending.filter(t => t.mode === 'daily').sort((a, b) => priorityWeight(a.priority) - priorityWeight(b.priority));

    drawSummaryImage(onceTasks, dailyTasks);
  });

  // 绘制总结图片并触发下载（高清 + 行距均匀）
  function drawSummaryImage(onceTasks, dailyTasks) {
    const SCALE = 2;          // 2 倍高清渲染
    const W = 720;            // 逻辑宽
    const margin = 40;
    const lineH = 50;         // 每条待办占用高度（含两行文字）
    const sectionPad = 16;    // 板块标题与事项之间的间距

    const now = new Date();
    const header = '每日待办事项';
    const dateText = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · 星期${WEEK[now.getDay()]}`;

    // 估算总高度
    let contentH = 130; // 标题 + 日期 + 顶部留白
    if (onceTasks.length) contentH += 60 + onceTasks.length * lineH;
    if (dailyTasks.length) contentH += 60 + dailyTasks.length * lineH;
    if (!onceTasks.length && !dailyTasks.length) contentH += 50;
    const H = Math.max(360, contentH + margin);

    // 创建 2 倍分辨率画布
    const canvas = document.createElement('canvas');
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    const ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);

    // 白色背景
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // 浅色横线纹理（便签感）
    ctx.strokeStyle = '#f1f2f5';
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 标题
    ctx.fillStyle = '#1f2430';
    ctx.font = 'bold 36px sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(header, margin, 40);

    // 日期
    ctx.fillStyle = '#7a8294';
    ctx.font = '18px sans-serif';
    ctx.fillText(dateText, margin, 94);

    // 内容起点
    let y = 150;

    // 绘制一个板块
    function drawSection(title, tasks) {
      // 板块标题
      ctx.fillStyle = '#4a6cf7';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(title, margin, y);
      y += 44;

      // 板块底部一条分隔线
      ctx.strokeStyle = '#e6e8ee';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(margin, y);
      ctx.lineTo(W - margin, y);
      ctx.stroke();
      y += sectionPad;

      tasks.forEach(t => {
        const top = y; // 本条占用的顶部

        // 优先级圆点（垂直居中）
        ctx.beginPath();
        ctx.arc(margin + 10, top + 14, 9, 0, Math.PI * 2);
        ctx.fillStyle = PRIO_COLOR[t.priority] || '#7a8294';
        ctx.fill();

        // 事项名（第一行）
        ctx.fillStyle = '#1f2430';
        ctx.font = '22px sans-serif';
        ctx.textBaseline = 'top';
        ctx.fillText(t.title, margin + 32, top);

        // 类型说明（第二行，统一间距）
        const suffix = t.mode === 'once'
          ? `单次事项 · 跟进日期 ${t.dueDate}`
          : '持续跟进 · 每日查看';
        ctx.fillStyle = '#9aa0ab';
        ctx.font = '16px sans-serif';
        ctx.fillText(suffix, margin + 32, top + 26);

        y += lineH;
      });
      y += 10; // 板块间呼吸间隙
    }

    if (onceTasks.length) drawSection('【单次事项】', onceTasks);
    if (dailyTasks.length) drawSection('【持续跟进】', dailyTasks);

    if (!onceTasks.length && !dailyTasks.length) {
      ctx.fillStyle = '#7a8294';
      ctx.font = '20px sans-serif';
      ctx.fillText('今天没有待办事项，好好休息吧 😊', margin, y);
    }

    // 下载 png
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `每日待办_${todayStr()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /* ========== 初始化 ========== */
  function init() {
    applyTheme();
    updateDueField();
    renderGreeting();
    renderToday();
    renderDone();
  }

  init();
})();

