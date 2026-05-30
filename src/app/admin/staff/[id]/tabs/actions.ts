"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  bankAccountSchema,
  createBankAccount,
  deleteBankAccount,
  updateBankAccount,
} from "@/server/bank-account/service";
import {
  createFamilyMember,
  deleteFamilyMember,
  familyMemberSchema,
  updateFamilyMember,
} from "@/server/family-member/service";
import {
  createQualification,
  deleteQualification,
  qualificationSchema,
  updateQualification,
} from "@/server/qualification/service";
import {
  createExperience,
  deleteExperience,
  experienceSchema,
  updateExperience,
} from "@/server/experience/service";
import {
  createStaffDocument,
  deleteStaffDocument,
  staffDocumentSchema,
} from "@/server/staff-document/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

function flag(formData: FormData, key: string) {
  const v = formData.get(key);
  return v === "on" || v === "true" || v === "1";
}

function revalidateStaff(id: string) {
  revalidatePath(`/admin/staff/${id}`);
}

// ─── Bank Account ─────────────────────────────────────────────────────────

function parseBank(formData: FormData) {
  return bankAccountSchema.safeParse({
    staffId: formData.get("staffId"),
    accountHolderName: formData.get("accountHolderName"),
    accountNumber: formData.get("accountNumber"),
    bankName: formData.get("bankName"),
    branch: formData.get("branch"),
    ifsc: formData.get("ifsc"),
    isPrimary: flag(formData, "isPrimary"),
    notes: formData.get("notes"),
  });
}

export async function createBankAccountAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseBank(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await createBankAccount(parsed.data);
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(parsed.data.staffId);
  return { ok: true };
}

export async function updateBankAccountAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseBank(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    await updateBankAccount(id, parsed.data);
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(parsed.data.staffId);
  return { ok: true };
}

export async function deleteBankAccountAction(id: string, staffId: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try { await deleteBankAccount(id); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(staffId);
  return { ok: true };
}

// ─── Family Member ────────────────────────────────────────────────────────

function parseFamily(formData: FormData) {
  return familyMemberSchema.safeParse({
    staffId: formData.get("staffId"),
    name: formData.get("name"),
    relation: formData.get("relation"),
    dob: formData.get("dob"),
    occupation: formData.get("occupation"),
    phone: formData.get("phone"),
    isDependent: flag(formData, "isDependent"),
    isEmergencyContact: flag(formData, "isEmergencyContact"),
    notes: formData.get("notes"),
  });
}

export async function createFamilyMemberAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseFamily(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try { await createFamilyMember(parsed.data); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(parsed.data.staffId);
  return { ok: true };
}

export async function updateFamilyMemberAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseFamily(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try { await updateFamilyMember(id, parsed.data); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(parsed.data.staffId);
  return { ok: true };
}

export async function deleteFamilyMemberAction(id: string, staffId: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try { await deleteFamilyMember(id); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(staffId);
  return { ok: true };
}

// ─── Qualification ────────────────────────────────────────────────────────

function parseQual(formData: FormData) {
  return qualificationSchema.safeParse({
    staffId: formData.get("staffId"),
    degree: formData.get("degree"),
    specialization: formData.get("specialization"),
    institution: formData.get("institution"),
    board: formData.get("board"),
    yearOfPassing: formData.get("yearOfPassing") || null,
    percentage: formData.get("percentage") || null,
    documentUrl: formData.get("documentUrl"),
  });
}

export async function createQualificationAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseQual(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try { await createQualification(parsed.data); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(parsed.data.staffId);
  return { ok: true };
}

export async function updateQualificationAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseQual(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try { await updateQualification(id, parsed.data); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(parsed.data.staffId);
  return { ok: true };
}

export async function deleteQualificationAction(id: string, staffId: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try { await deleteQualification(id); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(staffId);
  return { ok: true };
}

// ─── Experience ───────────────────────────────────────────────────────────

function parseExp(formData: FormData) {
  return experienceSchema.safeParse({
    staffId: formData.get("staffId"),
    organization: formData.get("organization"),
    designation: formData.get("designation"),
    location: formData.get("location"),
    fromDate: formData.get("fromDate"),
    toDate: formData.get("toDate"),
    isCurrent: flag(formData, "isCurrent"),
    responsibilities: formData.get("responsibilities"),
  });
}

export async function createExperienceAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseExp(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try { await createExperience(parsed.data); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(parsed.data.staffId);
  return { ok: true };
}

export async function updateExperienceAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = parseExp(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try { await updateExperience(id, parsed.data); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(parsed.data.staffId);
  return { ok: true };
}

export async function deleteExperienceAction(id: string, staffId: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try { await deleteExperience(id); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(staffId);
  return { ok: true };
}

// ─── Staff document ───────────────────────────────────────────────────────

export async function createStaffDocumentAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = staffDocumentSchema.safeParse({
    staffId: formData.get("staffId"),
    label: formData.get("label"),
    url: formData.get("url"),
    category: formData.get("category") || "Other",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try { await createStaffDocument(parsed.data); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(parsed.data.staffId);
  return { ok: true };
}

export async function deleteStaffDocumentAction(id: string, staffId: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try { await deleteStaffDocument(id); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Failed" }; }
  revalidateStaff(staffId);
  return { ok: true };
}
