import { createBrowserRouter, type RouteObject } from "react-router";
import { Layout } from "./Layout";
import { HomePage } from "./pages/HomePage";
import { LegacyManualRedirect, SectionPage } from "./pages/SectionPage";
import { LibraryPage } from "./pages/LibraryPage";
import { PublicationPage } from "./pages/PublicationPage";
import { PartsPage, PartsUnitPage } from "./pages/PartsPage";
import { PartPage } from "./pages/PartPage";
import { RefPage } from "./pages/RefPage";
import { SearchPage } from "./pages/SearchPage";
import { AskPage } from "./pages/AskPage";
import { AboutPage } from "./pages/AboutPage";
import { CommunityPage } from "./pages/CommunityPage";
import { ThreadPage } from "./pages/ThreadPage";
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
      { path: "parts", element: <PartsPage /> },
      { path: "parts/:unit", element: <PartsUnitPage /> },
      { path: "parts/:unit/:ref", element: <PartPage /> },
      { path: "ref/:category/:id", element: <RefPage /> },
      { path: "community", element: <CommunityPage /> },
      { path: "community/*", element: <ThreadPage /> },
      { path: "search", element: <SearchPage /> },
      { path: "ask", element: <AskPage /> },
      { path: "about", element: <AboutPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
