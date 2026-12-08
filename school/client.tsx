import React from "react";
import { createRoot } from "react-dom/client";
import Home from "../app/page";
import "../app/globals.css";
import "../app/journey.css";
import "../app/expedition.css";
createRoot(document.getElementById("quest")!).render(<Home />);
