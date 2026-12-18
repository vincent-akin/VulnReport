"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAudit, requirePlatformAdmin } from "@/lib/admin";
export async function createAnnouncement(f: FormData) {
  const { admin, userId } = await requirePlatformAdmin();
  const v = z.object({ title: z.string().min(3).max(120), body: z.string().min(3).max(1000), level: z.enum(["info", "warning", "critical"]), days: z.coerce.number().int().min(1).max(90) }).parse({ title: f.get("title"), body: f.get("body"), level: f.get("level"), days: f.get("days") });
  const { data } = await admin.from("announcements").insert({ title: v.title, body: v.body, level: v.level, ends_at: new Date(Date.now() + v.days * 864e5).toISOString(), created_by: userId }).select("id").single();
  await adminAudit(admin, userId, "announcement.created", "announcement", data?.id ?? null, null, { title: v.title }); revalidatePath("/admin/announcements");
}
export async function toggleAnnouncement(id: string, active: boolean) { const { admin, userId } = await requirePlatformAdmin(); await admin.from("announcements").update({ active }).eq("id", id); await adminAudit(admin, userId, "announcement.toggled", "announcement", id, null, { active }); revalidatePath("/admin/announcements"); }
export async function createCoupon(f: FormData) {
  const { admin, userId } = await requirePlatformAdmin();
  const v = z.object({ code: z.string().trim().min(3).max(30).regex(/^[A-Za-z0-9_-]+$/), kind: z.enum(["percent", "amount"]), value: z.coerce.number().positive(), max: z.coerce.number().int().min(1).optional(), days: z.coerce.number().int().min(1).max(730) }).parse({ code: f.get("code"), kind: f.get("kind"), value: f.get("value"), max: f.get("max") || undefined, days: f.get("days") });
  if (v.kind === "percent" && (v.value < 1 || v.value > 90)) throw new Error("Percent must be between 1 and 90");
  const { data, error } = await admin.from("coupons").insert({ code: v.code, percent_off: v.kind === "percent" ? Math.round(v.value) : null, amount_off_minor: v.kind === "amount" ? Math.round(v.value * 100) : null, max_redemptions: v.max ?? null, expires_at: new Date(Date.now() + v.days * 864e5).toISOString(), created_by: userId }).select("id").single();
  if (error) throw new Error("Could not create the coupon (is the code already used?)");
  await adminAudit(admin, userId, "coupon.created", "coupon", data.id, null, { code: v.code }); revalidatePath("/admin/coupons");
}
export async function toggleCoupon(id: string, active: boolean) { const { admin, userId } = await requirePlatformAdmin(); await admin.from("coupons").update({ active }).eq("id", id); await adminAudit(admin, userId, "coupon.toggled", "coupon", id, null, { active }); revalidatePath("/admin/coupons"); }
