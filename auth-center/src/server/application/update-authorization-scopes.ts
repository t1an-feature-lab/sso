"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/common/types";
import { requireUser } from "../auth";
import { db } from "../db";

export async function updateOwnApplicationAuthorizationScopesAction(id: string, removedScopes: string[]): Promise<ActionState> {
  const user = await requireUser("/authorized-applications");
  if (typeof id !== "string" || id.length !== 36 || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id)) {
    return { error: "授权不存在或已撤销" };
  }
  if (!Array.isArray(removedScopes) || !removedScopes.length ||
      removedScopes.some((scope) => typeof scope !== "string" || !scope)) {
    return { error: "请选择要移除的权限" };
  }

  const scopesToRemove = [...new Set(removedScopes)];
  let result: ActionState;

  try {
    result = await db.$transaction(async (tx): Promise<ActionState> => {
      const [grant] = await tx.$queryRaw<{ id: string; scopes: string[] }[]>`
        SELECT id, COALESCE(scopes, ARRAY[]::text[]) AS scopes
        FROM user_application_authorizations
        WHERE id = ${id}::uuid AND user_id = ${user.id}::uuid
        FOR UPDATE
      `;
      if (!grant) return { error: "授权不存在或已撤销" };
      if (scopesToRemove.some((scope) => !grant.scopes.includes(scope))) {
        return { error: "授权权限已变更，请刷新后重试" };
      }
      if (scopesToRemove.includes("openid")) {
        return { error: "openid 是登录所需权限，如需移除请撤销授权" };
      }

      const scopes = grant.scopes.filter((scope) => !scopesToRemove.includes(scope));
      if (!scopes.length) return { error: "如需移除全部权限，请撤销授权" };

      await tx.userApplicationAuthorization.update({ where: { id: grant.id }, data: { scopes } });
      await tx.authorizationCode.deleteMany({
        where: { authorizationId: grant.id, usedAt: null, scopes: { hasSome: scopesToRemove } },
      });
      // 令牌表没有保存单枚令牌的权限范围，权限缩减后统一撤销旧令牌。
      await tx.applicationToken.deleteMany({ where: { authorizationId: grant.id } });

      return { success: "已更新授权权限" };
    }, { isolationLevel: "ReadCommitted" });
  } catch (error) {
    console.error("SSO authorization scope update failed", error instanceof Error ? error.name : "UnknownError");
    return { error: "权限更新失败，请稍后重试" };
  }

  if (result.success) revalidatePath("/authorized-applications");
  return result;
}
