export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Handle the hidden Google Sheet proxy at /products
    if (url.pathname === "/products") {
      const sheetUrl = env.SHEET_URL;

      if (!sheetUrl) {
        return new Response("Missing SHEET_URL environment variable in Cloudflare.", {
          status: 500
        });
      }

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
          return new Response(`Google Sheets returned HTTP ${response.status}`, {
            status: response.status
          });
        }

        const csvText = await response.text();
        if (csvText.trim().startsWith("<!DOCTYPE html>")) {
          return new Response(
            "Sheet is private. Set Share access to 'Anyone with the link' or Publish to web.",
            { status: 403 }
          );
        }

        return new Response(csvText, {
          status: 200,
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Cache-Control": "public, max-age=60"
          }
        });
      } catch (err) {
        return new Response(`Server error fetching products: ${err.message}`, {
          status: 500
        });
      }
    }

    // Serve index.html, shipping.html, and all image folders
    return env.ASSETS.fetch(request);
  }
};
