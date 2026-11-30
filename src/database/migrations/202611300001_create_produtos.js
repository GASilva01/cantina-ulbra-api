exports.up = async function up(knex) {
  await knex.schema.createTable('produtos', (table) => {
    table.increments('id').primary();
    table.string('nome', 80).notNullable().unique();
    table.string('categoria', 30).notNullable();
    table.decimal('preco', 8, 2).notNullable();
    table.integer('estoque').notNullable().defaultTo(0);
    table.boolean('ativo').notNullable().defaultTo(true);
    table.check('estoque >= 0', [], 'produtos_estoque_nao_negativo');
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('produtos');
};
