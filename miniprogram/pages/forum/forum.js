const api = require('../../services/api');

Page({
  data: {
    tabs: [
      { key: '', label: '全部' },
      { key: 'discussion', label: '讨论' },
      { key: 'solution', label: '题解' },
    ],
    sortOptions: [
      { key: 'newest', label: '最新' },
      { key: 'hot', label: '最热' },
    ],
    selectedTab: '',
    selectedSort: 'newest',
    problemId: null,
    posts: [],
    page: 1,
    total: 0,
    loading: false,
  },

  onLoad(options) {
    if (options.problemId) {
      this.setData({ problemId: options.problemId });
      wx.setNavigationBarTitle({ title: '题目讨论' });
    }
    this.loadPosts();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, posts: [] });
    this.loadPosts().then(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (this.data.posts.length < this.data.total) {
      this.setData({ page: this.data.page + 1 });
      this.loadPosts();
    }
  },

  async loadPosts() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const res = await api.getPosts({
        type: this.data.selectedTab,
        problemId: this.data.problemId,
        sort: this.data.selectedSort,
        page: this.data.page,
      });
      this.setData({
        posts: this.data.page === 1 ? res.list : this.data.posts.concat(res.list),
        total: res.total,
      });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
    this.setData({ loading: false });
  },

  onTabTap(e) {
    this.setData({ selectedTab: e.currentTarget.dataset.key, page: 1, posts: [] });
    this.loadPosts();
  },

  onSortTap(e) {
    this.setData({ selectedSort: e.currentTarget.dataset.key, page: 1, posts: [] });
    this.loadPosts();
  },

  goToPost(e) {
    wx.navigateTo({ url: `/pages/post/post?id=${e.currentTarget.dataset.id}` });
  },

  goToCreate() {
    const url = this.data.problemId
      ? `/pages/post/create?problemId=${this.data.problemId}`
      : '/pages/post/create';
    wx.navigateTo({ url });
  },
});
