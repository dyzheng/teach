const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
  answer: { type: String, required: true },
  isCorrect: Boolean,
  timeSpent: Number,
}, { timestamps: true });

submissionSchema.index({ userId: 1, problemId: 1 });
submissionSchema.index({ userId: 1, isCorrect: 1 });

module.exports = mongoose.model('Submission', submissionSchema);
