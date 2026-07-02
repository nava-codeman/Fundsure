const localDb = require('./db-local');

let firestoreDb = null;
try {
  const { db } = require('./firebase');
  if (db) firestoreDb = db;
} catch {}

const USE_FIRESTORE = !!(process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_PRIVATE_KEY !== 'your-firebase-private-key' && firestoreDb);

class DB {
  _collection(name) {
    return firestoreDb.collection(name);
  }

  async create(collection, data) {
    if (USE_FIRESTORE) {
      const docRef = this._collection(collection).doc();
      const doc = { id: docRef.id, ...data, createdAt: new Date().toISOString() };
      await docRef.set(doc);
      return doc;
    }
    return localDb.create(collection, data);
  }

  async findById(collection, id) {
    if (USE_FIRESTORE) {
      const snap = await this._collection(collection).doc(id).get();
      return snap.exists ? { id: snap.id, ...snap.data() } : null;
    }
    return localDb.findById(collection, id);
  }

  async find(collection, filter = {}) {
    if (USE_FIRESTORE) {
      let query = this._collection(collection);
      Object.entries(filter).forEach(([key, value]) => {
        query = query.where(key, '==', value);
      });
      const snap = await query.get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    return localDb.find(collection, filter);
  }

  async findOne(collection, filter) {
    if (USE_FIRESTORE) {
      const results = await this.find(collection, filter);
      return results.length > 0 ? results[0] : null;
    }
    return localDb.findOne(collection, filter);
  }

  async update(collection, id, data) {
    if (USE_FIRESTORE) {
      const updates = { ...data, updatedAt: new Date().toISOString() };
      await this._collection(collection).doc(id).update(updates);
      return this.findById(collection, id);
    }
    return localDb.update(collection, id, data);
  }

  async delete(collection, id) {
    if (USE_FIRESTORE) {
      await this._collection(collection).doc(id).delete();
      return true;
    }
    return localDb.delete(collection, id);
  }

  async deleteAll(collection) {
    if (USE_FIRESTORE) {
      const snap = await this._collection(collection).get();
      const batch = firestoreDb.batch();
      snap.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();
      return true;
    }
    return localDb.deleteAll(collection);
  }

  async aggregate(collection, pipeline) {
    if (USE_FIRESTORE) {
      let items = await this.find(collection, {});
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
    return localDb.aggregate(collection, pipeline);
  }
}

module.exports = new DB();
