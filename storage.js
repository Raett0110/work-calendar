/**
 * storage.js
 * 数据模型 & LocalStorage 封装
 *
 * 数据结构（单个事项 task）：
 * {
 *   id: string,            // 唯一标识
 *   title: string,         // 事项名称
 *   mode: 'once'|'daily',  // once=单次事项, daily=持续跟进项
 *   priority: 'high'|'medium'|'low',  // 优先级
 *   dueDate: 'YYYY-MM-DD', // 跟进日期（single）
 *   createdAt: timestamp,  // 创建时间
 *   done: boolean,         // 是否已完成
 *   doneAt: timestamp|null // 完成/停止跟进时间
 * }
 */

const STORAGE_KEY = 'taskBoard/tasks';

const TaskBoard = {
  // 读取所有任务
  getAll() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.error('数据解析失败', e);
      return [];
    }
  },

  // 保存所有任务
  saveAll(tasks) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  },

  // 新增任务
  add(task) {
    const tasks = this.getAll();
    tasks.push(task);
    this.saveAll(tasks);
  },

  // 更新单个任务
  update(task) {
    const tasks = this.getAll();
    const idx = tasks.findIndex(t => t.id === task.id);
    if (idx !== -1) {
      tasks[idx] = task;
      this.saveAll(tasks);
    }
  },

  // 删除任务
  remove(id) {
    const tasks = this.getAll();
    const filtered = tasks.filter(t => t.id !== id);
    this.saveAll(filtered);
  },

  // 生成唯一 id
  genId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  },
};
