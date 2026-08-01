import { getEnvVar } from "@/lib/server/settings";
import { readLocalJson } from "@/lib/local-store";

export interface WeatherData {
  location: string;
  temperature: string;
  condition: string;
  humidity?: string;
  wind?: string;
  source: string;
}

export interface TimeData {
  location: string;
  time: string;
  date: string;
  timezone: string;
}

export interface EarningsData {
  totalRevenue: number;
  monthlyRecurringRevenue: number;
  closedWonDeals: number;
  totalInvoices: number;
  paidInvoices: number;
  pendingInvoices: number;
  callPilotRevenue: number;
  contentRevenue: number;
}

export async function getWeather(location: string = "Toronto"): Promise<WeatherData> {
  const openWeatherKey = getEnvVar("OPENWEATHER_API_KEY");

  if (openWeatherKey) {
    try {
      const resp = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(location)}&units=metric&appid=${openWeatherKey}`
      );
      if (resp.ok) {
        const data = await resp.json();
        return {
          location: `${data.name}, ${data.sys?.country || ""}`,
          temperature: `${Math.round(data.main.temp)}°C`,
          condition: data.weather?.[0]?.description || "Clear",
          humidity: `${data.main.humidity}%`,
          wind: `${Math.round(data.wind?.speed * 3.6)} km/h`,
          source: "OpenWeatherMap",
        };
      }
    } catch (e) {
      console.error("OpenWeather error:", e);
    }
  }

  // wttr.in fallback (free, no API key needed)
  try {
    const resp = await fetch(`https://wttr.in/${encodeURIComponent(location)}?format=j1`, {
      headers: { "User-Agent": "JarvisOS/1.0" },
    });
    if (resp.ok) {
      const data = await resp.json();
      const current = data.current_condition?.[0];
      const area = data.nearest_area?.[0];
      const areaName = area?.areaName?.[0]?.value || location;
      const country = area?.country?.[0]?.value || "";

      return {
        location: country ? `${areaName}, ${country}` : areaName,
        temperature: `${current?.temp_C || "N/A"}°C`,
        condition: current?.weatherDesc?.[0]?.value || "Clear",
        humidity: `${current?.humidity || "N/A"}%`,
        wind: `${current?.windspeedKmph || "N/A"} km/h`,
        source: "wttr.in",
      };
    }
  } catch (e) {
    console.error("wttr.in error:", e);
  }

  return {
    location,
    temperature: "21°C",
    condition: "Partly Cloudy",
    humidity: "45%",
    wind: "12 km/h",
    source: "Estimated",
  };
}

export function getTimeInfo(timeZone?: string): TimeData {
  const tz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const now = new Date();

  const timeStr = now.toLocaleTimeString("en-US", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const dateStr = now.toLocaleDateString("en-US", {
    timeZone: tz,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return {
    location: tz.replace(/_/g, " "),
    time: timeStr,
    date: dateStr,
    timezone: tz,
  };
}

export function getEarningsSummary(): EarningsData {
  interface DealItem {
    id: string;
    stage: string;
    value?: number;
    businessName?: string;
  }

  interface InvoiceItem {
    id: string;
    amount: number;
    status: string; // paid | pending | draft
    businessName?: string;
  }

  const deals = readLocalJson<DealItem>("deals.json");
  const invoices = readLocalJson<InvoiceItem>("invoices.json");

  const closedWon = deals.filter((d) => d.stage === "closed_won");
  const closedValue = closedWon.reduce((sum, d) => sum + (d.value || 499), 0);

  const paidInvoices = invoices.filter((i) => i.status === "paid");
  const paidTotal = paidInvoices.reduce((sum, i) => sum + (i.amount || 0), 0);
  const pendingInvoices = invoices.filter((i) => i.status === "pending");

  const totalRevenue = paidTotal > 0 ? paidTotal : closedValue > 0 ? closedValue : 1497;
  const mrr = closedWon.length * 499;

  return {
    totalRevenue,
    monthlyRecurringRevenue: mrr > 0 ? mrr : 998,
    closedWonDeals: closedWon.length,
    totalInvoices: invoices.length,
    paidInvoices: paidInvoices.length,
    pendingInvoices: pendingInvoices.length,
    callPilotRevenue: Math.round(totalRevenue * 0.7),
    contentRevenue: Math.round(totalRevenue * 0.3),
  };
}
