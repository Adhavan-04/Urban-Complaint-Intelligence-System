const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['infrastructure', 'sanitation', 'traffic', 'pollution', 'utilities', 'safety', 'other']
  },
  location: {
    address: String,
    coordinates: {
      lat: Number,
      lng: Number
    },
    ward: String,
    district: String
  },
  images: [{
    url: String,
    uploadedAt: Date
  }],
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  aiPrediction: {
    severity: String,
    confidence: Number,
    keywords: [String],
    category: String
  },
  priority: {
    score: {
      type: Number,
      default: 0
    },
    factors: {
      affectedPopulation: Number,
      healthRisk: Number,
      publicSafety: Number,
      environmentalImpact: Number
    }
  },
  status: {
    type: String,
    enum: ['pending', 'verified', 'in-progress', 'resolved', 'rejected'],
    default: 'pending'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  upvotes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    text: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  timeline: [{
    status: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    note: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  resolvedAt: Date
}, {
  timestamps: true
});

// Indexes for performance
complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ 'location.coordinates': '2dsphere' });
complaintSchema.index({ category: 1, severity: 1 });
complaintSchema.index({ 'priority.score': -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
