import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Alerte admin pour les inscriptions via Google (une seule fois par compte). */
export const notifyOAuthSignup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const u = data?.user;
    if (!u) return { sent: false };
    const provider = (u.app_metadata?.provider as string | undefined) ?? "email";
    const recent = Date.now() - new Date(u.created_at).getTime() < 24 * 3600 * 1000;
    if (provider === "email" || u.app_metadata?.signup_notified || !recent) return { sent: false };
    const { data: roles } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", u.id);
    try {
      const { sendSignupNotification } = await import("./signup-notify.server");
      await sendSignupNotification([{
        email: u.email ?? "—",
        fullName: (u.user_metadata?.full_name ?? u.user_metadata?.name) as string | undefined,
        phone: u.user_metadata?.phone as string | undefined,
        role: `${(roles ?? []).map((r) => r.role).join(", ") || "client"} (via Google)`,
        createdAt: u.created_at,
      }]);
      await supabaseAdmin.auth.admin.updateUserById(u.id, { app_metadata: { ...u.app_metadata, signup_notified: true } });
      return { sent: true };
    } catch (e) {
      console.error("[signup-notify] échec envoi OAuth", e);
      return { sent: false };
    }
  });
