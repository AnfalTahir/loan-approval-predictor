import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import joblib
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
ARTIFACT_PATH = Path(
    os.getenv("MODEL_ARTIFACTS_PATH", BASE_DIR / "ml" / "model_artifacts.joblib")
)
ARTIFACTS = joblib.load(ARTIFACT_PATH)
PIPELINE = ARTIFACTS["pipeline"]


class PredictHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def _send_json(self, status_code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != "/api/predict":
            self._send_json(404, {"error": "Not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", 0))
            payload = json.loads(self.rfile.read(length).decode("utf-8"))

            input_df = pd.DataFrame([{
                "ApplicantIncome": float(payload["ApplicantIncome"]),
                "CoapplicantIncome": float(payload.get("CoapplicantIncome", 0)),
                "LoanAmount": float(payload["LoanAmount"]),
                "Loan_Amount_Term": float(payload.get("Loan_Amount_Term", 360)),
                "Credit_History": float(payload["Credit_History"]),
                "Education": payload.get("Education", "Graduate"),
                "Property_Area": payload.get("Property_Area", "Urban"),
                "Self_Employed": payload.get("Self_Employed", "No"),
            }])

            pred = int(PIPELINE.predict(input_df)[0])
            proba = float(PIPELINE.predict_proba(input_df)[0][1])

            response = {
                "approved": bool(pred == 1),
                "decision": "Approved" if pred == 1 else "Rejected",
                "approval_probability": round(proba, 4),
                "model_metrics": ARTIFACTS["test_metrics"],
            }
            self._send_json(200, response)
        except Exception as exc:
            self._send_json(400, {"error": str(exc)})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8001), PredictHandler)
    print("Python ML API running at http://127.0.0.1:8001/api/predict", flush=True)
    server.serve_forever()
