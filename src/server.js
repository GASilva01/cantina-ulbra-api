const express = require('express');
const db = require('./database/connection');
const produtosRoutes = require('./routes/produtosRoutes');
const pedidosRoutes = require('./routes/pedidosRoutes');
const relatoriosRoutes = require('./routes/relatoriosRoutes');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use('/api/produtos', produtosRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/relatorios', relatoriosRoutes);

app.use((req, res) => {
  res.status(404).json({ erro: `Rota não encontrada: ${req.method} ${req.originalUrl}` });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') return res.status(400).json({ erro: 'Corpo JSON inválido.' });
  console.error(error);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
});

if (require.main === module) {
  app.listen(port, () => console.log(`Cantina ULBRA API disponível em http://localhost:${port}`));
}

module.exports = { app, db };
