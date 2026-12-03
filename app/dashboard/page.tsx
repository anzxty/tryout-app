import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const metadata: Metadata = { title: "Dashboard | TryoutApp" };

export default function DashboardPage() {
  return (
    <>
      <Navbar variant="app" />
      <Dashboard />
    </>
  );
}
