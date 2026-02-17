import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

Deno.serve(async (req) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate the caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify caller is admin or manager
    const { data: roles } = await userClient.from("user_roles").select("role").eq("user_id", user.id);
    const hasPermission = roles?.some((r: any) => ["admin", "manager"].includes(r.role));
    if (!hasPermission) {
      return new Response(JSON.stringify({ error: "Forbidden: admin or manager role required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use service role for the actual escalation work
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const now = new Date();
    const escalations: string[] = [];

    const { data: tasks, error } = await supabase
      .from("tasks")
      .select("id, title, priority, due_date, assigned_to, project_id, auto_escalation_flag")
      .not("status", "in", '("done","completed","cancelled")')
      .not("due_date", "is", null);

    if (error) throw error;

    for (const task of tasks || []) {
      const dueDate = new Date(task.due_date);
      const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      let newPriority: string | null = null;

      if (daysUntilDue <= 0 && task.priority !== "critical") {
        newPriority = "critical";
      } else if (daysUntilDue <= 1 && task.priority !== "critical") {
        newPriority = "critical";
      } else if (daysUntilDue <= 3 && (task.priority === "medium" || task.priority === "low")) {
        newPriority = "high";
      } else if (daysUntilDue <= 7 && task.priority === "low") {
        newPriority = "medium";
      }

      if (newPriority && newPriority !== task.priority) {
        await supabase.from("tasks").update({
          priority: newPriority,
          auto_escalation_flag: true,
          escalation_date: now.toISOString(),
          priority_modified_at: now.toISOString(),
        }).eq("id", task.id);

        await supabase.from("task_activity").insert({
          task_id: task.id,
          action: "priority_auto_escalated",
          detail: `Priority auto-escalated from ${task.priority} to ${newPriority} (${daysUntilDue} days until due)`,
        });

        if (task.assigned_to) {
          await supabase.from("notifications").insert({
            user_id: task.assigned_to,
            title: "Task Priority Escalated",
            message: `"${task.title}" priority escalated to ${newPriority} — due ${daysUntilDue <= 0 ? "overdue" : `in ${daysUntilDue} day(s)`}.`,
            type: "warning",
            entity_type: "task",
            entity_id: task.id,
          });
        }

        escalations.push(`${task.title}: ${task.priority} → ${newPriority}`);
      }
    }

    return new Response(
      JSON.stringify({ success: true, escalations_count: escalations.length, escalations }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
