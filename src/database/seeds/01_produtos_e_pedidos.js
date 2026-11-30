exports.seed = async function seed(knex) {
  await knex('pedidos').del();
  await knex('produtos').del();
  await knex('produtos').insert([
    { id: 1, nome: 'Café coado', categoria: 'Bebidas', preco: 5.00, estoque: 38, ativo: true },
    { id: 2, nome: 'Suco de laranja', categoria: 'Bebidas', preco: 8.50, estoque: 24, ativo: true },
    { id: 3, nome: 'Pão de queijo', categoria: 'Lanches', preco: 6.00, estoque: 27, ativo: true },
    { id: 4, nome: 'Sanduíche natural', categoria: 'Lanches', preco: 14.90, estoque: 16, ativo: true },
    { id: 5, nome: 'Brownie', categoria: 'Doces', preco: 9.00, estoque: 20, ativo: true },
    { id: 6, nome: 'Chá gelado', categoria: 'Bebidas', preco: 7.50, estoque: 19, ativo: false },
  ]);
  await knex('pedidos').insert([
    { aluno_nome: 'Ana Souza', produto_id: 1, quantidade: 2, valor_total: 10.00, created_at: '2026-11-24T12:10:00.000Z', updated_at: '2026-11-24T12:10:00.000Z' },
    { aluno_nome: 'Bruno Lima', produto_id: 3, quantidade: 1, valor_total: 6.00, created_at: '2026-11-25T13:20:00.000Z', updated_at: '2026-11-25T13:20:00.000Z' },
    { aluno_nome: 'Carla Nunes', produto_id: 2, quantidade: 2, valor_total: 17.00, created_at: '2026-11-26T14:30:00.000Z', updated_at: '2026-11-26T14:30:00.000Z' },
    { aluno_nome: 'Diego Alves', produto_id: 4, quantidade: 1, valor_total: 14.90, created_at: '2026-11-27T15:40:00.000Z', updated_at: '2026-11-27T15:40:00.000Z' },
    { aluno_nome: 'Eva Martins', produto_id: 5, quantidade: 2, valor_total: 18.00, created_at: '2026-11-28T16:50:00.000Z', updated_at: '2026-11-28T16:50:00.000Z' },
  ]);
};
