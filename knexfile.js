const path = require('node:path');

module.exports = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: path.join(__dirname, 'src', 'database', 'cantina.sqlite3'),
    },
    useNullAsDefault: true,
    migrations: {
      directory: path.join(__dirname, 'src', 'database', 'migrations'),
      tableName: 'knex_migrations',
    },
    seeds: {
      directory: path.join(__dirname, 'src', 'database', 'seeds'),
    },
    pool: {
      afterCreate(connection, done) {
        connection.run('PRAGMA foreign_keys = ON', (error) => done(error, connection));
      },
    },
  },
};
