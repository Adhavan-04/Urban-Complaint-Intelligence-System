const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAllUsers,
  updateUserRole,
  deleteUser,
  getAnalytics,
  recalculatePriorities
} = require('../controllers/admin.controller');
const { protect, adminOnly } = require('../middleware/auth.middleware');

// All routes require admin access
router.use(protect);
router.use(adminOnly);

// Dashboard and analytics
router.get('/stats', getDashboardStats);
router.get('/analytics', getAnalytics);

// User management
router.get('/users', getAllUsers);
router.put('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);

// System operations
router.post('/recalculate-priorities', recalculatePriorities);

module.exports = router;
