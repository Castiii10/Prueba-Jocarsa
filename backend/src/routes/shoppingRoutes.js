const express = require('express');
const router = express.Router();
const ShoppingItem = require('../models/ShoppingItem');
const auth = require('../middleware/auth');

// @route   GET /api/shopping-list
// @desc    Obtener todos los ítems de la lista del usuario
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const items = await ShoppingItem.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   POST /api/shopping-list
// @desc    Añadir un ítem a la lista
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const { name, amount, unit, category } = req.body;

    const newItem = new ShoppingItem({
      userId: req.user.id,
      name,
      amount,
      unit,
      category
    });

    const item = await newItem.save();
    res.json(item);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// @route   PUT /api/shopping-list/:id
// @desc    Actualizar un ítem (marcar/desmarcar o editar)
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, amount, unit, isChecked, category } = req.body;
    
    // Construir objeto de actualización dinámicamente
    const updateFields = {};
    if (name !== undefined) updateFields.name = name;
    if (amount !== undefined) updateFields.amount = amount;
    if (unit !== undefined) updateFields.unit = unit;
    if (isChecked !== undefined) updateFields.isChecked = isChecked;
    if (category !== undefined) updateFields.category = category;

    const item = await ShoppingItem.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: updateFields },
      { new: true }
    );

    if (!item) {
      return res.status(404).json({ message: 'Ítem no encontrado' });
    }

    res.json(item);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// @route   DELETE /api/shopping-list/completed
// @desc    Eliminar todos los ítems marcados como completados
// @access  Private
router.delete('/completed', auth, async (req, res) => {
  try {
    const result = await ShoppingItem.deleteMany({ 
      userId: req.user.id, 
      isChecked: true 
    });
    res.json({ message: 'Ítems completados eliminados', count: result.deletedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   DELETE /api/shopping-list/:id
// @desc    Eliminar un ítem específico
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const item = await ShoppingItem.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.user.id 
    });

    if (!item) {
      return res.status(404).json({ message: 'Ítem no encontrado' });
    }

    res.json({ message: 'Ítem eliminado' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
