const { DatabaseSync } = require('node:sqlite');

function normalizeParamValue(value) {
  if (value === undefined) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value instanceof Date) return value.toISOString();
  return value;
}

function normalizeParams(params) {
  if (!params) return [];
  if (Array.isArray(params)) {
    return params.map(normalizeParamValue);
  }
  const normalized = {};
  for (const [key, value] of Object.entries(params)) {
    normalized[key] = normalizeParamValue(value);
  }
  return normalized;
}

function normalizeError(err) {
  if (err && !err.code && typeof err.message === 'string') {
    if (err.message.includes('constraint failed')) {
      err.code = 'SQLITE_CONSTRAINT';
    }
  }
  return err;
}

class Database {
  constructor(filename, mode, callback) {
    let cb = callback;
    if (typeof mode === 'function') {
      cb = mode;
    }

    this.filename = filename;

    try {
      this._db = new DatabaseSync(filename);
      if (cb) {
        queueMicrotask(() => cb(null));
      }
    } catch (err) {
      if (cb) {
        queueMicrotask(() => cb(err));
      } else {
        throw err;
      }
    }
  }

  serialize(fn) {
    if (typeof fn === 'function') {
      fn();
    }
  }

  _execute(method, sql, params, callback) {
    let actualParams = params;
    let cb = callback;
    if (typeof actualParams === 'function') {
      cb = actualParams;
      actualParams = [];
    }

    try {
      const normalized = normalizeParams(actualParams);
      const hasParams = Array.isArray(normalized)
        ? normalized.length > 0
        : Object.keys(normalized).length > 0;

      if (method === 'run' && !hasParams && sql.includes(';')) {
        this._db.exec(sql);
        if (cb) cb.call({ lastID: 0, changes: 0 }, null);
        return;
      }

      const stmt = this._db.prepare(sql);
      const invoke = (fn) =>
        Array.isArray(normalized) ? fn.apply(stmt, normalized) : fn.call(stmt, normalized);

      if (method === 'run') {
        const info = invoke(stmt.run);
        const context = {
          lastID: Number(info.lastInsertRowid || 0),
          changes: Number(info.changes || 0),
        };
        if (cb) cb.call(context, null);
      } else if (method === 'get') {
        const row = invoke(stmt.get);
        if (cb) cb.call(this, null, row);
      } else {
        const rows = invoke(stmt.all);
        if (cb) cb.call(this, null, rows);
      }
    } catch (err) {
      if (cb) cb(normalizeError(err));
    }
  }

  run(sql, params, cb) {
    this._execute('run', sql, params, cb);
    return this;
  }

  get(sql, params, cb) {
    this._execute('get', sql, params, cb);
    return this;
  }

  all(sql, params, cb) {
    this._execute('all', sql, params, cb);
    return this;
  }

  close(cb) {
    try {
      if (this._db && this._db.isOpen) {
        this._db.close();
      }
      if (cb) cb(null);
    } catch (err) {
      if (cb) cb(err);
    }
  }
}

module.exports = {
  OPEN_READONLY: 1,
  OPEN_READWRITE: 2,
  OPEN_CREATE: 4,
  Database,
};
