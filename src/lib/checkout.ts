import { z } from "zod";

// Mirrors the checks the database repeats when the order is placed.
export const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100, "That name is too long."),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{7,20}$/, "Please enter a valid phone number."),
  address: z
    .string()
    .trim()
    .min(10, "Please enter your full delivery address.")
    .max(500, "That address is too long."),
});

export type CheckoutDetails = z.infer<typeof checkoutSchema>;
