import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";

import "./styles/variables.css";
import "./styles/global.css";
import "./styles/hero.css";
import "./styles/theme.css";

import App from "./App";
import ScrollToTop from "./components/ScrollToTop";

// Initialize saved institutional theme palette (navy / gold / emerald)
try {
  const savedPalette = localStorage.getItem("portal_theme_palette") || "navy";
  document.documentElement.setAttribute("data-portal-theme", savedPalette);
} catch (e) {}


ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <App />
    </BrowserRouter>
  </React.StrictMode>
);