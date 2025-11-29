const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');

// Simple in-memory Prisma mock to avoid any real DB writes during workflow testing.
// Enable by setting env: USE_IN_MEMORY=true
const useInMemory = String(process.env.USE_IN_MEMORY || '').toLowerCase() === 'true';

function createInMemoryPrisma() {
  // In-memory storage
  /** @type {Array<any>} */
  const users = [];

  // Seed a default admin for testing login/admin flows
  const seedAdmin = () => {
    const email = 'admin@example.com';
    if (!users.find(u => u.email === email)) {
      const now = new Date();
      users.push({
        id: randomUUID(),
        firstName: 'Admin',
        lastName: 'User',
        email,
        // default password: admin123
        password: bcrypt.hashSync('admin123', 10),
        phone: null,
        age: null,
        gender: null,
        role: 'admin',
        createdAt: now,
        updatedAt: now,
      });
    }
  };
  seedAdmin();

  // Minimal helper to emulate Prisma select
  const applySelect = (obj, select) => {
    if (!select) return obj;
    const out = {};
    for (const key of Object.keys(select)) {
      if (select[key]) out[key] = obj[key];
    }
    return out;
  };

  const api = {
    user: {
      async findUnique({ where, select } = {}) {
        let found;
        if (where?.id) {
          found = users.find(u => u.id === where.id);
        } else if (where?.email) {
          const email = String(where.email).toLowerCase();
          found = users.find(u => u.email.toLowerCase() === email);
        }
        return found ? applySelect(found, select) : null;
      },

      async create({ data, select } = {}) {
        const now = new Date();
        const record = {
          id: randomUUID(),
          firstName: data.firstName || null,
          lastName: data.lastName || null,
          email: data.email,
          password: data.password,
          phone: data.phone ?? null,
          age: typeof data.age === 'number' ? data.age : null,
          gender: data.gender ?? null,
          role: data.role || 'user',
          createdAt: now,
          updatedAt: now,
        };
        users.push(record);
        return applySelect(record, select);
      },

      async update({ where, data, select } = {}) {
        const idx = users.findIndex(u => u.id === where.id);
        if (idx === -1) throw new Error('Record to update not found');
        users[idx] = {
          ...users[idx],
          ...data,
          updatedAt: new Date(),
        };
        return applySelect(users[idx], select);
      },

      async findMany({ skip = 0, take = 25, orderBy, select } = {}) {
        let list = [...users];
        // very basic orderBy support: { createdAt: 'desc' | 'asc' }
        if (orderBy && orderBy.createdAt) {
          const dir = String(orderBy.createdAt).toLowerCase();
          list.sort((a, b) => (dir === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
        }
        const sliced = list.slice(skip, skip + take);
        return sliced.map(u => applySelect(u, select));
      },

      async count({ where } = {}) {
        if (where?.role) {
          return users.filter(u => u.role === where.role).length;
        }
        return users.length;
      },
    },
  };

  return api;
}

let prisma;
if (useInMemory) {
  if (!global._prisma_in_memory) {
    global._prisma_in_memory = createInMemoryPrisma();
  }
  prisma = global._prisma_in_memory;
  console.warn('⚠️ Using IN-MEMORY Prisma mock. No data will be persisted.');
} else {
  if (!global._prisma) {
    global._prisma = new PrismaClient();
  }
  prisma = global._prisma;
}

module.exports = prisma;
