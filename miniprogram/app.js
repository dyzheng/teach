App({
  globalData: {
    baseUrl: 'https://your-server.com/api',
    token: '',
    userInfo: null,
  },

  onLaunch() {
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
      this.globalData.userInfo = wx.getStorageSync('userInfo');
    } else {
      this.login();
    }
  },

  login() {
    wx.login({
      success: (res) => {
        if (res.code) {
          wx.request({
            url: `${this.globalData.baseUrl}/auth/login`,
            method: 'POST',
            data: { code: res.code },
            success: (resp) => {
              if (resp.data.code === 0) {
                this.globalData.token = resp.data.data.token;
                this.globalData.userInfo = resp.data.data.user;
                wx.setStorageSync('token', resp.data.data.token);
                wx.setStorageSync('userInfo', resp.data.data.user);
              }
            },
          });
        }
      },
    });
  },
});
