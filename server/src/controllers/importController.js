const multer = require('multer');
const importService = require('../services/importService');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

exports.upload = upload.single('file');

exports.importFile = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ code: 400, message: '请上传文件' });

    const ext = req.file.originalname.split('.').pop().toLowerCase();
    let result;

    if (ext === 'xlsx' || ext === 'xls') {
      result = await importService.importFromExcel(req.file.buffer, req.user._id);
    } else if (ext === 'json') {
      const jsonData = JSON.parse(req.file.buffer.toString());
      result = await importService.importFromJSON(jsonData, req.user._id);
    } else {
      return res.status(400).json({ code: 400, message: '仅支持 xlsx/xls/json 格式' });
    }

    res.json({ code: 0, message: 'ok', data: result });
  } catch (err) {
    next(err);
  }
};
