const express = require('express');
const controller = require('../controllers/relatoriosController');
const router = express.Router();
router.get('/vendas-por-categoria', controller.salesByCategory);
router.get('/top-produtos', controller.topProducts);
router.get('/faturamento', controller.revenue);
module.exports = router;
