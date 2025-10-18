import React from "react";
import { Outlet, Link } from "react-router-dom";

export default function App() {
  return (
    <div className="min-h-screen bg-[#0b1520] text-[#e8f0f6]">
      <header className="sticky top-0 z-40 backdrop-blur bg-[#0b1520]/70 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="font-semibold tracking-wide">
            EV Stats
          </Link>
          <nav className="text-sm text-white/70">
            <Link to="/" className="hover:text-white">
              Leagues
            </Link>
          </nav>
        </div>
      </header>

      {/* Giv indholdet mere plads */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
