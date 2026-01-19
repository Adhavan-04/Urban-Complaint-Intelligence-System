# Urban Complaint AI Service

AI-powered complaint severity prediction and classification service using FastAPI and scikit-learn.

## Features

- **Severity Prediction**: Classifies complaints as low, medium, high, or critical
- **Keyword Extraction**: Automatically extracts important keywords from complaints
- **Category Validation**: Validates and suggests complaint categories
- **Batch Processing**: Supports batch predictions for multiple complaints
- **Fallback System**: Rule-based classification when ML models unavailable

## Installation

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

## Training the Model

```bash
# Run the training script
python -m app.training.train_model
```

This will:
- Create a sample dataset (or use your custom dataset if provided)
- Train a Random Forest classifier
- Save the model and vectorizer to `app/model/`
- Display accuracy and classification report

## Running the Service

```bash
# Development mode with auto-reload
uvicorn app.main:app --reload --port 8000

# Production mode
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

## API Endpoints

### Health Check
```bash
GET /health
```

### Predict Single Complaint
```bash
POST /predict
Content-Type: application/json

{
  "title": "Broken water pipe flooding street",
  "description": "Major water leak causing severe flooding and traffic disruption",
  "category": "utilities"
}
```

### Batch Predict
```bash
POST /batch-predict
Content-Type: application/json

{
  "complaints": [
    {
      "title": "Street light not working",
      "description": "Light has been out for a week",
      "category": "infrastructure"
    }
  ]
}
```

### Model Information
```bash
GET /model-info
```

## Response Format

```json
{
  "severity": "high",
  "confidence": 0.87,
  "keywords": ["water", "pipe", "leak", "flooding", "street"],
  "predicted_category": "utilities"
}
```

## Severity Levels

- **Critical**: Life-threatening, requires immediate action
- **High**: Serious issues affecting safety or health
- **Medium**: Important issues requiring attention
- **Low**: Minor issues, non-urgent

## Categories

- infrastructure
- sanitation
- traffic
- pollution
- utilities
- safety
- other

## Custom Dataset

To use your own dataset, create a CSV file at `app/training/complaints_dataset.csv` with columns:
- `title`: Complaint title
- `description`: Detailed description
- `category`: Complaint category
- `severity`: Severity level (low/medium/high/critical)

Then run the training script to create a custom model.

## Architecture

- **FastAPI**: High-performance API framework
- **scikit-learn**: Machine learning models
- **TF-IDF**: Text feature extraction
- **Random Forest**: Classification algorithm
- **Rule-based fallback**: Regex patterns for reliability
