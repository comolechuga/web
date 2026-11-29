import { useEffect, useId, useState } from "react";
import type { ApiClient } from "../api";

/** City text field with suggestions from GET /v1/cities. The API resolves accents and case. */
export function CityInput({
  api,
  value,
  onChange,
  onBlur,
  label = "Ciudad",
  required,
}: {
  api: ApiClient;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  label?: string;
  required?: boolean;
}) {
  const id = useId();
  const [cities, setCities] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    api.cities().then(
      (list) => active && setCities(list),
      () => undefined, // Suggestions are optional; the field still works without them.
    );
    return () => {
      active = false;
    };
  }, [api]);

  return (
    <div className="field">
      <label htmlFor={`${id}-city`}>{label}</label>
      <input
        id={`${id}-city`}
        name="city"
        list={`${id}-cities`}
        autoComplete="address-level2"
        placeholder="Ej.: Santiago, Valparaíso, Temuco"
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
      />
      <datalist id={`${id}-cities`}>
        {cities.map((city) => (
          <option key={city} value={city} />
        ))}
      </datalist>
    </div>
  );
}
