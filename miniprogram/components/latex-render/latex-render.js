const app = getApp();

Component({
  properties: {
    content: { type: String, value: '' },
  },

  observers: {
    content(val) {
      if (val) this.parseContent(val);
    },
  },

  data: {
    nodes: [],
  },

  methods: {
    parseContent(text) {
      // 将 LaTeX 公式 $...$ 和 $$...$$ 分离出来
      const parts = [];
      const regex = /(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g;
      let lastIndex = 0;
      let match;

      while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) {
          parts.push({ type: 'text', content: text.slice(lastIndex, match.index) });
        }
        const formula = match[1].replace(/^\$+|\$+$/g, '');
        const isBlock = match[1].startsWith('$$');
        parts.push({ type: 'latex', content: formula, block: isBlock });
        lastIndex = regex.lastIndex;
      }

      if (lastIndex < text.length) {
        parts.push({ type: 'text', content: text.slice(lastIndex) });
      }

      // 对 LaTeX 部分请求服务端 SVG
      const promises = parts.map(async (part) => {
        if (part.type === 'latex') {
          try {
            const svgUrl = `${app.globalData.baseUrl}/latex/render?formula=${encodeURIComponent(part.content)}`;
            part.svgUrl = svgUrl;
          } catch (e) {
            part.fallback = part.content;
          }
        }
        return part;
      });

      Promise.all(promises).then((nodes) => {
        this.setData({ nodes });
      });
    },
  },
});
