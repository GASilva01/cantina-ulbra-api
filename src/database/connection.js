const knex = require('knex');
const config = require('../../knexfile');
const environment = process.env.NODE_ENV || 'development';
if (!config[environment]) throw new Error(`Configuração Knex não encontrada para o ambiente "${environment}".`);
module.exports = knex(config[environment]);
