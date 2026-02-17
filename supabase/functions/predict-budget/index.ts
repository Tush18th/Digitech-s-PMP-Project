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

    const { project_id } = await req.json();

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

    // Fetch project
    const { data: project } = await supabase.from("projects").select("*").eq("id", project_id).single();
    if (!project) throw new Error("Project not found");
    if (!project.budget || project.budget <= 0) {
      return new Response(JSON.stringify({ error: "Project has no budget set" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch tasks and time logs
    const { data: tasks } = await supabase.from("tasks").select("id, status, estimated_hours, story_points").eq("project_id", project_id);
    const allTasks = tasks || [];
    const taskIds = allTasks.map(t => t.id);

    let totalLoggedMinutes = 0;
    let weeklyBuckets: Record<string, number> = {};
    if (taskIds.length > 0) {
      const { data: logs } = await supabase.from("time_logs").select("duration_minutes, start_time").in("task_id", taskIds).not("end_time", "is", null);
      (logs || []).forEach(l => {
        totalLoggedMinutes += l.duration_minutes || 0;
        const week = l.start_time.substring(0, 10);
        weeklyBuckets[week] = (weeklyBuckets[week] || 0) + (l.duration_minutes || 0);
      });
    }

    // Fetch sprints for velocity
    const { data: sprints } = await supabase.from("sprints").select("completed_points, velocity").eq("project_id", project_id).eq("status", "completed").order("end_date", { ascending: false }).limit(5);

    const hourlyRate = project.hourly_rate || 0;
    const totalCost = (totalLoggedMinutes / 60) * hourlyRate;
    const remainingTasks = allTasks.filter(t => t.status !== "done");
    const remainingHours = remainingTasks.reduce((s, t) => s + (t.estimated_hours || 0), 0);
    const weeklyEntries = Object.values(weeklyBuckets);
    const avgWeeklyMinutes = weeklyEntries.length > 0 ? weeklyEntries.reduce((a, b) => a + b, 0) / weeklyEntries.length : 0;
    const burnRateWeekly = (avgWeeklyMinutes / 60) * hourlyRate;

    const prompt = `You are a financial analyst for project management. Predict the final cost of this project.

Project Budget: $${project.budget}
Current Spend: $${totalCost.toFixed(2)}
Hourly Rate: $${hourlyRate}/hr
Total Logged: ${Math.round(totalLoggedMinutes/60)}h
Weekly Burn Rate: $${burnRateWeekly.toFixed(2)}/week
Remaining Estimated Hours: ${remainingHours}h
Tasks: ${allTasks.length} total, ${allTasks.filter(t=>t.status==='done').length} done, ${remainingTasks.length} remaining
Sprint Velocities: ${(sprints||[]).map(s => s.completed_points).join(', ') || 'N/A'}

Based on this data, predict:
1. Final estimated cost
2. Overrun percentage (negative if under budget)
3. Likelihood: low, medium, high, or critical
4. Top reason for the prediction
5. 3 actionable recommendations

Return JSON only:
{
  "predicted_final_cost": number,
  "overrun_percentage": number,
  "overrun_likelihood": "low|medium|high|critical",
  "reason": "string explaining the key driver",
  "recommendations": ["action1", "action2", "action3"]
}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a financial prediction assistant. Respond with valid JSON only." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${status}`);
    }

    const aiResult = await response.json();
    const rawContent = aiResult.choices?.[0]?.message?.content || "{}";
    let prediction;
    try {
      const cleaned = rawContent.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      prediction = JSON.parse(cleaned);
    } catch {
      prediction = { predicted_final_cost: totalCost + remainingHours * hourlyRate, overrun_percentage: 0, overrun_likelihood: "low", reason: "Unable to parse AI response", recommendations: [] };
    }

    // Save prediction
    const { data: saved } = await supabase.from("budget_predictions").insert({
      project_id,
      predicted_final_cost: prediction.predicted_final_cost || 0,
      budget: project.budget,
      overrun_percentage: prediction.overrun_percentage || 0,
      overrun_likelihood: prediction.overrun_likelihood || "low",
      burn_rate_weekly: burnRateWeekly,
      remaining_scope_hours: remainingHours,
      recommendations: prediction.recommendations || [],
      reason: prediction.reason || "",
    }).select().single();

    // Send notifications if overrun likely
    if (prediction.overrun_likelihood !== "low") {
      // Get project members who should be notified (admins, managers)
      const { data: members } = await supabase.from("project_members")
        .select("user_id, project_role")
        .eq("project_id", project_id)
        .in("project_role", ["admin", "manager"]);

      const notifications = (members || []).map(m => ({
        user_id: m.user_id,
        title: "Budget Overrun Warning",
        message: `Project "${project.name}" is predicted to exceed budget by ${prediction.overrun_percentage?.toFixed(1) || 0}%. ${prediction.reason || ''}`,
        type: "budget_alert",
        entity_type: "project",
        entity_id: project_id,
      }));

      if (notifications.length > 0) {
        await supabase.from("notifications").insert(notifications);
      }
    }

    // Log audit using already-verified user
    const userId = claimsData.claims.sub;
    if (userId) {
      await supabase.from("audit_logs").insert({
        user_id: userId,
        action: "budget_prediction_generated",
        entity_type: "project",
        entity_id: project_id,
        detail: { overrun_likelihood: prediction.overrun_likelihood, overrun_percentage: prediction.overrun_percentage },
      });
    }

    return new Response(JSON.stringify({ prediction: saved, ai_prediction: prediction }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("predict-budget error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
