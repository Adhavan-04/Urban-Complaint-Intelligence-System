import pandas as pd
import numpy as np
import pickle
import os
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score
from sklearn.preprocessing import LabelEncoder

def create_sample_dataset():
    """Create a sample training dataset"""
    data = {
        'title': [
            'Broken water pipe flooding street',
            'Street light not working',
            'Garbage not collected for 3 days',
            'Dangerous pothole on main road',
            'Noise pollution from construction',
            'Collapsed building wall - emergency',
            'Dirty public restroom',
            'Traffic signal malfunction',
            'Sewage overflow in residential area',
            'Illegal dumping of waste',
            'Power outage in neighborhood',
            'Cracked pavement on sidewalk',
            'Fire hazard - exposed wires',
            'Overgrown vegetation blocking road',
            'Air pollution from factory',
            'Missing manhole cover - dangerous',
            'Graffiti on public property',
            'Water supply contamination',
            'Road accident prone intersection',
            'Public park equipment broken',
            'Stray dogs causing safety issues',
            'Bridge showing structural damage',
            'Chemical leak near school',
            'Parking lot needs repair',
            'Mosquito breeding in stagnant water'
        ],
        'description': [
            'Major water leak causing severe flooding and traffic disruption',
            'Street light has been out for a week, creating safety concerns',
            'Garbage accumulating, causing health hazard and bad smell',
            'Large pothole causing vehicle damage and accidents',
            'Construction site making excessive noise day and night',
            'Building wall collapsed, immediate danger to public',
            'Public restroom is extremely dirty and unhygienic',
            'Traffic light stuck on red, causing massive congestion',
            'Sewage overflowing onto street, major health risk',
            'Illegal waste dumping site, environmental hazard',
            'No electricity for 12 hours, affecting many households',
            'Small crack on sidewalk, minor tripping hazard',
            'Exposed electrical wires, potential fire and electrocution risk',
            'Plants blocking road visibility, needs trimming',
            'Factory releasing toxic fumes, air quality very poor',
            'Open manhole without cover, risk of fatal accidents',
            'Vandalism on public walls, aesthetic issue',
            'Water tastes unusual, possible contamination',
            'Dangerous intersection with frequent accidents',
            'Broken swings and slides, safety concern for children',
            'Pack of aggressive stray dogs threatening pedestrians',
            'Bridge has visible cracks and structural issues',
            'Chemical spill from industrial area near school',
            'Parking lot has some potholes, needs maintenance',
            'Standing water creating mosquito problem, dengue risk'
        ],
        'category': [
            'utilities', 'infrastructure', 'sanitation', 'infrastructure', 'pollution',
            'safety', 'sanitation', 'traffic', 'sanitation', 'sanitation',
            'utilities', 'infrastructure', 'safety', 'infrastructure', 'pollution',
            'safety', 'other', 'utilities', 'traffic', 'infrastructure',
            'safety', 'infrastructure', 'pollution', 'infrastructure', 'sanitation'
        ],
        'severity': [
            'high', 'medium', 'high', 'high', 'medium',
            'critical', 'medium', 'high', 'critical', 'medium',
            'high', 'low', 'critical', 'low', 'high',
            'critical', 'low', 'critical', 'high', 'medium',
            'high', 'high', 'critical', 'low', 'high'
        ]
    }
    
    return pd.DataFrame(data)

def train_severity_model():
    """Train the severity classification model"""
    
    print("📊 Creating/Loading dataset...")
    
    # Check if custom dataset exists
    dataset_path = os.path.join('app', 'training', 'complaints_dataset.csv')
    if os.path.exists(dataset_path):
        df = pd.read_csv(dataset_path)
        print(f"✅ Loaded {len(df)} complaints from dataset")
    else:
        df = create_sample_dataset()
        df.to_csv(dataset_path, index=False)
        print(f"✅ Created sample dataset with {len(df)} complaints")
    
    # Combine title and description
    df['text'] = df['title'] + ' ' + df['description']
    
    print("\n🔧 Preprocessing data...")
    
    # Split data
    X = df['text']
    y = df['severity']
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    print(f"Training set: {len(X_train)} samples")
    print(f"Test set: {len(X_test)} samples")
    
    # Create TF-IDF vectorizer
    print("\n📝 Creating TF-IDF features...")
    vectorizer = TfidfVectorizer(
        max_features=500,
        ngram_range=(1, 2),
        stop_words='english',
        min_df=1
    )
    
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)
    
    # Train Random Forest classifier
    print("\n🌲 Training Random Forest model...")
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        random_state=42,
        class_weight='balanced'
    )
    
    model.fit(X_train_vec, y_train)
    
    # Evaluate
    print("\n📈 Evaluating model...")
    y_pred = model.predict(X_test_vec)
    
    accuracy = accuracy_score(y_test, y_pred)
    print(f"\nAccuracy: {accuracy:.2%}")
    
    print("\n📊 Classification Report:")
    print(classification_report(y_test, y_pred))
    
    # Save models
    print("\n💾 Saving models...")
    model_dir = os.path.join('app', 'model')
    os.makedirs(model_dir, exist_ok=True)
    
    model_path = os.path.join(model_dir, 'severity_model.pkl')
    vectorizer_path = os.path.join(model_dir, 'vectorizer.pkl')
    
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
    
    with open(vectorizer_path, 'wb') as f:
        pickle.dump(vectorizer, f)
    
    print(f"✅ Model saved to {model_path}")
    print(f"✅ Vectorizer saved to {vectorizer_path}")
    
    # Feature importance
    feature_names = vectorizer.get_feature_names_out()
    importances = model.feature_importances_
    indices = np.argsort(importances)[::-1][:10]
    
    print("\n🔝 Top 10 important features:")
    for i, idx in enumerate(indices, 1):
        print(f"{i}. {feature_names[idx]}: {importances[idx]:.4f}")
    
    return model, vectorizer

if __name__ == "__main__":
    print("🚀 Starting model training...\n")
    model, vectorizer = train_severity_model()
    print("\n✅ Training complete!")
    