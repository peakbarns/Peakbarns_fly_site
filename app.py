import os
import json
import logging
from datetime import datetime, timedelta, timezone
from flask import Flask, render_template, jsonify, request
from entsoe_client import fetch_balancing_prices
from optimizer import optimize_schedule

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

ENTSOE_API_KEY = os.environ.get("ENTSOE_API_KEY", "d40c817a-a4d5-448d-837b-8de4fb89f621")


@app.route("/")
def dashboard():
    return render_template("dashboard.html")


@app.route("/api/prices")
def get_prices():
    """Fetch live Lithuanian balancing market prices from ENTSO-E."""
    try:
        hours_back = int(request.args.get("hours_back", 24))
        hours_forward = int(request.args.get("hours_forward", 24))

        now = datetime.now(timezone.utc)
        start = now - timedelta(hours=hours_back)
        end = now + timedelta(hours=hours_forward)

        prices = fetch_balancing_prices(ENTSOE_API_KEY, start, end)
        return jsonify({"status": "ok", "prices": prices})
    except Exception as e:
        logger.error(f"Error fetching prices: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500


@app.route("/api/optimize", methods=["POST"])
def run_optimization():
    """Run BESS optimization with user-configured parameters."""
    try:
        data = request.get_json()

        bess_params = {
            "capacity_mwh": float(data.get("capacity_mwh", 10)),
            "max_power_mw": float(data.get("max_power_mw", 5)),
            "efficiency": float(data.get("efficiency", 90)) / 100.0,
            "degradation_cost": float(data.get("degradation_cost", 5)),
            "min_soc": float(data.get("min_soc", 10)) / 100.0,
            "max_soc": float(data.get("max_soc", 90)) / 100.0,
            "initial_soc": float(data.get("initial_soc", 50)) / 100.0,
            "grid_fees": float(data.get("grid_fees", 2)),
        }

        prices = data.get("prices", [])
        if not prices:
            return jsonify({"status": "error", "message": "No price data provided"}), 400

        result = optimize_schedule(prices, bess_params)
        return jsonify({"status": "ok", "schedule": result})
    except Exception as e:
        logger.error(f"Optimization error: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port, debug=True)
