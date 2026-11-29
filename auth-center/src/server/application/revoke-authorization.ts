"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/common/types";
import { requireUser } from "../auth";
import { db } from "../db";

export async function revokeOwnApplicationAuthorizationAction(id: string): Promise<ActionState> {
  const user = await requireUser("/authorized-applications");
  if (typeof id !== "string" || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id)) {
    return { error: "授权不存在或已撤销" };
  }

  try {
    const { count } = await db.userApplicationAuthorization.deleteMany({ where: { id, userId: user.id } });
    if (!count) return { error: "授权不存在或已撤销" };
  } catch (error) {
    console.error("SSO user authorization revocation failed", error instanceof Error ? error.name : "UnknownError");
    return { error: "撤销失败，请稍后重试" };
  }

  revalidatePath("/authorized-applications");
  return { success: "已撤销授权" };
}
