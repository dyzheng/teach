const https = require('https');

async function code2Session(code) {
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${process.env.WECHAT_APPID}&secret=${process.env.WECHAT_SECRET}&js_code=${code}&grant_type=authorization_code`;
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const parsed = JSON.parse(data);
        if (parsed.errcode) reject(new Error(parsed.errmsg));
        else resolve(parsed);
      });
    }).on('error', reject);
  });
}

module.exports = { code2Session };
