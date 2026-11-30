const db = require('../database/connection');

function handleError(res, error) {
  console.error(error);
  return res.status(500).json({ erro: 'Erro interno ao gerar o relatório.' });
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

exports.salesByCategory = async function salesByCategory(req, res) {
  try {
    const rows = await db('pedidos')
      .join('produtos', 'pedidos.produto_id', 'produtos.id')
      .select('produtos.categoria')
      .sum({ total_vendido: 'pedidos.valor_total' })
      .sum({ quantidade_itens: 'pedidos.quantidade' })
      .count({ quantidade_pedidos: 'pedidos.id' })
      .groupBy('produtos.categoria')
      .orderBy('produtos.categoria', 'asc');
    return res.status(200).json(rows.map((row) => ({
      categoria: row.categoria,
      total_vendido: Number(Number(row.total_vendido || 0).toFixed(2)),
      quantidade_itens: Number(row.quantidade_itens || 0),
      quantidade_pedidos: Number(row.quantidade_pedidos || 0),
    })));
  } catch (error) { return handleError(res, error); }
};

exports.topProducts = async function topProducts(req, res) {
  try {
    const rows = await db('pedidos')
      .join('produtos', 'pedidos.produto_id', 'produtos.id')
      .select('produtos.id as produto_id', 'produtos.nome as produto_nome')
      .sum({ total_itens_vendidos: 'pedidos.quantidade' })
      .sum({ total_vendido: 'pedidos.valor_total' })
      .groupBy('produtos.id', 'produtos.nome')
      .orderBy('total_itens_vendidos', 'desc')
      .orderBy('produtos.nome', 'asc')
      .limit(5);
    return res.status(200).json(rows.map((row) => ({
      produto_id: row.produto_id,
      produto_nome: row.produto_nome,
      total_itens_vendidos: Number(row.total_itens_vendidos || 0),
      total_vendido: Number(Number(row.total_vendido || 0).toFixed(2)),
    })));
  } catch (error) { return handleError(res, error); }
};

exports.revenue = async function revenue(req, res) {
  try {
    const { data_inicio: dataInicio, data_fim: dataFim } = req.query;
    if (!validDate(dataInicio) || !validDate(dataFim) || dataInicio > dataFim) {
      return res.status(400).json({ erro: 'Informe data_inicio e data_fim no formato YYYY-MM-DD, com início menor ou igual ao fim.' });
    }
    const row = await db('pedidos')
      .whereBetween('created_at', [`${dataInicio}T00:00:00.000Z`, `${dataFim}T23:59:59.999Z`])
      .sum({ faturamento: 'valor_total' }).first();
    return res.status(200).json({
      data_inicio: dataInicio,
      data_fim: dataFim,
      faturamento: Number(Number(row.faturamento || 0).toFixed(2)),
    });
  } catch (error) { return handleError(res, error); }
};
