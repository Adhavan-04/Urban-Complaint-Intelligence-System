/**
 * Calculate priority score for complaints based on multiple factors
 */

const calculatePriorityScore = (complaint, aiPrediction) => {
  let score = 0;
  const factors = {
    affectedPopulation: 0,
    healthRisk: 0,
    publicSafety: 0,
    environmentalImpact: 0
  };

  // Severity weight (0-40 points)
  const severityScores = {
    'critical': 40,
    'high': 30,
    'medium': 20,
    'low': 10
  };
  const severity = aiPrediction?.severity || complaint.severity;
  score += severityScores[severity] || 20;

  // Category-based risk assessment (0-25 points)
  const categoryRisk = {
    'safety': { base: 25, healthRisk: 20, publicSafety: 25 },
    'sanitation': { base: 20, healthRisk: 25, affectedPopulation: 20 },
    'infrastructure': { base: 18, publicSafety: 20, affectedPopulation: 15 },
    'pollution': { base: 18, healthRisk: 20, environmentalImpact: 25 },
    'utilities': { base: 15, affectedPopulation: 20, publicSafety: 10 },
    'traffic': { base: 15, publicSafety: 15, affectedPopulation: 15 },
    'other': { base: 10, affectedPopulation: 10, publicSafety: 10 }
  };

  const catRisk = categoryRisk[complaint.category] || categoryRisk['other'];
  score += catRisk.base;
  
  factors.healthRisk = catRisk.healthRisk || 0;
  factors.publicSafety = catRisk.publicSafety || 0;
  factors.affectedPopulation = catRisk.affectedPopulation || 0;
  factors.environmentalImpact = catRisk.environmentalImpact || 0;

  // AI confidence bonus (0-15 points)
  if (aiPrediction?.confidence) {
    score += Math.floor(aiPrediction.confidence * 15);
  }

  // Upvote multiplier (0-20 points)
  const upvoteCount = complaint.upvotes?.length || 0;
  if (upvoteCount > 0) {
    score += Math.min(upvoteCount * 2, 20);
    factors.affectedPopulation += Math.min(upvoteCount * 2, 20);
  }

  // Time urgency (complaints older than 7 days get penalty)
  const daysSinceSubmission = (Date.now() - new Date(complaint.createdAt)) / (1000 * 60 * 60 * 24);
  if (daysSinceSubmission > 7) {
    score += 10; // Older complaints get priority boost
  }

  // Normalize score to 0-100
  score = Math.min(Math.max(score, 0), 100);

  return {
    score: Math.round(score),
    factors
  };
};

/**
 * Determine if a complaint requires immediate attention
 */
const isUrgent = (priorityScore, severity) => {
  return priorityScore >= 80 || severity === 'critical';
};

/**
 * Get recommended department based on category
 */
const getRecommendedDepartment = (category) => {
  const departmentMap = {
    'infrastructure': 'public-works',
    'sanitation': 'health',
    'traffic': 'transport',
    'pollution': 'environment',
    'utilities': 'electricity',
    'safety': 'public-works',
    'other': 'public-works'
  };
  
  return departmentMap[category] || 'public-works';
};

module.exports = {
  calculatePriorityScore,
  isUrgent,
  getRecommendedDepartment
};
