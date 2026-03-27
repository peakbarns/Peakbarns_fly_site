"""BESS charge/discharge optimization engine using linear programming."""

import logging
from scipy.optimize import linprog
import numpy as np

logger = logging.getLogger(__name__)


def optimize_schedule(prices, bess_params):
    """Optimize BESS charge/discharge schedule to maximize revenue.

    Uses linear programming to find the optimal charge/discharge pattern
    given price forecasts and battery constraints.

    Args:
        prices: List of dicts with 'timestamp', 'price', 'direction'
        bess_params: Dict with battery parameters:
            - capacity_mwh: Total battery capacity
            - max_power_mw: Max charge/discharge rate
            - efficiency: Round-trip efficiency (0-1)
            - degradation_cost: Cost per MWh cycled (EUR)
            - min_soc / max_soc: State of charge limits (0-1)
            - initial_soc: Starting SoC (0-1)
            - grid_fees: Grid fees per MWh (EUR)

    Returns:
        Dict with schedule, soc_profile, and revenue summary.
    """
    # Merge up/down prices by timestamp into a single price per period
    price_by_time = {}
    for p in prices:
        ts = p["timestamp"]
        if ts not in price_by_time:
            price_by_time[ts] = {"timestamp": ts, "price_up": None, "price_down": None, "resolution_minutes": p.get("resolution_minutes", 60)}

        if p["direction"] == "up":
            price_by_time[ts]["price_up"] = p["price"]
        elif p["direction"] == "down":
            price_by_time[ts]["price_down"] = p["price"]
        else:
            # If direction is unknown, use as both
            price_by_time[ts]["price_up"] = p["price"]
            price_by_time[ts]["price_down"] = p["price"]

    periods = sorted(price_by_time.values(), key=lambda x: x["timestamp"])

    if not periods:
        return {"schedule": [], "soc_profile": [], "summary": {"total_revenue": 0, "total_cycles": 0}}

    # Fill missing prices: use the available one or 0
    for p in periods:
        if p["price_up"] is None:
            p["price_up"] = p["price_down"] if p["price_down"] is not None else 0
        if p["price_down"] is None:
            p["price_down"] = p["price_up"]

    n = len(periods)
    capacity = bess_params["capacity_mwh"]
    max_power = bess_params["max_power_mw"]
    eff = bess_params["efficiency"]
    sqrt_eff = np.sqrt(eff)  # Split efficiency between charge and discharge
    deg_cost = bess_params["degradation_cost"]
    min_soc = bess_params["min_soc"]
    max_soc = bess_params["max_soc"]
    initial_soc = bess_params["initial_soc"]
    grid_fees = bess_params["grid_fees"]

    # Decision variables: charge[i], discharge[i] for each period (both >= 0)
    # x = [charge_0, ..., charge_n-1, discharge_0, ..., discharge_n-1]
    # Objective: maximize sum(discharge[i] * price_up[i] - charge[i] * price_down[i] - deg_cost * (charge[i] + discharge[i]) - grid_fees * (charge[i] + discharge[i]))
    # linprog minimizes, so negate the objective

    c = np.zeros(2 * n)
    for i, p in enumerate(periods):
        duration_hours = p["resolution_minutes"] / 60.0
        # Charge cost (we pay to charge)
        charge_cost = p["price_down"] + deg_cost + grid_fees
        c[i] = charge_cost * duration_hours  # minimize cost = maximize negative cost

        # Discharge revenue (we earn from discharging)
        discharge_rev = p["price_up"] - deg_cost - grid_fees
        c[n + i] = -discharge_rev * duration_hours  # negate for minimization

    # Constraints:
    # 1. SoC bounds: min_soc * capacity <= SoC[i] <= max_soc * capacity
    #    SoC[i] = initial_soc * capacity + sum(charge[0:i+1] * sqrt_eff - discharge[0:i+1] / sqrt_eff) * duration
    # 2. Power bounds: 0 <= charge[i] <= max_power, 0 <= discharge[i] <= max_power

    A_ub = []
    b_ub = []

    initial_energy = initial_soc * capacity

    for i in range(n):
        duration_hours = periods[i]["resolution_minutes"] / 60.0

        # SoC upper bound: SoC[i] <= max_soc * capacity
        # initial_energy + sum_{j=0}^{i}(charge[j]*sqrt_eff - discharge[j]/sqrt_eff)*duration[j] <= max_soc * capacity
        row_upper = np.zeros(2 * n)
        for j in range(i + 1):
            dj = periods[j]["resolution_minutes"] / 60.0
            row_upper[j] = sqrt_eff * dj       # charge contribution
            row_upper[n + j] = -dj / sqrt_eff   # discharge contribution (reduces SoC)
        A_ub.append(row_upper)
        b_ub.append(max_soc * capacity - initial_energy)

        # SoC lower bound: SoC[i] >= min_soc * capacity
        # -(initial_energy + sum(...)) <= -min_soc * capacity
        row_lower = np.zeros(2 * n)
        for j in range(i + 1):
            dj = periods[j]["resolution_minutes"] / 60.0
            row_lower[j] = -sqrt_eff * dj
            row_lower[n + j] = dj / sqrt_eff
        A_ub.append(row_lower)
        b_ub.append(initial_energy - min_soc * capacity)

    A_ub = np.array(A_ub) if A_ub else None
    b_ub = np.array(b_ub) if b_ub else None

    # Bounds: 0 <= charge[i] <= max_power, 0 <= discharge[i] <= max_power
    bounds = [(0, max_power)] * n + [(0, max_power)] * n

    # Solve
    try:
        result = linprog(c, A_ub=A_ub, b_ub=b_ub, bounds=bounds, method="highs")

        if not result.success:
            logger.warning(f"Optimization did not converge: {result.message}")
            # Return zero schedule
            return _build_zero_schedule(periods, initial_soc, capacity)

        charge = result.x[:n]
        discharge = result.x[n:]
    except Exception as e:
        logger.error(f"Optimization failed: {e}")
        return _build_zero_schedule(periods, initial_soc, capacity)

    # Build output schedule
    schedule = []
    soc_profile = []
    current_energy = initial_energy
    total_revenue = 0
    total_charged = 0
    total_discharged = 0

    for i, p in enumerate(periods):
        duration_hours = p["resolution_minutes"] / 60.0
        ch = charge[i] * duration_hours
        disch = discharge[i] * duration_hours

        energy_in = ch * sqrt_eff
        energy_out = disch / sqrt_eff
        current_energy = current_energy + energy_in - energy_out

        # Revenue for this period
        rev = (discharge[i] * p["price_up"] - charge[i] * p["price_down"]) * duration_hours
        costs = (deg_cost + grid_fees) * (ch + disch)
        net_rev = rev - costs
        total_revenue += net_rev
        total_charged += ch
        total_discharged += disch

        # Determine action
        threshold = 0.01  # MW threshold for action
        if charge[i] > threshold and discharge[i] > threshold:
            action = "charge" if charge[i] > discharge[i] else "discharge"
        elif charge[i] > threshold:
            action = "charge"
        elif discharge[i] > threshold:
            action = "discharge"
        else:
            action = "idle"

        schedule.append({
            "timestamp": p["timestamp"],
            "action": action,
            "charge_mw": round(charge[i], 3),
            "discharge_mw": round(discharge[i], 3),
            "price_up": p["price_up"],
            "price_down": p["price_down"],
            "revenue_eur": round(net_rev, 2),
            "resolution_minutes": p["resolution_minutes"],
        })

        soc_profile.append({
            "timestamp": p["timestamp"],
            "soc_pct": round((current_energy / capacity) * 100, 2),
            "soc_mwh": round(current_energy, 3),
        })

    total_cycles = (total_charged + total_discharged) / (2 * capacity) if capacity > 0 else 0

    return {
        "schedule": schedule,
        "soc_profile": soc_profile,
        "summary": {
            "total_revenue_eur": round(total_revenue, 2),
            "total_charged_mwh": round(total_charged, 2),
            "total_discharged_mwh": round(total_discharged, 2),
            "total_cycles": round(total_cycles, 3),
            "avg_charge_price": round(
                sum(s["price_down"] * s["charge_mw"] for s in schedule) /
                max(sum(s["charge_mw"] for s in schedule), 0.001), 2
            ),
            "avg_discharge_price": round(
                sum(s["price_up"] * s["discharge_mw"] for s in schedule) /
                max(sum(s["discharge_mw"] for s in schedule), 0.001), 2
            ),
        },
    }


def _build_zero_schedule(periods, initial_soc, capacity):
    """Return an idle schedule when optimization fails."""
    schedule = []
    soc_profile = []
    for p in periods:
        schedule.append({
            "timestamp": p["timestamp"],
            "action": "idle",
            "charge_mw": 0,
            "discharge_mw": 0,
            "price_up": p.get("price_up", 0),
            "price_down": p.get("price_down", 0),
            "revenue_eur": 0,
            "resolution_minutes": p.get("resolution_minutes", 60),
        })
        soc_profile.append({
            "timestamp": p["timestamp"],
            "soc_pct": round(initial_soc * 100, 2),
            "soc_mwh": round(initial_soc * capacity, 3),
        })
    return {
        "schedule": schedule,
        "soc_profile": soc_profile,
        "summary": {"total_revenue_eur": 0, "total_charged_mwh": 0, "total_discharged_mwh": 0, "total_cycles": 0},
    }
