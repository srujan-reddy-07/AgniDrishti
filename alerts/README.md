# AgniDrishti Alert Subsystem

The AgniDrishti Alert Subsystem processes risk scores, AI confidence levels, and anomaly signals to trigger prioritized system alerts and support human-in-the-loop review workflows.

---

## 1. Alert Rules & Severities

| Rule Name | Trigger Condition | Severity | Primary Target |
|---|---|---|---|
| **`CRITICAL_RISK`** | `risk_score >= 80` | `CRITICAL` | Emergency First Responders |
| **`HIGH_RISK`** | `risk_score >= 60` and `ai_confidence >= 0.70` | `HIGH` | Operational Safety Team |
| **`LOW_CONFIDENCE_REVIEW`** | `ai_confidence < 0.70` | `MEDIUM` | Human Analyst Review Queue |
| **`UNUSUAL_THERMAL_ACTIVITY`** | `anomaly_status == "HIGHLY_UNUSUAL"` | `HIGH` | Safety Analysts & Inspectors |

---

## 2. Alert Lifecycle

```text
Incident Evaluated
        │
        ▼
Alert Rules Triggered
        │
        ▼
Saved to DB `alerts` table (acknowledged = False)
        │
        ├──────────────────────────┐
        ▼                          ▼
Human Analyst Review      API Acknowledgement
 (VERIFIED / DISMISSED)     (acknowledged = True)
```

---

## 3. API Integration

* `GET /api/alerts`: List active/historical system alerts.
* `POST /api/alerts/{alert_id}/acknowledge`: Mark alert as acknowledged.
* `POST /api/incidents/{incident_id}/review`: Transition incident review status (`VERIFIED`, `DISMISSED`, `NEEDS_REVIEW`).
