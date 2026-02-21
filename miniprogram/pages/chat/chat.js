const app = getApp();

Page({
  data: {
    messages: [],
    inputText: '',
    sessionId: null,
    problemId: null,
    connected: false,
    sending: false,
  },

  onLoad(options) {
    this.setData({
      sessionId: options.sessionId || null,
      problemId: options.problemId || null,
    });
    this.connectSocket();
  },

  onUnload() {
    if (this.socketTask) this.socketTask.close();
  },

  connectSocket() {
    const url = app.globalData.baseUrl.replace(/^http/, 'ws').replace('/api', '');
    this.socketTask = wx.connectSocket({
      url: `${url}/socket.io/?EIO=4&transport=websocket`,
      header: { Authorization: `Bearer ${app.globalData.token}` },
    });

    this.socketTask.onOpen(() => {
      this.setData({ connected: true });
      this.sendSocketEvent('start_chat', {
        sessionId: this.data.sessionId,
        problemId: this.data.problemId,
      });
    });

    this.socketTask.onMessage((res) => {
      try {
        const data = JSON.parse(res.data);
        if (data.event === 'chat_started') {
          this.setData({ sessionId: data.data.sessionId, messages: data.data.messages || [] });
        } else if (data.event === 'ai_reply') {
          const messages = this.data.messages.concat([{ role: 'assistant', content: data.data.content }]);
          this.setData({ messages, sending: false });
          this.scrollToBottom();
        } else if (data.event === 'error') {
          wx.showToast({ title: data.data.message, icon: 'none' });
          this.setData({ sending: false });
        }
      } catch (e) {}
    });

    this.socketTask.onClose(() => {
      this.setData({ connected: false });
    });
  },

  sendSocketEvent(event, data) {
    if (this.socketTask) {
      this.socketTask.send({ data: JSON.stringify({ event, data }) });
    }
  },

  onInput(e) {
    this.setData({ inputText: e.detail.value });
  },

  sendMessage() {
    const content = this.data.inputText.trim();
    if (!content || this.data.sending) return;

    const messages = this.data.messages.concat([{ role: 'user', content }]);
    this.setData({ messages, inputText: '', sending: true });
    this.scrollToBottom();

    this.sendSocketEvent('send_message', { content });
  },

  scrollToBottom() {
    wx.pageScrollTo({ scrollTop: 99999, duration: 300 });
  },
});
