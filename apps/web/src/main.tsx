import React from "react";
import ReactDOM from "react-dom/client";
import { ConvexProvider } from "convex/react";
import { RouterProvider } from "react-router";
import { Analytics } from "@vercel/analytics/react";
import { stripQuery } from "./analytics";
import { convex } from "./convex";
import { router } from "./router";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ConvexProvider client={convex}>
      <RouterProvider router={router} />
    </ConvexProvider>
    <Analytics beforeSend={stripQuery} />
  </React.StrictMode>,
);
