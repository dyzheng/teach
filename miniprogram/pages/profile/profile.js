const api = require('../../services/api');

Page({
  data: {
    user: null,
    stats: null,
  },

  onShow() {
    this.loadProfile();
  },

  async loadProfile() {
    try {
      const user = await api.getProfile();
      this.setData({ user, stats: user.stats });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  goToWrongBook() {
    wx.navigateTo({ url: '/pages/wrongbook/wrongbook' });
  },

  goToHistory() {
    wx.navigateTo({ url: '/pages/wrongbook/wrongbook?tab=history' });
  },

  async analyzeWeakPoints() {
    wx.showLoading({ title: '分析中...' });
    try {
      const result = await api.getWeakPoints();
      this.setData({ 'stats.weakPoints': result.weakPoints });
      wx.hideLoading();
      wx.showModal({
        title: '薄弱点分析',
        content: `薄弱知识点：${result.weakPoints.join('、')}\n\n${result.suggestions}`,
        showCancel: false,
      });
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },
});
