const Complaint = require('../models/Complaint');
const { calculatePriorityScore } = require('../utils/riskCalculator');

class PriorityService {
  /**
   * Update priority score for a complaint
   */
  async updatePriority(complaintId, aiPrediction) {
    try {
      const complaint = await Complaint.findById(complaintId);
      if (!complaint) {
        throw new Error('Complaint not found');
      }

      const priority = calculatePriorityScore(complaint, aiPrediction);
      
      complaint.priority = priority;
      await complaint.save();

      return priority;
    } catch (error) {
      console.error('Priority Update Error:', error);
      throw error;
    }
  }

  /**
   * Recalculate all pending complaints' priorities
   */
  async recalculateAllPriorities() {
    try {
      const complaints = await Complaint.find({ 
        status: { $in: ['pending', 'verified', 'in-progress'] }
      });

      const updates = complaints.map(async (complaint) => {
        const priority = calculatePriorityScore(complaint, complaint.aiPrediction);
        complaint.priority = priority;
        return complaint.save();
      });

      await Promise.all(updates);
      
      return { updated: complaints.length };
    } catch (error) {
      console.error('Bulk Priority Recalculation Error:', error);
      throw error;
    }
  }

  /**
   * Get top priority complaints
   */
  async getTopPriorityComplaints(limit = 10) {
    try {
      const complaints = await Complaint.find({
        status: { $in: ['pending', 'verified', 'in-progress'] }
      })
      .sort({ 'priority.score': -1, createdAt: -1 })
      .limit(limit)
      .populate('submittedBy', 'name email')
      .populate('assignedTo', 'name department');

      return complaints;
    } catch (error) {
      console.error('Get Top Priority Error:', error);
      throw error;
    }
  }

  /**
   * Get complaints by priority range
   */
  async getComplaintsByPriorityRange(minScore, maxScore) {
    try {
      const complaints = await Complaint.find({
        'priority.score': { $gte: minScore, $lte: maxScore },
        status: { $in: ['pending', 'verified', 'in-progress'] }
      })
      .sort({ 'priority.score': -1, createdAt: -1 })
      .populate('submittedBy', 'name email');

      return complaints;
    } catch (error) {
      console.error('Get Complaints by Range Error:', error);
      throw error;
    }
  }
}

module.exports = new PriorityService();
