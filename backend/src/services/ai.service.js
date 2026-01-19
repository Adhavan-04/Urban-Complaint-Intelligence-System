const axios = require('axios');
const config = require('../config/env');

class AIService {
  constructor() {
    this.baseURL = config.AI_SERVICE_URL;
  }

  /**
   * Get AI prediction for complaint severity and classification
   */
  async predictComplaint(complaintData) {
    try {
      const response = await axios.post(`${this.baseURL}/predict`, {
        title: complaintData.title,
        description: complaintData.description,
        category: complaintData.category
      }, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return {
        severity: response.data.severity,
        confidence: response.data.confidence,
        keywords: response.data.keywords || [],
        category: response.data.predicted_category || complaintData.category
      };
    } catch (error) {
      console.error('AI Service Error:', error.message);
      
      // Fallback to basic classification if AI service is down
      return this.fallbackClassification(complaintData);
    }
  }

  /**
   * Fallback classification when AI service is unavailable
   */
  fallbackClassification(complaintData) {
    const { title, description, category } = complaintData;
    const text = `${title} ${description}`.toLowerCase();

    // Simple keyword-based severity detection
    const criticalKeywords = ['danger', 'emergency', 'urgent', 'life-threatening', 'collapse', 'fire', 'explosion'];
    const highKeywords = ['severe', 'major', 'serious', 'hazard', 'broken', 'overflow'];
    const mediumKeywords = ['problem', 'issue', 'concern', 'need', 'repair'];

    let severity = 'low';
    
    if (criticalKeywords.some(kw => text.includes(kw))) {
      severity = 'critical';
    } else if (highKeywords.some(kw => text.includes(kw))) {
      severity = 'high';
    } else if (mediumKeywords.some(kw => text.includes(kw))) {
      severity = 'medium';
    }

    return {
      severity,
      confidence: 0.6, // Lower confidence for fallback
      keywords: this.extractKeywords(text),
      category
    };
  }

  /**
   * Extract basic keywords from text
   */
  extractKeywords(text) {
    const stopWords = ['the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but'];
    const words = text.split(/\s+/)
      .map(w => w.replace(/[^\w]/g, ''))
      .filter(w => w.length > 3 && !stopWords.includes(w));
    
    // Return top 5 unique words
    return [...new Set(words)].slice(0, 5);
  }

  /**
   * Check if AI service is healthy
   */
  async healthCheck() {
    try {
      const response = await axios.get(`${this.baseURL}/health`, { timeout: 5000 });
      return response.data.status === 'healthy';
    } catch (error) {
      return false;
    }
  }
}

module.exports = new AIService();
