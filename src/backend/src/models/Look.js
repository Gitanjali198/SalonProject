const mongoose = require('mongoose');

const LookSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
    styleId: { type: String, required: true },
    styleName: { type: String, required: true },
    originalImageUrl: { type: String, required: true },
    resultImageUrl: { type: String, required: true },
    metadata: { type: Object, default: {} }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Look || mongoose.model('Look', LookSchema);
