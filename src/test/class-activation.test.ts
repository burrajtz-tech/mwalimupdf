import { expect, it, vi } from "vitest";
const { subjectRead, insert } = vi.hoisted(() => ({ subjectRead: vi.fn(), insert: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    validator: (parse: (input: unknown) => unknown) => ({
      handler: (fn: (ctx: { data: unknown }) => unknown) => (args: { data: unknown }) =>
        fn({ data: parse(args.data) }),
    }),
  }),
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => "" }));
vi.mock("@/lib/orders.server", () => ({
  newReference: () => "test",
  randomToken: () => "token",
  userIdFromBearer: () => null,
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          single: () =>
            table === "subjects"
              ? subjectRead()
              : Promise.resolve({
                  data: { base_price_tzs: 2000, is_active: true, layout: "scheme_of_work" },
                  error: null,
                }),
        }),
      }),
      insert,
    }),
  },
}));
import { createOrder } from "@/lib/orders.functions";
const input = {
  category_id: "10000000-0000-4000-8000-000000000001",
  subject_id: "10000000-0000-4000-8000-000000000002",
  class_id: "10000000-0000-4000-8000-000000000003",
  year: 2026,
  teacher_name: "Test Teacher",
  school_name: "Test School",
  phone_number: "0712345678",
  arrangement: [],
};
it("cannot generate for a class switched off by the admin", async () => {
  subjectRead.mockResolvedValue({ data: { registered_class_ids: [] } });
  await expect(createOrder({ data: input })).rejects.toThrow("Choose a registered class");
  expect(insert).not.toHaveBeenCalled();
});
it("allows a registered active class and uses the server's price", async () => {
  subjectRead.mockResolvedValue({ data: { registered_class_ids: [input.class_id] } });
  insert.mockResolvedValue({ error: null });
  await createOrder({ data: input });
  expect(insert).toHaveBeenCalledWith(
    expect.objectContaining({ amount_tzs: 2000, class_id: input.class_id }),
  );
});
