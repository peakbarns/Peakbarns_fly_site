"""ENTSO-E Transparency Platform API client for Lithuanian balancing prices."""

import logging
from datetime import datetime, timezone
from xml.etree import ElementTree as ET

import requests

logger = logging.getLogger(__name__)

BASE_URL = "https://web-api.tp.entsoe.eu/api"
LITHUANIA_EIC = "10YLT-1001A0008-Q"

# ENTSO-E document/process types
DOC_TYPE_IMBALANCE_PRICE = "A85"
DOC_TYPE_ACTIVATION_PRICE = "A84"
PROCESS_TYPE_REALISED = "A16"


def _parse_datetime(dt_str):
    """Parse ENTSO-E datetime string to UTC datetime."""
    dt_str = dt_str.replace("Z", "+00:00")
    return datetime.fromisoformat(dt_str)


def _parse_price_document(xml_text):
    """Parse ENTSO-E price XML into a list of price points."""
    prices = []
    root = ET.fromstring(xml_text)

    ns = {"ns": "urn:iec62325.351:tc57wg16:451-6:balancingdocument:3:0"}
    if root.tag.startswith("{"):
        ns_uri = root.tag.split("}")[0].lstrip("{")
        ns = {"ns": ns_uri}

    for ts in root.findall(".//ns:TimeSeries", ns):
        business_type_el = ts.find("ns:businessType", ns)
        business_type = business_type_el.text if business_type_el is not None else "unknown"

        direction = "up" if business_type == "A01" else "down" if business_type == "A02" else business_type

        period = ts.find("ns:Period", ns)
        if period is None:
            continue

        time_interval = period.find("ns:timeInterval", ns)
        if time_interval is None:
            continue

        start_el = time_interval.find("ns:start", ns)
        if start_el is None:
            continue
        period_start = _parse_datetime(start_el.text)

        resolution_el = period.find("ns:resolution", ns)
        resolution_minutes = 15
        if resolution_el is not None:
            res = resolution_el.text
            if "PT60M" in res or "PT1H" in res:
                resolution_minutes = 60
            elif "PT30M" in res:
                resolution_minutes = 30
            elif "PT15M" in res:
                resolution_minutes = 15

        for point in period.findall("ns:Point", ns):
            position = int(point.find("ns:position", ns).text)
            price_el = point.find("ns:price.amount", ns)
            if price_el is None:
                # Try alternative tag name
                price_el = point.find("ns:imbalance_Price.amount", ns)
            if price_el is None:
                continue

            price = float(price_el.text)
            from datetime import timedelta
            timestamp = period_start + timedelta(minutes=resolution_minutes * (position - 1))

            prices.append({
                "timestamp": timestamp.isoformat(),
                "price": price,
                "direction": direction,
                "resolution_minutes": resolution_minutes,
            })

    return prices


def fetch_balancing_prices(api_key, start, end):
    """Fetch Lithuanian balancing activation prices from ENTSO-E.

    Returns a list of price points with timestamp, price, and direction.
    Falls back to imbalance prices if activation prices are unavailable.
    """
    start_str = start.strftime("%Y%m%d%H%M")
    end_str = end.strftime("%Y%m%d%H%M")

    all_prices = []

    # Try activation prices first (A84), then imbalance prices (A85)
    for doc_type in [DOC_TYPE_ACTIVATION_PRICE, DOC_TYPE_IMBALANCE_PRICE]:
        params = {
            "securityToken": api_key,
            "documentType": doc_type,
            "processType": PROCESS_TYPE_REALISED,
            "controlArea_Domain": LITHUANIA_EIC,
            "periodStart": start_str,
            "periodEnd": end_str,
        }

        logger.info(f"Fetching ENTSO-E data: docType={doc_type}, {start_str} to {end_str}")

        try:
            resp = requests.get(BASE_URL, params=params, timeout=30)

            if resp.status_code == 200 and "TimeSeries" in resp.text:
                prices = _parse_price_document(resp.text)
                if prices:
                    all_prices = prices
                    logger.info(f"Got {len(prices)} price points (docType={doc_type})")
                    break
            elif resp.status_code == 200:
                logger.info(f"No TimeSeries in response for docType={doc_type}, trying next...")
            else:
                logger.warning(f"ENTSO-E returned {resp.status_code} for docType={doc_type}")

            # Also try with area_Domain parameter name
            if not all_prices:
                params.pop("controlArea_Domain")
                params["area_Domain"] = LITHUANIA_EIC
                resp = requests.get(BASE_URL, params=params, timeout=30)

                if resp.status_code == 200 and "TimeSeries" in resp.text:
                    prices = _parse_price_document(resp.text)
                    if prices:
                        all_prices = prices
                        logger.info(f"Got {len(prices)} price points via area_Domain (docType={doc_type})")
                        break

        except requests.RequestException as e:
            logger.error(f"Request failed for docType={doc_type}: {e}")
            continue

    # Sort by timestamp
    all_prices.sort(key=lambda x: x["timestamp"])
    return all_prices


def fetch_day_ahead_prices(api_key, start, end):
    """Fetch day-ahead prices for reference/comparison."""
    start_str = start.strftime("%Y%m%d%H%M")
    end_str = end.strftime("%Y%m%d%H%M")

    params = {
        "securityToken": api_key,
        "documentType": "A44",  # Day-ahead prices
        "in_Domain": LITHUANIA_EIC,
        "out_Domain": LITHUANIA_EIC,
        "periodStart": start_str,
        "periodEnd": end_str,
    }

    try:
        resp = requests.get(BASE_URL, params=params, timeout=30)
        if resp.status_code == 200 and "TimeSeries" in resp.text:
            return _parse_price_document(resp.text)
    except requests.RequestException as e:
        logger.error(f"Day-ahead price fetch failed: {e}")

    return []
