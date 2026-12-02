import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DashboardSkeleton from "@/components/dashboard/dashboard-skeleton";
import PageHeading from "@/components/dashboard/page-heading";
import CityManagement from "@/components/dashboard/city-management";
import { getCityOptions } from "@/lib/dashboard-data";
import { isCurrentLoginSession } from "@/lib/admin-accounts";
import { SESSION_COOKIE_NAME, verifyUserSession } from "@/lib/session";

export const metadata = {
  title: "City Management | Donation Manager",
  description: "Create and manage cities in the Donation Manager network.",
};

export default function CityManagementPage() {
  return <Suspense fallback={<DashboardSkeleton />}><CityManagementContent /></Suspense>;
}

async function CityManagementContent() {
  await connection();
  const cookieStore = await cookies();
  const session = verifyUserSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!session || !await isCurrentLoginSession(session)) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/dashboard");

  const cities = await getCityOptions();
  return <>
    <PageHeading
      eyebrow="Network administration"
      title="Create a new city"
      description="Add an operating city to the network. City Admins, branches, and area assignments can then be created for it."
    />
    <CityManagement initialCities={cities} />
  </>;
}
