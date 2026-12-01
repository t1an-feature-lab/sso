const scopeDetails = new Map([
  ["openid", { title: "确认你的身份", description: "用于完成登录验证" }],
  ["profile", { title: "读取基本资料", description: "用户名、头像等基本资料" }],
  ["account", { title: "读取登录账号", description: "查看你的登录账号" }],
  ["offline_access", { title: "保持离线访问", description: "在你离线时继续访问已授权的资料" }],
]);

export function getOAuthScopeDetails(scope: string) {
  return scopeDetails.get(scope) ?? { title: scope, description: "应用申请的扩展权限" };
}
