# Cantina ULBRA API

Back-end REST para controlar produtos, pedidos e vendas da cantina do campus. O projeto usa Express, Knex, SQLite, migrations, seeds, regras de negócio e transações.

## Integrante

- Gabriel Alves da Silva — Universidade Luterana do Brasil (ULBRA), Análise e Desenvolvimento de Sistemas.
- Segundo integrante da dupla: não informado.

## Tecnologias

- Node.js 18 ou superior
- Express 5
- Knex 3
- SQLite3

## Instalação e execução

Na raiz do projeto, execute:

```bash
npm install
npx knex --knexfile knexfile.js migrate:latest
npx knex --knexfile knexfile.js seed:run
npm start
```

O servidor inicia em http://localhost:3000. Defina PORT para usar outra porta. O banco SQLite fica em src/database/cantina.sqlite3 e é recriado pelas migrations e seeds.

## Banco de dados

### produtos

| Campo | Regra |
| --- | --- |
| id | Chave primária autoincremental |
| nome | Obrigatório, único, até 80 caracteres |
| categoria | Obrigatória, até 30 caracteres |
| preco | Decimal obrigatório com duas casas |
| estoque | Inteiro obrigatório, nunca negativo |
| ativo | Booleano, padrão true |

### pedidos

| Campo | Regra |
| --- | --- |
| id | Chave primária autoincremental |
| aluno_nome | Obrigatório, até 100 caracteres |
| produto_id | Chave estrangeira para produtos.id |
| quantidade | Inteiro obrigatório, mínimo 1 |
| valor_total | Calculado pelo preço do produto no banco vezes a quantidade |
| created_at, updated_at | Timestamps do pedido |

O seed cria seis produtos em três categorias e cinco pedidos em datas diferentes. Para evitar duplicação, limpa primeiro os pedidos e depois os produtos.

## Endpoints

Todas as rotas usam o prefixo /api e retornam JSON, exceto respostas 204 sem corpo.

| Método | Rota | Descrição e exemplo |
| --- | --- | --- |
| GET | /api/produtos?categoria=Bebidas&ativo=true | Lista produtos com filtros opcionais. Ex.: GET /api/produtos?ativo=true → 200 com lista de produtos. |
| GET | /api/produtos/:id | Busca produto. Ex.: GET /api/produtos/1 → 200 com Café coado. |
| POST | /api/produtos | Cria produto; ativo começa true. Ex.: {"nome":"Água mineral","categoria":"Bebidas","preco":4.5,"estoque":30} → 201 com produto criado. Nome duplicado: 409. |
| PUT | /api/produtos/:id | Atualiza produto. Ex.: {"nome":"Água mineral","categoria":"Bebidas","preco":5,"estoque":25,"ativo":false} → 200. |
| DELETE | /api/produtos/:id | Remove produto sem pedidos associados → 204; com histórico → 409. |
| GET | /api/pedidos?limit=10&offset=0&aluno_nome=Ana | Lista pedidos paginados com produto_nome via join. limit (1–100) e offset são obrigatórios. |
| GET | /api/pedidos/:id | Busca pedido e produto_nome. Ex.: GET /api/pedidos/1 → 200. |
| POST | /api/pedidos | Cria pedido se produto ativo e estoque disponível. Ex.: {"aluno_nome":"Ana Souza","produto_id":1,"quantidade":2} → 201. |
| DELETE | /api/pedidos/:id | Exclui pedido e devolve quantidade ao estoque → 204. |
| GET | /api/relatorios/vendas-por-categoria | Soma valor vendido, unidades e pedidos por categoria. |
| GET | /api/relatorios/top-produtos | Retorna até cinco produtos mais vendidos por quantidade. |
| GET | /api/relatorios/faturamento?data_inicio=2026-11-24&data_fim=2026-11-28 | Faturamento no período inclusivo informado. |

Exemplos com curl:

```bash
curl -X POST http://localhost:3000/api/produtos -H "Content-Type: application/json" -d '{"nome":"Água mineral","categoria":"Bebidas","preco":4.5,"estoque":30}'
curl -X POST http://localhost:3000/api/pedidos -H "Content-Type: application/json" -d '{"aluno_nome":"Ana Souza","produto_id":1,"quantidade":2}'
```

## Regras de negócio e transação

- O preço é lido da tabela produtos; o campo valor_total enviado pelo cliente é ignorado.
- Pedido exige produto existente, ativo e estoque suficiente. Estoque insuficiente retorna 409; produto inativo retorna 400.
- Criar pedido reduz estoque. Excluir pedido devolve a quantidade.
- Produto com pedidos associados não pode ser removido (409).
- As consultas usam Query Builder do Knex e parâmetros vinculados.

O POST /api/pedidos usa db.transaction(): consulta e valida o produto, decrementa o estoque com atualização condicional, calcula o total e insere o pedido. Se uma etapa falhar, ocorre rollback. O DELETE /api/pedidos também executa devolução do estoque e remoção do pedido na mesma transação.

## Respostas HTTP

As rotas retornam 200, 201, 204, 400, 404, 409 ou 500 conforme o resultado. Rotas inexistentes retornam 404 em JSON e erros inesperados retornam 500 controlado.
