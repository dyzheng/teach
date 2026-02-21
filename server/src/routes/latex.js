const router = require('express').Router();

router.get('/render', (req, res) => {
  const { formula } = req.query;
  if (!formula) return res.status(400).json({ code: 400, message: '缺少 formula 参数' });

  // 简单方案：返回一个包含公式文本的 SVG
  // 生产环境建议使用 mathjax-node 或 KaTeX 服务端渲染
  const escaped = formula.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="auto" height="40">
    <text y="30" font-family="serif" font-size="20">${escaped}</text>
  </svg>`;

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(svg);
});

module.exports = router;
