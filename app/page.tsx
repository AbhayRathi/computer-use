import { getJobs, getCustomers } from "@/lib/store";
import { getEnrichedOrders } from "@/lib/orders";
import AppShell from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function Home() {
  const demoMode = process.env.DEMO_MODE === "true";
  const [jobs, customers, orders] = await Promise.all([
    getJobs(),
    getCustomers(),
    getEnrichedOrders(),
  ]);

  return (
    <AppShell
      demoMode={demoMode}
      initialJobs={jobs}
      initialCustomers={customers}
      initialOrders={orders}
    />
  );
}
