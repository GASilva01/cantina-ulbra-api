const express = require('express');
const controller = require('../controllers/pedidosController');
const router = express.Router();
router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.delete('/:id', controller.remove);
module.exports = router;
