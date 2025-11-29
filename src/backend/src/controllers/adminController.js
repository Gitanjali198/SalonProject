const prisma = require('../config/prisma');

/**
 * POST /api/admin/make-admin/:userId
 * Auth required.
 * Bootstrap logic: if there are no admins yet, any authenticated user may promote the first admin.
 * Otherwise, only an existing admin may promote others.
 */
const makeAdmin = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId is required in params' });
    }

    // Ensure target user exists
    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      return res.status(404).json({ success: false, message: 'Target user not found' });
    }

    // Count current admins
    const adminCount = await prisma.user.count({ where: { role: 'admin' } });

    // If at least one admin exists, only an admin can promote
    if (adminCount > 0) {
      if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Admin privileges required' });
      }
    }

    // Promote target
    const updated = await prisma.user.update({ where: { id: userId }, data: { role: 'admin' } });

    return res.json({
      success: true,
      message: `User ${updated.email} is now an admin`,
      user: {
        id: updated.id,
        name: `${updated.firstName} ${updated.lastName}`,
        email: updated.email,
        role: updated.role,
      }
    });
  } catch (err) {
    console.error('makeAdmin error:', err);
    return res.status(500).json({ success: false, message: 'Failed to promote user' });
  }
};

module.exports = { makeAdmin };

/**
 * GET /api/admin/users
 * Requires admin. Returns a paginated list of users with basic fields.
 */
const listUsers = async (req, res) => {
  try {
    // Only admins can view all users
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin privileges required' });
    }

    const take = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const skip = Math.max(0, parseInt(req.query.offset, 10) || 0);

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          age: true,
          gender: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        }
      }),
      prisma.user.count(),
    ]);

    return res.json({ success: true, data: users, total, skip, take });
  } catch (err) {
    console.error('listUsers error:', err);
    return res.status(500).json({ success: false, message: 'Failed to list users' });
  }
};

module.exports.listUsers = listUsers;
