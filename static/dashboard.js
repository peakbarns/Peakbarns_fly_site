// BESS Dashboard - Lithuania Balancing Market

let priceChart, socChart, powerChart, revenueChart;
let currentPrices = [];
let autoRefreshInterval = null;

// ---- Initialization ----

document.addEventListener("DOMContentLoaded", () => {
    initCharts();
    fetchAndOptimize();
    setupAutoRefresh();
    setupParameterListeners();
});

function setupParameterListeners() {
    // Re-run optimization when any BESS parameter changes
    const inputs = document.querySelectorAll("#bessConfig input");
    let debounceTimer;
    inputs.forEach(input => {
        input.addEventListener("change", () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                if (currentPrices.length > 0) {
                    runOptimization();
                }
            }, 300);
        });
    });
}

function setupAutoRefresh() {
    const checkbox = document.getElementById("autoRefresh");
    checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
            autoRefreshInterval = setInterval(fetchAndOptimize, 5 * 60 * 1000);
        } else {
            clearInterval(autoRefreshInterval);
        }
    });
    // Start auto-refresh
    autoRefreshInterval = setInterval(fetchAndOptimize, 5 * 60 * 1000);
}

// ---- Data Fetching ----

async function fetchAndOptimize() {
    const btn = document.getElementById("optimizeBtn");
    btn.disabled = true;
    btn.textContent = "Loading prices...";
    setStatus("Fetching...", false);

    try {
        const hoursBack = document.getElementById("hours_back").value;
        const hoursForward = document.getElementById("hours_forward").value;

        const resp = await fetch(`/api/prices?hours_back=${hoursBack}&hours_forward=${hoursForward}`);
        const data = await resp.json();

        if (data.status === "ok" && data.prices.length > 0) {
            currentPrices = data.prices;
            setStatus(`${data.prices.length} price points loaded`, true);
            await runOptimization();
        } else if (data.status === "ok") {
            setStatus("No price data available", false);
            btn.disabled = false;
            btn.textContent = "Optimize Schedule";
        } else {
            setStatus(`Error: ${data.message}`, false);
            btn.disabled = false;
            btn.textContent = "Optimize Schedule";
        }
    } catch (err) {
        setStatus(`Connection error: ${err.message}`, false);
        btn.disabled = false;
        btn.textContent = "Optimize Schedule";
    }
}

async function runOptimization() {
    if (currentPrices.length === 0) {
        return fetchAndOptimize();
    }

    const btn = document.getElementById("optimizeBtn");
    btn.disabled = true;
    btn.textContent = "Optimizing...";

    const params = {
        capacity_mwh: parseFloat(document.getElementById("capacity_mwh").value),
        max_power_mw: parseFloat(document.getElementById("max_power_mw").value),
        efficiency: parseFloat(document.getElementById("efficiency").value),
        degradation_cost: parseFloat(document.getElementById("degradation_cost").value),
        grid_fees: parseFloat(document.getElementById("grid_fees").value),
        min_soc: parseFloat(document.getElementById("min_soc").value),
        max_soc: parseFloat(document.getElementById("max_soc").value),
        initial_soc: parseFloat(document.getElementById("initial_soc").value),
        prices: currentPrices,
    };

    try {
        const resp = await fetch("/api/optimize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(params),
        });
        const data = await resp.json();

        if (data.status === "ok") {
            renderDashboard(data.schedule);
            updateTimestamp();
        } else {
            setStatus(`Optimization error: ${data.message}`, false);
        }
    } catch (err) {
        setStatus(`Error: ${err.message}`, false);
    }

    btn.disabled = false;
    btn.textContent = "Optimize Schedule";
}

// ---- Rendering ----

function renderDashboard(result) {
    updateKPIs(result.summary);
    updatePriceChart(result.schedule);
    updateSoCChart(result.soc_profile);
    updatePowerChart(result.schedule);
    updateRevenueChart(result.schedule);
    updateTable(result.schedule, result.soc_profile);
}

