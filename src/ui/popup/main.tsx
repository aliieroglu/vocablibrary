import React from "react";
import { createRoot } from "react-dom/client";
import "../../styles/app.css";
import { PopupApp } from "./PopupApp";

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <PopupApp />
  </React.StrictMode>
);
