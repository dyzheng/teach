const api = require('../../services/api');

Page({
  data: {
    post: null,
    commentText: '',
  },

  onLoad(options) {
    this.loadPost(options.id);
  },

  async loadPost(id) {
    try {
      const post = await api.getPost(id);
      this.setData({ post });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  onCommentInput(e) {
    this.setData({ commentText: e.detail.value });
  },

  async submitComment() {
    if (!this.data.commentText.trim()) return;
    try {
      const post = await api.addComment(this.data.post._id, { content: this.data.commentText });
      this.setData({ post, commentText: '' });
      wx.showToast({ title: '评论成功', icon: 'success' });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  async onLike() {
    try {
      const res = await api.likePost(this.data.post._id);
      this.setData({ 'post.likes': res.likes });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },
});
