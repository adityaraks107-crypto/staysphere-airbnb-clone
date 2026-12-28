const { Sequelize } = require('sequelize');
const config = require('./env');

const baseOptions = {
  dialect: config.database.dialect,
  logging: config.nodeEnv === 'development' ? (sql) => console.debug(sql) : false,
  define: {
    underscored: true,
    timestamps: true,
  },
};

let sequelize;

if (config.database.dialect === 'sqlite') {
  sequelize = new Sequelize({
    ...baseOptions,
    dialectModule: require('./nodeSqliteAdapter'),
    storage: config.isTest ? ':memory:' : config.database.storage,
  });
} else {
  const pgOptions = {
    ...baseOptions,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  };

  if (config.database.ssl) {
    pgOptions.dialectOptions = {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    };
  }

  sequelize = config.database.url
    ? new Sequelize(config.database.url, pgOptions)
    : new Sequelize(
        config.database.name,
        config.database.user,
        config.database.password,
        {
          ...pgOptions,
          host: config.database.host,
          port: config.database.port,
        }
      );
}

/**
 * Verify database connectivity and optionally sync models in non-production environments.
 */
async function connectDatabase({ sync = false, alter = false } = {}) {
  await sequelize.authenticate();
  if (sync) {
    await sequelize.sync({ alter });
  }
}

module.exports = {
  sequelize,
  connectDatabase,
};
