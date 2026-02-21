const api = require('../../services/api');

Page({
  data: {
    problem: null,
    answer: '',
    submitted: false,
    isCorrect: null,
    showAnswer: false,
    aiAnalysis: '',
    aiLoading: false,
    startTime: 0,
  },

  onLoad(options) {
    this.setData({ startTime: Date.now() });
    this.loadProblem(options.id);
  },

  async loadProblem(id) {
    try {
      const problem = await api.getProblem(id);
      this.setData({ problem });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  onAnswerInput(e) {
    this.setData({ answer: e.detail.value });
  },

  onChoiceSelect(e) {
    this.setData({ answer: e.currentTarget.dataset.choice });
  },

  async onSubmit() {
    if (!this.data.answer) return wx.showToast({ title: '请输入答案', icon: 'none' });
    try {
      const timeSpent = Math.floor((Date.now() - this.data.startTime) / 1000);
      const res = await api.submitAnswer({
        problemId: this.data.problem._id,
        answer: this.data.answer,
        timeSpent,
      });
      this.setData({
        submitted: true,
        isCorrect: res.submission.isCorrect,
        showAnswer: true,
      });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  toggleAnswer() {
    this.setData({ showAnswer: !this.data.showAnswer });
  },

  async requestAiAnalysis() {
    this.setData({ aiLoading: true });
    try {
      const res = await api.getAnalysis(this.data.problem._id);
      this.setData({ aiAnalysis: res.analysis });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
    this.setData({ aiLoading: false });
  },

  goToChat() {
    wx.navigateTo({ url: `/pages/chat/chat?problemId=${this.data.problem._id}` });
  },

  goToDiscussion() {
    wx.navigateTo({ url: `/pages/forum/forum?problemId=${this.data.problem._id}` });
  },
});
