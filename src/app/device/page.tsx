import Link from "next/link"

export const instant = false

export const metadata = { title: "My Device — Dr. Scent" }

/**
 * Device control lives in the Dr. Scent app (BLE pairing + WiFi). The web page explains the flow and
 * does not pretend to have a device bound: there is no device account system on the web yet.
 */
export default function DevicePage() {
  return (
    <div className="ds-section" style={{ paddingTop: 40 }}>
      <div className="ds-wrap">
        <div className="ds-sec-head">
          <div>
            <p className="ds-eyebrow">My device</p>
            <h2>Pair, spray, schedule</h2>
          </div>
          <Link className="ds-link-btn" href="/shop">
            Shop oils →
          </Link>
        </div>

        <div className="ds-split">
          <div className="ds-panel">
            <h3 style={{ fontSize: 22, marginBottom: 12 }}>Pair in under 60 seconds</h3>
            <ul className="ds-feature-list">
              <li><span className="ds-tick">1</span><span>Hold the pairing button until the ring pulses blue.</span></li>
              <li><span className="ds-tick">2</span><span>Scan the QR on the base with the Dr. Scent app.</span></li>
              <li><span className="ds-tick">3</span><span>Name the room, choose an oil, set the schedule.</span></li>
            </ul>
            <p style={{ color: "var(--muted)", marginTop: 18, fontSize: 14 }}>
              Bluetooth pairing runs in the mobile app. This web store shares the same account and
              catalogue, so your oils and orders stay in sync.
            </p>
          </div>

          <div className="ds-panel">
            <p className="ds-eyebrow">Device status</p>
            <div className="ds-stock-list">
              <div className="ds-stock-row">
                <span className="ds-pin">⚪</span>
                <div>
                  <b>No device paired</b>
                  <small>Open the Dr. Scent app to connect a diffuser</small>
                </div>
                <span className="ds-end">—</span>
              </div>
            </div>
            <button className="ds-btn ds-btn-ghost ds-btn-block" style={{ marginTop: 16 }} disabled>
              ▶ Spray now (needs a paired device)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
