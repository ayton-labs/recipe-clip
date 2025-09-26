import React from "react"

function IndexPopup() {
  return (
    <div style={{ width: 300, height: 200, padding: 16, background: 'white' }}>
      <h1>TEST POPUP</h1>
      <p>If you see this, the popup window is working!</p>
      <button onClick={() => alert('Button clicked!')}>
        Test Button
      </button>
    </div>
  )
}

export default IndexPopup