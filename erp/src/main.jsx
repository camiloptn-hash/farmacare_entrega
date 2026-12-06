
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";

// Estilos de Bootstrap
import "bootstrap/dist/css/bootstrap.min.css";

// Estilos propios de FARMACARE
import "./index.css";
import "./App.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

