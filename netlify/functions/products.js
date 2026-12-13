exports.handler = async function () {
  const sheetUrl = process.env.SHEET_URL;

  if (!sheetUrl) {
    return {
      statusCode: 500,
      body: "Missing SHEET_URL environment variable in Netlify."
    };
  }

  // Convert standard Google Sheet URL or published CSV URL to direct CSV endpoint
  let csvEndpoint = sheetUrl.trim();
  if (!csvEndpoint.includes("output=csv") && !csvEndpoint.includes("tqx=out:csv")) {
    const match = csvEndpoint.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      csvEndpoint = `https://docs.google.com/spreadsheets/d/${match[1]}/gviz/tq?tqx=out:csv`;
    }
  }

  try {
    const response = await fetch(csvEndpoint);
    if (!response.ok) {
      return {
        statusCode: response.status,
        body: `Google Sheets returned HTTP ${response.status}`
      };
    }

    const csvText = await response.text();
    if (csvText.trim().startsWith("<!DOCTYPE html>")) {
      return {
        statusCode: 403,
        body: "Sheet is private. Set Share access to 'Anyone with the link' or Publish to web."
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Cache-Control": "public, max-age=60" // Caches for 60s for fast loading
      },
      body: csvText
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: `Server error fetching products: ${err.message}`
    };
  }
};