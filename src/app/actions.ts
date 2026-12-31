"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin, signIn, signOut } from "@/lib/auth";
import { query } from "@/lib/db";

export type LoginState = { error: string | null };

export async function login(_state: LoginState, form: FormData): Promise<LoginState> {
  if (!signIn(String(form.get("password") ?? ""))) {
    // Slows down password guessing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "Password non corretta." };
  }
  redirect("/");
}

export async function logout(): Promise<void> {
  signOut();
  redirect("/");
}

export async function setVisibility(
  projectId: string,
  isPublic: boolean
): Promise<{ ok: boolean }> {
  if (!isAdmin()) return { ok: false };
  try {
    const rows = await query(
      `update projects set is_public = $1 where id::text = $2 returning id`,
      [isPublic === true, String(projectId)]
    );
    revalidatePath("/", "layout");
    return { ok: rows.length === 1 };
  } catch (error) {
    console.error("Failed to update visibility:", error);
    return { ok: false };
  }
}
