const express = require("express");
const fetch = require("node-fetch");

const app = express();
app.use(express.json());

// --- Health check (useful for testing in browser)
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "iris-mcp" });
});

// --- MCP endpoint
app.post("/mcp", async (req, res) => {
  try {
    const action = req.body?.action;
    const params = req.body?.params || {};

    if (!action) {
      return res.status(400).json({ error: "Missing 'action' in request body" });
    }

    // 1) Get IRIS OAuth token
    const tokenRes = await fetch("https://identity.hrapi.co.uk/connect/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.IRIS_CLIENT_ID,
        client_secret: process.env.IRIS_CLIENT_SECRET,
        grant_type: "client_credentials",
        scope: "hrapi"
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok) {
      return res.status(500).json({
        error: "Failed to obtain IRIS access token",
        details: tokenData
      });
    }

    const token = tokenData.access_token;

    // 2) Route actions to IRIS API
    if (action === "getEmployees") {
      const irisRes = await fetch("https://api.hrapi.co.uk/employees", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await irisRes.json();
      return res.status(irisRes.status).json(data);
    }

    if (action === "getEmployeeById") {
      if (!params.id) return res.status(400).json({ error: "Missing params.id" });

      const irisRes = await fetch(`https://api.hrapi.co.uk/employees/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await irisRes.json();
      return res.status(irisRes.status).json(data);
    }

    if (action === "getAbsences") {
      const irisRes = await fetch("https://api.hrapi.co.uk/attendance/absences", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await irisRes.json();
      return res.status(irisRes.status).json(data);
    }

    if (action === "getAbsenceReasons") {
      const irisRes = await fetch("https://api.hrapi.co.uk/attendance/absencereasons", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await irisRes.json();
      return res.status(irisRes.status).json(data);
    }

    // Unknown action
    return res.status(400).json({
      error: "Unknown action",
      supportedActions: ["getEmployees", "getEmployeeById", "getAbsences", "getAbsenceReasons"]
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Render provides PORT env var
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`iris-mcp listening on ${port}`));
``
