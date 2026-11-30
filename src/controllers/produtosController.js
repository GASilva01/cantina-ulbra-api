const db = require('../database/connection');

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
function normalizeProduct(row) {
  return { ...row, preco: Number(row.preco), ativo: Boolean(row.ativo) };
}
function isNonEmptyString(value) { return typeof value === 'string' && value.trim().length > 0; }
function validateProduct(body, { requireActive }) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Envie um objeto JSON.';
  if (!isNonEmptyString(body.nome) || body.nome.trim().length > 80) return 'nome é obrigatório e deve ter até 80 caracteres.';
  if (!isNonEmptyString(body.categoria) || body.categoria.trim().length > 30) return 'categoria é obrigatória e deve ter até 30 caracteres.';
  const price = body.preco;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0 || price > 999999.99) return 'preco deve ser um número entre 0 e 999999.99.';
  if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-7) return 'preco deve ter no máximo duas casas decimais.';
  if (!Number.isSafeInteger(body.estoque) || body.estoque < 0) return 'estoque deve ser um inteiro não negativo.';
  if (requireActive && typeof body.ativo !== 'boolean') return 'ativo deve ser true ou false.';
  if (body.ativo !== undefined && typeof body.ativo !== 'boolean') return 'ativo deve ser true ou false.';
  return null;
}
function productValues(body, { defaultActive = true } = {}) {
  return { nome: body.nome.trim(), categoria: body.categoria.trim(), preco: body.preco.toFixed(2), estoque: body.estoque, ativo: body.ativo === undefined ? defaultActive : body.ativo };
}
function handleError(res, error) {
  if (error.status) return res.status(error.status).json({ erro: error.message });
  if (error.code === 'SQLITE_CONSTRAINT' && /unique/i.test(error.message)) return res.status(409).json({ erro: 'Já existe um produto com esse nome.' });
  console.error(error);
  return res.status(500).json({ erro: 'Erro interno ao processar a solicitação.' });
}
function httpError(status, message) { const error = new Error(message); error.status = status; return error; }

exports.list = async function list(req, res) {
  try {
    const query = db('produtos').select('id', 'nome', 'categoria', 'preco', 'estoque', 'ativo');
    if (req.query.categoria !== undefined) query.where('categoria', req.query.categoria);
    if (req.query.ativo !== undefined) {
      if (!['true', 'false'].includes(req.query.ativo)) return res.status(400).json({ erro: 'O filtro ativo deve ser true ou false.' });
      query.where('ativo', req.query.ativo === 'true');
    }
    const produtos = await query.orderBy('id', 'asc');
    return res.status(200).json(produtos.map(normalizeProduct));
  } catch (error) { return handleError(res, error); }
};

exports.getById = async function getById(req, res) {
  try {
    const id = parseId(req.params.id);
    const produto = id === null ? null : await db('produtos').select('id', 'nome', 'categoria', 'preco', 'estoque', 'ativo').where({ id }).first();
    if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });
    return res.status(200).json(normalizeProduct(produto));
  } catch (error) { return handleError(res, error); }
};

exports.create = async function create(req, res) {
  try {
    const validationError = validateProduct(req.body, { requireActive: false });
    if (validationError) return res.status(400).json({ erro: validationError });
    const values = productValues(req.body);
    const duplicate = await db('produtos').select('id').where({ nome: values.nome }).first();
    if (duplicate) return res.status(409).json({ erro: 'Já existe um produto com esse nome.' });
    const [id] = await db('produtos').insert(values);
    const produto = await db('produtos').select('id', 'nome', 'categoria', 'preco', 'estoque', 'ativo').where({ id }).first();
    return res.status(201).json(normalizeProduct(produto));
  } catch (error) { return handleError(res, error); }
};

exports.update = async function update(req, res) {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json({ erro: 'Produto não encontrado.' });
    const validationError = validateProduct(req.body, { requireActive: true });
    if (validationError) return res.status(400).json({ erro: validationError });
    const existing = await db('produtos').select('id').where({ id }).first();
    if (!existing) return res.status(404).json({ erro: 'Produto não encontrado.' });
    const values = productValues(req.body, { defaultActive: false });
    const duplicate = await db('produtos').select('id').where({ nome: values.nome }).whereNot({ id }).first();
    if (duplicate) return res.status(409).json({ erro: 'Já existe outro produto com esse nome.' });
    await db('produtos').where({ id }).update(values);
    const produto = await db('produtos').select('id', 'nome', 'categoria', 'preco', 'estoque', 'ativo').where({ id }).first();
    return res.status(200).json(normalizeProduct(produto));
  } catch (error) { return handleError(res, error); }
};

exports.remove = async function remove(req, res) {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json({ erro: 'Produto não encontrado.' });
    const produto = await db('produtos').select('id').where({ id }).first();
    if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });
    const pedidoVinculado = await db('pedidos').select('id').where({ produto_id: id }).first();
    if (pedidoVinculado) return res.status(409).json({ erro: 'Produto não pode ser removido porque possui pedidos vinculados.' });
    await db('produtos').where({ id }).del();
    return res.status(204).end();
  } catch (error) { return handleError(res, error); }
};
