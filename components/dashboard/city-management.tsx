"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { fetchResponse } from "@/lib/client-request";
import type { CityOption } from "@/lib/dashboard-types";

const fieldClass = "h-11 w-full rounded-xl border border-[#dce8dc] bg-white px-3 text-sm font-normal outline-none focus:border-[#276431] focus:ring-4 focus:ring-[#61bb46]/15";

type ManagedCity = CityOption & { city_id: string };

export default function CityManagement({ initialCities }: { initialCities: CityOption[] }) {
  const router = useRouter();
  const [cities, setCities] = useState<ManagedCity[]>(initialCities);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function createCity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setIsSaving(true);
    setMessage("");
    try {
      const response = await fetchResponse("/api/admin/cities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      const result = await response.json();
      if (!response.ok || !result.city) throw new Error(result.error || "Could not create city.");
      const city = result.city as ManagedCity;
      setCities((current) => [...current, city].sort((a, b) => a.city_name.localeCompare(b.city_name)));
      form.reset();
      setMessage(`${city.city_name} was added to the city network.`);
      setIsError(false);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create city.");
      setIsError(true);
    } finally {
      setIsSaving(false);
    }
  }

  return <div className="grid gap-6 xl:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
    <section className="h-fit rounded-2xl border border-[#e3ebe0] bg-white p-5 shadow-[0_3px_14px_rgba(28,52,33,.035)] sm:p-6">
      <div className="mb-5">
        <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#72915f]">Network setup</p>
        <h2 className="mt-1 text-xl font-bold text-[#203526]">Add a city</h2>
        <p className="mt-1 text-sm leading-6 text-[#718073]">This creates a new city record without changing existing cities or operational data.</p>
      </div>
      {message && <p role={isError ? "alert" : "status"} className={`mb-4 rounded-xl p-3 text-sm ${isError ? "bg-[#fbeceb] text-[#913a34]" : "bg-[#edf6e9] text-[#276431]"}`}>{message}</p>}
      <form onSubmit={createCity} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-semibold text-[#344639]">
          City name
          <input name="cityName" required minLength={2} maxLength={100} autoComplete="address-level2" className={fieldClass} placeholder="For example, Peshawar" />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold text-[#344639]">
          Province or territory
          <input name="province" required minLength={2} maxLength={100} autoComplete="address-level1" className={fieldClass} placeholder="For example, Khyber Pakhtunkhwa" />
        </label>
        <button type="submit" disabled={isSaving} className="h-11 rounded-xl bg-[#276431] px-4 text-sm font-semibold text-white transition hover:bg-[#1e5228] disabled:cursor-wait disabled:opacity-60">
          {isSaving ? "Creating city…" : "Create city"}
        </button>
      </form>
    </section>

    <section className="overflow-hidden rounded-2xl border border-[#e3ebe0] bg-white shadow-[0_3px_14px_rgba(28,52,33,.035)]">
      <div className="flex items-center justify-between gap-4 border-b border-[#e9efe7] bg-gradient-to-r from-[#f2f8ee] to-white p-5 sm:p-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#72915f]">Network directory</p>
          <h2 className="mt-1 text-xl font-bold text-[#203526]">Cities</h2>
        </div>
        <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#276431]">{cities.length} total</span>
      </div>
      {cities.length ? <ul className="divide-y divide-[#edf1eb]">
        {cities.map((city) => <li key={city.city_id} className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <div>
            <h3 className="font-semibold text-[#203526]">{city.city_name}</h3>
            <p className="mt-1 text-xs text-[#718073]">{city.province}</p>
          </div>
          <span className="shrink-0 rounded-lg bg-[#f5f8f2] px-2.5 py-1.5 font-mono text-xs text-[#657568]">{city.city_id}</span>
        </li>)}
      </ul> : <p className="p-6 text-sm text-[#718073]">No cities have been added yet.</p>}
    </section>
  </div>;
}
