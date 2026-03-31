const mongoose = require('mongoose');

const ShoppingItemSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: [true, 'El nombre del producto es obligatorio'],
    trim: true
  },
  amount: {
    type: Number,
    default: 1,
    min: [0, 'La cantidad no puede ser negativa']
  },
  unit: {
    type: String,
    enum: ['ud', 'g', 'kg', 'ml', 'L'],
    default: 'ud'
  },
  isChecked: {
    type: Boolean,
    default: false
  },
  category: {
    type: String,
    trim: true,
    default: 'General'
  }
}, {
  timestamps: true
});

ShoppingItemSchema.index({ userId: 1 });

module.exports = mongoose.model('ShoppingItem', ShoppingItemSchema);