function updateKPIs(summary) {
    const el = (id, val) => document.getElementById(id).textContent = val;
    el("kpiRevenue", formatCurrency(summary.total_revenue_eur));
    el("kpiCharged", summary.total_charged_mwh.toFixed(1));
    el("kpiDischarged", summary.total_discharged_mwh.toFixed(1));
    el("kpiCycles", summary.total_cycles.toFixed(2));
    el("kpiAvgCharge", summary.avg_charge_price ? summary.avg_charge_price.toFixed(1) : "--");
    el("kpiAvgDischarge", summary.avg_discharge_price ? summary.avg_discharge_price.toFixed(1) : "--");
}

function formatCurrency(val) {
    if (val === undefined || val === null) return "--";
    const sign = val >= 0 ? "" : "-";
    return sign + Math.abs(val).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// ---- Charts ----

function initCharts() {
    const defaultOpts = {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 400 },
        plugins: {
            legend: {
                labels: { color: "#8899aa", font: { size: 11 } }
            }
        },
        scales: {
            x: {
                type: "time",
                time: { tooltipFormat: "MMM d, HH:mm" },
                ticks: { color: "#8899aa", font: { size: 10 }, maxRotation: 45 },
                grid: { color: "rgba(42, 58, 74, 0.5)" }
            },
            y: {
                ticks: { color: "#8899aa", font: { size: 10 } },
                grid: { color: "rgba(42, 58, 74, 0.5)" }
            }
        }
    };

    priceChart = new Chart(document.getElementById("priceChart"), {
        type: "line",
        data: { datasets: [] },
        options: {
            ...defaultOpts,
            plugins: {
                ...defaultOpts.plugins,
                tooltip: {
                    callbacks: {
                        label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(2)} EUR/MWh`
                    }
                }
            },
            scales: {
                ...defaultOpts.scales,
                y: { ...defaultOpts.scales.y, title: { display: true, text: "EUR/MWh", color: "#8899aa" } }
            }
        }
    });

    socChart = new Chart(document.getElementById("socChart"), {
        type: "line",
        data: { datasets: [] },
        options: {
            ...defaultOpts,
            scales: {
                ...defaultOpts.scales,
                y: {
                    ...defaultOpts.scales.y,
                    min: 0, max: 100,
                    title: { display: true, text: "SoC %", color: "#8899aa" }
                }
            }
        }
    });

    powerChart = new Chart(document.getElementById("powerChart"), {
        type: "bar",
        data: { datasets: [] },
        options: {
            ...defaultOpts,
            scales: {
                ...defaultOpts.scales,
                y: { ...defaultOpts.scales.y, title: { display: true, text: "MW", color: "#8899aa" } }
            }
        }
    });

    revenueChart = new Chart(document.getElementById("revenueChart"), {
        type: "line",
        data: { datasets: [] },
        options: {
            ...defaultOpts,
            scales: {
                ...defaultOpts.scales,
                y: { ...defaultOpts.scales.y, title: { display: true, text: "EUR", color: "#8899aa" } }
            }
        }
    });
}

function updatePriceChart(schedule) {
    const labels = schedule.map(s => new Date(s.timestamp));
    const priceUp = schedule.map(s => s.price_up);
    const priceDown = schedule.map(s => s.price_down);

    // Background colors based on action
    const bgColors = schedule.map(s => {
        if (s.action === "charge") return "rgba(0, 230, 118, 0.1)";
        if (s.action === "discharge") return "rgba(255, 82, 82, 0.1)";
        return "transparent";
    });

    priceChart.data = {
        labels,
        datasets: [
            {
                label: "Upward Price",
                data: priceUp,
                borderColor: "#ff5252",
                backgroundColor: "rgba(255, 82, 82, 0.1)",
                borderWidth: 1.5,
                pointRadius: 0,
                fill: false,
                tension: 0.2,
            },
            {
                label: "Downward Price",
                data: priceDown,
                borderColor: "#00e676",
                backgroundColor: "rgba(0, 230, 118, 0.1)",
                borderWidth: 1.5,
                pointRadius: 0,
                fill: false,
                tension: 0.2,
            },
            {
                label: "Action Zone",
                data: priceUp,
                backgroundColor: bgColors,
                borderWidth: 0,
                pointRadius: 0,
                fill: true,
                type: "bar",
                barPercentage: 1.0,
                categoryPercentage: 1.0,
                yAxisID: "y",
            }
        ]
    };
    priceChart.update();
}

function updateSoCChart(socProfile) {
    const minSoc = parseFloat(document.getElementById("min_soc").value);
    const maxSoc = parseFloat(document.getElementById("max_soc").value);

    socChart.data = {
        labels: socProfile.map(s => new Date(s.timestamp)),
        datasets: [
            {
                label: "SoC",
                data: socProfile.map(s => s.soc_pct),
                borderColor: "#448aff",
                backgroundColor: "rgba(68, 138, 255, 0.15)",
                borderWidth: 2,
                pointRadius: 0,
                fill: true,
                tension: 0.3,
            },
            {
                label: "Max SoC",
                data: socProfile.map(() => maxSoc),
                borderColor: "rgba(255, 82, 82, 0.4)",
                borderWidth: 1,
                borderDash: [5, 5],
                pointRadius: 0,
                fill: false,
            },
            {
                label: "Min SoC",
                data: socProfile.map(() => minSoc),
                borderColor: "rgba(255, 209, 64, 0.4)",
                borderWidth: 1,
                borderDash: [5, 5],
                pointRadius: 0,
                fill: false,
            }
        ]
    };
    socChart.update();
}

function updatePowerChart(schedule) {
    powerChart.data = {
        labels: schedule.map(s => new Date(s.timestamp)),
        datasets: [
            {
                label: "Charge",
                data: schedule.map(s => s.charge_mw),
                backgroundColor: "rgba(0, 230, 118, 0.7)",
                borderColor: "#00e676",
                borderWidth: 1,
            },
            {
                label: "Discharge",
                data: schedule.map(s => -s.discharge_mw),
                backgroundColor: "rgba(255, 82, 82, 0.7)",
                borderColor: "#ff5252",
                borderWidth: 1,
            }
        ]
    };
    powerChart.update();
}

function updateRevenueChart(schedule) {
    let cumRev = 0;
    const cumulative = schedule.map(s => {
        cumRev += s.revenue_eur;
        return cumRev;
    });

    revenueChart.data = {
        labels: schedule.map(s => new Date(s.timestamp)),
        datasets: [{
            label: "Cumulative Revenue",
            data: cumulative,
            borderColor: cumRev >= 0 ? "#00e676" : "#ff5252",
            backgroundColor: cumRev >= 0 ? "rgba(0, 230, 118, 0.1)" : "rgba(255, 82, 82, 0.1)",
            borderWidth: 2,
            pointRadius: 0,
            fill: true,
            tension: 0.3,
        }]
    };
    revenueChart.update();
}

// ---- Table ----

function updateTable(schedule, socProfile) {
    const tbody = document.getElementById("scheduleBody");
    tbody.innerHTML = "";

    schedule.forEach((s, i) => {
        const soc = socProfile[i] ? socProfile[i].soc_pct : "--";
        const tr = document.createElement("tr");
        tr.className = s.action;

        const time = new Date(s.timestamp);
        const timeStr = time.toLocaleString("en-GB", {
            month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false
        });

        tr.innerHTML = `
            <td>${timeStr}</td>
            <td><span class="action-badge ${s.action}">${s.action}</span></td>
            <td>${s.charge_mw > 0 ? s.charge_mw.toFixed(2) : "-"}</td>
            <td>${s.discharge_mw > 0 ? s.discharge_mw.toFixed(2) : "-"}</td>
            <td>${s.price_up.toFixed(2)}</td>
            <td>${s.price_down.toFixed(2)}</td>
            <td class="${s.revenue_eur >= 0 ? 'positive' : 'negative'}">${s.revenue_eur.toFixed(2)}</td>
            <td>${soc}%</td>
        `;
        tbody.appendChild(tr);
    });
}

// ---- Helpers ----

function setStatus(msg, online) {
    const el = document.getElementById("connectionStatus");
    el.textContent = msg;
    el.className = "status-badge " + (online ? "online" : "offline");
}

function updateTimestamp() {
    document.getElementById("lastUpdate").textContent =
        "Updated: " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
