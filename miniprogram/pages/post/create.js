const api = require('../../services/api');

Page({
  data: {
    type: 'discussion',
    problemId: null,
    title: '',
    content: '',
    images: [],
  },

  onLoad(options) {
    if (options.problemId) {
      this.setData({ problemId: options.problemId, type: 'solution' });
    }
  },

  onTitleInput(e) { this.setData({ title: e.detail.value }); },
  onContentInput(e) { this.setData({ content: e.detail.value }); },

  onTypeTap(e) {
    this.setData({ type: e.currentTarget.dataset.type });
  },

  chooseImage() {
    wx.chooseMedia({
      count: 9 - this.data.images.length,
      mediaType: ['image'],
      success: (res) => {
        const newImages = res.tempFiles.map(f => f.tempFilePath);
        this.setData({ images: this.data.images.concat(newImages) });
      },
    });
  },

  removeImage(e) {
    const idx = e.currentTarget.dataset.idx;
    const images = this.data.images.filter((_, i) => i !== idx);
    this.setData({ images });
  },

  async submit() {
    if (!this.data.title.trim() || !this.data.content.trim()) {
      return wx.showToast({ title: '请填写标题和内容', icon: 'none' });
    }
    try {
      await api.createPost({
        type: this.data.type,
        problemId: this.data.problemId,
        title: this.data.title,
        content: this.data.content,
        images: this.data.images,
      });
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1500);
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },
});
