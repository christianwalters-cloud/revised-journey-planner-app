import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Answer the browser's preflight check
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // 1. Get the logged-in user from their token
  const authHeader = req.headers.get("Authorization");
  const userClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader ?? "" } } },
  );
  const { data: { user }, error } = await userClient.auth.getUser();
  if (error || !user) {
    return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  }

  // 2. Admin client deletes that user; cascade wipes their rows
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const { error: delError } = await admin.auth.admin.deleteUser(user.id);
  if (delError) {
    return new Response(delError.message, { status: 500, headers: corsHeaders });
  }

  const RESEND_URL = "https://api.resend.com/emails";
  const resendKey = Deno.env.get("RESEND_API_KEY");

  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Journey <onboarding@resend.dev>",
        to: user.email,
        subject: "Account deletion confirmation",
        html: "<p>Your Journey account and all its data have been permanently deleted.</p>",
      }),
    });
    if (!res.ok) console.error("Email failed:", await res.text());
  } catch (err) {
    console.error("Email error:", err);
  }

  return new Response("Deleted", { status: 200, headers: corsHeaders });
});