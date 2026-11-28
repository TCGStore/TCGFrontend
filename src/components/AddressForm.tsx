"use client";

import type { AddressInput } from "@/graphql/generated";

export const EMPTY_ADDRESS: AddressInput = {
  recipientName: "",
  street: "",
  city: "",
  region: "",
  postalCode: "",
  country: "CL",
};

const FIELDS: { key: keyof AddressInput; label: string; autoComplete: string; wide?: boolean }[] = [
  { key: "recipientName", label: "Nombre de quien recibe", autoComplete: "name", wide: true },
  { key: "street", label: "Calle y número", autoComplete: "street-address", wide: true },
  { key: "city", label: "Ciudad o comuna", autoComplete: "address-level2" },
  { key: "region", label: "Región", autoComplete: "address-level1" },
  { key: "postalCode", label: "Código postal", autoComplete: "postal-code" },
  { key: "country", label: "País (código de 2 letras)", autoComplete: "country" },
];

interface Props {
  value: AddressInput;
  onChange: (value: AddressInput) => void;
  idPrefix: string;
  disabled?: boolean;
}

export function AddressForm({ value, onChange, idPrefix, disabled }: Props) {
  return (
    <div className="form-grid two">
      {FIELDS.map((f) => (
        <div key={f.key} className="field" style={f.wide ? { gridColumn: "1 / -1" } : undefined}>
          <label htmlFor={`${idPrefix}-${f.key}`}>{f.label}</label>
          <input
            id={`${idPrefix}-${f.key}`}
            className="input"
            required
            disabled={disabled}
            autoComplete={f.autoComplete}
            value={value[f.key]}
            maxLength={f.key === "country" ? 2 : 200}
            onChange={(e) =>
              onChange({ ...value, [f.key]: f.key === "country" ? e.target.value.toUpperCase() : e.target.value })
            }
          />
        </div>
      ))}
    </div>
  );
}

/** Quita __typename para poder mandar un Address del servidor como AddressInput. */
export function toAddressInput(address: AddressInput | null | undefined): AddressInput {
  if (!address) return EMPTY_ADDRESS;
  const { recipientName, street, city, region, postalCode, country } = address;
  return { recipientName, street, city, region, postalCode, country };
}
