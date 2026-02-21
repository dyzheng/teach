const api = require('../../services/api');

Page({
  data: {
    categories: [
      { key: '', label: '全部' },
      { key: 'algebra', label: '代数' },
      { key: 'geometry', label: '几何' },
      { key: 'number_theory', label: '数论' },
      { key: 'combinatorics', label: '组合' },
    ],
    levels: [
      { key: '', label: '全部' },
      { key: 'junior', label: '初中' },
      { key: 'senior', label: '高中' },
    ],
    selectedCategory: '',
    selectedLevel: '',
    selectedDifficulty: 0,
    problems: [],
    page: 1,
    total: 0,
    loading: false,
  },

  onLoad() {
    this.loadProblems();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, problems: [] });
    this.loadProblems().then(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (this.data.problems.length < this.data.total) {
      this.setData({ page: this.data.page + 1 });
      this.loadProblems();
    }
  },

  async loadProblems() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const res = await api.getProblems({
        category: this.data.selectedCategory,
        level: this.data.selectedLevel,
        difficulty: this.data.selectedDifficulty || undefined,
        page: this.data.page,
      });
      this.setData({
        problems: this.data.page === 1 ? res.list : this.data.problems.concat(res.list),
        total: res.total,
      });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
    this.setData({ loading: false });
  },

  onCategoryTap(e) {
    this.setData({ selectedCategory: e.currentTarget.dataset.key, page: 1, problems: [] });
    this.loadProblems();
  },

  onLevelTap(e) {
    this.setData({ selectedLevel: e.currentTarget.dataset.key, page: 1, problems: [] });
    this.loadProblems();
  },

  onDifficultyTap(e) {
    const d = e.currentTarget.dataset.val;
    this.setData({ selectedDifficulty: this.data.selectedDifficulty === d ? 0 : d, page: 1, problems: [] });
    this.loadProblems();
  },

  goToProblem(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/problem/problem?id=${id}` });
  },
});
