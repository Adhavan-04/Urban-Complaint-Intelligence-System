import pickle
import os
import re
from typing import Dict, List
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

class ComplaintPredictor:
    """AI-powered complaint severity predictor"""
    
    def __init__(self):
        self.model = None
        self.vectorizer = None
        self.models_loaded = False
        
        # Rule-based keyword patterns
        self.severity_patterns = {
            'critical': [
                r'\b(emergency|urgent|life[\s-]?threatening|danger|collapse|fire|explosion|death|fatal)\b',
                r'\b(immediate|critical|severe accident|major damage)\b'
            ],
            'high': [
                r'\b(severe|serious|major|hazard|broken|flooding|overflow|contamination)\b',
                r'\b(health risk|safety concern|dangerous|leak)\b'
            ],
            'medium': [
                r'\b(problem|issue|concern|needs? repair|damaged|poor condition)\b',
                r'\b(inconvenient|affecting|disrupting)\b'
            ],
            'low': [
                r'\b(minor|small|slight|cosmetic)\b'
            ]
        }
        
        self.category_keywords = {
            'infrastructure': ['road', 'bridge', 'building', 'pavement', 'sidewalk', 'pothole', 'crack', 'collapse'],
            'sanitation': ['garbage', 'waste', 'trash', 'drain', 'sewer', 'smell', 'dirty', 'clean'],
            'traffic': ['traffic', 'signal', 'light', 'congestion', 'parking', 'vehicle', 'jam'],
            'pollution': ['pollution', 'air', 'noise', 'smoke', 'dust', 'contamination', 'toxic'],
            'utilities': ['water', 'electricity', 'power', 'gas', 'pipe', 'leak', 'outage', 'supply'],
            'safety': ['safety', 'crime', 'violence', 'theft', 'assault', 'danger', 'risk', 'threat']
        }
    
    def load_models(self):
        """Load pre-trained ML models"""
        try:
            model_path = os.path.join('app', 'model', 'severity_model.pkl')
            vectorizer_path = os.path.join('app', 'model', 'vectorizer.pkl')
            
            if os.path.exists(model_path) and os.path.exists(vectorizer_path):
                with open(model_path, 'rb') as f:
                    self.model = pickle.load(f)
                with open(vectorizer_path, 'rb') as f:
                    self.vectorizer = pickle.load(f)
                self.models_loaded = True
                print("✅ ML models loaded from disk")
            else:
                print("⚠️  Model files not found, using rule-based classification")
                self.models_loaded = False
        except Exception as e:
            print(f"⚠️  Error loading models: {str(e)}")
            self.models_loaded = False
    
    def extract_keywords(self, text: str, top_n: int = 5) -> List[str]:
        """Extract important keywords from text"""
        # Convert to lowercase and remove special characters
        text = text.lower()
        text = re.sub(r'[^a-z0-9\s]', '', text)
        
        # Remove common stop words
        stop_words = {'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but', 
                     'in', 'with', 'to', 'for', 'of', 'from', 'by', 'as', 'be', 'this',
                     'that', 'are', 'was', 'were', 'been', 'have', 'has', 'had'}
        
        words = text.split()
        keywords = [w for w in words if len(w) > 3 and w not in stop_words]
        
        # Get unique keywords
        unique_keywords = []
        seen = set()
        for kw in keywords:
            if kw not in seen:
                unique_keywords.append(kw)
                seen.add(kw)
        
        return unique_keywords[:top_n]
    
    def predict_severity_rule_based(self, text: str) -> tuple:
        """Rule-based severity prediction"""
        text_lower = text.lower()
        
        # Check patterns in order of severity
        for severity in ['critical', 'high', 'medium', 'low']:
            for pattern in self.severity_patterns[severity]:
                if re.search(pattern, text_lower):
                    confidence = 0.7 + (0.1 * (4 - list(self.severity_patterns.keys()).index(severity)))
                    return severity, min(confidence, 0.95)
        
        # Default to medium severity
        return 'medium', 0.6
    
    def predict_category(self, text: str, provided_category: str) -> str:
        """Validate or predict category based on keywords"""
        text_lower = text.lower()
        category_scores = {}
        
        for category, keywords in self.category_keywords.items():
            score = sum(1 for kw in keywords if kw in text_lower)
            category_scores[category] = score
        
        # Get best matching category
        if category_scores:
            predicted = max(category_scores, key=category_scores.get)
            # If provided category has some evidence, trust it
            if provided_category in category_scores and category_scores[provided_category] > 0:
                return provided_category
            # Otherwise return predicted if it has strong evidence
            if category_scores[predicted] >= 2:
                return predicted
        
        return provided_category
    
    def predict_ml(self, text: str) -> tuple:
        """ML-based prediction (when models are loaded)"""
        try:
            # Vectorize text
            X = self.vectorizer.transform([text])
            
            # Predict severity
            severity = self.model.predict(X)[0]
            
            # Get prediction probability
            if hasattr(self.model, 'predict_proba'):
                proba = self.model.predict_proba(X)[0]
                confidence = float(max(proba))
            else:
                confidence = 0.75
            
            return severity, confidence
        except Exception as e:
            print(f"ML prediction error: {str(e)}")
            return self.predict_severity_rule_based(text)
    
    def predict(self, title: str, description: str, category: str) -> Dict:
        """
        Main prediction method
        
        Args:
            title: Complaint title
            description: Complaint description
            category: Provided category
        
        Returns:
            Dictionary with severity, confidence, keywords, and category
        """
        # Combine title and description
        combined_text = f"{title} {description}"
        
        # Predict severity
        if self.models_loaded:
            severity, confidence = self.predict_ml(combined_text)
        else:
            severity, confidence = self.predict_severity_rule_based(combined_text)
        
        # Extract keywords
        keywords = self.extract_keywords(combined_text)
        
        # Validate/predict category
        predicted_category = self.predict_category(combined_text, category)
        
        return {
            'severity': severity,
            'confidence': round(confidence, 2),
            'keywords': keywords,
            'predicted_category': predicted_category
        }
    