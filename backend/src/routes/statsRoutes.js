const express = require('express');
const router = express.Router();
const ConsumptionLog = require('../models/ConsumptionLog');
const auth = require('../middleware/auth');

// Registrar consumo o desperdicio
router.post('/log', auth, async (req, res) => {
  try {
    const { productId, productName, quantity, status, date } = req.body;
    
    const newLog = new ConsumptionLog({
      userId: req.user.id,
      productId,
      productName,
      quantity: quantity || 1,
      status, // 'consumed' or 'wasted'
      date: date || new Date()
    });

    await newLog.save();
    res.status(201).json(newLog);
  } catch (error) {
    console.error('Error logging consumption:', error);
    res.status(500).json({ message: 'Error al registrar estadísticas' });
  }
});

// Obtener estadísticas del dashboard
router.get('/dashboard', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    
    // Inicio del mes actual
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Inicio de esta semana (Lunes como ejemplo, o hace 7 días)
    // Para simplificar "esta semana", usaremos los últimos 7 días o el inicio de la semana natural.
    // El usuario pide "si ha salvado más de 10 productos esta semana".
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1)); // Lunes
    startOfWeek.setHours(0, 0, 0, 0);

    // 1. Datos del Mes Actual
    const monthLogs = await ConsumptionLog.find({
      userId,
      date: { $gte: startOfMonth }
    });

    const consumedMonth = monthLogs.filter(l => l.status === 'consumed').reduce((acc, curr) => acc + curr.quantity, 0);
    const wastedMonth = monthLogs.filter(l => l.status === 'wasted').reduce((acc, curr) => acc + curr.quantity, 0);
    const totalMonth = consumedMonth + wastedMonth;
    const utilizationPercentage = totalMonth > 0 ? (consumedMonth / totalMonth) * 100 : 0;

    // 2. Datos de la Semana Actual
    const weekLogs = monthLogs.filter(l => new Date(l.date) >= startOfWeek);
    const savedCountWeek = weekLogs.filter(l => l.status === 'consumed').reduce((acc, curr) => acc + curr.quantity, 0);

    // 3. Histórico últimas 4 semanas
    // Vamos a agrupar por semana.
    const fourWeeksAgo = new Date();
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
    
    const historyLogs = await ConsumptionLog.find({
      userId,
      date: { $gte: fourWeeksAgo }
    });

    // Agrupar logs por semana relativa
    // Esto es una simplificación, agrupando en buckets de 7 días desde hoy hacia atrás o por número de semana
    const weeklyHistory = [];
    for (let i = 0; i < 4; i++) {
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - ((i + 1) * 7));
        weekStart.setHours(0,0,0,0);
        
        const weekEnd = new Date(now);
        weekEnd.setDate(weekEnd.getDate() - (i * 7));
        weekEnd.setHours(23,59,59,999);

        const logsInPeriod = historyLogs.filter(l => {
            const d = new Date(l.date);
            return d >= weekStart && d <= weekEnd;
        });

        const saved = logsInPeriod.filter(l => l.status === 'consumed').reduce((acc, curr) => acc + curr.quantity, 0);
        const wasted = logsInPeriod.filter(l => l.status === 'wasted').reduce((acc, curr) => acc + curr.quantity, 0);

        weeklyHistory.unshift({
            label: `Semana ${4-i}`, // Semana 1 es la más antigua
            saved,
            wasted
        });
    }

    res.json({
        savedCountMonth: consumedMonth,
        utilizationPercentage,
        savedCountWeek,
        weeklyHistory
    });

  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Error al obtener estadísticas' });
  }
});

module.exports = router;
