const Post = require('../models/Post');

exports.list = async (req, res, next) => {
  try {
    const { type, problemId, sort = 'newest', page = 1, limit = 20 } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (problemId) filter.problemId = problemId;

    const sortBy = sort === 'hot' ? { likes: -1 } : { createdAt: -1 };
    const skip = (page - 1) * limit;

    const [list, total] = await Promise.all([
      Post.find(filter).populate('authorId', 'nickname avatar').sort(sortBy).skip(skip).limit(Number(limit)),
      Post.countDocuments(filter),
    ]);
    res.json({ code: 0, message: 'ok', data: { list, total } });
  } catch (err) {
    next(err);
  }
};

exports.detail = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('authorId', 'nickname avatar')
      .populate('comments.authorId', 'nickname avatar');
    if (!post) return res.status(404).json({ code: 404, message: '帖子不存在' });
    res.json({ code: 0, message: 'ok', data: post });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { type, problemId, title, content, images } = req.body;
    const post = await Post.create({
      type, problemId: problemId || null, title, content,
      images: images || [], authorId: req.user._id,
    });
    res.status(201).json({ code: 0, message: 'ok', data: post });
  } catch (err) {
    next(err);
  }
};

exports.addComment = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '帖子不存在' });
    post.comments.push({ authorId: req.user._id, content: req.body.content });
    await post.save();
    res.json({ code: 0, message: 'ok', data: post });
  } catch (err) {
    next(err);
  }
};

exports.like = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '帖子不存在' });
    const userId = req.user._id.toString();
    const idx = post.likedBy.findIndex(id => id.toString() === userId);
    if (idx === -1) {
      post.likedBy.push(req.user._id);
      post.likes += 1;
    } else {
      post.likedBy.splice(idx, 1);
      post.likes -= 1;
    }
    await post.save();
    res.json({ code: 0, message: 'ok', data: { likes: post.likes, liked: idx === -1 } });
  } catch (err) {
    next(err);
  }
};
