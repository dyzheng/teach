const xlsx = require('xlsx');
const Problem = require('../models/Problem');

exports.importFromExcel = async (buffer, userId) => {
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(sheet);

  const problems = rows.map(row => ({
    title: row['标题'] || row.title,
    content: row['内容'] || row.content,
    category: row['分类'] || row.category,
    level: row['级别'] || row.level,
    difficulty: Number(row['难度'] || row.difficulty),
    source: row['来源'] || row.source || '',
    tags: (row['标签'] || row.tags || '').split(',').map(t => t.trim()).filter(Boolean),
    type: row['类型'] || row.type || 'fill',
    answer: row['答案'] || row.answer,
    status: 'pending',
    createdBy: userId,
  }));

  const result = await Problem.insertMany(problems, { ordered: false });
  return { imported: result.length, total: rows.length };
};

exports.importFromJSON = async (jsonData, userId) => {
  const problems = jsonData.map(item => ({
    ...item,
    status: 'pending',
    createdBy: userId,
  }));
  const result = await Problem.insertMany(problems, { ordered: false });
  return { imported: result.length, total: jsonData.length };
};
