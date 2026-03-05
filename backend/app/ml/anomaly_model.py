"""
ML Anomaly Detection Models
"""

import numpy as np
from typing import List, Dict, Tuple
from sklearn.ensemble import IsolationForest
import joblib
import os

class AnomalyDetector:
    """Anomaly detection using Isolation Forest"""
    
    def __init__(self, model_path: str = "/models/anomaly_model.pkl"):
        self.model_path = model_path
        self.model = None
        self.feature_names = None
        self.is_trained = False
        self.load_model()
    
    def load_model(self):
        """Load trained model from disk"""
        if os.path.exists(self.model_path):
            try:
                self.model = joblib.load(self.model_path)
                self.is_trained = True
            except:
                self.is_trained = False
        else:
            self.is_trained = False
    
    def train(self, X_train: np.ndarray, contamination: float = 0.1):
        """Train anomaly detection model"""
        self.model = IsolationForest(
            contamination=contamination,
            random_state=42,
            n_estimators=100
        )
        self.model.fit(X_train)
        self.is_trained = True
        self.save_model()
    
    def save_model(self):
        """Save trained model to disk"""
        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        if self.model:
            joblib.dump(self.model, self.model_path)
    
    def predict(self, X: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """
        Predict anomalies
        Returns: (predictions, anomaly_scores)
        predictions: -1 for anomaly, 1 for normal
        anomaly_scores: 0-1 confidence score
        """
        if not self.is_trained or self.model is None:
            # Return neutral predictions if model not trained
            return np.ones(len(X)), np.zeros(len(X))
        
        predictions = self.model.predict(X)
        scores = -self.model.score_samples(X)  # Convert to 0-1 range
        scores = np.clip(scores, 0, 1)
        
        return predictions, scores
    
    def predict_single(self, x: np.ndarray) -> Tuple[int, float]:
        """
        Predict single sample
        Returns: (prediction, anomaly_score)
        """
        if not self.is_trained or self.model is None:
            return 1, 0.0
        
        prediction = self.model.predict([x])[0]
        score = -self.model.score_samples([x])[0]
        score = float(np.clip(score, 0, 1))
        
        return prediction, score

class FeatureExtractor:
    """Extract features from log events"""
    
    @staticmethod
    def extract_features(log: Dict) -> np.ndarray:
        """
        Extract numerical features from a log event
        Returns: Feature vector
        """
        features = []
        
        # Event type encoding (simplified)
        event_type_encoding = {
            "login": 0,
            "logout": 1,
            "access": 2,
            "failure": 3,
            "other": 4
        }
        event_type = log.get("event_type", "other").lower()
        features.append(float(event_type_encoding.get(event_type, 4)))
        
        # Time-based feature (hour of day)
        import datetime
        if "timestamp" in log:
            try:
                dt = datetime.datetime.fromisoformat(log["timestamp"])
                features.append(float(dt.hour) / 24.0)
            except:
                features.append(0.5)
        else:
            features.append(0.5)
        
        # Result encoding
        result = log.get("result", "unknown").lower()
        features.append(1.0 if result == "failure" else 0.0)
        
        # Additional features
        resource_len = len(log.get("resource", "")) % 100
        features.append(float(resource_len) / 100.0)
        
        action_len = len(log.get("action", "")) % 50
        features.append(float(action_len) / 50.0)
        
        return np.array(features, dtype=float)
    
    @staticmethod
    def extract_batch_features(logs: List[Dict]) -> np.ndarray:
        """Extract features from multiple logs"""
        features = []
        for log in logs:
            features.append(FeatureExtractor.extract_features(log))
        return np.array(features)
