const Complaint = require('../models/Complaint');
const User = require('../models/User');
const aiService = require('../services/ai.service');
const priorityService = require('../services/priority.service');
const { getRecommendedDepartment } = require('../utils/riskCalculator');

/**
 * @desc    Create new complaint
 * @route   POST /api/complaints
 * @access  Private
 */
const createComplaint = async (req, res) => {
  try {
    const { title, description, category, location, images } = req.body;

    // Get AI prediction
    const aiPrediction = await aiService.predictComplaint({
      title,
      description,
      category
    });

    // Create complaint
    const complaint = await Complaint.create({
      title,
      description,
      category,
      location,
      images,
      severity: aiPrediction.severity,
      aiPrediction,
      submittedBy: req.user._id,
      timeline: [{
        status: 'pending',
        updatedBy: req.user._id,
        note: 'Complaint submitted',
        timestamp: new Date()
      }]
    });

    // Calculate and update priority
    await priorityService.updatePriority(complaint._id, aiPrediction);

    // Update user's complaints
    await User.findByIdAndUpdate(req.user._id, {
      $push: { complaintsSubmitted: complaint._id }
    });

    const populatedComplaint = await Complaint.findById(complaint._id)
      .populate('submittedBy', 'name email');

    res.status(201).json({
      success: true,
      data: populatedComplaint,
      message: 'Complaint submitted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get all complaints with filters
 * @route   GET /api/complaints
 * @access  Private
 */
const getComplaints = async (req, res) => {
  try {
    const {
      status,
      category,
      severity,
      department,
      search,
      sortBy = 'createdAt',
      order = 'desc',
      page = 1,
      limit = 10
    } = req.query;

    // Build query
    let query = {};

    if (status) query.status = status;
    if (category) query.category = category;
    if (severity) query.severity = severity;
    if (department) query['assignedTo.department'] = department;

    // Search in title and description
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // If user is citizen, show only their complaints
    if (req.user.role === 'citizen') {
      query.submittedBy = req.user._id;
    }

    // If user is department, show assigned complaints
    if (req.user.role === 'department') {
      query.assignedTo = req.user._id;
    }

    // Pagination
    const skip = (page - 1) * limit;

    // Execute query
    const complaints = await Complaint.find(query)
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('submittedBy', 'name email phone')
      .populate('assignedTo', 'name department');

    const total = await Complaint.countDocuments(query);

    res.json({
      success: true,
      data: complaints,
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
 * @desc    Get single complaint by ID
 * @route   GET /api/complaints/:id
 * @access  Private
 */
const getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('submittedBy', 'name email phone')
      .populate('assignedTo', 'name email department')
      .populate('upvotes', 'name')
      .populate('comments.user', 'name');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Check if user has access
    if (
      req.user.role === 'citizen' &&
      complaint.submittedBy._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Not authorized to view this complaint' });
    }

    res.json({ success: true, data: complaint });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Update complaint status
 * @route   PUT /api/complaints/:id/status
 * @access  Private (Department/Admin)
 */
const updateComplaintStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    complaint.status = status;
    
    // Add to timeline
    complaint.timeline.push({
      status,
      updatedBy: req.user._id,
      note: note || `Status updated to ${status}`,
      timestamp: new Date()
    });

    // If resolved, set resolvedAt
    if (status === 'resolved') {
      complaint.resolvedAt = new Date();
      
      // Update department user's resolved count
      if (complaint.assignedTo) {
        await User.findByIdAndUpdate(complaint.assignedTo, {
          $inc: { complaintsResolved: 1 }
        });
      }
    }

    await complaint.save();

    res.json({
      success: true,
      data: complaint,
      message: 'Status updated successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Assign complaint to department user
 * @route   PUT /api/complaints/:id/assign
 * @access  Private (Admin)
 */
const assignComplaint = async (req, res) => {
  try {
    const { userId } = req.body;

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    const assignee = await User.findById(userId);
    if (!assignee || assignee.role !== 'department') {
      return res.status(400).json({ message: 'Invalid department user' });
    }

    complaint.assignedTo = userId;
    complaint.status = 'verified';
    
    complaint.timeline.push({
      status: 'verified',
      updatedBy: req.user._id,
      note: `Assigned to ${assignee.name} (${assignee.department})`,
      timestamp: new Date()
    });

    await complaint.save();

    res.json({
      success: true,
      data: complaint,
      message: 'Complaint assigned successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Upvote complaint
 * @route   POST /api/complaints/:id/upvote
 * @access  Private
 */
const upvoteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Check if already upvoted
    const alreadyUpvoted = complaint.upvotes.includes(req.user._id);

    if (alreadyUpvoted) {
      // Remove upvote
      complaint.upvotes = complaint.upvotes.filter(
        id => id.toString() !== req.user._id.toString()
      );
    } else {
      // Add upvote
      complaint.upvotes.push(req.user._id);
    }

    await complaint.save();

    // Recalculate priority
    await priorityService.updatePriority(complaint._id, complaint.aiPrediction);

    res.json({
      success: true,
      data: { upvotes: complaint.upvotes.length },
      message: alreadyUpvoted ? 'Upvote removed' : 'Upvoted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Add comment to complaint
 * @route   POST /api/complaints/:id/comments
 * @access  Private
 */
const addComment = async (req, res) => {
  try {
    const { text } = req.body;

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    complaint.comments.push({
      user: req.user._id,
      text,
      createdAt: new Date()
    });

    await complaint.save();

    const updatedComplaint = await Complaint.findById(req.params.id)
      .populate('comments.user', 'name');

    res.json({
      success: true,
      data: updatedComplaint.comments,
      message: 'Comment added successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Delete complaint
 * @route   DELETE /api/complaints/:id
 * @access  Private (Owner or Admin)
 */
const deleteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Only owner or admin can delete
    if (
      complaint.submittedBy.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorized to delete this complaint' });
    }

    await complaint.deleteOne();

    res.json({
      success: true,
      message: 'Complaint deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
  assignComplaint,
  upvoteComplaint,
  addComment,
  deleteComplaint
};
