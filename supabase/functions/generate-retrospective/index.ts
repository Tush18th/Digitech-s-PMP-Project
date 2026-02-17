import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Authenticate the user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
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
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { sprint_id, project_id } = await req.json();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!sprint_id || !uuidRegex.test(sprint_id)) {
      return new Response(JSON.stringify({ error: "Invalid sprint_id format" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!project_id || !uuidRegex.test(project_id)) {
      return new Response(JSON.stringify({ error: "Invalid project_id format" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify user has access to this project via RLS
    const { data: projectAccess } = await userClient.from("projects").select("id").eq("id", project_id).single();
    if (!projectAccess) {
      return new Response(JSON.stringify({ error: "Forbidden: no access to this project" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch sprint data
    const { data: sprint } = await supabase.from("sprints").select("*").eq("id", sprint_id).single();
    if (!sprint) throw new Error("Sprint not found");

    // Fetch tasks in this sprint
    const { data: tasks } = await supabase.from("tasks").select("*").eq("sprint_id", sprint_id);
    const allTasks = tasks || [];

    // Fetch time logs for sprint tasks
    const taskIds = allTasks.map(t => t.id);
    let timeLogs: any[] = [];
    if (taskIds.length > 0) {
      const { data } = await supabase.from("time_logs").select("*").in("task_id", taskIds);
      timeLogs = data || [];
    }

    // Fetch previous sprints for velocity comparison
    const { data: prevSprints } = await supabase.from("sprints")
      .select("*")
      .eq("project_id", project_id)
      .eq("status", "completed")
      .neq("id", sprint_id)
      .order("end_date", { ascending: false })
      .limit(5);

    // Build context
    const completedTasks = allTasks.filter(t => t.status === "done");
    const spilloverTasks = allTasks.filter(t => t.status !== "done");
    const plannedPoints = allTasks.reduce((s, t) => s + (t.story_points || 0), 0);
    const completedPoints = completedTasks.reduce((s, t) => s + (t.story_points || 0), 0);
    const totalLoggedMinutes = timeLogs.filter(l => l.end_time).reduce((s, l) => s + (l.duration_minutes || 0), 0);
    const stopReasons = timeLogs.filter(l => l.stop_reason).reduce((acc, l) => {
      acc[l.stop_reason] = (acc[l.stop_reason] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const prevVelocities = (prevSprints || []).map(s => s.completed_points || 0);
    const avgVelocity = prevVelocities.length > 0 ? prevVelocities.reduce((a, b) => a + b, 0) / prevVelocities.length : 0;

    const prompt = `You are a senior Agile coach. Generate a sprint retrospective for the following sprint data.

Sprint: "${sprint.name}"
Goal: "${sprint.goal || 'No goal specified'}"
Duration: ${sprint.start_date} to ${sprint.end_date}

Tasks: ${allTasks.length} total, ${completedTasks.length} completed, ${spilloverTasks.length} spillover
Story Points: ${plannedPoints} planned, ${completedPoints} completed (${plannedPoints > 0 ? Math.round(completedPoints/plannedPoints*100) : 0}%)
Total Time Logged: ${Math.round(totalLoggedMinutes/60)}h ${totalLoggedMinutes%60}m
Stop Reasons: ${JSON.stringify(stopReasons)}
Previous Sprint Velocities: ${prevVelocities.join(', ') || 'No previous data'}
Average Velocity: ${avgVelocity.toFixed(1)} points

Spillover tasks: ${spilloverTasks.map(t => `"${t.title}" (${t.priority})`).join(', ') || 'None'}

Return a JSON object with this exact structure:
{
  "overview": { "goal_vs_outcome": "...", "completion_percentage": number, "velocity_comparison": "..." },
  "went_well": ["...", "..."],
  "didnt_go_well": ["...", "..."],
  "improvements": ["...", "..."],
  "summary": "A one-paragraph executive summary"
}

Be specific and data-driven. Reference actual numbers.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a helpful AI assistant that generates Agile sprint retrospectives. Always respond with valid JSON only, no markdown." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${status}`);
    }

    const aiResult = await response.json();
    const rawContent = aiResult.choices?.[0]?.message?.content || "{}";

    // Parse JSON from AI response (strip markdown fences if present)
    let content;
    try {
      const cleaned = rawContent.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      content = JSON.parse(cleaned);
    } catch {
      content = { summary: rawContent, overview: {}, went_well: [], didnt_go_well: [], improvements: [] };
    }

    // Save retrospective
    const { data: retro, error: retroError } = await supabase.from("sprint_retrospectives").insert({
      sprint_id,
      project_id,
      content,
    }).select().single();

    if (retroError) throw retroError;

    // Log audit using already-verified user
    const userId = claimsData.claims.sub;
    if (userId) {
      await supabase.from("audit_logs").insert({
        user_id: userId,
        action: "ai_retrospective_generated",
        entity_type: "sprint",
        entity_id: sprint_id,
        detail: { project_id },
      });
    }

    return new Response(JSON.stringify({ retrospective: retro }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-retrospective error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
