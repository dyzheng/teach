const api = require('../../services/api');

Page({
  data: {
    sessions: [],
  },

  onShow() {
    this.loadSessions();
  },

  async loadSessions() {
    try {
      const sessions = await api.getChatSessions();
      this.setData({ sessions });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  goToChat(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/chat/chat?sessionId=${id}` });
  },

  newChat() {
    wx.navigateTo({ url: '/pages/chat/chat' });
  },
});
