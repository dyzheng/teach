const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

exports.analyzeProblem = async (problem) => {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: '你是一位资深数学竞赛教练。请用清晰的步骤为学生讲解题目，使用 LaTeX 格式书写数学公式。先分析题目考查的知识点，再给出详细的解题思路和步骤。',
    messages: [{
      role: 'user',
      content: `请解析以下数学竞赛题：\n\n题目：${problem.title}\n\n${problem.content}\n\n题目类型：${problem.type}\n分类：${problem.category}\n难度：${problem.difficulty}/5`,
    }],
  });
  return response.content[0].text;
};

exports.generateProblem = async ({ category, level, difficulty, topic }) => {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: '你是一位数学竞赛出题专家。请按要求生成原创竞赛题目，使用 LaTeX 格式书写数学公式。返回 JSON 格式：{ "title": "简短标题", "content": "题目正文(LaTeX)", "answer": "标准答案/证明(LaTeX)", "tags": ["知识点标签"] }',
    messages: [{
      role: 'user',
      content: `请生成一道数学竞赛题：\n分类：${category}\n级别：${level === 'junior' ? '初中' : '高中'}\n难度：${difficulty}/5\n知识点：${topic || '不限'}`,
    }],
  });
  const text = response.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
};

exports.chat = async (messages, problemContext) => {
  const systemPrompt = problemContext
    ? `你是一位耐心的数学竞赛辅导老师。学生正在做以下题目：\n\n${problemContext.title}\n${problemContext.content}\n\n请引导学生思考，给出提示而非直接答案。使用 LaTeX 格式书写公式。`
    : '你是一位数学竞赛辅导老师，请帮助学生解答数学问题。使用 LaTeX 格式书写公式。';

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    system: systemPrompt,
    messages,
  });
  return response.content[0].text;
};

exports.analyzeWeakPoints = async (submissions) => {
  const summary = submissions.map(s => ({
    category: s.problemId?.category,
    tags: s.problemId?.tags,
    correct: s.isCorrect,
  }));

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: '你是一位数学教育分析师。根据学生的做题记录分析薄弱知识点，返回 JSON：{ "weakPoints": ["知识点1", "知识点2"], "suggestions": "学习建议" }',
    messages: [{
      role: 'user',
      content: `以下是学生最近的做题记录：\n${JSON.stringify(summary)}`,
    }],
  });
  const text = response.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  return jsonMatch ? JSON.parse(jsonMatch[0]) : { weakPoints: [], suggestions: '' };
};
