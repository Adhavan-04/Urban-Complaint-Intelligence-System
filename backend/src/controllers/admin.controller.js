const Complaint = require('../models/Complaint');
const User = require('../models/User');
const priorityService = require('../services/priority.service');

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/admin/stats
 * @access  Private (Admin)
 */
const getDashboardStats = async (req, res) => {
  try {
    // Total complaints by status
    const totalComplaints = await Complaint.countDocuments();
    const pendingComplaints = await Complaint.countDocuments({ status: 'pending' });
    const verifiedComplaints = await Complaint.countDocuments({ status: 'verified' });
    const inProgressComplaints = await Complaint.countDocuments({ status: 'in-progress' });
    const resolvedComplaints = await Complaint.countDocuments({ status: 'resolved' });
    const rejectedComplaints = await Complaint.countDocuments({ status: 'rejected' });

    // Complaints by category
    const complaintsByCategory = await Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Complaints by severity
    const complaintsBySeverity = await Complaint.aggregate([
      { $group: { _id: '$severity', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Average resolution time (in hours)
    const resolvedWithTime = await Complaint.find({
      status: 'resolved',
      resolvedAt: { $exists: true }
    }).select('createdAt resolvedAt');

    let avgResolutionTime = 0;
    if (resolvedWithTime.length > 0) {
      const totalTime = resolvedWithTime.reduce((sum, complaint) => {
        const diff = complaint.resolvedAt - complaint.createdAt;
        return sum + diff;
      }, 0);
      avgResolutionTime = Math.round((totalTime / resolvedWithTime.length) / (1000 * 60 * 60)); // Convert to hours
    }

    // Top priority complaints
    const topPriority = await priorityService.getTopPriorityComplaints(5);

    // Recent complaints (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentComplaints = await Complaint.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });

    // User statistics
    const totalUsers = await User.countDocuments();
    const citizenUsers = await User.countDocuments({ role: 'citizen' });
    const departmentUsers = await User.countDocuments({ role: 'department' });

    // Department performance
    const departmentPerformance = await User.aggregate([
      { $match: { role: 'department' } },
      {
        $lookup: {
          from: 'complaints',
          localField: '_id',
          foreignField: 'assignedTo',
          as: 'assignedComplaints'
        }
      },
      {
        $project: {
          name: 1,
          department: 1,
          totalAssigned: { $size: '$assignedComplaints' },
          complaintsResolved: 1
        }
      },
      { $sort: { complaintsResolved: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          totalComplaints,
          pendingComplaints,
          verifiedComplaints,
          inProgressComplaints,
          resolvedComplaints,
          rejectedComplaints,
          recentComplaints,
          avgResolutionTime
        },
        distribution: {
          byCategory: complaintsByCategory,
          bySeverity: complaintsBySeverity
        },
        users: {
          totalUsers,
          citizenUsers,
          departmentUsers
        },
        topPriority,
        departmentPerformance
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get all users
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
const getAllUsers = async (req, res) => {
  try {
    const { role, page = 1, limit = 20 } = req.query;

    let query = {};
    if (role) query.role = role;

    const skip = (page - 1) * limit;

    const users = await User.find(query)
      .select('-password')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Update user role
 * @route   PUT /api/admin/users/:id/role
 * @access  Private (Admin)
 */
const updateUserRole = async (req, res) => {
  try {
    const { role, department } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.role = role;
    if (role === 'department' && department) {
      user.department = department;
    }

    await user.save();

    res.json({
      success: true,
      data: user,
      message: 'User role updated successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Delete user
 * @route   DELETE /api/admin/users/:id
 * @access  Private (Admin)
 */
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Don't allow deleting yourself
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get complaints analytics
 * @route   GET /api/admin/analytics
 * @access  Private (Admin)
 */
const getAnalytics = async (req, res) => {
  try {
    const { startDate, endDate, groupBy = 'day' } = req.query;

    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      };
    }

    // Complaints over time
    let dateGrouping;
    switch (groupBy) {
      case 'hour':
        dateGrouping = {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' },
          hour: { $hour: '$createdAt' }
        };
        break;
      case 'week':
        dateGrouping = {
          year: { $year: '$createdAt' },
          week: { $week: '$createdAt' }
        };
        break;
      case 'month':
        dateGrouping = {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        };
        break;
      default: // day
        dateGrouping = {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        };
    }

    const complaintsOverTime = await Complaint.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: dateGrouping,
          total: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
          }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // Location-based complaints
    const locationStats = await Complaint.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: {
            ward: '$location.ward',
            district: '$location.district'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Average priority score by category
    const priorityByCategory = await Complaint.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$category',
          avgPriority: { $avg: '$priority.score' },
          count: { $sum: 1 }
        }
      },
      { $sort: { avgPriority: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        complaintsOverTime,
        locationStats,
        priorityByCategory
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Recalculate all priorities
 * @route   POST /api/admin/recalculate-priorities
 * @access  Private (Admin)
 */
const recalculatePriorities = async (req, res) => {
  try {
    const result = await priorityService.recalculateAllPriorities();

    res.json({
      success: true,
      data: result,
      message: 'Priorities recalculated successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getAllUsers,
  updateUserRole,
  deleteUser,
  getAnalytics,
  recalculatePriorities
};
