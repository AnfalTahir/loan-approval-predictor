import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    f1_score,
    roc_auc_score,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


def load_or_generate_data(n_samples: int = 1500, random_state: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(random_state)

    applicant_income = rng.integers(15000, 150000, size=n_samples).astype(float)
    coapplicant_income = rng.integers(0, 80000, size=n_samples).astype(float)
    loan_amount = rng.integers(20, 600, size=n_samples).astype(float)
    loan_term = rng.choice([180.0, 240.0, 360.0, 480.0], size=n_samples)
    credit_history = rng.choice([0.0, 1.0], p=[0.35, 0.65], size=n_samples)

    education = rng.choice(["Graduate", "Not Graduate"], p=[0.75, 0.25], size=n_samples)
    property_area = rng.choice(["Urban", "Semiurban", "Rural"], size=n_samples)
    self_employed = rng.choice(["No", "Yes"], p=[0.85, 0.15], size=n_samples)

    # Balanced realistic approval probability (~55-65% approved, ~35-45% rejected)
    total_income = applicant_income + coapplicant_income
    score = (
        1.6 * np.where(credit_history == 1.0, 1.0, -1.0)
        + 0.000015 * total_income
        - 0.0025 * loan_amount
        + np.where(education == "Graduate", 0.3, -0.3)
        + np.where(property_area == "Semiurban", 0.25, -0.15)
        - 1.35
        + rng.normal(0, 0.75, size=n_samples)
    )
    prob = 1.0 / (1.0 + np.exp(-score))
    loan_approved = (rng.random(n_samples) < prob).astype(int)

    df = pd.DataFrame({
        "ApplicantIncome": applicant_income,
        "CoapplicantIncome": coapplicant_income,
        "LoanAmount": loan_amount,
        "Loan_Amount_Term": loan_term,
        "Credit_History": credit_history,
        "Education": education,
        "Property_Area": property_area,
        "Self_Employed": self_employed,
        "Loan_Approved": loan_approved,
    })

    # Inject realistic missing values
    for col in ["LoanAmount", "Loan_Amount_Term", "Credit_History", "Self_Employed"]:
        mask = rng.random(n_samples) < 0.05
        df.loc[mask, col] = np.nan

    return df


def main():
    df = load_or_generate_data()
    X = df.drop(columns=["Loan_Approved"])
    y = df["Loan_Approved"]

    # Held-out test split (never touched during GridSearchCV)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )

    numeric_features = [
        "ApplicantIncome",
        "CoapplicantIncome",
        "LoanAmount",
        "Loan_Amount_Term",
        "Credit_History",
    ]
    categorical_features = ["Education", "Property_Area", "Self_Employed"]

    numeric_transformer = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])

    categorical_transformer = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore")),
    ])

    preprocessor = ColumnTransformer(transformers=[
        ("num", numeric_transformer, numeric_features),
        ("cat", categorical_transformer, categorical_features),
    ])

    full_pipeline = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("classifier", RandomForestClassifier(random_state=42)),
    ])

    param_grid = [
        {
            "classifier": [RandomForestClassifier(random_state=42)],
            "classifier__n_estimators": [100, 200],
            "classifier__max_depth": [5, 10, None],
            "classifier__class_weight": [None, "balanced"],
        },
        {
            "classifier": [LogisticRegression(max_iter=1000)],
            "classifier__C": [0.1, 1.0, 10.0],
            "classifier__class_weight": [None, "balanced"],
        },
    ]

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    search = GridSearchCV(
        estimator=full_pipeline,
        param_grid=param_grid,
        cv=cv,
        scoring="f1",
        n_jobs=-1,
    )
    search.fit(X_train, y_train)

    best_model = search.best_estimator_
    y_pred = best_model.predict(X_test)
    y_proba = best_model.predict_proba(X_test)[:, 1]

    print("Best CV F1 Score:", round(search.best_score_, 4))
    print("Best Params:", search.best_params_)
    print("\n--- Held-Out Test Set Evaluation ---")
    print("Accuracy :", round(accuracy_score(y_test, y_pred), 4))
    print("F1 Score :", round(f1_score(y_test, y_pred), 4))
    print("ROC-AUC  :", round(roc_auc_score(y_test, y_proba), 4))
    print("\nClassification Report:\n", classification_report(y_test, y_pred, zero_division=0))

    joblib.dump(
        {
            "pipeline": best_model,
            "best_params": {k: str(v) for k, v in search.best_params_.items()},
            "cv_f1": float(search.best_score_),
            "test_metrics": {
                "accuracy": float(accuracy_score(y_test, y_pred)),
                "f1": float(f1_score(y_test, y_pred)),
                "roc_auc": float(roc_auc_score(y_test, y_proba)),
            },
        },
        "ml/model_artifacts.joblib",
    )
    print("Saved ml/model_artifacts.joblib successfully.")


if __name__ == "__main__":
    main()
