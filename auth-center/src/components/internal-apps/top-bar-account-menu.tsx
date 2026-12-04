"use client";

import { useRef, useState, useTransition } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Avatar } from "@astryxdesign/core/Avatar";
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSubMenu,
} from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useColorMode } from "@/app/providers";
import type { PublicUser } from "@/common/types";
import { useAppToast } from "@/components/app-toast";
import { ChangePasswordDialog } from "@/components/change-password-dialog";
import { ProfileDialog } from "@/components/profile";
import { logoutAction, resetOwnPasswordAction } from "@/server/actions";

const colorModeLabels = { light: "亮色", dark: "暗色", system: "跟随系统" };

export function TopBarAccountMenu({ user }: { user: PublicUser }) {
  const toast = useAppToast();
  const { mode, setMode } = useColorMode();
  const [isLoggingOut, startLogout] = useTransition();
  const [profileOpen, setProfileOpen] = useState(false);
  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const passwordResetInFlight = useRef(false);
  const logoutInFlight = useRef(false);
  const accountBusy = isLoggingOut || isResettingPassword;
  const role = user.role === "admin" ? "管理员" : "普通用户";

  function logout() {
    if (logoutInFlight.current || passwordResetInFlight.current) return;
    logoutInFlight.current = true;
    startLogout(async () => {
      sessionStorage.setItem("sso:auth-notice", "logout");
      try {
        await logoutAction();
      } catch (error) {
        if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
        sessionStorage.removeItem("sso:auth-notice");
        toast({ body: "退出失败，请重试", type: "error" });
      } finally {
        logoutInFlight.current = false;
      }
    });
  }

  function openPasswordDialog(type: "reset" | "change") {
    if (accountBusy || logoutInFlight.current || passwordResetInFlight.current) return;
    if (type === "reset") setResetPasswordOpen(true);
    else setChangePasswordOpen(true);
  }

  async function resetPassword() {
    if (passwordResetInFlight.current || logoutInFlight.current || accountBusy) return;
    passwordResetInFlight.current = true;
    setIsResettingPassword(true);
    try {
      const result = await resetOwnPasswordAction();
      if (result.error) {
        toast({ body: result.error, type: "error", uniqueID: "account-password-reset" });
        return;
      }
      setResetPasswordOpen(false);
      toast({
        body: result.success ?? "密码已重置为 user12345",
        uniqueID: "account-password-reset",
      });
    } catch {
      toast({ body: "密码重置失败，请稍后重试", type: "error", uniqueID: "account-password-reset" });
    } finally {
      passwordResetInFlight.current = false;
      setIsResettingPassword(false);
    }
  }

  return (
    <>
      <DropdownMenu
        placement="below"
        alignment="end"
        menuWidth={236}
        menuMaxHeight={480}
        renderTrigger={(triggerProps) => (
          <button
            type="button"
            className="top-bar-avatar-trigger"
            aria-label={`${user.username} 账号菜单`}
            {...triggerProps}
          >
            <Avatar
              src={user.avatarUrl || undefined}
              name={user.username}
              size="sm"
              tooltip={false}
            />
          </button>
        )}
      >
        <DropdownMenuItem
          label={
            <VStack as="span" gap={0.5}>
              <Text type="label">{user.username}</Text>
              <Text type="supporting">
                {user.phone ?? "admin"} · {role}
              </Text>
            </VStack>
          }
          onClick={() => setProfileOpen(true)}
        />
        <DropdownMenuDivider />
        <DropdownMenuItem label="个人信息" onClick={() => setProfileOpen(true)} />
        <DropdownMenuItem
          label="重置密码"
          isDisabled={accountBusy}
          onClick={() => openPasswordDialog("reset")}
        />
        <DropdownMenuItem
          label="更改密码"
          isDisabled={accountBusy}
          onClick={() => openPasswordDialog("change")}
        />
        <DropdownMenuSubMenu label={`主题：${colorModeLabels[mode]}`}>
          <DropdownMenuRadioGroup
            label="主题"
            value={mode}
            onChange={(value) => {
              if (value === "light" || value === "dark" || value === "system") {
                setMode(value);
              }
            }}
          >
            <DropdownMenuRadioItem value="light" label="亮色" />
            <DropdownMenuRadioItem value="dark" label="暗色" />
            <DropdownMenuRadioItem value="system" label="跟随系统" />
          </DropdownMenuRadioGroup>
        </DropdownMenuSubMenu>
        <DropdownMenuDivider />
        <DropdownMenuItem
          label="前往前台"
          href="/"
          target="_blank"
          endContent={<Icon icon="externalLink" size="sm" color="secondary" />}
        />
        <DropdownMenuItem
          label="接入文档"
          href="/docs"
          target="_blank"
          endContent={<Icon icon="externalLink" size="sm" color="secondary" />}
        />
        <DropdownMenuItem
          label={isLoggingOut ? "正在退出…" : "退出登录"}
          variant="destructive"
          isDisabled={accountBusy}
          onClick={logout}
        />
      </DropdownMenu>

      {profileOpen && <ProfileDialog user={user} isOpen onOpenChange={setProfileOpen} />}
      {changePasswordOpen && (
        <ChangePasswordDialog isOpen onOpenChange={setChangePasswordOpen} />
      )}
      <AlertDialog
        isOpen={resetPasswordOpen}
        onOpenChange={(open) => {
          if (!passwordResetInFlight.current) setResetPasswordOpen(open);
        }}
        title="重置密码？"
        description="你的密码将重置为 user12345，其他登录会话将失效，当前会话保持登录"
        actionLabel="重置密码"
        cancelLabel="取消"
        onAction={resetPassword}
        isActionLoading={isResettingPassword}
      />
    </>
  );
}
