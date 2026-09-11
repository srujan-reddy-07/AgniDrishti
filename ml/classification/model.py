"""
Random Forest Classification Model Architecture for AgniDrishti.
Defines explicit feature lists, preprocessing pipelines, and model wrapper.
"""
from typing import List, Dict, Any, Tuple
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Target Classes
TARGET_CLASSES: List[str] = [
    "Industrial Fire",
    "Gas Flare",
    "Other Thermal Anomaly"
]

# Explicit Numerical Features
NUMERICAL_FEATURES: List[str] = [
    "frp",
    "brightness",
    "bright_ti5",
    "confidence",
    "scan",
    "track",
    "observation_count",
    "duration_minutes",
    "average_frp",
    "maximum_frp",
    "distance_to_industry_km",
    "near_industry_1km",
    "near_industry_5km",
    "near_industry_10km",
    "nearby_industry_count_5km",
    "distance_to_power_plant_km",
    "near_power_plant_5km",
    "nearby_observation_count_5km",
    "hour_of_day",
    "day_of_week",
    "month"
]

# Explicit Categorical Features
CATEGORICAL_FEATURES: List[str] = [
    "day_night",
    "satellite",
    "instrument"
]

ALL_CLASSIFICATION_FEATURES: List[str] = NUMERICAL_FEATURES + CATEGORICAL_FEATURES


def build_preprocessing_pipeline() -> ColumnTransformer:
    """Build a robust, scikit-learn compatible preprocessor for numeric & categorical features."""
    numeric_transformer = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler())
    ])

    categorical_transformer = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="constant", fill_value="UNKNOWN")),
        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False))
    ])

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, NUMERICAL_FEATURES),
            ("cat", categorical_transformer, CATEGORICAL_FEATURES)
        ],
        remainder="drop"
    )
    return preprocessor


def build_random_forest_model(
    n_estimators: int = 100,
    random_state: int = 42
) -> Pipeline:
    """Construct complete classification pipeline combining preprocessor and Random Forest classifier."""
    preprocessor = build_preprocessing_pipeline()
    classifier = RandomForestClassifier(
        n_estimators=n_estimators,
        class_weight="balanced",
        random_state=random_state,
        n_jobs=-1
    )
    
    full_pipeline = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("classifier", classifier)
    ])
    return full_pipeline
