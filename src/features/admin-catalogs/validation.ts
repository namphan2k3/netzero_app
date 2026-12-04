import { z } from "zod";
import type { AdminCatalogResource } from "./registry";

const optNullableNum = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
  z.number().finite().nullable(),
);

const optInt = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? 0 : Number(v)),
  z.number().int(),
);

const optStatus = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? 1 : Number(v)),
  z.union([z.literal(0), z.literal(1)]),
);

const optBool = z.preprocess(
  (v) => v === true || v === "true" || v === 1 || v === "1",
  z.boolean(),
);

const optNullableUuid = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : String(v)),
  z.string().uuid().nullable(),
);

const optNullableText = z.preprocess(
  (v) => {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    return s.length > 0 ? s : null;
  },
  z.string().nullable(),
);

function toVietnameseSlug(input: string): string {
  return (
    input
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `muc-${Date.now()}`
  );
}

const fuelPayloadSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên nhiên liệu.").max(180),
  unit: optNullableText,
  value: optNullableNum,
  value_million: optNullableNum,
  sort: optInt,
  status: optStatus,
});

const gasPayloadSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên ấn bản hoặc khí.").max(120),
  parent_id: optNullableUuid,
  value: optNullableNum,
  is_default: optBool,
  sort: optInt,
  status: optStatus,
});

const annualPayloadSchema = z.object({
  year: z.coerce.number().int().min(2000, "Năm phải từ 2000 trở lên.").max(2100),
  value: z.coerce.number().finite().min(0, "Hệ số phải >= 0."),
  sort: optInt,
});

const emissionPayloadSchema = z
  .object({
    name: z.string().trim().min(1, "Vui lòng nhập tên loại hình phát thải.").max(180),
    slug: optNullableText,
    parent_id: optNullableUuid,
    value: optNullableNum,
    is_default: optBool,
    sort: optInt,
    status: optStatus,
  })
  .transform((d) => ({
    ...d,
    slug: d.slug ?? toVietnameseSlug(d.name),
  }));

const factorPayloadSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên hệ số.").max(120),
  emission_id: optNullableUuid,
  fuel_id: optNullableUuid,
  process_id: optNullableUuid,
  value: optNullableNum,
  sort: optInt,
  status: optStatus,
});

const leakagePayloadSchema = z.object({
  emission_id: optNullableUuid,
  emission_name: optNullableText.optional(),
  gas_id: optNullableUuid,
  new_rate: optNullableNum,
  available_rate: optNullableNum,
  disposal_rate: optNullableNum,
  bo: optNullableNum,
  mcf: optNullableNum,
  sort: optInt,
  status: optStatus,
});

const processPayloadSchema = z
  .object({
    name: z.string().trim().min(1, "Vui lòng nhập tên quá trình.").max(180),
    slug: optNullableText,
    value: optNullableNum,
    process_type: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
      z.number().int().nullable(),
    ),
    is_default: optBool,
    sort: optInt,
  })
  .transform((d) => ({
    ...d,
    slug: d.slug ?? toVietnameseSlug(d.name),
  }));

const steelPayloadSchema = z
  .object({
    name: z.string().trim().min(1, "Vui lòng nhập tên giai đoạn/công nghệ.").max(180),
    slug: optNullableText,
    parent_id: optNullableUuid,
    unit: optNullableText,
    step: optNullableText,
    value: optNullableNum.optional().default(null),
    co2_factor: optNullableNum,
    ch4_factor: optNullableNum,
    is_default: optBool.optional().default(false),
    sort: optInt,
    status: optStatus,
  })
  .transform((d) => ({
    ...d,
    slug: d.slug ?? toVietnameseSlug(d.name),
  }));

const greenTreePayloadSchema = z.object({
  age_label: z.string().trim().min(1, "Vui lòng nhập tuổi cây.").max(40),
  hw_s: optNullableNum,
  hw_m: optNullableNum,
  hw_f: optNullableNum,
  c_s: optNullableNum,
  c_m: optNullableNum,
  c_f: optNullableNum,
  sort: optInt,
  status: optStatus,
});

const scopePayloadSchema = z
  .object({
    name: z.string().trim().min(1, "Vui lòng nhập tên phạm vi.").max(180),
    slug: optNullableText,
    parent_id: optNullableUuid,
    description: optNullableText,
    note: optNullableText,
    image_url: optNullableText,
    scope_type: optNullableText.optional().default(null),
    emission_legacy_id: z
      .preprocess(
        (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
        z.number().int().nullable(),
      )
      .optional()
      .default(null),
    sort: optInt,
    status: optStatus,
  })
  .transform((d) => ({
    ...d,
    slug: d.slug ?? toVietnameseSlug(d.name),
  }));

export function parseCatalogPayload(
  resource: AdminCatalogResource,
  input: unknown,
): Record<string, unknown> {
  switch (resource) {
    case "fueles":
      return fuelPayloadSchema.parse(input);
    case "gases":
      return gasPayloadSchema.parse(input);
    case "annuals":
      return annualPayloadSchema.parse(input);
    case "emissions":
      return emissionPayloadSchema.parse(input);
    case "factors":
      return factorPayloadSchema.parse(input);
    case "leakages":
      return leakagePayloadSchema.parse(input);
    case "processes":
      return processPayloadSchema.parse(input);
    case "steels":
      return steelPayloadSchema.parse(input);
    case "green_trees":
      return greenTreePayloadSchema.parse(input);
    case "scopes":
      return scopePayloadSchema.parse(input);
  }
}
