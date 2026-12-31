import { z } from "zod";

export const CATALOGUE_SORT_VALUES = Object.freeze([
  "newest",
  "name_asc",
  "name_desc",
  "price_asc",
  "price_desc",
]);

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);
const booleanQuerySchema = z.enum(["true", "false"]);
const poishaQuerySchema = z
  .string()
  .regex(/^(0|[1-9][0-9]*)$/, "Enter a whole number of poisha.")
  .refine((value) => Number.isSafeInteger(Number(value)), {
    message: "Price is too large.",
  });

export const catalogueSearchSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    categoryId: objectIdSchema.optional(),
    storeId: objectIdSchema.optional(),
    brand: z.string().trim().min(1).max(100).optional(),
    minPrice: poishaQuerySchema.optional(),
    maxPrice: poishaQuerySchema.optional(),
    inStock: booleanQuerySchema.optional(),
    discounted: booleanQuerySchema.optional(),
    featured: booleanQuerySchema.optional(),
    sort: z.enum(CATALOGUE_SORT_VALUES).optional(),
    page: z.coerce.number().int().min(1).max(10000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      Number(data.minPrice) > Number(data.maxPrice)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxPrice"],
        message: "Maximum price must be at least the minimum price.",
      });
    }
  });

export const shopFilterFormSchema = z
  .object({
    q: z.string().trim().max(100, "Search must be 100 characters or fewer."),
    brand: z.string().trim().max(100, "Brand must be 100 characters or fewer."),
    minPrice: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^(0|[1-9][0-9]*)$/.test(value),
        "Enter a nonnegative whole number of poisha.",
      ),
    maxPrice: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^(0|[1-9][0-9]*)$/.test(value),
        "Enter a nonnegative whole number of poisha.",
      ),
  })
  .superRefine((data, ctx) => {
    if (
      data.minPrice !== "" &&
      data.maxPrice !== "" &&
      Number(data.minPrice) > Number(data.maxPrice)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxPrice"],
        message: "Maximum price must be at least the minimum price.",
      });
    }
  });
