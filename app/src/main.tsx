import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";

import { App } from "./App.js";
import { Attestations } from "./routes/attestations.js";
import { CaseRoute } from "./routes/case.js";
import { Home } from "./routes/home.js";
import { Queue } from "./routes/queue.js";

import "./styles.css";

const router = createBrowserRouter([
  {
    children: [
      { element: <Home />, index: true },
      { element: <Queue />, path: "queue" },
      { element: <CaseRoute />, path: "case/:caseId" },
      { element: <Attestations />, path: "attestations" },
    ],
    element: <App />,
    path: "/",
  },
]);

const rootElement = document.getElementById("root");
if (rootElement === null) {
  throw new Error("Root element #root not found.");
}

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
