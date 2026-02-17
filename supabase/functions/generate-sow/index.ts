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

    const { project_id, client_requirements, mode, section_key, current_content } = await req.json();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!project_id || !uuidRegex.test(project_id)) {
      return new Response(JSON.stringify({ error: "Invalid project_id" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify access
    const { data: projectAccess } = await userClient.from("projects").select("id").eq("id", project_id).single();
    if (!projectAccess) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch project data
    const [projRes, tasksRes, membersRes, risksRes] = await Promise.all([
      supabase.from("projects").select("*").eq("id", project_id).single(),
      supabase.from("tasks").select("title, description, status, priority, due_date, estimated_hours, is_milestone, assigned_to").eq("project_id", project_id),
      supabase.from("project_members").select("project_role, profiles(full_name, email)").eq("project_id", project_id),
      supabase.from("project_risks").select("title, description, impact, probability, mitigation_plan, status").eq("project_id", project_id),
    ]);

    const project = projRes.data;
    const tasks = tasksRes.data || [];
    const members = membersRes.data || [];
    const risks = risksRes.data || [];
    const milestones = tasks.filter((t: any) => t.is_milestone);

    let prompt: string;

    if (mode === "regenerate_section" && section_key) {
      prompt = `You are a professional SOW writer. Regenerate ONLY the "${section_key}" section of a Scope of Work document.

Project: "${project?.name}"
Description: "${project?.description || 'N/A'}"
Budget: ${project?.budget || 'Not set'}
Timeline: ${project?.start_date || 'TBD'} to ${project?.end_date || 'TBD'}
Methodology: ${project?.methodology}
${client_requirements ? `Client Requirements: ${client_requirements}` : ''}

Current content of this section: ${JSON.stringify(current_content)}

Return ONLY a JSON object with a single key "${section_key}" containing the regenerated content as a string (rich text with paragraphs). Keep it professional, specific, and data-driven.`;
    } else {
      prompt = `You are a professional Scope of Work (SOW) writer. Generate a complete, structured SOW based on the following project data.

PROJECT DETAILS:
- Name: "${project?.name}"
- Description: "${project?.description || 'N/A'}"
- Methodology: ${project?.methodology}
- Budget: ${project?.budget || 'Not specified'}
- Hourly Rate: $${project?.hourly_rate || 0}/hr
- Timeline: ${project?.start_date || 'TBD'} to ${project?.end_date || 'TBD'}
- Billing Model: ${project?.billing_model}

TASKS (${tasks.length} total):
${tasks.slice(0, 30).map((t: any) => `- ${t.title} [${t.status}/${t.priority}] ${t.estimated_hours ? `(${t.estimated_hours}h est.)` : ''}`).join('\n')}

MILESTONES:
${milestones.length > 0 ? milestones.map((m: any) => `- ${m.title} (Due: ${m.due_date || 'TBD'})`).join('\n') : 'No milestones defined'}

TEAM (${members.length} members):
${members.map((m: any) => `- ${m.profiles?.full_name || 'Unknown'} (${m.project_role})`).join('\n')}

RISKS:
${risks.length > 0 ? risks.map((r: any) => `- ${r.title}: ${r.description || ''} [Impact: ${r.impact}, Probability: ${r.probability}]`).join('\n') : 'No risks identified'}

${client_requirements ? `CLIENT REQUIREMENTS:\n${client_requirements}` : ''}

Generate a JSON object with these exact keys, each containing a professional text string:
{
  "executive_summary": "...",
  "project_scope_in": "What is included in scope...",
  "project_scope_out": "What is explicitly excluded...",
  "deliverables_milestones": "List of deliverables and milestones...",
  "assumptions_constraints": "Key assumptions and constraints...",
  "roles_responsibilities": "Who does what...",
  "acceptance_criteria": "How work will be accepted...",
  "change_management": "How scope changes are handled...",
  "timeline_schedule": "Project timeline and key dates...",
  "budget_payment": "Budget details and payment terms..."
}

Be specific, reference actual project data. Use professional contractual language.`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a professional SOW document writer. Always respond with valid JSON only, no markdown fences." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${status}`);
    }

    const aiResult = await response.json();
    const rawContent = aiResult.choices?.[0]?.message?.content || "{}";

    let content;
    try {
      const cleaned = rawContent.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      content = JSON.parse(cleaned);
    } catch {
      content = { executive_summary: rawContent };
    }

    // Log
    const userId = claimsData.claims.sub;
    if (userId) {
      await supabase.from("audit_logs").insert({
        user_id: userId,
        action: mode === "regenerate_section" ? "ai_sow_section_regenerated" : "ai_sow_generated",
        entity_type: "project",
        entity_id: project_id,
        detail: { mode, section_key },
      });
    }

    return new Response(JSON.stringify({ content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-sow error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
