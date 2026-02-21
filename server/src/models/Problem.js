const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  images: [String],
  category: { type: String, enum: ['algebra', 'geometry', 'number_theory', 'combinatorics'], required: true },
  level: { type: String, enum: ['junior', 'senior'], required: true },
  difficulty: { type: Number, min: 1, max: 5, required: true },
  source: String,
  tags: [String],
  type: { type: String, enum: ['proof', 'fill', 'choice'], required: true },
  choices: [String],
  answer: { type: String, required: true },
  aiAnalysis: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['draft', 'pending', 'approved'], default: 'pending' }
}, { timestamps: true });

problemSchema.index({ category: 1, level: 1, difficulty: 1 });
problemSchema.index({ tags: 1 });
problemSchema.index({ status: 1 });

module.exports = mongoose.model('Problem', problemSchema);
