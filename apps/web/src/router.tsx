import { createBrowserRouter, type RouteObject } from "react-router";
import { Layout } from "./Layout";
import { HomePage } from "./pages/HomePage";
import { LegacyManualRedirect, SectionPage } from "./pages/SectionPage";
import { LibraryPage } from "./pages/LibraryPage";
import { PublicationPage } from "./pages/PublicationPage";
import { SearchPage } from "./pages/SearchPage";
import { AskPage } from "./pages/AskPage";
import { AboutPage } from "./pages/AboutPage";
import { NotFoundPage } from "./pages/NotFoundPage";

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "library", element: <LibraryPage /> },
      { path: "library/:pub", element: <PublicationPage /> },
      { path: "library/:pub/:slug", element: <SectionPage /> },
      { path: "manual/:slug", element: <LegacyManualRedirect /> },
      { path: "search", element: <SearchPage /> },
      { path: "ask", element: <AskPage /> },
      { path: "about", element: <AboutPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
