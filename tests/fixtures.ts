import type { Itinerary, TripRequest } from "@/lib/itinerary";

/** A trip the form could send. */
export const trip: TripRequest = {
  startCity: "Mangalore, Karnataka",
  destination: "Japan: Kyoto and Osaka",
  month: "April",
  days: 2,
  travelers: "2 adults",
  currency: "EUR",
  budget: 3000,
  interests: "temples, food",
  language: "en",
};

/** A small plan shaped like Gemini's reply. */
export const itinerary: Itinerary = {
  tripTitle: "Kyoto in Bloom",
  summary: "Two days of temples and food.",
  days: [
    {
      day: 1,
      city: "Kyoto",
      theme: "Arrival",
      morning: "Fly to Kansai.",
      afternoon: "Train to Kyoto.",
      evening: "Gion walk.",
      travel: { mode: "flight", from: "Mangalore", to: "Osaka", hours: 14 },
      estCost: { min: 400, max: 600 },
    },
    {
      day: 2,
      city: "Kyoto",
      theme: "Temples",
      morning: "Fushimi Inari.",
      afternoon: "Arashiyama.",
      evening: "Pontocho.",
      travel: null,
      estCost: { min: 150, max: 250 },
    },
  ],
  tips: ["Costs are estimates."],
};
