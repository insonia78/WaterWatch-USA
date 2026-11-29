"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LocationSearch({ query = "" }: { query?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);

  function useLocation() {
    setError("");
    if (!navigator.geolocation) {
      setError("Your browser does not support location access. Enter a city or ZIP code.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        router.push(`/dashboard?lat=${coords.latitude}&lon=${coords.longitude}`);
      },
      (failure) => {
        setLocating(false);
        setError(failure.code === 1
          ? "Location access was denied. Enter a city or ZIP code instead."
          : "Your location could not be determined. Enter a city or ZIP code instead.");
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }

  return (
    <>
      <form className="search-row" action="/dashboard">
        <label className="sr-only" htmlFor="location">U.S. city and state or ZIP code</label>
        <input key={query} id="location" name="q" defaultValue={query}
          placeholder="City, state or ZIP code" required minLength={2} maxLength={120} />
        <button type="button" onClick={useLocation} disabled={locating}>
          {locating ? "Locating..." : "Use my location"}
        </button>
        <button type="submit">Search</button>
      </form>
      {error && <p role="alert" className="data-error">{error}</p>}
    </>
  );
}
