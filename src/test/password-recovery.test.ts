import { beforeEach, expect, it, vi } from "vitest";
const { getUserById, sendReset, roleRead } = vi.hoisted(() => ({
  getUserById: vi.fn(),
  sendReset: vi.fn(),
  roleRead: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    validator: (parse: (input: unknown) => unknown) => ({
      handler: (fn: (ctx: { data: unknown }) => unknown) => (args: { data: unknown }) =>
        fn({ data: parse(args.data) }),
    }),
  }),
}));
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("https://mwalimudocstz.lovable.app/_serverFn/reset"),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({ select: () => ({ eq: roleRead }) }),
    auth: { admin: { getUserById }, resetPasswordForEmail: sendReset },
  },
}));
import { requestTeacherPasswordReset } from "@/lib/password.functions";
beforeEach(() => {
  vi.clearAllMocks();
  roleRead.mockResolvedValue({ data: [{ user_id: "admin-id" }], error: null });
  getUserById.mockResolvedValue({ data: { user: { email: "admin@example.com" } }, error: null });
  sendReset.mockResolvedValue({ error: null });
});
it("does not send administrator email-recovery links", async () => {
  await requestTeacherPasswordReset({ data: { email: "admin@example.com" } });
  expect(sendReset).not.toHaveBeenCalled();
});
it("sends teacher recovery to the same-origin reset page", async () => {
  await requestTeacherPasswordReset({ data: { email: "teacher@example.com" } });
  expect(sendReset).toHaveBeenCalledWith("teacher@example.com", {
    redirectTo: "https://mwalimudocstz.lovable.app/reset-password",
  });
});
it("fails closed when administrator roles cannot be checked", async () => {
  roleRead.mockResolvedValue({ data: null, error: new Error("Unavailable") });
  await expect(
    requestTeacherPasswordReset({ data: { email: "teacher@example.com" } }),
  ).rejects.toThrow();
  expect(sendReset).not.toHaveBeenCalled();
});
