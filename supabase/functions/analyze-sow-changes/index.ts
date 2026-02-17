import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { old_content, new_content, project_id } = await req.json();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!project_id || !uuidRegex.test(project_id)) {
      return new Response(JSON.stringify({ error: "Invalid project_id format" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!old_content || typeof old_content !== 'object') {
      return new Response(JSON.stringify({ error: "Invalid old_content" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!new_content || typeof new_content !== 'object') {
      return new Response(JSON.stringify({ error: "Invalid new_content" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Size limit to prevent resource exhaustion
    const contentStr = JSON.stringify(old_content) + JSON.stringify(new_content);
    if (contentStr.length > 50000) {
      return new Response(JSON.stringify({ error: "Content too large (max ~50KB combined)" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Verify access
    const { data: projectAccess } = await userClient.from("projects").select("id").eq("id", project_id).single();
    if (!projectAccess) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `You are a project management expert. Analyze the changes between two versions of a Scope of Work document and provide an impact assessment.

PREVIOUS VERSION:
${JSON.stringify(old_content, null, 2)}

NEW VERSION:
${JSON.stringify(new_content, null, 2)}

Analyze the differences and return a JSON object:
{
  "added_scope": ["List of new scope items added"],
  "removed_scope": ["List of scope items removed"],
  "changed_assumptions": ["List of changed assumptions or terms"],
  "timeline_impact": "Assessment of timeline impact (e.g., 'May extend by 1-2 weeks')",
  "budget_impact": "Assessment of budget impact (e.g., 'Estimated 15% increase')",
  "resource_impact": "Assessment on team/resources needed",
  "risk_changes": "New risks introduced or mitigated",
  "summary": "One paragraph executive summary of the impact"
}

Be specific and actionable. If no significant changes, say so.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a project management impact analyst. Always respond with valid JSON only." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) throw new Error(`AI gateway error: ${response.status}`);

    const aiResult = await response.json();
    const rawContent = aiResult.choices?.[0]?.message?.content || "{}";

    let impact;
    try {
      const cleaned = rawContent.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      impact = JSON.parse(cleaned);
    } catch {
      impact = { summary: rawContent };
    }

    return new Response(JSON.stringify({ impact }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-sow-changes error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
