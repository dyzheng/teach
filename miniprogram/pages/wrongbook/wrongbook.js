const api = require('../../services/api');

Page({
  data: {
    tab: 'wrong',
    categories: [
      { key: '', label: '全部' },
      { key: 'algebra', label: '代数' },
      { key: 'geometry', label: '几何' },
      { key: 'number_theory', label: '数论' },
      { key: 'combinatorics', label: '组合' },
    ],
    selectedCategory: '',
    wrongBook: {},
    history: [],
    historyPage: 1,
    historyTotal: 0,
  },

  onLoad(options) {
    if (options.tab === 'history') {
      this.setData({ tab: 'history' });
      this.loadHistory();
    } else {
      this.loadWrongBook();
    }
  },

  onTabTap(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ tab });
    if (tab === 'wrong') this.loadWrongBook();
    else this.loadHistory();
  },

  async loadWrongBook() {
    try {
      const data = await api.getWrongBook({ category: this.data.selectedCategory });
      this.setData({ wrongBook: data });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  async loadHistory() {
    try {
      const res = await api.getHistory({ page: this.data.historyPage });
      this.setData({
        history: this.data.historyPage === 1 ? res.list : this.data.history.concat(res.list),
        historyTotal: res.total,
      });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  onCategoryTap(e) {
    this.setData({ selectedCategory: e.currentTarget.dataset.key });
    this.loadWrongBook();
  },

  onReachBottom() {
    if (this.data.tab === 'history' && this.data.history.length < this.data.historyTotal) {
      this.setData({ historyPage: this.data.historyPage + 1 });
      this.loadHistory();
    }
  },

  goToProblem(e) {
    wx.navigateTo({ url: `/pages/problem/problem?id=${e.currentTarget.dataset.id}` });
  },
});
