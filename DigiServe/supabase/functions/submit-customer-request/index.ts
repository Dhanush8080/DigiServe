
import { createClient } from "@supabase/supabase-js";

const BUSINESS_ID = "a9d40c99-1b6c-40b5-a58c-944ec8b7cfa0";

const ALLOWED_ORIGINS = new Set([
  "http://localhost:5173",
  "http://localhost:4173",
  "https://digiserve-app.netlify.app",
]);

const ALLOWED_HOSTNAMES = new Set([
  "localhost",
  "digiserve-app.netlify.app",
]);

const RATE_LIMIT = 10;

const baseCorsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function getCorsHeaders(origin: string) {
  return {
    ...baseCorsHeaders,
    "Access-Control-Allow-Origin": origin,
  };
}

function response(
  data: unknown,
  status: number,
  origin: string,
) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...getCorsHeaders(origin),
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

async function hashValue(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function isValidString(value: unknown, maxLength: number): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maxLength
  );
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");

  // Require an exact approved origin.
  if (!origin || !ALLOWED_ORIGINS.has(origin)) {
    return new Response("Origin not allowed.", { status: 403 });
  }

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: getCorsHeaders(origin),
    });
  }

  if (req.method !== "POST") {
    return response({ error: "Method not allowed." }, 405, origin);
  }

  try {
    // Load server-side configuration.
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const secretKeys = JSON.parse(
      Deno.env.get("SUPABASE_SECRET_KEYS") || "{}",
    );
    const supabaseSecretKey = secretKeys.default;

    const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");
    const rateLimitSalt = Deno.env.get("RATE_LIMIT_SALT");
    const configuredBusinessId = Deno.env.get("DIGISERVE_BUSINESS_ID");

    if (
      !supabaseUrl ||
      !supabaseSecretKey ||
      !turnstileSecret ||
      !rateLimitSalt ||
      !configuredBusinessId
    ) {
      console.error("Required server configuration is missing.");
      return response({ error: "Server configuration error." }, 500, origin);
    }

    if (configuredBusinessId !== BUSINESS_ID) {
      console.error("Business ID configuration mismatch.");
      return response({ error: "Server configuration error." }, 500, origin);
    }

    const supabaseAdmin = createClient(
      supabaseUrl,
      supabaseSecretKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );

    // Limit request body size to 32 KB.
    const contentLength = Number(req.headers.get("content-length") || 0);

    if (contentLength > 32 * 1024) {
      return response({ error: "Request is too large." }, 413, origin);
    }

    const bodyText = await req.text();

    if (new TextEncoder().encode(bodyText).length > 32 * 1024) {
      return response({ error: "Request is too large." }, 413, origin);
    }

    let body: Record<string, unknown>;

    try {
      const parsed = JSON.parse(bodyText);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return response({ error: "Invalid request details." }, 400, origin);
      }
      body = parsed;
    } catch {
      return response({ error: "Invalid JSON request." }, 400, origin);
    }

    const { action, captchaToken, payload } = body;

    if (action !== "order" && action !== "booking") {
      return response({ error: "Invalid request type." }, 400, origin);
    }

    if (
      typeof captchaToken !== "string" ||
      captchaToken.length === 0 ||
      captchaToken.length > 2048
    ) {
      return response(
        { error: "Please complete CAPTCHA verification." },
        400,
        origin,
      );
    }

    if (
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload)
    ) {
      return response({ error: "Invalid request details." }, 400, origin);
    }

    const requestPayload = payload as Record<string, unknown>;

    // The customer request must target the configured DigiServe business.
    if (requestPayload.business_id !== BUSINESS_ID) {
      return response({ error: "Invalid business." }, 400, origin);
    }

    // Verify CAPTCHA with Cloudflare.
    const verificationBody = new URLSearchParams({
      secret: turnstileSecret,
      response: captchaToken,
    });

    const verificationResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: verificationBody,
        signal: AbortSignal.timeout(10000),
      },
    );

    if (!verificationResponse.ok) {
      console.error("Cloudflare verification service failed.");
      return response(
        { error: "CAPTCHA verification unavailable." },
        502,
        origin,
      );
    }

    const verification = await verificationResponse.json();

    if (verification.success !== true) {
      return response(
        { error: "CAPTCHA verification failed. Please try again." },
        400,
        origin,
      );
    }

    if (
      typeof verification.hostname !== "string" ||
      !ALLOWED_HOSTNAMES.has(verification.hostname)
    ) {
      console.error("CAPTCHA hostname not allowed.");
      return response(
        { error: "CAPTCHA verification failed. Please try again." },
        400,
        origin,
      );
    }

    // Accept only recent CAPTCHA challenges.
    const challengeTime = Date.parse(verification.challenge_ts);
    const now = Date.now();
    const challengeAge = now - challengeTime;

    if (
      !Number.isFinite(challengeTime) ||
      challengeAge < -60 * 1000 ||
      challengeAge > 5 * 60 * 1000
    ) {
      return response(
        { error: "CAPTCHA expired. Please verify again." },
        400,
        origin,
      );
    }

    // Obtain the client IP from an infrastructure-provided header.
    // Do not trust arbitrary x-forwarded-for values supplied by clients.
    const clientIp =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip");

    if (!clientIp || clientIp.length > 100) {
      console.error("Trusted client IP header is unavailable.");
      return response(
        { error: "Unable to verify request source." },
        400,
        origin,
      );
    }

    // Hash the IP with the server-only salt.
    const ipHash = await hashValue(`${rateLimitSalt}:${clientIp}`);

    // Atomically enforce the 10-request limit per action per 10-minute window.
    const { data: allowed, error: rateLimitError } =
      await supabaseAdmin.rpc("consume_customer_request_limit", {
        p_ip_hash: ipHash,
        p_action: action,
        p_limit: RATE_LIMIT,
      });

    if (rateLimitError) {
      console.error("Rate-limit check failed:", rateLimitError.message);
      return response(
        { error: "Unable to process request." },
        500,
        origin,
      );
    }

    if (allowed !== true) {
      return response(
        { error: "Too many requests. Please try again later." },
        429,
        origin,
      );
    }

    // Validate common customer fields.
    if (
      !isValidString(requestPayload.customer_name, 100) ||
      !isValidString(requestPayload.phone, 20)
    ) {
      return response(
        { error: "Please provide valid customer details." },
        400,
        origin,
      );
    }

    let result: unknown;

    if (action === "order") {
      if (
        !Array.isArray(requestPayload.items) ||
        requestPayload.items.length === 0 ||
        requestPayload.items.length > 50
      ) {
        return response({ error: "Invalid order items." }, 400, origin);
      }

      const { data, error } = await supabaseAdmin.rpc(
        "submit_customer_order",
        {
          p_business_id: BUSINESS_ID,
          p_customer_name: requestPayload.customer_name.trim(),
          p_phone: requestPayload.phone.trim(),
          p_items: requestPayload.items,
        },
      );

      if (error) {
        console.error("Order submission failed:", error.message);
        return response({ error: "Unable to submit order." }, 400, origin);
      }

      result = data;
    }

    if (action === "booking") {
      if (
        !isValidString(requestPayload.booking_date, 10) ||
        !isValidString(requestPayload.booking_time, 8) ||
        !Number.isInteger(requestPayload.guests) ||
        (requestPayload.guests as number) < 1 ||
        (requestPayload.guests as number) > 50
      ) {
        return response({ error: "Invalid booking details." }, 400, origin);
      }

      const { data, error } = await supabaseAdmin.rpc(
        "submit_customer_booking",
        {
          p_business_id: BUSINESS_ID,
          p_customer_name: requestPayload.customer_name.trim(),
          p_phone: requestPayload.phone.trim(),
          p_booking_date: requestPayload.booking_date,
          p_booking_time: requestPayload.booking_time,
          p_guests: requestPayload.guests,
        },
      );

      if (error) {
        console.error("Booking submission failed:", error.message);
        return response({ error: "Unable to submit booking." }, 400, origin);
      }

      result = data;
    }

    return response(
      {
        success: true,
        data: result,
      },
      200,
      origin,
    );
  } catch (error) {
    console.error(
      "Request processing failed:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return response(
      { error: "An unexpected server error occurred." },
      500,
      origin,
    );
  }
});
