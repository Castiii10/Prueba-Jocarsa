const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const auth = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const products = await Product.find({ status: 'active', userId: req.user.id }).sort({ expirationDate: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/alerts', auth, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const threeDaysAhead = new Date(today);
    threeDaysAhead.setDate(threeDaysAhead.getDate() + 3);

    const expired = await Product.find({
      userId: req.user.id,
      status: 'active',
      expirationDate: { $lt: today }
    }).sort({ expirationDate: 1 });

    const upcoming = await Product.find({
      userId: req.user.id,
      status: 'active',
      expirationDate: { $gte: today, $lte: threeDaysAhead }
    }).sort({ expirationDate: 1 });

    res.json({ expired, upcoming });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   POST /api/products
// @desc    Añadir un nuevo producto (o actualizar cantidad si ya existe con misma unidad)
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const { name, barcode, quantity, unit, expirationDate, category, imageUrl, nutriscore, brands } = req.body;

    let normalizedExpiration = null;
    if (expirationDate) {
      normalizedExpiration = new Date(expirationDate);
      if (!isNaN(normalizedExpiration.getTime())) {
        normalizedExpiration.setHours(0, 0, 0, 0);
      } else {
        normalizedExpiration = null;
      }
    }

    // Buscar si ya existe un producto activo con mismo barcode, misma unidad Y misma fecha de caducidad
     // Usamos una ventana de +/- 12 horas respecto a la medianoche UTC para cubrir desfases horarios (UTC vs Local)
     let existingProduct = null;
     if (normalizedExpiration) {
       const searchDate = new Date(normalizedExpiration); // UTC 00:00
       const startWindow = new Date(searchDate);
       startWindow.setHours(startWindow.getHours() - 12);
       
       const endWindow = new Date(searchDate);
       endWindow.setHours(endWindow.getHours() + 12);
 
       existingProduct = await Product.findOne({ 
         userId: req.user.id, 
         barcode, 
         unit: unit || 'ud',
         expirationDate: {
           $gte: startWindow,
           $lte: endWindow
         },
         status: 'active' 
       });
     }

    if (existingProduct) {
      // Si existe, sumamos la cantidad
      existingProduct.quantity += Number(quantity);
      // Opcional: Actualizar fecha caducidad si la nueva es más reciente? 
      // Por ahora mantenemos la lógica simple de sumar cantidad.
      // Si el usuario quiere gestionar caducidades diferentes, debería usar otra unidad o gestionarlo manual.
      // Pero la instrucción dice: "suma las cantidades en el mismo registro"
      
      const updatedProduct = await existingProduct.save();
      return res.status(200).json({ ...updatedProduct.toObject(), message: 'Producto actualizado (cantidad sumada)' });
    }

    // Si NO existe (o tiene diferente unidad), creamos uno nuevo
    const newProduct = new Product({
      userId: req.user.id,
      name,
      barcode,
      quantity,
      unit: unit || 'ud',
      expirationDate: normalizedExpiration || expirationDate,
      category,
      imageUrl,
      nutriscore,
      brands
    });

    const savedProduct = await newProduct.save();
    res.status(201).json(savedProduct);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// @route   GET /api/products/check/:barcode
// @desc    Verificar si existe un producto por código de barras
// @access  Private
router.get('/check/:barcode', auth, async (req, res) => {
  try {
    const products = await Product.find({ 
      userId: req.user.id, 
      barcode: req.params.barcode,
      status: 'active'
    });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   GET /api/products/:id
// @desc    Obtener un producto por ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, userId: req.user.id });
    if (!product) return res.status(404).json({ message: 'Producto no encontrado' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   PUT /api/products/:id
// @desc    Actualizar un producto
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      req.body,
      { new: true }
    );
    if (!updatedProduct) return res.status(404).json({ message: 'Producto no encontrado' });
    res.json(updatedProduct);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// @route   DELETE /api/products/:id
// @desc    Eliminar un producto
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!product) return res.status(404).json({ message: 'Producto no encontrado' });
    
    res.json({ message: 'Producto eliminado' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
