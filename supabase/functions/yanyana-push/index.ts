import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import webpush from "npm:web-push@3.6.7";

const supabaseUrl = Deno.env.get("SUPABASE_URL")?.replace(/\/+$/, "");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  || JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
if (!supabaseUrl || !serviceKey) throw new Error("Supabase server configuration is missing");

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};
const json = (body: object, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

function isAllowedPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.port || url.username || url.password) return false;
    return (url.hostname === "fcm.googleapis.com" && url.pathname.startsWith("/fcm/send/"))
      || (url.hostname === "updates.push.services.mozilla.com" && url.pathname.startsWith("/wpush/"))
      || (url.hostname === "web.push.apple.com" && url.pathname.length > 1);
  } catch {
    return false;
  }
}

async function getPushKeys() {
  const candidate = webpush.generateVAPIDKeys();
  const { data, error } = await admin.rpc("yanyana_init_push_config", {
    p_public_key: candidate.publicKey,
    p_private_key: candidate.privateKey,
    p_endpoint: `${supabaseUrl}/functions/v1/yanyana-push`
  });
  if (error || !data?.publicKey || !data?.privateKey) {
    throw new Error("Push configuration could not be loaded");
  }
  return { publicKey: String(data.publicKey), privateKey: String(data.privateKey) };
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await request.json();
    if (body.action === "public-key") {
      const match = /^Bearer (.+)$/i.exec(request.headers.get("Authorization") || "");
      if (!match) return json({ error: "Sign in required" }, 401);
      const { data, error } = await admin.auth.getUser(match[1]);
      if (error || !data.user) return json({ error: "Sign in required" }, 401);
      const keys = await getPushKeys();
      return json({ publicKey: keys.publicKey });
    }

    if (body.action !== "message" || typeof body.messageId !== "string"
        || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.messageId)) {
      return json({ error: "Invalid request" }, 400);
    }
    const { data: authorized, error: authorizationError } = await admin.rpc(
      "yanyana_validate_push_webhook",
      { p_secret: request.headers.get("x-yanyana-webhook") }
    );
    if (authorizationError || !authorized) return json({ error: "Unauthorized" }, 401);

    const { data: message, error: messageError } = await admin.from("messages")
      .select("id").eq("id", body.messageId).maybeSingle();
    if (messageError) throw new Error("Message lookup failed");
    if (!message) return json({ error: "Message not found" }, 404);
    const keys = await getPushKeys();
    let failed = 0;
    let sent = 0;
    const pageSize = 25;
    let lastEndpoint: string | null = null;
    for (;;) {
      let query = admin
        .rpc("yanyana_push_recipients", { p_message_id: body.messageId })
        .order("endpoint").limit(pageSize);
      if (lastEndpoint) query = query.gt("endpoint", lastEndpoint);
      const { data: subscriptions, error: subscriptionsError } = await query;
      if (subscriptionsError) throw new Error("Subscription lookup failed");
      await Promise.all(subscriptions.map(async (subscription: {
        endpoint: string; p256dh: string; auth_key: string;
      }) => {
        if (!isAllowedPushEndpoint(subscription.endpoint)) {
          failed += 1;
          return;
        }
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: { p256dh: subscription.p256dh, auth: subscription.auth_key }
            },
            JSON.stringify({ type: "message" }),
            { TTL: 3600, urgency: "high", vapidDetails: { subject: supabaseUrl, ...keys } }
          );
          sent += 1;
        } catch (error) {
          const statusCode = typeof error === "object" && error !== null && "statusCode" in error
            ? Number(error.statusCode) : 0;
          if (statusCode === 404 || statusCode === 410) {
            const { error: deleteError } = await admin.from("push_subscriptions")
              .delete().eq("endpoint", subscription.endpoint);
            if (deleteError) failed += 1;
          } else {
            failed += 1;
          }
        }
      }));
      if (subscriptions.length < pageSize) break;
      lastEndpoint = subscriptions[subscriptions.length - 1].endpoint;
    }
    if (failed) {
      console.error(`Push delivery failed for ${failed} subscription(s)`);
      return json({ sent, failed }, 502);
    }
    return json({ sent });
  } catch (error) {
    console.error("Push function failed:", error instanceof Error ? error.name : "UnknownError");
    return json({ error: "Notification processing failed" }, 500);
  }
});
