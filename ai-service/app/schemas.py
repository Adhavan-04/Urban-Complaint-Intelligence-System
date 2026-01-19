from pydantic import BaseModel, Field
from typing import List, Optional

class ComplaintInput(BaseModel):
    """Input schema for complaint prediction"""
    title: str = Field(..., min_length=5, max_length=200, description="Complaint title")
    description: str = Field(..., min_length=10, description="Complaint description")
    category: str = Field(..., description="Complaint category")
    
    class Config:
        json_schema_extra = {
            "example": {
                "title": "Broken water pipe leaking on street",
                "description": "There is a major water pipe leak on Main Street causing flooding and traffic issues. The water has been running for 2 days.",
                "category": "utilities"
            }
        }

class PredictionOutput(BaseModel):
    """Output schema for prediction results"""
    severity: str = Field(..., description="Predicted severity level")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Prediction confidence")
    keywords: List[str] = Field(..., description="Extracted keywords")
    predicted_category: str = Field(..., description="Predicted or validated category")
    
    class Config:
        json_schema_extra = {
            "example": {
                "severity": "high",
                "confidence": 0.87,
                "keywords": ["water", "pipe", "leak", "flooding", "street"],
                "predicted_category": "utilities"
            }
        }
        