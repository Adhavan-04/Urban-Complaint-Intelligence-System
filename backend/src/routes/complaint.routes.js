const express = require('express');
const router = express.Router();
const {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
  assignComplaint,
  upvoteComplaint,
  addComment,
  deleteComplaint
} = require('../controllers/complaint.controller');
const { protect, departmentOrAdmin, adminOnly } = require('../middleware/auth.middleware');

// All routes are protected
router.use(protect);

// Complaint CRUD
router.route('/')
  .get(getComplaints)
  .post(createComplaint);

router.route('/:id')
  .get(getComplaintById)
  .delete(deleteComplaint);

// Status update (department/admin only)
router.put('/:id/status', departmentOrAdmin, updateComplaintStatus);

// Assign complaint (admin only)
router.put('/:id/assign', adminOnly, assignComplaint);

// Upvote complaint
router.post('/:id/upvote', upvoteComplaint);

// Comments
router.post('/:id/comments', addComment);

module.exports = router;
