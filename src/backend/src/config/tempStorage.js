// Temporary in-memory storage for development when MongoDB is not available
const users = new Map();

const tempStorage = {
  // Find user by email
  findUserByEmail: (email) => {
    for (let user of users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return null;
  },

  // Save user
  saveUser: (userData) => {
    const id = Date.now().toString();
    const user = {
      _id: id,
      id: id,
      ...userData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    users.set(id, user);
    return user;
  },

  // Find user by ID
  findUserById: (id) => {
    return users.get(id) || null;
  },

  // Update user
  updateUser: (id, updates) => {
    const user = users.get(id);
    if (user) {
      const updatedUser = {
        ...user,
        ...updates,
        updatedAt: new Date()
      };
      users.set(id, updatedUser);
      return updatedUser;
    }
    return null;
  },

  // Get all users (for debugging)
  getAllUsers: () => {
    return Array.from(users.values());
  }
};

module.exports = tempStorage;
