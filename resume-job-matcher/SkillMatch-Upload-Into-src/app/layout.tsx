import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Navbar from "@/components/Navbar";
import CareerReminders from "@/components/CareerReminders";
import ChatLauncher from "@/components/ChatLauncher";
import { accentBootstrap } from "@/lib/theme-accent";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F8FAFC" };

export const metadata: Metadata = {
  title: "SkillMatch — Resume to Job AI | Test Your Resume, Find Jobs You Qualify For",
  description: "Upload your resume, discover which jobs you can get with your current skills, what skills & projects to add, and search jobs by country, city, full-time, part-time, hybrid & more.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('skillmatch-theme');document.documentElement.dataset.theme=t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){}` }} />
        <script dangerouslySetInnerHTML={{ __html: accentBootstrap }} />
      </head>
      <body className="text-slate-900 antialiased">
        <Navbar />
        <CareerReminders />
        {children}
        <footer className="mt-16 border-t border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-2 sm:px-6 md:grid-cols-4 lg:px-8">
            <div>
              <p className="text-lg font-extrabold">SkillMatch</p>
              <p className="mt-2 text-sm text-slate-500">Test your resume, match with real jobs, and close skill gaps with a clear roadmap.</p>
            </div>
            <div>
              <p className="text-sm font-bold">Product</p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-500">
                <li><a href="/analyze" className="hover:text-indigo-600">Analyze Resume</a></li>
                <li><a href="/jobs" className="hover:text-indigo-600">Find Jobs</a></li>
                <li><a href="/saved" className="hover:text-indigo-600">Saved Jobs</a></li>
                <li><a href="/history" className="hover:text-indigo-600">History</a></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-bold">Job Types</p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-500">
                <li>Full-time · Part-time</li>
                <li>Contract · Internship</li>
                <li>Remote · Hybrid · On-site</li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-bold">Top Locations</p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-500">
                <li>USA · India · UK · Germany</li>
                <li>Canada · Australia · UAE</li>
                <li>Singapore · Netherlands · Remote</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">© 2026 SkillMatch — Built for job seekers everywhere.</div>
        </footer>
        <ChatLauncher />
      </body>
    </html>
  );
}
