# Loan Approval Prediction — scikit-learn ML Pipeline

This project predicts whether a loan application will be **Approved** or **Rejected** based on applicant financial and demographic details (`ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, `Loan_Amount_Term`, `Credit_History`, `Education`, `Property_Area`, and `Self_Employed`), paired with a prediction API and a Next.js web interface.

## How It Works
- **Leak-Free Preprocessing (`ColumnTransformer` + `Pipeline`):** Numerical attributes use median imputation (`SimpleImputer`) and feature scaling (`StandardScaler`), while categorical attributes use most-frequent imputation (`SimpleImputer`) and one-hot encoding (`OneHotEncoder`). Keeping all preprocessing steps inside the `Pipeline` ensures transformations fit strictly on each training fold during cross-validation, avoiding data leakage.
- **Stratified Split & Hyperparameter Tuning:** The dataset is split into stratified training and held-out test sets so evaluation remains unbiased. A 5-fold `StratifiedKFold` `GridSearchCV` (`scoring="f1"`) searches across `RandomForestClassifier` and `LogisticRegression` configurations and selects the best estimator.
- **Serving & Web App:** The trained pipeline and evaluation metrics are serialized to disk and served through `/api/predict` to a React/Next.js frontend where users enter loan details and view predictions along with approval probability and evaluation metrics.

## Inputs & Application Output
- **Applicant Inputs:** Monthly applicant and coapplicant income, requested loan amount, credit history status, education level, and property area.
- **Prediction Output:** Returns the loan decision (`Approved` or `Rejected`), predicted approval probability, and held-out test metrics (`Accuracy`, `F1-Score`, and `ROC-AUC`).