from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
import os

from app.services.predict import ComplaintPredictor
from app.schemas import ComplaintInput, PredictionOutput

# Initialize FastAPI app
app = FastAPI(
    title="Urban Complaint AI Service",
    description="AI-powered complaint severity prediction and classification",
    version="1.0.0"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize predictor
predictor = ComplaintPredictor()

@app.on_event("startup")
async def startup_event():
    """Load ML models on startup"""
    try:
        predictor.load_models()
        print("✅ ML models loaded successfully")
    except Exception as e:
        print(f"⚠️  Warning: Could not load models - {str(e)}")
        print("ℹ️  Service will use rule-based classification")

@app.get("/")
def read_root():
    """Root endpoint"""
    return {
        "message": "Urban Complaint AI Service",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health")
def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "models_loaded": predictor.models_loaded
    }

@app.post("/predict", response_model=PredictionOutput)
async def predict_complaint(complaint: ComplaintInput):
    """
    Predict severity and classify complaint
    
    Args:
        complaint: ComplaintInput with title, description, and category
    
    Returns:
        PredictionOutput with severity, confidence, keywords, and category
    """
    try:
        prediction = predictor.predict(
            title=complaint.title,
            description=complaint.description,
            category=complaint.category
        )
        return prediction
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/batch-predict")
async def batch_predict(complaints: List[ComplaintInput]):
    """
    Batch prediction for multiple complaints
    
    Args:
        complaints: List of ComplaintInput objects
    
    Returns:
        List of predictions
    """
    try:
        predictions = [
            predictor.predict(c.title, c.description, c.category)
            for c in complaints
        ]
        return {"predictions": predictions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/model-info")
def get_model_info():
    """Get information about loaded models"""
    return {
        "models_loaded": predictor.models_loaded,
        "model_type": "scikit-learn + rule-based",
        "categories": [
            "infrastructure",
            "sanitation",
            "traffic",
            "pollution",
            "utilities",
            "safety",
            "other"
        ],
        "severity_levels": ["low", "medium", "high", "critical"]
    }

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
    