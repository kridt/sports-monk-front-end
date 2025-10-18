import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import Leagues from "./pages/Leagues.jsx";
import LeagueDetail from "./pages/LeagueDetail.jsx";
import FixturePage from "./pages/FixturePage.jsx";
import H2HPage from "./pages/H2HPage.jsx"; // <— ny

const qc = new QueryClient();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route element={<App />}>
            <Route path="/" element={<Leagues />} />
            <Route path="/league/:id" element={<LeagueDetail />} />
            <Route path="/fixture/:id" element={<FixturePage />} />
            <Route path="/h2h/:a/:b" element={<H2HPage />} /> {/* ny */}
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
