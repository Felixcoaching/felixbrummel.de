import { renderToString } from "react-dom/server";
import { Router } from "wouter";
import App from "./App";

// Wird nur beim Build benutzt: erzeugt den HTML-Text jeder Seite für Suchmaschinen und KI-Crawler
export function render(path: string) {
  return renderToString(
    <Router ssrPath={path}>
      <App />
    </Router>
  );
}
