const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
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
  barcode: {
    type: String,
    required: [true, 'El código de barras es obligatorio'],
    trim: true
  },
  quantity: {
    type: Number,
    default: 1,
    min: [0, 'La cantidad no puede ser negativa']
  },
  unit: {
    type: String,
    enum: ['ud', 'g', 'kg', 'ml', 'L'],
    default: 'ud'
  },
  expirationDate: {
    type: Date,
    required: [true, 'La fecha de caducidad es obligatoria']
  },
  category: {
    type: String,
    trim: true,
    default: 'General'
  },
  imageUrl: {
    type: String,
    default: ''
  },
  nutriscore: {
    type: String,
    uppercase: true,
    trim: true
  },
  brands: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'consumed', 'expired', 'discarded'],
    default: 'active'
  },
  addedDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Índice para búsquedas rápidas por fecha de caducidad
ProductSchema.index({ expirationDate: 1 });
ProductSchema.index({ userId: 1 });
ProductSchema.index({ barcode: 1 }); // Índice no único para búsquedas rápidas

module.exports = mongoose.model('Product', ProductSchema);
