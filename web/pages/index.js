import { useState } from "react";
import Head from "next/head";

const EMPTY_FORM = {
  ApplicantIncome: "",
  CoapplicantIncome: "",
  LoanAmount: "",
  Credit_History: "",
  Education: "",
  Property_Area: "",
};

const SAMPLES = {
  strong: {
    ApplicantIncome: "65000",
    CoapplicantIncome: "15000",
    LoanAmount: "140000",
    Credit_History: "1",
    Education: "Graduate",
    Property_Area: "Semiurban",
  },
  risky: {
    ApplicantIncome: "12000",
    CoapplicantIncome: "0",
    LoanAmount: "250000",
    Credit_History: "0",
    Education: "Not Graduate",
    Property_Area: "Rural",
  },
};

export default function Home() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const applySample = (presetKey) => {
    setForm(SAMPLES[presetKey]);
    setResult(null);
  };

  const handleClear = () => {
    setForm(EMPTY_FORM);
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResult(null);

    const applicantIncome = Number(form.ApplicantIncome);
    const coapplicantIncome =
      form.CoapplicantIncome === "" ? 0 : Number(form.CoapplicantIncome);
    const loanAmount = Number(form.LoanAmount);

    if (
      form.ApplicantIncome === "" ||
      form.LoanAmount === "" ||
      form.Credit_History === "" ||
      form.Education === "" ||
      form.Property_Area === ""
    ) {
      setResult({ error: "Please fill in all required fields." });
      return;
    }

    if (
      !Number.isFinite(applicantIncome) ||
      !Number.isFinite(coapplicantIncome) ||
      !Number.isFinite(loanAmount) ||
      applicantIncome < 0 ||
      coapplicantIncome < 0 ||
      loanAmount <= 0
    ) {
      setResult({
        error: "Please enter valid numbers (Loan Amount must be greater than 0).",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ApplicantIncome: applicantIncome,
          CoapplicantIncome: coapplicantIncome,
          LoanAmount: loanAmount,
          Credit_History: Number(form.Credit_History),
          Education: form.Education,
          Property_Area: form.Property_Area,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setResult({ error: data?.error || "Prediction request failed." });
      } else {
        setResult(data);
      }
    } catch (err) {
      setResult({ error: "Prediction failed. Check API server." });
    } finally {
      setLoading(false);
    }
  };

  const isApproved =
    typeof result?.decision === "string" &&
    result.decision.toLowerCase().includes("approv");

  const probPercent =
    typeof result?.approval_probability === "number"
      ? Math.max(0, Math.min(100, result.approval_probability * 100))
      : null;

  return (
    <>
      <Head>
        <title>Loan Approval Prediction</title>
        <meta
          name="description"
          content="Loan Approval Prediction using scikit-learn pipeline and cross-validated GridSearchCV"
        />
      </Head>

      <div className="page-wrap">
        <main className="card">
          <header className="header">
            <span className="pill">ML Pipeline • GridSearchCV</span>
            <h1>Loan Approval Prediction</h1>
            <p className="subtitle">
              Enter applicant details to estimate loan eligibility and approval
              probability.
            </p>

            <div className="presets" aria-label="Sample Applicant Presets">
              <button
                type="button"
                className="preset-btn"
                onClick={() => applySample("strong")}
              >
                Sample: Strong Profile
              </button>
              <button
                type="button"
                className="preset-btn"
                onClick={() => applySample("risky")}
              >
                Sample: Low Credit / High Loan
              </button>
              <button
                type="button"
                className="preset-btn clear-btn"
                onClick={handleClear}
              >
                Clear Form
              </button>
            </div>
          </header>

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="field">
              <label htmlFor="ApplicantIncome">Applicant Income</label>
              <input
                id="ApplicantIncome"
                type="number"
                name="ApplicantIncome"
                min="0"
                step="any"
                placeholder="Enter applicant income"
                value={form.ApplicantIncome}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="CoapplicantIncome">Coapplicant Income</label>
              <input
                id="CoapplicantIncome"
                type="number"
                name="CoapplicantIncome"
                min="0"
                step="any"
                placeholder="Enter coapplicant income (optional)"
                value={form.CoapplicantIncome}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor="LoanAmount">Loan Amount</label>
              <input
                id="LoanAmount"
                type="number"
                name="LoanAmount"
                min="1"
                step="any"
                placeholder="Enter loan amount"
                value={form.LoanAmount}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="Credit_History">Credit History</label>
              <select
                id="Credit_History"
                name="Credit_History"
                value={form.Credit_History}
                onChange={handleChange}
                required
              >
                <option value="">Select credit history</option>
                <option value="1">1 — Good Credit History</option>
                <option value="0">0 — Poor / No History</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="Education">Education</label>
              <select
                id="Education"
                name="Education"
                value={form.Education}
                onChange={handleChange}
                required
              >
                <option value="">Select education</option>
                <option value="Graduate">Graduate</option>
                <option value="Not Graduate">Not Graduate</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="Property_Area">Property Area</label>
              <select
                id="Property_Area"
                name="Property_Area"
                value={form.Property_Area}
                onChange={handleChange}
                required
              >
                <option value="">Select property area</option>
                <option value="Urban">Urban</option>
                <option value="Semiurban">Semiurban</option>
                <option value="Rural">Rural</option>
              </select>
            </div>

            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? "Evaluating Application..." : "Predict Loan Status"}
            </button>
          </form>

          {result?.error && (
            <div className="error-box" role="alert">
              {result.error}
            </div>
          )}

          {result && !result.error && (
            <section
              className={`result-card ${isApproved ? "approved" : "rejected"}`}
              aria-live="polite"
            >
              <div className="result-top">
                <div>
                  <span className="result-label">Prediction Decision</span>
                  <h2>{result.decision}</h2>
                </div>
                <span className="badge">
                  {isApproved ? "Eligible" : "Needs Review"}
                </span>
              </div>

              {probPercent !== null && (
                <div className="prob-block">
                  <div className="prob-meta">
                    <span>Approval Probability</span>
                    <strong>{probPercent.toFixed(2)}%</strong>
                  </div>
                  <div className="track">
                    <div
                      className="fill"
                      style={{ width: `${probPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {result.model_metrics && (
                <div className="metrics-grid">
                  <div className="metric-box">
                    <span>Accuracy</span>
                    <strong>
                      {(result.model_metrics.accuracy * 100).toFixed(1)}%
                    </strong>
                  </div>
                  <div className="metric-box">
                    <span>F1 Score</span>
                    <strong>{result.model_metrics.f1.toFixed(3)}</strong>
                  </div>
                  <div className="metric-box">
                    <span>ROC-AUC</span>
                    <strong>{result.model_metrics.roc_auc.toFixed(3)}</strong>
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      <style jsx>{`
        .page-wrap {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 32px 16px;
          background: linear-gradient(
            155deg,
            #f7f4fb 0%,
            #eef6f4 55%,
            #fdf6ee 100%
          );
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI",
            Roboto, sans-serif;
          color: #26303d;
        }

        .card {
          width: 100%;
          max-width: 720px;
          background: #fffdfb;
          border: 1px solid #e6e2ee;
          border-radius: 20px;
          padding: 28px;
          box-shadow: 0 14px 36px rgba(66, 76, 104, 0.07);
        }

        .header {
          margin-bottom: 24px;
        }

        .pill {
          display: inline-block;
          font-size: 12px;
          font-weight: 600;
          color: #564d7a;
          background: #ece8f8;
          padding: 5px 12px;
          border-radius: 999px;
          margin-bottom: 10px;
        }

        h1 {
          margin: 0 0 6px;
          font-size: 28px;
          font-weight: 700;
          color: #222b38;
          letter-spacing: -0.02em;
        }

        .subtitle {
          margin: 0;
          font-size: 14px;
          color: #5c6878;
          line-height: 1.5;
        }

        .presets {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 14px;
        }

        .preset-btn {
          border: 1px solid #d9e5e2;
          background: #eef7f4;
          color: #2f5951;
          font-size: 12.5px;
          font-weight: 600;
          padding: 7px 12px;
          border-radius: 10px;
          cursor: pointer;
          transition: background 0.15s ease, border-color 0.15s ease;
        }

        .preset-btn:hover {
          background: #e1f1ec;
          border-color: #c2dad3;
        }

        .clear-btn {
          background: #f7f4fb;
          border-color: #e2dcef;
          color: #564d7a;
        }

        .clear-btn:hover {
          background: #ece8f8;
          border-color: #d2cae9;
        }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        label {
          font-size: 13px;
          font-weight: 600;
          color: #3c4858;
        }

        input,
        select {
          height: 42px;
          padding: 0 12px;
          border-radius: 11px;
          border: 1px solid #dcd9e6;
          background: #faf9fd;
          color: #222b38;
          font-size: 14px;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease,
            background 0.15s ease;
        }

        input:focus,
        select:focus {
          background: #ffffff;
          border-color: #8b7ec8;
          box-shadow: 0 0 0 3px rgba(139, 126, 200, 0.18);
        }

        .submit-btn {
          grid-column: 1 / -1;
          margin-top: 6px;
          height: 46px;
          border: none;
          border-radius: 12px;
          background: #7c6ec2;
          color: #ffffff;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(124, 110, 194, 0.25);
          transition: background 0.15s ease, transform 0.1s ease;
        }

        .submit-btn:hover:not(:disabled) {
          background: #6b5cb3;
        }

        .submit-btn:active:not(:disabled) {
          transform: translateY(1px);
        }

        .submit-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .error-box {
          margin-top: 20px;
          padding: 14px 16px;
          border-radius: 12px;
          background: #fdecec;
          border: 1px solid #f4c7c7;
          color: #8f2d2d;
          font-size: 14px;
          font-weight: 500;
        }

        .result-card {
          margin-top: 24px;
          padding: 20px;
          border-radius: 16px;
          border: 1px solid transparent;
        }

        .result-card.approved {
          background: #edf7f2;
          border-color: #c7e6d7;
        }

        .result-card.rejected {
          background: #fdf0ec;
          border-color: #f3cfc4;
        }

        .result-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .result-label {
          display: block;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #5c6878;
          margin-bottom: 4px;
        }

        .result-top h2 {
          margin: 0;
          font-size: 22px;
          color: #222b38;
        }

        .badge {
          font-size: 12.5px;
          font-weight: 600;
          padding: 6px 12px;
          border-radius: 999px;
        }

        .approved .badge {
          background: #d2ede0;
          color: #235c43;
        }

        .rejected .badge {
          background: #f9d8ce;
          color: #873725;
        }

        .prob-block {
          margin-top: 16px;
        }

        .prob-meta {
          display: flex;
          justify-content: space-between;
          font-size: 13.5px;
          margin-bottom: 8px;
          color: #3c4858;
        }

        .track {
          width: 100%;
          height: 10px;
          border-radius: 999px;
          background: rgba(34, 43, 56, 0.08);
          overflow: hidden;
        }

        .fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.35s ease;
        }

        .approved .fill {
          background: #4ea882;
        }

        .rejected .fill {
          background: #d97b62;
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          margin-top: 18px;
        }

        .metric-box {
          background: rgba(255, 255, 255, 0.78);
          border: 1px solid rgba(34, 43, 56, 0.08);
          border-radius: 12px;
          padding: 12px;
          text-align: center;
        }

        .metric-box span {
          display: block;
          font-size: 12px;
          color: #5c6878;
          margin-bottom: 4px;
        }

        .metric-box strong {
          font-size: 15px;
          color: #222b38;
        }

        @media (max-width: 600px) {
          .card {
            padding: 20px;
          }

          .form-grid {
            grid-template-columns: 1fr;
          }

          .metrics-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}
