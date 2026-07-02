const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data', 'store');

class LocalDB {
  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  _getFilePath(collection) {
    return path.join(DATA_DIR, `${collection}.json`);
  }

  _readCollection(collection) {
    const filePath = this._getFilePath(collection);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, '[]', 'utf-8');
      return [];
    }
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data || '[]');
  }

  _writeCollection(collection, data) {
    fs.writeFileSync(this._getFilePath(collection), JSON.stringify(data, null, 2), 'utf-8');
  }

  _generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  async create(collection, data) {
    const items = this._readCollection(collection);
    const doc = { id: this._generateId(), ...data, createdAt: new Date().toISOString() };
    items.push(doc);
    this._writeCollection(collection, items);
    return doc;
  }

  async findById(collection, id) {
    const items = this._readCollection(collection);
    return items.find(item => item.id === id) || null;
  }

  async find(collection, filter = {}) {
    let items = this._readCollection(collection);
    if (Object.keys(filter).length > 0) {
      items = items.filter(item =>
        Object.entries(filter).every(([key, value]) => item[key] === value)
      );
    }
    return items;
  }

  async findOne(collection, filter) {
    const items = await this.find(collection, filter);
    return items.length > 0 ? items[0] : null;
  }

  async update(collection, id, data) {
    const items = this._readCollection(collection);
    const index = items.findIndex(item => item.id === id);
    if (index === -1) return null;
    items[index] = { ...items[index], ...data, updatedAt: new Date().toISOString() };
    this._writeCollection(collection, items);
    return items[index];
  }

  async delete(collection, id) {
    const items = this._readCollection(collection);
    const index = items.findIndex(item => item.id === id);
    if (index === -1) return false;
    items.splice(index, 1);
    this._writeCollection(collection, items);
    return true;
  }

  async aggregate(collection, pipeline) {
    let items = this._readCollection(collection);
    for (const stage of pipeline) {
      if (stage.$match) {
        items = items.filter(item =>
          Object.entries(stage.$match).every(([key, value]) => item[key] === value)
        );
      }
      if (stage.$group) {
        const groups = {};
        for (const item of items) {
          const key = typeof stage.$group._id === 'function'
            ? stage.$group._id(item)
            : item[stage.$group._id];
          if (!groups[key]) groups[key] = {};
          for (const [k, v] of Object.entries(stage.$group)) {
            if (k === '_id') continue;
            if (v.$sum) groups[key][k] = (groups[key][k] || 0) + (item[v.$sum] || 0);
            if (v.$count) groups[key][k] = (groups[key][k] || 0) + 1;
          }
        }
        items = Object.entries(groups).map(([key, val]) => ({ _id: key, ...val }));
      }
      if (stage.$sort) {
        const [key, order] = Object.entries(stage.$sort)[0];
        items.sort((a, b) => (a[key] > b[key] ? 1 : -1) * order);
      }
      if (stage.$limit) {
        items = items.slice(0, stage.$limit);
      }
    }
    return items;
  }
}

module.exports = new LocalDB();
