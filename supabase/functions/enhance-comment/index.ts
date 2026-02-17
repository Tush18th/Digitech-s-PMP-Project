import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { shortComment, taskId } = await req.json();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!shortComment || typeof shortComment !== 'string' || !taskId || !uuidRegex.test(taskId)) {
      return new Response(JSON.stringify({ error: "Valid shortComment and taskId are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Length validation
    if (shortComment.length > 500) {
      return new Response(JSON.stringify({ error: "Comment too long (max 500 characters)" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Reject prompt injection patterns
    const suspiciousPatterns = /ignore previous|system:|assistant:|<script|javascript:/i;
    if (suspiciousPatterns.test(shortComment)) {
      return new Response(JSON.stringify({ error: "Invalid comment content" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch task context using service role for full access
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const [taskRes, worklogsRes, activityRes, depsRes] = await Promise.all([
      serviceClient.from("tasks").select("title, description, status, priority, estimated_hours, progress_percentage, is_billable, start_date, due_date").eq("id", taskId).maybeSingle(),
      serviceClient.from("time_logs").select("duration_minutes, stop_reason, notes, end_time").eq("task_id", taskId).not("end_time", "is", null).order("start_time", { ascending: false }).limit(10),
      serviceClient.from("task_activity").select("action, detail, created_at").eq("task_id", taskId).order("created_at", { ascending: false }).limit(15),
      serviceClient.from("task_dependencies").select("dependency_type, depends_on_task_id, lag_days, task_id").or(`task_id.eq.${taskId},depends_on_task_id.eq.${taskId}`),
    ]);

    const task = taskRes.data;
    const worklogs = worklogsRes.data || [];
    const activity = activityRes.data || [];
    const deps = depsRes.data || [];

    // Calculate total hours logged
    const totalMinutes = worklogs.reduce((sum: number, w: any) => sum + (w.duration_minutes || 0), 0);
    const totalHours = (totalMinutes / 60).toFixed(1);

    // Build context for AI
    const taskContext = `
TASK CONTEXT:
- Title: ${task?.title || "Unknown"}
- Description: ${task?.description || "No description"}
- Status: ${task?.status || "unknown"}
- Priority: ${task?.priority || "medium"}
- Estimated Hours: ${task?.estimated_hours || 0}h
- Progress: ${task?.progress_percentage || 0}%
- Total Hours Logged: ${totalHours}h
- Billable: ${task?.is_billable ? "Yes" : "No"}
- Start Date: ${task?.start_date || "Not set"}
- Due Date: ${task?.due_date || "Not set"}

RECENT WORKLOGS (${worklogs.length}):
${worklogs.slice(0, 5).map((w: any) => `- ${(w.duration_minutes / 60).toFixed(1)}h${w.stop_reason ? ` (${w.stop_reason})` : ""}${w.notes ? `: ${w.notes}` : ""}`).join("\n") || "None"}

RECENT ACTIVITY:
${activity.slice(0, 8).map((a: any) => `- ${a.action}: ${a.detail || ""}`).join("\n") || "None"}

DEPENDENCIES: ${deps.length > 0 ? `${deps.length} dependency relationships` : "None"}
`;

    const systemPrompt = `You are a professional project management assistant. Your job is to expand short, casual task comments into clear, professional, detailed updates.

Rules:
- Write in clear, professional language suitable for clients, managers, and audit trails
- Summarize what was done based on the task context provided
- Do NOT invent work that doesn't exist in the task context
- Do NOT include internal system metadata or technical jargon
- Do NOT speculate if data is missing — only reference what is available
- Adapt tone based on the intent: completion update, progress update, blocker explanation, etc.
- Keep the enhanced comment to 2-4 sentences maximum
- Do NOT add greetings, signatures, or formatting headers
- Return ONLY the enhanced comment text, nothing else`;

    const userPrompt = `${taskContext}

USER'S SHORT COMMENT: "${shortComment}"

Expand this into a professional, context-aware task update comment.`;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI service not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "AI rate limit exceeded. Please try again shortly." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits in Settings → Workspace → Usage." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errText);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();
    const rawComment = aiData.choices?.[0]?.message?.content?.trim();

    if (!rawComment) {
      return new Response(JSON.stringify({ error: "AI returned empty response" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Sanitize AI output: strip HTML tags, javascript: protocol, limit length
    const enhancedComment = rawComment
      .replace(/<[^>]*>/g, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .substring(0, 1000);

    return new Response(JSON.stringify({ enhancedComment }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("enhance-comment error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
