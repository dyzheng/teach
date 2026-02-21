const app = getApp();

function request(url, method, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${app.globalData.baseUrl}${url}`,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${app.globalData.token}`,
      },
      success(res) {
        if (res.data.code === 0) {
          resolve(res.data.data);
        } else if (res.data.code === 401) {
          app.login();
          reject(new Error('请重新登录'));
        } else {
          reject(new Error(res.data.message));
        }
      },
      fail(err) {
        reject(err);
      },
    });
  });
}

module.exports = {
  // 题目
  getProblems: (params) => request('/problems?' + objectToQuery(params), 'GET'),
  getProblem: (id) => request(`/problems/${id}`, 'GET'),

  // 提交
  submitAnswer: (data) => request('/submissions', 'POST', data),
  getHistory: (params) => request('/submissions/history?' + objectToQuery(params), 'GET'),
  getWrongBook: (params) => request('/submissions/wrongbook?' + objectToQuery(params), 'GET'),

  // AI
  getAnalysis: (problemId) => request(`/ai/analyze/${problemId}`, 'GET'),
  getWeakPoints: () => request('/ai/weak-points', 'GET'),

  // 论坛
  getPosts: (params) => request('/posts?' + objectToQuery(params), 'GET'),
  getPost: (id) => request(`/posts/${id}`, 'GET'),
  createPost: (data) => request('/posts', 'POST', data),
  addComment: (id, data) => request(`/posts/${id}/comment`, 'POST', data),
  likePost: (id) => request(`/posts/${id}/like`, 'POST'),

  // 用户
  getProfile: () => request('/auth/profile', 'GET'),
  updateProfile: (data) => request('/auth/profile', 'PUT', data),

  // 对话
  getChatSessions: () => request('/chat/sessions', 'GET'),
};

function objectToQuery(obj) {
  if (!obj) return '';
  return Object.keys(obj)
    .filter(k => obj[k] !== undefined && obj[k] !== null && obj[k] !== '')
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(obj[k])}`)
    .join('&');
}
