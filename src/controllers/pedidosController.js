const db = require('../database/connection');

function httpError(status, message) { const error = new Error(message); error.status = status; return error; }
function parseId(value) { const id = Number(value); return Number.isSafeInteger(id) && id > 0 ? id : null; }
function parsePositiveInteger(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}
function handleError(res, error) {
  if (error.status) return res.status(error.status).json({ erro: error.message });
  console.error(error);
  return res.status(500).json({ erro: 'Erro interno ao processar a solicitação.' });
}
function validateOrder(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Envie um objeto JSON.';
  if (typeof body.aluno_nome !== 'string' || body.aluno_nome.trim() === '' || body.aluno_nome.trim().length > 100) return 'aluno_nome é obrigatório e deve ter até 100 caracteres.';
  if (!Number.isSafeInteger(body.produto_id) || body.produto_id < 1) return 'produto_id deve ser um inteiro positivo.';
  if (!Number.isSafeInteger(body.quantidade) || body.quantidade < 1) return 'quantidade deve ser um inteiro maior ou igual a 1.';
  return null;
}
function normalizeOrder(row) {
  return { ...row, quantidade: Number(row.quantidade), valor_total: Number(Number(row.valor_total).toFixed(2)) };
}

exports.list = async function list(req, res) {
  try {
    const limit = parsePositiveInteger(req.query.limit);
    const offsetText = req.query.offset;
    const offset = typeof offsetText === 'string' && /^\d+$/.test(offsetText) ? Number(offsetText) : null;
    if (limit === null || limit < 1 || limit > 100 || offset === null || !Number.isSafeInteger(offset)) {
      return res.status(400).json({ erro: 'Informe limit (1 a 100) e offset (inteiro maior ou igual a 0).' });
    }
    const query = db('pedidos').join('produtos', 'pedidos.produto_id', 'produtos.id').select(
      'pedidos.id', 'pedidos.aluno_nome', 'pedidos.produto_id', 'produtos.nome as produto_nome',
      'pedidos.quantidade', 'pedidos.valor_total', 'pedidos.created_at', 'pedidos.updated_at',
    );
    if (typeof req.query.aluno_nome === 'string' && req.query.aluno_nome.trim() !== '') query.where('pedidos.aluno_nome', 'like', '%' + req.query.aluno_nome.trim() + '%');
    const pedidos = await query.orderBy('pedidos.created_at', 'desc').limit(limit).offset(offset);
    return res.status(200).json(pedidos.map(normalizeOrder));
  } catch (error) { return handleError(res, error); }
};

exports.getById = async function getById(req, res) {
  try {
    const id = parseId(req.params.id);
    const pedido = id === null ? null : await db('pedidos').join('produtos', 'pedidos.produto_id', 'produtos.id').select(
      'pedidos.id', 'pedidos.aluno_nome', 'pedidos.produto_id', 'produtos.nome as produto_nome',
      'pedidos.quantidade', 'pedidos.valor_total', 'pedidos.created_at', 'pedidos.updated_at',
    ).where('pedidos.id', id).first();
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    return res.status(200).json(normalizeOrder(pedido));
  } catch (error) { return handleError(res, error); }
};

exports.create = async function create(req, res) {
  try {
    const validationError = validateOrder(req.body);
    if (validationError) return res.status(400).json({ erro: validationError });
    const pedido = await db.transaction(async (trx) => {
      const produto = await trx('produtos').select('id', 'preco', 'estoque', 'ativo').where({ id: req.body.produto_id }).first();
      if (!produto) throw httpError(404, 'Produto não encontrado.');
      if (!Boolean(produto.ativo)) throw httpError(400, 'Produto inativo não pode ser vendido.');
      if (produto.estoque < req.body.quantidade) throw httpError(409, 'Estoque insuficiente para a quantidade solicitada.');
      const estoqueAtualizado = await trx('produtos').where({ id: produto.id }).andWhere('estoque', '>=', req.body.quantidade)
        .update({ estoque: trx.raw('estoque - ?', [req.body.quantidade]) });
      if (estoqueAtualizado !== 1) throw httpError(409, 'Estoque insuficiente para a quantidade solicitada.');
      const precoEmCentavos = Math.round(Number(produto.preco) * 100);
      const valorTotal = ((precoEmCentavos * req.body.quantidade) / 100).toFixed(2);
      const now = new Date().toISOString();
      const [id] = await trx('pedidos').insert({ aluno_nome: req.body.aluno_nome.trim(), produto_id: produto.id,
        quantidade: req.body.quantidade, valor_total: valorTotal, created_at: now, updated_at: now });
      return trx('pedidos').select('id', 'aluno_nome', 'produto_id', 'quantidade', 'valor_total', 'created_at', 'updated_at').where({ id }).first();
    });
    return res.status(201).json(normalizeOrder(pedido));
  } catch (error) { return handleError(res, error); }
};

exports.remove = async function remove(req, res) {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    await db.transaction(async (trx) => {
      const pedido = await trx('pedidos').select('id', 'produto_id', 'quantidade').where({ id }).first();
      if (!pedido) throw httpError(404, 'Pedido não encontrado.');
      await trx('produtos').where({ id: pedido.produto_id }).update({ estoque: trx.raw('estoque + ?', [pedido.quantidade]) });
      await trx('pedidos').where({ id }).del();
    });
    return res.status(204).end();
  } catch (error) { return handleError(res, error); }
};
