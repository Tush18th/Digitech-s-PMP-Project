import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Helper: date offset from today
function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86400000).toISOString().split("T")[0];
}
function daysFromNow(n: number): string {
  return new Date(Date.now() + n * 86400000).toISOString().split("T")[0];
}
function isoAt(dateStr: string, h: number, m = 0): string {
  return `${dateStr}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+05:30`;
}
function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify caller is admin
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller } } = await callerClient.auth.getUser();
    if (!caller) throw new Error("Unauthorized");
    const { data: callerRoles } = await callerClient.from("user_roles").select("role").eq("user_id", caller.id);
    if (!callerRoles?.some((r: any) => ["admin", "super_admin"].includes(r.role))) throw new Error("Only admins can seed demo data");

    const body = await req.json().catch(() => ({}));
    const isReset = body?.action === "reset";

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const log: string[] = [];
    const password = Deno.env.get("DEMO_USER_PASSWORD") || "Demo@1234!";

    // ========== CHECK SEED STATUS ==========
    const { data: existingOrg } = await admin.from("organization").select("id, name").limit(1).single();
    if (!isReset && existingOrg?.name === "18th Digitech Demo Org") {
      return new Response(JSON.stringify({ success: false, error: "Demo data already seeded. Use 'Reset & Reseed' to re-seed.", log: ["Already seeded"] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ========== RESET: Clean all demo data ==========
    if (isReset) {
      log.push("🔄 Resetting all demo data...");
      // Delete in dependency order
      const tables = [
        "overtime_alerts", "overtime_records", "overtime_slabs", "overtime_policies",
        "bradford_scores", "comp_off_records",
        "leave_adjustment_log", "leave_balances", "leave_requests", "leave_policies", "leave_types", "leave_cancellation_rules",
        "payroll_locks", "pay_periods",
        "shift_swap_requests", "shift_audit_log", "shift_patterns", "shift_pattern_assignments",
        "employee_shift_mappings", "auto_shift_config", "shift_mapping_config",
        "break_records", "break_types",
        "attendance_punches", "attendance_records", "attendance_policies",
        "regularization_requests", "on_duty_requests", "on_duty_types",
        "checkout_logs", "attendance_audit_log", "attendance",
        "geo_fence_zones", "ip_whitelist",
        "absence_scheduler_config", "present_by_default_groups",
        "invoice_items", "invoices",
        "budget_predictions",
        "time_logs", "task_comments", "task_activity", "task_dependencies",
        "tasks", "milestones", "sprints",
        "sow_comments", "sow_attachments", "sow_versions", "sows",
        "sprint_retrospectives",
        "chat_attachments", "chat_messages", "chat_groups",
        "project_statuses", "project_members", "project_risks", "portfolio_projects",
        "projects", "portfolios",
        "clients",
        "workflow_instances", "workflow_definitions",
        "notifications", "audit_logs",
        "email_alerts", "email_templates",
        "holiday_audit_log", "holidays", "holiday_calendars",
        "work_calendars",
        "attendance_feature_toggles",
        "employee_documents", "employee_education", "employee_experience",
        "user_skills", "user_preferences",
        "user_custom_roles", "role_permissions", "permissions", "custom_roles",
        "team_members", "teams",
        "calendar_integrations",
        "invitations",
      ];
      for (const t of tables) {
        try { await admin.from(t).delete().neq("id", "00000000-0000-0000-0000-000000000000"); } catch (_) {}
      }
      // Delete user_roles (except caller)
      await admin.from("user_roles").delete().neq("user_id", caller.id);
      // Delete profiles (except caller)
      await admin.from("profiles").delete().neq("user_id", caller.id);
      // Delete auth users (except caller)
      const { data: allUsers } = await admin.auth.admin.listUsers({ perPage: 100 });
      for (const u of (allUsers?.users || [])) {
        if (u.id !== caller.id) {
          try { await admin.auth.admin.deleteUser(u.id); } catch (_) {}
        }
      }
      // Reset org
      if (existingOrg) {
        await admin.from("organization").delete().eq("id", existingOrg.id);
      }
      // Delete attendance shifts 
      await admin.from("attendance_shifts").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      log.push("✅ Reset complete");
    }

    // ========== A) ORGANIZATION ==========
    const { data: orgData } = await admin.from("organization").insert({
      name: "18th Digitech Demo Org",
      timezone: "Asia/Kolkata",
      default_currency: "INR",
      default_hourly_rate: 1500,
      default_working_hours: 8,
      fiscal_year_start: 4,
      attendance_rules: { check_in_start: "08:00", check_out_end: "22:00", late_threshold_minutes: 15, early_threshold_minutes: 15, min_hours_full_day: 7.5, min_hours_half_day: 4 },
      invoice_settings: { number_format: "INV-YYYY-{SEQ}", default_tax_rate: 18, due_date_days: 30, auto_send_email: false, next_sequence: 1 },
    }).select("id").single();
    const orgId = orgData!.id;
    log.push("✅ Organization created");

    // ========== EMPLOYEES (25 users) ==========
    const employees = [
      // Super Admins (2)
      { email: "superadmin1@18thdigitech.com", name: "Rajesh Kumar", role: "admin", dept: "Management", loc: "Ahmedabad", empType: "Full-Time", designation: "CEO" },
      { email: "superadmin2@18thdigitech.com", name: "Priya Sharma", role: "admin", dept: "Management", loc: "Ahmedabad", empType: "Full-Time", designation: "CTO" },
      // Admins (2)
      { email: "admin1@18thdigitech.com", name: "Amit Patel", role: "admin", dept: "HR", loc: "Ahmedabad", empType: "Full-Time", designation: "HR Director" },
      { email: "admin2@18thdigitech.com", name: "Sneha Desai", role: "admin", dept: "HR", loc: "Pune", empType: "Full-Time", designation: "HR Manager" },
      // Managers (5)
      { email: "mgr1@18thdigitech.com", name: "Vikram Singh", role: "manager", dept: "Engineering", loc: "Ahmedabad", empType: "Full-Time", designation: "Engineering Manager" },
      { email: "mgr2@18thdigitech.com", name: "Ananya Reddy", role: "manager", dept: "QA", loc: "Pune", empType: "Full-Time", designation: "QA Lead" },
      { email: "mgr3@18thdigitech.com", name: "Karan Mehta", role: "manager", dept: "Design", loc: "Ahmedabad", empType: "Full-Time", designation: "Design Lead" },
      { email: "mgr4@18thdigitech.com", name: "Neha Gupta", role: "manager", dept: "Sales", loc: "Pune", empType: "Full-Time", designation: "Sales Manager" },
      { email: "mgr5@18thdigitech.com", name: "Rohit Joshi", role: "manager", dept: "Engineering", loc: "Remote", empType: "Full-Time", designation: "Tech Lead" },
      // Employees (14)
      { email: "dev1@18thdigitech.com", name: "Arjun Nair", role: "developer", dept: "Engineering", loc: "Ahmedabad", empType: "Full-Time", designation: "Senior Developer" },
      { email: "dev2@18thdigitech.com", name: "Meera Iyer", role: "developer", dept: "Engineering", loc: "Ahmedabad", empType: "Full-Time", designation: "Frontend Developer" },
      { email: "dev3@18thdigitech.com", name: "Sanjay Verma", role: "developer", dept: "Engineering", loc: "Pune", empType: "Full-Time", designation: "Backend Developer" },
      { email: "dev4@18thdigitech.com", name: "Divya Pillai", role: "developer", dept: "Engineering", loc: "Remote", empType: "Full-Time", designation: "Full Stack Developer" },
      { email: "dev5@18thdigitech.com", name: "Rahul Chauhan", role: "developer", dept: "Engineering", loc: "Ahmedabad", empType: "Contract", designation: "Contract Developer" },
      { email: "qa1@18thdigitech.com", name: "Pooja Saxena", role: "developer", dept: "QA", loc: "Pune", empType: "Full-Time", designation: "QA Engineer" },
      { email: "qa2@18thdigitech.com", name: "Nikhil Sharma", role: "developer", dept: "QA", loc: "Ahmedabad", empType: "Full-Time", designation: "QA Analyst" },
      { email: "design1@18thdigitech.com", name: "Ishita Banerjee", role: "developer", dept: "Design", loc: "Ahmedabad", empType: "Full-Time", designation: "UI/UX Designer" },
      { email: "design2@18thdigitech.com", name: "Aditya Kulkarni", role: "developer", dept: "Design", loc: "Remote", empType: "Full-Time", designation: "Graphic Designer" },
      { email: "hr1@18thdigitech.com", name: "Kavita Rao", role: "developer", dept: "HR", loc: "Ahmedabad", empType: "Full-Time", designation: "HR Executive" },
      { email: "sales1@18thdigitech.com", name: "Manish Tiwari", role: "developer", dept: "Sales", loc: "Pune", empType: "Full-Time", designation: "Sales Executive" },
      { email: "intern1@18thdigitech.com", name: "Riya Jain", role: "developer", dept: "Engineering", loc: "Ahmedabad", empType: "Intern", designation: "Intern Developer" },
      { email: "intern2@18thdigitech.com", name: "Varun Mishra", role: "developer", dept: "QA", loc: "Pune", empType: "Intern", designation: "Intern QA" },
      // Client users (2)
      { email: "client1@clientcorp.com", name: "David Miller", role: "client", dept: null, loc: null, empType: null, designation: "Project Sponsor" },
      { email: "client2@clientcorp.com", name: "Sarah Johnson", role: "client", dept: null, loc: null, empType: null, designation: "Product Owner" },
    ];

    const userIds: Record<string, string> = {};

    for (const emp of employees) {
      const { data: existing } = await admin.from("profiles").select("user_id").eq("email", emp.email).limit(1);
      if (existing && existing.length > 0) {
        userIds[emp.email] = existing[0].user_id;
        continue;
      }
      const { data: authData, error: authErr } = await admin.auth.admin.createUser({
        email: emp.email, password, email_confirm: true,
        user_metadata: { full_name: emp.name },
      });
      if (authErr) {
        if (authErr.message?.includes("already been registered")) {
          const { data: list } = await admin.auth.admin.listUsers({ perPage: 200 });
          const found = list?.users?.find((u: any) => u.email === emp.email);
          if (found) { userIds[emp.email] = found.id; continue; }
        }
        log.push(`⚠️ Error creating ${emp.email}: ${authErr.message}`);
        continue;
      }
      userIds[emp.email] = authData.user.id;
    }
    log.push(`✅ ${Object.keys(userIds).length} users created`);

    // Set profiles with departments, locations, reporting managers
    const mgrMap: Record<string, string> = {
      "Engineering": userIds["mgr1@18thdigitech.com"],
      "QA": userIds["mgr2@18thdigitech.com"],
      "Design": userIds["mgr3@18thdigitech.com"],
      "Sales": userIds["mgr4@18thdigitech.com"],
      "HR": userIds["admin1@18thdigitech.com"],
    };

    for (const emp of employees) {
      const uid = userIds[emp.email];
      if (!uid) continue;
      await admin.from("profiles").update({
        department: emp.dept,
        work_location: emp.loc,
        employment_type: emp.empType,
        designation: emp.designation,
        primary_reporting_manager: emp.dept ? (mgrMap[emp.dept] || userIds["superadmin1@18thdigitech.com"]) : null,
        joining_date: daysAgo(Math.floor(Math.random() * 800) + 90),
        phone: `+91 ${Math.floor(7000000000 + Math.random() * 2999999999)}`,
      }).eq("user_id", uid);
    }
    log.push("✅ Profiles configured with departments & reporting");

    // Helper IDs
    const sa1 = userIds["superadmin1@18thdigitech.com"];
    const sa2 = userIds["superadmin2@18thdigitech.com"];
    const hr1 = userIds["admin1@18thdigitech.com"];
    const hr2 = userIds["admin2@18thdigitech.com"];
    const m1 = userIds["mgr1@18thdigitech.com"];
    const m2 = userIds["mgr2@18thdigitech.com"];
    const m3 = userIds["mgr3@18thdigitech.com"];
    const m4 = userIds["mgr4@18thdigitech.com"];
    const m5 = userIds["mgr5@18thdigitech.com"];
    const d1 = userIds["dev1@18thdigitech.com"];
    const d2 = userIds["dev2@18thdigitech.com"];
    const d3 = userIds["dev3@18thdigitech.com"];
    const d4 = userIds["dev4@18thdigitech.com"];
    const d5 = userIds["dev5@18thdigitech.com"];
    const qa1 = userIds["qa1@18thdigitech.com"];
    const qa2Id = userIds["qa2@18thdigitech.com"];
    const des1 = userIds["design1@18thdigitech.com"];
    const des2 = userIds["design2@18thdigitech.com"];
    const hrExec = userIds["hr1@18thdigitech.com"];
    const sales1 = userIds["sales1@18thdigitech.com"];
    const int1 = userIds["intern1@18thdigitech.com"];
    const int2 = userIds["intern2@18thdigitech.com"];
    const cl1 = userIds["client1@clientcorp.com"];
    const cl2 = userIds["client2@clientcorp.com"];
    const allStaff = [sa1, sa2, hr1, hr2, m1, m2, m3, m4, m5, d1, d2, d3, d4, d5, qa1, qa2Id, des1, des2, hrExec, sales1, int1, int2].filter(Boolean);

    // ========== B) WORK CALENDARS & HOLIDAYS ==========
    const { data: wcAhm } = await admin.from("work_calendars").insert({
      name: "Ahmedabad Work Calendar", is_default: true, is_active: true,
      weekend_type: "alternate", fixed_weekends: [0], // Sunday
      alternate_pattern: { type: "2nd_4th_saturday" },
      half_day_enabled: true, half_day_weekday: 3, half_day_hours: 4, // Wed half-days
      week_start_day: 1, effective_from: daysAgo(365), year_type: "fiscal",
      applicable_locations: ["Ahmedabad"], created_by: sa1,
    }).select("id").single();

    const { data: wcPune } = await admin.from("work_calendars").insert({
      name: "Pune Work Calendar", is_default: false, is_active: true,
      weekend_type: "fixed", fixed_weekends: [0, 6], // Sat + Sun
      half_day_enabled: false, week_start_day: 1, effective_from: daysAgo(365), year_type: "calendar",
      applicable_locations: ["Pune"], created_by: sa1,
    }).select("id").single();

    const { data: wcRemote } = await admin.from("work_calendars").insert({
      name: "Remote Work Calendar", is_default: false, is_active: true,
      weekend_type: "fixed", fixed_weekends: [0], // Sunday only
      half_day_enabled: true, half_day_weekday: 6, half_day_hours: 4,
      week_start_day: 1, effective_from: daysAgo(365), year_type: "calendar",
      applicable_locations: ["Remote"], created_by: sa1,
    }).select("id").single();
    log.push("✅ Work calendars created (3 locations)");

    // Holiday Calendars
    const { data: hcAhm } = await admin.from("holiday_calendars").insert({ name: "Ahmedabad Holidays 2026", year: 2026, locations: ["Ahmedabad"], status: "active", created_by: sa1 }).select("id").single();
    const { data: hcPune } = await admin.from("holiday_calendars").insert({ name: "Pune Holidays 2026", year: 2026, locations: ["Pune"], status: "active", created_by: sa1 }).select("id").single();
    const { data: hcRemote } = await admin.from("holiday_calendars").insert({ name: "Remote Holidays 2026", year: 2026, locations: ["Remote"], status: "active", created_by: sa1 }).select("id").single();

    const holidayBase = [
      { name: "Republic Day", date: "2026-01-26", classification: "national", is_paid: true },
      { name: "Holi", date: "2026-03-10", classification: "standard", is_paid: true },
      { name: "Good Friday", date: "2026-04-03", classification: "restricted", is_paid: true },
      { name: "Ambedkar Jayanti", date: "2026-04-14", classification: "national", is_paid: true },
      { name: "May Day", date: "2026-05-01", classification: "standard", is_paid: true },
      { name: "Independence Day", date: "2026-08-15", classification: "national", is_paid: true },
      { name: "Janmashtami", date: "2026-08-25", classification: "standard", is_paid: true },
      { name: "Gandhi Jayanti", date: "2026-10-02", classification: "national", is_paid: true },
      { name: "Dussehra", date: "2026-10-20", classification: "standard", is_paid: true },
      { name: "Diwali", date: "2026-11-08", classification: "standard", is_paid: true },
      { name: "Diwali (Day 2)", date: "2026-11-09", classification: "standard", is_paid: true },
      { name: "Guru Nanak Jayanti", date: "2026-11-25", classification: "restricted", is_paid: true },
      { name: "Christmas", date: "2026-12-25", classification: "standard", is_paid: true },
      // Location-specific variants
      { name: "Uttarayan (Ahmedabad)", date: "2026-01-14", classification: "standard", is_paid: true, loc: "Ahmedabad" },
      { name: "Maharashtra Day", date: "2026-05-01", classification: "standard", is_paid: true, loc: "Pune" },
    ];

    for (const h of holidayBase) {
      const cals = (h as any).loc === "Ahmedabad" ? [hcAhm] : (h as any).loc === "Pune" ? [hcPune] : [hcAhm, hcPune, hcRemote];
      for (const cal of cals) {
        await admin.from("holidays").insert({
          name: h.name, date: h.date, year: 2026, classification: h.classification,
          is_paid: h.is_paid, calendar_id: cal!.id,
          applicable_locations: (h as any).loc ? [(h as any).loc] : ["Ahmedabad", "Pune", "Remote"],
          reminder_enabled: true, reminder_days_before: 3, created_by: sa1,
        });
      }
    }
    log.push("✅ Holidays seeded (15+ per location)");

    // ========== C) SHIFTS ==========
    const shiftDefs = [
      { name: "General", start_time: "09:00", end_time: "18:00", is_default: true, is_night_shift: false, margin_before_minutes: 15, margin_after_minutes: 15, core_start_time: "10:00", core_end_time: "17:00" },
      { name: "Noon", start_time: "14:00", end_time: "22:00", is_default: false, is_night_shift: false, margin_before_minutes: 10, margin_after_minutes: 10, core_start_time: "15:00", core_end_time: "21:00" },
      { name: "Night", start_time: "22:00", end_time: "06:00", is_default: false, is_night_shift: true, margin_before_minutes: 15, margin_after_minutes: 15, provide_allowance: true, late_night_start: "23:00", late_night_end: "05:00", late_night_multiplier: 1.5 },
      { name: "Early", start_time: "06:00", end_time: "14:00", is_default: false, is_night_shift: false, margin_before_minutes: 10, margin_after_minutes: 10 },
      { name: "Support", start_time: "11:00", end_time: "20:00", is_default: false, is_night_shift: false, margin_before_minutes: 15, margin_after_minutes: 15 },
      { name: "Long", start_time: "09:00", end_time: "22:00", is_default: false, is_night_shift: false, provide_allowance: true },
    ];
    const shiftIds: Record<string, string> = {};
    for (const s of shiftDefs) {
      const { data } = await admin.from("attendance_shifts").insert(s).select("id").single();
      shiftIds[s.name] = data!.id;
    }
    log.push("✅ 6 shifts created");

    // Shift mapping config
    await admin.from("shift_mapping_config").insert({
      view_by_employee: true, view_by_manager: true, allow_dept_view: true,
      edit_by_employee: false, edit_by_manager: true,
      mandatory_reason_for_change: true, require_approval_for_change: true,
      edit_past_current_pay_period: true, edit_past_current_year: false,
      notify_on_change_email: true, notify_on_change_feed: true,
    });

    // Auto shift config
    await admin.from("auto_shift_config").insert({
      enabled: true, assignment_strategy: "closest",
      applicable_to: "specific",
      applicable_criteria: { departments: ["QA"], locations: [] },
      exception_criteria: { departments: ["HR", "Management"] },
      require_approval: false, notify_email: true, notify_feed: true,
    });
    log.push("✅ Shift governance & auto-assignment configured");

    // Assign shifts to employees
    for (const uid of allStaff) {
      if (!uid) continue;
      await admin.from("employee_shift_mappings").insert({
        employee_id: uid, shift_id: shiftIds["General"],
        effective_from: daysAgo(90),
      });
    }
    // Override some employees to different shifts
    if (qa1) await admin.from("employee_shift_mappings").insert({ employee_id: qa1, shift_id: shiftIds["Support"], effective_from: daysAgo(30) });
    if (d5) await admin.from("employee_shift_mappings").insert({ employee_id: d5, shift_id: shiftIds["Noon"], effective_from: daysAgo(30) });
    log.push("✅ Employee shift mappings created");

    // Shift patterns
    await admin.from("shift_patterns").insert([
      { name: "5 Work + 2 Off", rotation_type: "weekly", pattern_data: { cycle: ["General","General","General","General","General","off","off"] }, created_by: sa1 },
      { name: "Morning-Evening-Night Rotation", rotation_type: "custom", pattern_data: { cycle: ["Early","Early","Noon","Noon","Night","off","off"] }, created_by: sa1 },
      { name: "Support Rotation", rotation_type: "biweekly", pattern_data: { cycle: ["Support","Support","Support","Support","Support","off","off","General","General","General","General","General","off","off"] }, created_by: sa1 },
    ]);
    log.push("✅ 3 shift rotation patterns created");

    // ========== D) ATTENDANCE POLICY ==========
    const { data: attPolicy } = await admin.from("attendance_policies").insert({
      name: "Standard Policy", is_active: true, calculation_method: "first_last",
      full_day_hours: 8, half_day_hours: 4, max_daily_hours: 12,
      grace_late_minutes: 15, grace_early_minutes: 10,
      rounding_rule: "nearest", rounding_minutes: 15,
      strict_mode: false, effective_from: daysAgo(365),
      created_by: sa1,
    }).select("id").single();
    const policyId = attPolicy!.id;

    // Break types
    const { data: breakTypesData } = await admin.from("break_types").insert([
      { name: "Lunch", category: "meal", max_duration_minutes: 60, is_paid: false, active: true },
      { name: "Tea Break", category: "short", max_duration_minutes: 15, is_paid: true, active: true },
      { name: "Personal Break", category: "personal", max_duration_minutes: 30, is_paid: false, active: true },
    ]).select("id, name");
    const breakTypeMap: Record<string, string> = {};
    for (const bt of breakTypesData || []) breakTypeMap[bt.name] = bt.id;
    log.push("✅ Attendance policy & break types created");

    // Geo fences
    await admin.from("geo_fence_zones").insert([
      { name: "Ahmedabad Office", latitude: 23.0225, longitude: 72.5714, radius_meters: 200, active: true, created_by: sa1 },
      { name: "Pune Office", latitude: 18.5204, longitude: 73.8567, radius_meters: 200, active: true, created_by: sa1 },
    ]);

    // IP whitelist
    await admin.from("ip_whitelist").insert([
      { ip_address: "203.0.113.0/24", label: "Ahmedabad Office", active: true, created_by: sa1 },
      { ip_address: "198.51.100.0/24", label: "Pune Office", active: true, created_by: sa1 },
    ]);
    log.push("✅ Geo-fences & IP whitelist configured");

    // ========== D) ATTENDANCE RECORDS (3 months) ==========
    const attRecordIds: Record<string, string[]> = {};
    for (const uid of allStaff) {
      if (!uid) continue;
      attRecordIds[uid] = [];
      for (let day = 0; day < 90; day++) {
        const dateStr = daysAgo(day);
        const dow = new Date(dateStr).getDay();
        if (dow === 0) continue; // Skip Sundays

        // Some randomness for edge cases
        const isLate = Math.random() < 0.15;
        const isEarly = Math.random() < 0.1;
        const isAbsent = Math.random() < 0.05;
        const isHalfDay = Math.random() < 0.08;

        if (isAbsent) {
          const { data: rec } = await admin.from("attendance_records").insert({
            employee_id: uid, date: dateStr, status: "absent",
            policy_id: policyId, shift_id: shiftIds["General"],
            calculated_hours: 0, paid_hours: 0, overtime_hours: 0,
            late_flag: false, early_exit_flag: false,
            is_locked: day > 30,
          }).select("id").single();
          if (rec) attRecordIds[uid].push(rec.id);
          continue;
        }

        const lateMin = isLate ? Math.floor(Math.random() * 45) + 5 : 0;
        const earlyMin = isEarly ? Math.floor(Math.random() * 30) + 5 : 0;
        const calcHours = isHalfDay ? 4 : Math.max(0, 8 - (lateMin / 60) - (earlyMin / 60));
        const ot = Math.random() < 0.1 ? Math.floor(Math.random() * 3) + 1 : 0;

        const { data: rec } = await admin.from("attendance_records").insert({
          employee_id: uid, date: dateStr,
          status: isHalfDay ? "half_day" : "present",
          policy_id: policyId, shift_id: shiftIds["General"],
          calculated_hours: Math.round(calcHours * 10) / 10,
          paid_hours: Math.round((calcHours + ot) * 10) / 10,
          overtime_hours: ot,
          late_flag: isLate && lateMin > 15, // Beyond grace
          late_minutes: lateMin > 15 ? lateMin : 0,
          early_exit_flag: isEarly,
          early_minutes: earlyMin,
          is_locked: day > 30,
          auto_generated: day > 60,
        }).select("id").single();

        if (rec) {
          attRecordIds[uid].push(rec.id);
          // Add punches for some records
          if (day < 30) {
            const checkInH = 9 + Math.floor(lateMin / 60);
            const checkInM = lateMin % 60;
            await admin.from("attendance_punches").insert({
              record_id: rec.id, punch_type: "check_in",
              punch_time: isoAt(dateStr, checkInH, checkInM),
              source: Math.random() < 0.3 ? "kiosk" : "web",
              geo_verified: Math.random() < 0.8,
            });
            const checkOutH = 18 - Math.floor(earlyMin / 60);
            await admin.from("attendance_punches").insert({
              record_id: rec.id, punch_type: "check_out",
              punch_time: isoAt(dateStr, checkOutH, 0),
              source: "web",
            });
          }
          // Breaks
          if (Math.random() < 0.4 && day < 30) {
            const btName = randomFrom(["Lunch", "Tea Break", "Personal Break"]);
            const durMins = btName === "Lunch" ? (Math.random() < 0.2 ? 75 : 55) : btName === "Tea Break" ? 12 : 25;
            await admin.from("break_records").insert({
              record_id: rec.id, break_type_id: breakTypeMap[btName],
              start_time: isoAt(dateStr, 13, 0),
              end_time: isoAt(dateStr, 13, durMins),
              duration_minutes: durMins,
              is_paid: btName === "Tea Break",
            });
          }
        }
      }
    }
    log.push("✅ Attendance records (90 days × 22 employees) with punches & breaks");

    // ========== E) ATTENDANCE EXCEPTIONS ==========
    // On-duty types
    const { data: odTypes } = await admin.from("on_duty_types").insert([
      { name: "Work From Home", description: "Remote work", active: true, requires_document: false, allow_future_dates: true },
      { name: "Client Visit", description: "On-site client meeting", active: true, requires_document: true, allow_future_dates: true },
      { name: "Deployment", description: "Production deployment", active: true, requires_document: false, allow_future_dates: false },
      { name: "Outdoor Meeting", description: "External meeting", active: true, requires_document: false, allow_future_dates: true },
    ]).select("id, name");
    const odTypeMap: Record<string, string> = {};
    for (const t of odTypes || []) odTypeMap[t.name] = t.id;

    // On-duty requests (25+)
    const odStatuses = ["pending", "approved", "approved", "approved", "rejected"];
    for (let i = 0; i < 28; i++) {
      const emp = randomFrom(allStaff.slice(4)); // Not super admins
      if (!emp) continue;
      const typeName = randomFrom(["Work From Home", "Client Visit", "Deployment", "Outdoor Meeting"]);
      await admin.from("on_duty_requests").insert({
        employee_id: emp, date: daysAgo(Math.floor(Math.random() * 60)),
        on_duty_type_id: odTypeMap[typeName],
        reason: `${typeName} - ${["Team sync", "Sprint planning", "Client demo", "Server maintenance"][i % 4]}`,
        status: randomFrom(odStatuses),
        duration_type: Math.random() < 0.3 ? "half_day" : "full_day",
        approved_by: randomFrom([m1, hr1, sa1].filter(Boolean)) || null,
      });
    }
    log.push("✅ 28 on-duty requests seeded");

    // Regularization requests (30+)
    const regStatuses = ["pending", "pending", "approved", "approved", "rejected", "cancelled"];
    for (let i = 0; i < 35; i++) {
      const emp = randomFrom(allStaff.slice(4));
      if (!emp) continue;
      const dateStr = daysAgo(Math.floor(Math.random() * 60) + 1);
      await admin.from("regularization_requests").insert({
        employee_id: emp, date: dateStr,
        original_check_in: isoAt(dateStr, 9, 0),
        original_check_out: null,
        requested_check_in: isoAt(dateStr, 9, Math.floor(Math.random() * 30)),
        requested_check_out: isoAt(dateStr, 18, 0),
        reason: ["Forgot to check out", "System error", "Network issue", "Biometric failure", "Working from different floor"][i % 5],
        status: randomFrom(regStatuses),
        approved_by: randomFrom([m1, hr1].filter(Boolean)) || null,
      });
    }
    log.push("✅ 35 regularization requests seeded");

    // ========== F) LEAVE MANAGEMENT ==========
    // Leave types
    const leaveTypeDefs = [
      { name: "Casual Leave", code: "CL", is_paid: true, allow_half_day: true, allow_hourly: false, max_consecutive_days: 3, min_days_notice: 1, color: "#3B82F6" },
      { name: "Sick Leave", code: "SL", is_paid: true, allow_half_day: true, allow_hourly: false, requires_document: true, document_after_days: 2, color: "#EF4444" },
      { name: "Earned Leave", code: "EL", is_paid: true, allow_half_day: false, allow_hourly: false, min_days_notice: 7, color: "#22C55E" },
      { name: "Emergency Leave", code: "EM", is_paid: true, allow_half_day: false, allow_hourly: false, is_restricted: true, color: "#F59E0B" },
      { name: "Maternity Leave", code: "ML", is_paid: true, allow_half_day: false, allow_hourly: false, gender_restriction: "female", max_consecutive_days: 180, color: "#EC4899" },
      { name: "Bereavement Leave", code: "BL", is_paid: true, allow_half_day: false, allow_hourly: false, max_consecutive_days: 5, color: "#6B7280" },
      { name: "Short Leave", code: "SHL", is_paid: true, allow_half_day: false, allow_hourly: true, color: "#8B5CF6" },
      { name: "Comp Off", code: "CO", is_paid: true, is_comp_off: true, allow_half_day: true, allow_hourly: false, color: "#14B8A6" },
    ];
    const ltIds: Record<string, string> = {};
    for (const lt of leaveTypeDefs) {
      const { data } = await admin.from("leave_types").insert(lt).select("id").single();
      ltIds[lt.code] = data!.id;
    }

    // Leave policies
    await admin.from("leave_policies").insert([
      { name: "CL Policy", leave_type_id: ltIds["CL"], entitlement_model: "fixed", annual_quota: 12, allocation_frequency: "yearly", sandwich_enabled: true, sandwich_threshold_days: 3, sandwich_include_weekends: true, carry_forward_enabled: true, carry_forward_max: 3, effective_from: daysAgo(365), created_by: sa1 },
      { name: "SL Policy", leave_type_id: ltIds["SL"], entitlement_model: "fixed", annual_quota: 7, allocation_frequency: "yearly", carry_forward_enabled: false, effective_from: daysAgo(365), created_by: sa1 },
      { name: "EL Policy", leave_type_id: ltIds["EL"], entitlement_model: "attendance_based", annual_quota: 15, allocation_frequency: "monthly", attendance_threshold_percent: 90, attendance_bonus_days: 1, sandwich_enabled: true, sandwich_threshold_days: 3, encashment_enabled: true, encashment_max_days: 10, encashment_min_balance: 5, effective_from: daysAgo(365), created_by: sa1 },
      { name: "EM Policy", leave_type_id: ltIds["EM"], entitlement_model: "grant_based", annual_quota: 3, allocation_frequency: "yearly", effective_from: daysAgo(365), created_by: sa1 },
    ]);

    // Leave cancellation rules
    await admin.from("leave_cancellation_rules").insert({
      name: "Standard Cancellation", is_active: true,
      employee_can_cancel: true, manager_can_cancel: true, hr_can_cancel: true,
      mandatory_reason: true, requires_approval: true,
      allow_partial_cancellation: true, allow_past_cancellation: false,
      trigger_payroll_recalc: true,
    });

    // Leave balances for all staff
    for (const uid of allStaff) {
      if (!uid) continue;
      for (const [code, typeId] of Object.entries(ltIds)) {
        if (code === "ML" || code === "BL" || code === "CO") continue;
        const quota = code === "CL" ? 12 : code === "SL" ? 7 : code === "EL" ? 15 : 3;
        const taken = Math.floor(Math.random() * (quota / 2));
        await admin.from("leave_balances").insert({
          employee_id: uid, leave_type_id: typeId, year: 2026,
          entitled: quota, taken, pending: Math.floor(Math.random() * 2),
          carried_forward: code === "CL" ? Math.floor(Math.random() * 3) : 0,
        });
      }
    }

    // Leave requests (80+)
    const leaveStatuses = ["approved", "approved", "approved", "pending", "rejected", "cancelled", "draft"];
    for (let i = 0; i < 85; i++) {
      const emp = randomFrom(allStaff.slice(2));
      if (!emp) continue;
      const code = randomFrom(["CL", "CL", "SL", "EL", "EM", "SHL"]);
      const startDay = Math.floor(Math.random() * 75);
      const durDays = code === "SHL" ? 0 : Math.floor(Math.random() * 4) + 1;
      const status = randomFrom(leaveStatuses);
      const isHalf = code !== "SHL" && Math.random() < 0.2;
      const isHourly = code === "SHL";

      await admin.from("leave_requests").insert({
        employee_id: emp,
        leave_type_id: ltIds[code],
        start_date: daysAgo(startDay),
        end_date: daysAgo(startDay - durDays),
        total_days: isHourly ? 0 : (isHalf ? 0.5 : durDays),
        total_hours: isHourly ? Math.floor(Math.random() * 3) + 1 : null,
        duration_type: isHourly ? "hourly" : (isHalf ? "half_day" : "full_day"),
        reason: ["Family function", "Medical appointment", "Personal work", "Festival", "Travel", "Sick - fever", "Emergency at home", "Planned vacation"][i % 8],
        status,
        approved_by: status === "approved" ? randomFrom([m1, hr1].filter(Boolean)) : null,
        approved_at: status === "approved" ? new Date(Date.now() - startDay * 86400000 + 3600000).toISOString() : null,
        rejection_reason: status === "rejected" ? "Insufficient notice period" : null,
        cancellation_reason: status === "cancelled" ? "Plans changed" : null,
        sandwich_days: durDays >= 3 && Math.random() < 0.3 ? 2 : null,
        original_days: durDays >= 3 && Math.random() < 0.3 ? durDays : null,
      });
    }
    log.push("✅ Leave types, policies, balances & 85 requests seeded");

    // Comp Off records
    for (let i = 0; i < 15; i++) {
      const emp = randomFrom(allStaff.slice(4));
      if (!emp) continue;
      const workDay = Math.floor(Math.random() * 60) + 10;
      const validity = 30;
      const isExpired = workDay > 40;
      const isUsed = !isExpired && Math.random() < 0.3;
      await admin.from("comp_off_records").insert({
        employee_id: emp,
        work_date: daysAgo(workDay),
        work_type: randomFrom(["weekend", "holiday"]),
        hours_worked: Math.floor(Math.random() * 4) + 5,
        credit_days: 1,
        validity_days: validity,
        expires_at: daysAgo(workDay - validity),
        status: isExpired ? "expired" : (isUsed ? "used" : randomFrom(["approved", "pending"])),
        approved_by: randomFrom([m1, hr1].filter(Boolean)),
        reason: `Worked on ${randomFrom(["sprint deadline", "production deployment", "client demo", "server migration"])}`,
      });
    }
    log.push("✅ 15 comp off records seeded");

    // Bradford scores
    const bands = ["normal", "normal", "monitor", "review", "critical"];
    for (const uid of allStaff.slice(0, 10)) {
      if (!uid) continue;
      const instances = Math.floor(Math.random() * 6) + 1;
      const totalDays = Math.floor(Math.random() * 10) + instances;
      const score = instances * instances * totalDays;
      await admin.from("bradford_scores").insert({
        employee_id: uid,
        period_start: daysAgo(180),
        period_end: daysAgo(0),
        absence_instances: instances,
        total_days_absent: totalDays,
        score,
        threshold_band: score < 50 ? "normal" : score < 200 ? "monitor" : score < 500 ? "review" : "critical",
      });
    }

    // Bradford config
    await admin.from("bradford_config").insert({
      is_active: true, calculation_period_months: 6,
      low_threshold: 50, medium_threshold: 200, high_threshold: 500, critical_threshold: 1000,
      alert_on_medium: true, alert_on_high: true, alert_on_critical: true,
    });
    log.push("✅ Bradford scores & config seeded");

    // ========== G) OVERTIME ==========
    const { data: otPolicies } = await admin.from("overtime_policies").insert([
      { name: "Engineering OT", is_active: true, daily_threshold: 9, daily_multiplier: 1.5, weekly_threshold: 45, weekly_multiplier: 1.5, weekend_multiplier: 2.0, holiday_multiplier: 2.5, daily_cap: 3, weekly_cap: 10, applicable_departments: ["Engineering"], priority_order: 1, effective_from: daysAgo(180), created_by: sa1 },
      { name: "Support OT", is_active: true, daily_threshold: 9, daily_multiplier: 1.25, weekly_threshold: 48, weekly_multiplier: 1.5, weekend_multiplier: 2.5, holiday_multiplier: 3.0, monthly_cap: 40, applicable_departments: ["QA"], priority_order: 2, effective_from: daysAgo(180), created_by: sa1 },
      { name: "Contract OT", is_active: true, daily_threshold: 8, daily_multiplier: 1.0, weekend_multiplier: 1.5, holiday_multiplier: 2.0, monthly_cap: 20, applicable_employment_types: ["Contract"], priority_order: 3, effective_from: daysAgo(180), created_by: sa1 },
    ]).select("id, name");
    const otPolicyMap: Record<string, string> = {};
    for (const p of otPolicies || []) otPolicyMap[p.name] = p.id;

    // OT records
    const otStatuses = ["approved", "approved", "pending", "rejected"];
    for (let i = 0; i < 40; i++) {
      const emp = randomFrom(allStaff.slice(4, 16));
      if (!emp) continue;
      const dayOffset = Math.floor(Math.random() * 60);
      await admin.from("overtime_records").insert({
        employee_id: emp,
        period_date: daysAgo(dayOffset),
        period_type: randomFrom(["daily", "weekly"]),
        regular_hours: 8 + Math.floor(Math.random() * 2),
        overtime_hours: Math.floor(Math.random() * 3) + 1,
        multiplier_applied: randomFrom([1.5, 2.0, 2.5]),
        payout_type: randomFrom(["paid", "comp_off"]),
        policy_id: randomFrom(Object.values(otPolicyMap)),
        is_locked: dayOffset > 30,
      });
    }

    // OT alerts
    for (let i = 0; i < 8; i++) {
      const emp = randomFrom(allStaff.slice(4, 12));
      if (!emp) continue;
      await admin.from("overtime_alerts").insert({
        employee_id: emp,
        alert_type: randomFrom(["daily_cap", "weekly_cap", "monthly_cap"]),
        current_value: Math.floor(Math.random() * 15) + 8,
        threshold_value: randomFrom([10, 20, 40]),
        message: `OT threshold approaching for ${randomFrom(["daily", "weekly", "monthly"])} cap`,
        is_acknowledged: Math.random() < 0.5,
      });
    }
    log.push("✅ 3 OT policies, 40 records, 8 alerts seeded");

    // ========== H) PAYROLL & PAY PERIOD ==========
    const { data: ppMonthly } = await admin.from("pay_periods").insert({
      name: "Monthly Full-Time", cycle_type: "monthly", start_day: 1, end_day: 31,
      processing_date: 28, report_generation_date: 25,
      lock_attendance: true, lock_leave: true, lock_timesheet: true,
      auto_reject_pending: true, auto_convert_absence_to_leave: true,
      prevent_retroactive_edits: true, lop_handling: "same_period",
      include_holidays_payable: true, include_weekends_payable: true,
      is_active: true, created_by: sa1,
    }).select("id").single();

    const { data: ppWeekly } = await admin.from("pay_periods").insert({
      name: "Weekly Contract", cycle_type: "weekly", start_day: 1, end_day: 7,
      processing_date: 7, report_generation_date: 6,
      lock_attendance: true, lock_leave: false, lock_timesheet: true,
      auto_reject_pending: false, auto_convert_absence_to_leave: false,
      prevent_retroactive_edits: true, lop_handling: "carry_forward",
      is_active: true, created_by: sa1,
    }).select("id").single();

    // Payroll lock for last month
    const lastMonthStart = new Date();
    lastMonthStart.setMonth(lastMonthStart.getMonth() - 1, 1);
    const lastMonthEnd = new Date();
    lastMonthEnd.setDate(0);
    await admin.from("payroll_locks").insert({
      period_start: lastMonthStart.toISOString().split("T")[0],
      period_end: lastMonthEnd.toISOString().split("T")[0],
      pay_period_id: ppMonthly!.id,
      is_locked: true,
      locked_by: sa1,
      locked_at: new Date().toISOString(),
    });
    log.push("✅ Pay periods (monthly + weekly) & payroll lock created");

    // ========== I) PROJECTS ==========
    // Clients
    const { data: clientData } = await admin.from("clients").insert([
      { name: "TechnoVision Corp", email: "contact@technovision.com", company_name: "TechnoVision Corp", contact_person: "David Miller", status: "active", portal_access: true, created_by: sa1 },
      { name: "GreenLeaf Industries", email: "info@greenleaf.com", company_name: "GreenLeaf Industries", contact_person: "Sarah Johnson", status: "active", portal_access: true, created_by: sa1 },
    ]).select("id, name");
    const clientMap: Record<string, string> = {};
    for (const c of clientData || []) clientMap[c.name] = c.id;

    const projectDefs = [
      { name: "Website Revamp", code: "WR", status: "active", type: "milestone", billing: "fixed_cost", budget: 1500000, client: "TechnoVision Corp", icon: "🌐", color: "#3B82F6" },
      { name: "Mobile App Development", code: "MA", status: "active", type: "milestone", billing: "time_materials", budget: 2500000, client: "TechnoVision Corp", icon: "📱", color: "#8B5CF6", hourly_rate: 2000 },
      { name: "ERP Implementation", code: "ERP", status: "completed", type: "milestone", billing: "fixed_cost", budget: 5000000, client: "GreenLeaf Industries", icon: "🏢", color: "#22C55E" },
      { name: "Marketing Campaign", code: "MKT", status: "on_hold", type: "hybrid", billing: "fixed_cost", budget: 800000, client: "GreenLeaf Industries", icon: "📢", color: "#F59E0B" },
      { name: "HRMS Upgrade", code: "HRMS", status: "active", type: "milestone", billing: "time_materials", budget: 3000000, icon: "👥", color: "#EC4899", hourly_rate: 1800 },
      { name: "Maintenance & Support", code: "MNT", status: "active", type: "maintenance", billing: "time_materials", budget: 1000000, icon: "🔧", color: "#6B7280", hourly_rate: 1200 },
    ];

    const projIds: Record<string, string> = {};
    for (const p of projectDefs) {
      const { data } = await admin.from("projects").insert({
        name: p.name, project_code: p.code, status: p.status,
        project_type: p.type, billing_model: p.billing,
        budget: p.budget, hourly_rate: p.hourly_rate || 0,
        currency: "INR", icon: p.icon, color: p.color,
        methodology: "kanban",
        start_date: daysAgo(120), end_date: daysFromNow(60),
        client_id: p.client ? clientMap[p.client] : null,
        created_by: sa1,
        require_task_approval: true, require_timelog_approval: true,
      }).select("id").single();
      projIds[p.name] = data!.id;

      // Project statuses
      await admin.from("project_statuses").insert([
        { project_id: data!.id, key: "todo", label: "To Do", color: "#3B82F6", sort_order: 0 },
        { project_id: data!.id, key: "in_progress", label: "In Progress", color: "#F59E0B", sort_order: 1 },
        { project_id: data!.id, key: "review", label: "Review", color: "#8B5CF6", sort_order: 2 },
        { project_id: data!.id, key: "done", label: "Done", color: "#22C55E", sort_order: 3 },
      ]);

      // Members
      const members = [
        { userId: sa1, role: "owner" },
        { userId: m1, role: "pm" },
        { userId: m5, role: "developer" },
        { userId: d1, role: "developer" },
        { userId: d2, role: "developer" },
        { userId: d3, role: "developer" },
        { userId: qa1, role: "developer" },
        { userId: des1, role: "developer" },
      ];
      if (p.client && cl1) members.push({ userId: cl1, role: "client" });
      if (p.client && cl2) members.push({ userId: cl2, role: "client" });

      for (const mem of members) {
        if (!mem.userId) continue;
        await admin.from("project_members").insert({
          project_id: data!.id, user_id: mem.userId, project_role: mem.role,
          is_billable: mem.role !== "client",
        });
      }
    }
    log.push("✅ 6 projects with members & statuses created");

    // Milestones (for milestone-type projects)
    const msDefs: Record<string, Array<{ name: string; amount: number; status: string; pct: number }>> = {
      "Website Revamp": [
        { name: "Requirements & Planning", amount: 200000, status: "completed", pct: 100 },
        { name: "UI/UX Design", amount: 300000, status: "completed", pct: 100 },
        { name: "Frontend Development", amount: 500000, status: "active", pct: 60 },
        { name: "Backend & API", amount: 350000, status: "active", pct: 30 },
        { name: "Testing & Launch", amount: 150000, status: "pending", pct: 0 },
      ],
      "Mobile App Development": [
        { name: "App Architecture", amount: 400000, status: "completed", pct: 100 },
        { name: "Core Features", amount: 800000, status: "active", pct: 45 },
        { name: "Advanced Features", amount: 700000, status: "pending", pct: 0 },
        { name: "Beta Testing", amount: 600000, status: "pending", pct: 0 },
      ],
      "ERP Implementation": [
        { name: "Gap Analysis", amount: 1000000, status: "completed", pct: 100 },
        { name: "Customization", amount: 2000000, status: "completed", pct: 100 },
        { name: "Data Migration", amount: 1000000, status: "completed", pct: 100 },
        { name: "Go-Live", amount: 1000000, status: "completed", pct: 100 },
      ],
      "HRMS Upgrade": [
        { name: "Attendance Module", amount: 600000, status: "completed", pct: 100 },
        { name: "Leave Management", amount: 500000, status: "active", pct: 70 },
        { name: "Payroll Integration", amount: 900000, status: "active", pct: 20 },
        { name: "Reports & Analytics", amount: 500000, status: "pending", pct: 0 },
        { name: "UAT & Deployment", amount: 500000, status: "pending", pct: 0 },
      ],
    };

    const msIds: Record<string, string> = {};
    for (const [projName, milestones] of Object.entries(msDefs)) {
      const pid = projIds[projName];
      if (!pid) continue;
      let sort = 0;
      for (const ms of milestones) {
        const { data } = await admin.from("milestones").insert({
          project_id: pid, name: ms.name, amount: ms.amount,
          status: ms.status, completion_percentage: ms.pct,
          sort_order: sort++,
          start_date: daysAgo(120 - sort * 20),
          end_date: daysAgo(120 - sort * 20 - 20),
          created_by: m1,
          approval_status: ms.pct === 100 ? "approved" : "pending",
          approved_by: ms.pct === 100 ? sa1 : null,
        }).select("id").single();
        msIds[`${projName}:${ms.name}`] = data!.id;
      }
    }
    log.push("✅ Milestones created across projects");

    // Tasks (100+)
    const statuses = ["todo", "in_progress", "review", "done"];
    const priorities = ["critical", "high", "medium", "low"];
    const taskAssignees = [d1, d2, d3, d4, d5, qa1, qa2Id, des1, des2, m5].filter(Boolean);
    const taskNames = [
      "Setup project structure", "Configure CI/CD pipeline", "Design database schema",
      "Create landing page", "Implement user auth", "Build dashboard",
      "API endpoint - users", "API endpoint - products", "API endpoint - orders",
      "Write unit tests", "Integration testing", "Performance optimization",
      "Mobile responsive design", "Dark mode support", "Accessibility audit",
      "Documentation", "Code review", "Security audit",
      "Deployment config", "Monitoring setup", "Error handling",
      "Search functionality", "Filter & sort", "Pagination",
      "File upload", "Email notifications", "Push notifications",
      "User profile page", "Settings page", "Admin panel",
      "Report generation", "Data export", "Import wizard",
      "Chat integration", "Calendar view", "Kanban board",
      "Audit logging", "Rate limiting", "Caching layer",
      "SEO optimization", "Analytics integration", "A/B testing setup",
    ];

    const allTaskIds: string[] = [];
    let taskSort = 0;
    for (const [projName, pid] of Object.entries(projIds)) {
      const projMilestones = Object.entries(msIds).filter(([k]) => k.startsWith(`${projName}:`));
      const taskCount = projName === "Maintenance & Support" ? 12 : 18;

      for (let i = 0; i < taskCount; i++) {
        const status = randomFrom(statuses);
        const pri = randomFrom(priorities);
        const assignee = randomFrom(taskAssignees);
        const msKey = projMilestones.length > 0 && projName !== "Maintenance & Support"
          ? randomFrom(projMilestones)?.[1] : null;
        const isOverdue = Math.random() < 0.15;

        const { data } = await admin.from("tasks").insert({
          project_id: pid,
          title: `${taskNames[i % taskNames.length]}`,
          description: `Task for ${projName}: ${taskNames[i % taskNames.length]}`,
          status, priority: pri,
          assigned_to: assignee,
          milestone_id: msKey || null,
          estimated_hours: Math.floor(Math.random() * 20) + 4,
          is_billable: true,
          sort_order: taskSort++,
          due_date: isOverdue ? daysAgo(Math.floor(Math.random() * 10) + 1) : daysFromNow(Math.floor(Math.random() * 30)),
          created_by: m1,
          progress_percentage: status === "done" ? 100 : status === "review" ? 80 : status === "in_progress" ? 50 : 0,
          approval_status: status === "done" ? "approved" : "pending",
        }).select("id").single();
        if (data) allTaskIds.push(data.id);
      }
    }
    log.push(`✅ ${allTaskIds.length} tasks created across 6 projects`);

    // Task dependencies (some)
    for (let i = 2; i < Math.min(allTaskIds.length, 20); i += 3) {
      await admin.from("task_dependencies").insert({
        task_id: allTaskIds[i],
        depends_on_task_id: allTaskIds[i - 1],
        dependency_type: "finish_to_start",
      });
    }

    // Time logs
    let tlCount = 0;
    for (let i = 0; i < Math.min(allTaskIds.length, 80); i++) {
      const logsPerTask = Math.floor(Math.random() * 3) + 1;
      for (let j = 0; j < logsPerTask; j++) {
        const dayOffset = Math.floor(Math.random() * 60);
        const dateStr = daysAgo(dayOffset);
        const startH = 9 + Math.floor(Math.random() * 4);
        const durMins = Math.floor(Math.random() * 180) + 30;
        const assignee = randomFrom(taskAssignees);
        if (!assignee) continue;

        const status = randomFrom(["approved", "approved", "pending", "rejected"]);
        await admin.from("time_logs").insert({
          task_id: allTaskIds[i],
          user_id: assignee,
          start_time: isoAt(dateStr, startH, 0),
          end_time: isoAt(dateStr, startH + Math.floor(durMins / 60), durMins % 60),
          duration_minutes: durMins,
          notes: `Work on task ${i + 1} - session ${j + 1}`,
          is_billable: Math.random() < 0.8,
          is_approved: status === "approved",
          approval_status: status,
          approved_by: status === "approved" ? m1 : null,
          is_manual: Math.random() < 0.3,
          stop_reason: Math.random() < 0.2 ? randomFrom(["meeting", "break", "blocker", "end_of_day"]) : null,
        });
        tlCount++;
      }
    }
    log.push(`✅ ${tlCount} time logs created`);

    // ========== J) WORKFLOWS & NOTIFICATIONS ==========
    const wfDefs = [
      { name: "Leave Approval", entity_type: "leave", trigger_event: "leave_request_created", approval_levels: 2, approval_chain: [{ level: 1, role: "manager" }, { level: 2, role: "admin" }], actions: { on_approve: "update_balance", on_reject: "notify_employee" }, escalation_enabled: true, escalation_hours: 48 },
      { name: "Regularization Approval", entity_type: "regularization", trigger_event: "regularization_created", approval_levels: 1, approval_chain: [{ level: 1, role: "manager" }], actions: { on_approve: "update_attendance" }, escalation_enabled: false },
      { name: "Time Log Approval", entity_type: "time_log", trigger_event: "timelog_submitted", approval_levels: 1, approval_chain: [{ level: 1, role: "manager" }], actions: { on_approve: "mark_approved" }, escalation_enabled: true, escalation_hours: 24 },
      { name: "Shift Change Approval", entity_type: "shift", trigger_event: "shift_change_requested", approval_levels: 2, approval_chain: [{ level: 1, role: "manager" }, { level: 2, role: "admin" }], actions: { on_approve: "update_shift" }, escalation_enabled: false },
      { name: "Comp Off Approval", entity_type: "comp_off", trigger_event: "comp_off_requested", approval_levels: 1, approval_chain: [{ level: 1, role: "manager" }], actions: { on_approve: "credit_balance" }, escalation_enabled: false },
    ];
    for (const wf of wfDefs) {
      await admin.from("workflow_definitions").insert({
        ...wf, is_active: true, created_by: sa1,
      });
    }
    log.push("✅ 5 workflow definitions created");

    // Notifications
    const notifTypes = [
      { title: "Leave Approved", message: "Your casual leave has been approved", type: "success" },
      { title: "Task Assigned", message: "You've been assigned a new task", type: "info" },
      { title: "Milestone Completed", message: "Milestone 'Requirements & Planning' completed", type: "success" },
      { title: "Budget Alert", message: "Project budget is at 85% utilization", type: "warning" },
      { title: "Overtime Alert", message: "Weekly OT approaching cap", type: "warning" },
      { title: "Review Pending", message: "Task 'Design database schema' pending review for 24h+", type: "info" },
      { title: "Payroll Locked", message: "January 2026 payroll period has been locked", type: "info" },
      { title: "Leave Rejected", message: "Your emergency leave request was rejected", type: "error" },
    ];
    for (let i = 0; i < 50; i++) {
      const emp = randomFrom(allStaff);
      if (!emp) continue;
      const notif = randomFrom(notifTypes);
      await admin.from("notifications").insert({
        user_id: emp, ...notif,
        is_read: Math.random() < 0.6,
        entity_type: randomFrom(["leave", "task", "milestone", "attendance", "overtime"]),
      });
    }
    log.push("✅ 50 notifications seeded");

    // ========== L) AUDIT LOGS ==========
    const auditActions = [
      { action: "policy_updated", entity_type: "attendance_policy", detail: { field: "grace_late_minutes", old: 10, new: 15 } },
      { action: "shift_changed", entity_type: "shift", detail: { employee: "Arjun Nair", old_shift: "General", new_shift: "Noon", reason: "Project requirement" } },
      { action: "leave_approved", entity_type: "leave_request", detail: { type: "Casual Leave", days: 2, employee: "Meera Iyer" } },
      { action: "leave_cancelled", entity_type: "leave_request", detail: { type: "Earned Leave", reason: "Plans changed" } },
      { action: "payroll_locked", entity_type: "payroll", detail: { period: "Jan 2026", by: "Rajesh Kumar" } },
      { action: "task_status_changed", entity_type: "task", detail: { task: "Frontend Development", old: "in_progress", new: "review" } },
      { action: "milestone_completed", entity_type: "milestone", detail: { milestone: "Requirements & Planning", project: "Website Revamp" } },
      { action: "project_created", entity_type: "project", detail: { name: "HRMS Upgrade", budget: 3000000 } },
      { action: "time_log_edited", entity_type: "time_log", detail: { old_hours: 4, new_hours: 6, reason: "Correction" } },
      { action: "role_changed", entity_type: "user_role", detail: { user: "Sanjay Verma", old: "developer", new: "team_lead" } },
    ];
    for (let i = 0; i < 40; i++) {
      const audit = randomFrom(auditActions);
      const actor = randomFrom([sa1, hr1, m1, m2].filter(Boolean));
      if (!actor) continue;
      await admin.from("audit_logs").insert({
        user_id: actor,
        action: audit.action,
        entity_type: audit.entity_type,
        detail: audit.detail,
        created_at: new Date(Date.now() - Math.floor(Math.random() * 90) * 86400000).toISOString(),
      });
    }
    log.push("✅ 40 audit log entries seeded");

    // Absence scheduler config
    await admin.from("absence_scheduler_config").insert({
      name: "Default Absence Config", is_active: true,
      run_time: "23:00", process_same_day: false,
      auto_convert_to_leave: true, send_email_notification: true,
      created_by: sa1,
    });

    // Chat groups & messages
    for (const [projName, pid] of Object.entries(projIds).slice(0, 3)) {
      const { data: cg } = await admin.from("chat_groups").insert({
        project_id: pid, name: "General", status: "active",
      }).select("id").single();
      if (cg) {
        const msgs = [
          { sender: m1, content: `Kickoff meeting for ${projName} completed. All aligned.` },
          { sender: d1, content: "Started working on the initial setup. PR coming soon." },
          { sender: qa1, content: "Test plan ready for review." },
          { sender: des1, content: "Design mockups shared in Figma." },
        ];
        for (const msg of msgs) {
          if (!msg.sender) continue;
          await admin.from("chat_messages").insert({
            chat_group_id: cg.id, sender_id: msg.sender,
            content: msg.content, message_type: "text",
          });
        }
      }
    }
    log.push("✅ Project chats seeded");

    // ========== M) TEAMS ==========
    const { data: teamEng } = await admin.from("teams").insert({ name: "Engineering Squad", description: "Core engineering team", created_by: sa1 }).select("id").single();
    const { data: teamQA } = await admin.from("teams").insert({ name: "QA Team", description: "Quality assurance", created_by: sa1 }).select("id").single();
    const { data: teamDesign } = await admin.from("teams").insert({ name: "Design Team", description: "UI/UX and graphics", created_by: sa1 }).select("id").single();
    const { data: teamLeadership } = await admin.from("teams").insert({ name: "Leadership", description: "Management team", created_by: sa1 }).select("id").single();

    const teamMembers = [
      ...(teamEng ? [d1, d2, d3, d4, d5, m1, m5, int1].filter(Boolean).map(uid => ({ team_id: teamEng.id, user_id: uid, role: uid === m1 ? "lead" : "member" })) : []),
      ...(teamQA ? [qa1, qa2Id, m2, int2].filter(Boolean).map(uid => ({ team_id: teamQA.id, user_id: uid, role: uid === m2 ? "lead" : "member" })) : []),
      ...(teamDesign ? [des1, des2, m3].filter(Boolean).map(uid => ({ team_id: teamDesign.id, user_id: uid, role: uid === m3 ? "lead" : "member" })) : []),
      ...(teamLeadership ? [sa1, sa2, hr1, hr2, m1, m2, m3, m4, m5].filter(Boolean).map(uid => ({ team_id: teamLeadership.id, user_id: uid, role: [sa1, sa2].includes(uid) ? "lead" : "member" })) : []),
    ];
    for (const tm of teamMembers) {
      if (tm.user_id) await admin.from("team_members").insert(tm);
    }
    log.push("✅ 4 teams with members created");

    // ========== N) PORTFOLIOS ==========
    const { data: port1 } = await admin.from("portfolios").insert({
      name: "Client Projects", description: "All client-facing deliverables", status: "active", created_by: sa1,
    }).select("id").single();
    const { data: port2 } = await admin.from("portfolios").insert({
      name: "Internal Projects", description: "Internal tools and upgrades", status: "active", created_by: sa1,
    }).select("id").single();

    if (port1) {
      for (const pName of ["Website Revamp", "Mobile App Development", "ERP Implementation", "Marketing Campaign"]) {
        if (projIds[pName]) await admin.from("portfolio_projects").insert({ portfolio_id: port1.id, project_id: projIds[pName] });
      }
    }
    if (port2) {
      for (const pName of ["HRMS Upgrade", "Maintenance & Support"]) {
        if (projIds[pName]) await admin.from("portfolio_projects").insert({ portfolio_id: port2.id, project_id: projIds[pName] });
      }
    }
    log.push("✅ 2 portfolios created");

    // ========== O) CUSTOM ROLES & PERMISSIONS ==========
    const permDefs = [
      { key: "attendance.manage", label: "Manage Attendance", category: "Attendance" },
      { key: "attendance.view_all", label: "View All Attendance", category: "Attendance" },
      { key: "leave.manage", label: "Manage Leave", category: "Leave" },
      { key: "leave.approve", label: "Approve Leave", category: "Leave" },
      { key: "project.create", label: "Create Projects", category: "Projects" },
      { key: "project.delete", label: "Delete Projects", category: "Projects" },
      { key: "task.assign", label: "Assign Tasks", category: "Tasks" },
      { key: "task.approve", label: "Approve Tasks", category: "Tasks" },
      { key: "timelog.approve", label: "Approve Time Logs", category: "Time Logs" },
      { key: "payroll.manage", label: "Manage Payroll", category: "Payroll" },
      { key: "payroll.view", label: "View Payroll", category: "Payroll" },
      { key: "reports.view", label: "View Reports", category: "Reports" },
      { key: "reports.export", label: "Export Reports", category: "Reports" },
      { key: "users.manage", label: "Manage Users", category: "Users" },
      { key: "users.invite", label: "Invite Users", category: "Users" },
      { key: "shifts.manage", label: "Manage Shifts", category: "Shifts" },
      { key: "org.settings", label: "Organization Settings", category: "Organization" },
      { key: "invoice.create", label: "Create Invoices", category: "Invoices" },
      { key: "invoice.approve", label: "Approve Invoices", category: "Invoices" },
      { key: "audit.view", label: "View Audit Logs", category: "Audit" },
    ];
    const permIds: Record<string, string> = {};
    for (const p of permDefs) {
      const { data } = await admin.from("permissions").insert(p).select("id").single();
      if (data) permIds[p.key] = data.id;
    }

    const roleDefs = [
      { name: "Super Admin", description: "Full system access", is_system: true },
      { name: "HR Admin", description: "HR and attendance management", is_system: true },
      { name: "Team Lead", description: "Team and task management", is_system: false },
      { name: "Project Manager", description: "Project oversight", is_system: false },
      { name: "Developer", description: "Basic access", is_system: true },
      { name: "Client", description: "External client access", is_system: true },
    ];
    const crIds: Record<string, string> = {};
    for (const r of roleDefs) {
      const { data } = await admin.from("custom_roles").insert({ ...r, created_by: sa1 }).select("id").single();
      if (data) crIds[r.name] = data.id;
    }

    // Assign permissions to roles
    const rolePermMap: Record<string, string[]> = {
      "Super Admin": Object.keys(permIds),
      "HR Admin": ["attendance.manage", "attendance.view_all", "leave.manage", "leave.approve", "payroll.manage", "payroll.view", "shifts.manage", "users.manage", "users.invite", "reports.view", "reports.export"],
      "Team Lead": ["task.assign", "task.approve", "timelog.approve", "leave.approve", "reports.view", "attendance.view_all"],
      "Project Manager": ["project.create", "task.assign", "task.approve", "timelog.approve", "invoice.create", "reports.view", "reports.export"],
      "Developer": ["reports.view"],
      "Client": ["reports.view"],
    };
    for (const [roleName, permKeys] of Object.entries(rolePermMap)) {
      for (const pk of permKeys) {
        if (crIds[roleName] && permIds[pk]) {
          await admin.from("role_permissions").insert({ role_id: crIds[roleName], permission_id: permIds[pk] });
        }
      }
    }

    // Assign custom roles to users
    const userRoleAssignments = [
      { userId: sa1, role: "Super Admin" }, { userId: sa2, role: "Super Admin" },
      { userId: hr1, role: "HR Admin" }, { userId: hr2, role: "HR Admin" },
      { userId: m1, role: "Team Lead" }, { userId: m2, role: "Team Lead" },
      { userId: m3, role: "Project Manager" }, { userId: m4, role: "Project Manager" },
      { userId: m5, role: "Team Lead" },
      ...[d1, d2, d3, d4, d5, qa1, qa2Id, des1, des2, hrExec, sales1, int1, int2].filter(Boolean).map(uid => ({ userId: uid, role: "Developer" })),
      ...[cl1, cl2].filter(Boolean).map(uid => ({ userId: uid, role: "Client" })),
    ];
    for (const ura of userRoleAssignments) {
      if (ura.userId && crIds[ura.role]) {
        await admin.from("user_custom_roles").insert({ user_id: ura.userId, role_id: crIds[ura.role] });
      }
    }
    log.push("✅ 20 permissions, 6 custom roles & assignments created");

    // ========== P) EMAIL TEMPLATES ==========
    await admin.from("email_templates").insert([
      { name: "Leave Approved", form_context: "leave", subject_template: "Leave Approved - {{leave_type}}", body_template: "Dear {{employee_name}},\n\nYour {{leave_type}} from {{start_date}} to {{end_date}} has been approved.\n\nRegards,\nHR Team", is_active: true, created_by: sa1 },
      { name: "Leave Rejected", form_context: "leave", subject_template: "Leave Rejected - {{leave_type}}", body_template: "Dear {{employee_name}},\n\nYour {{leave_type}} request has been rejected.\nReason: {{rejection_reason}}\n\nRegards,\nHR Team", is_active: true, created_by: sa1 },
      { name: "Attendance Correction", form_context: "attendance", subject_template: "Attendance Correction Required", body_template: "Dear {{employee_name}},\n\nYour attendance for {{date}} requires correction.\n\nRegards,\nHR Team", is_active: true, created_by: sa1 },
      { name: "Shift Changed", form_context: "shift", subject_template: "Shift Change Notification", body_template: "Dear {{employee_name}},\n\nYour shift has been changed from {{old_shift}} to {{new_shift}} effective {{effective_date}}.\n\nRegards,\nHR Team", is_active: true, created_by: sa1 },
      { name: "Overtime Alert", form_context: "overtime", subject_template: "Overtime Cap Alert", body_template: "Dear Manager,\n\n{{employee_name}} is approaching the {{cap_type}} overtime cap.\n\nCurrent: {{current_hours}}h / Cap: {{cap_hours}}h", is_active: true, created_by: sa1 },
    ]);
    log.push("✅ 5 email templates created");

    // ========== Q) ATTENDANCE FEATURE TOGGLES ==========
    await admin.from("attendance_feature_toggles").insert([
      { feature_key: "geo_fencing", label: "Geo Fencing", enabled: true, config: { radius_meters: 200, strict_mode: false } },
      { feature_key: "ip_whitelist", label: "IP Whitelisting", enabled: true, config: { strict_mode: false } },
      { feature_key: "facial_recognition", label: "Facial Recognition", enabled: false, config: {} },
      { feature_key: "biometric", label: "Biometric Integration", enabled: false, config: {} },
      { feature_key: "break_tracking", label: "Break Tracking", enabled: true, config: { auto_deduct: true } },
      { feature_key: "overtime_tracking", label: "Overtime Tracking", enabled: true, config: {} },
      { feature_key: "regularization", label: "Regularization Requests", enabled: true, config: {} },
      { feature_key: "on_duty", label: "On-Duty Requests", enabled: true, config: {} },
    ]);
    log.push("✅ 8 attendance feature toggles configured");

    // ========== R) SHIFT SWAP REQUESTS ==========
    for (let i = 0; i < 12; i++) {
      const requester = randomFrom(allStaff.slice(4, 16));
      const target = randomFrom(allStaff.slice(4, 16).filter(u => u !== requester));
      if (!requester || !target) continue;
      await admin.from("shift_swap_requests").insert({
        requester_id: requester,
        target_id: target,
        swap_date: daysAgo(Math.floor(Math.random() * 30)),
        requester_shift_id: shiftIds["General"],
        target_shift_id: randomFrom([shiftIds["Noon"], shiftIds["Support"], shiftIds["Early"]]),
        reason: ["Family commitment", "Doctor appointment", "Training session", "Personal work"][i % 4],
        status: randomFrom(["pending", "approved", "approved", "rejected"]),
        approved_by: randomFrom([m1, hr1].filter(Boolean)) || null,
      });
    }
    log.push("✅ 12 shift swap requests seeded");

    // ========== S) SPRINTS ==========
    for (const [projName, pid] of Object.entries(projIds).slice(0, 3)) {
      for (let s = 1; s <= 4; s++) {
        const sprintStart = daysAgo(90 - (s - 1) * 14);
        const sprintEnd = daysAgo(90 - s * 14);
        await admin.from("sprints").insert({
          project_id: pid,
          name: `Sprint ${s}`,
          start_date: sprintStart,
          end_date: sprintEnd,
          status: s < 3 ? "completed" : s === 3 ? "active" : "planned",
          goal: `Complete sprint ${s} deliverables for ${projName}`,
          velocity: s < 3 ? Math.floor(Math.random() * 20) + 20 : null,
          created_by: m1,
        });
      }
    }
    log.push("✅ Sprints created for 3 projects");

    // ========== T) SOWs ==========
    for (const [projName, pid] of Object.entries(projIds).slice(0, 3)) {
      const { data: sow } = await admin.from("sows").insert({
        project_id: pid, title: `SOW - ${projName}`,
        status: projName === "ERP Implementation" ? "approved" : "under_review",
        created_by: m1,
      }).select("id").single();
      if (sow) {
        await admin.from("sow_versions").insert({
          sow_id: sow.id, version_number: 1, version_label: "v1.0",
          content: { sections: [
            { title: "Scope", body: `Complete scope for ${projName} project including all deliverables and milestones.` },
            { title: "Timeline", body: "Project timeline spans 4 months from kickoff to deployment." },
            { title: "Budget", body: "Budget breakdown by milestone with payment terms." },
            { title: "Assumptions", body: "Client to provide assets and content within 2 weeks of request." },
          ]},
          created_by: m1,
        });
      }
    }
    log.push("✅ SOWs created for 3 projects");

    // ========== U) OLD ATTENDANCE TABLE (for backward compat) ==========
    for (const uid of allStaff.slice(0, 8)) {
      if (!uid) continue;
      for (let day = 0; day < 30; day++) {
        const dateStr = daysAgo(day);
        const dow = new Date(dateStr).getDay();
        if (dow === 0) continue;
        const isLate = Math.random() < 0.15;
        const lateMin = isLate ? Math.floor(Math.random() * 30) + 5 : 0;
        const checkInH = 9 + Math.floor(lateMin / 60);
        const checkInM = lateMin % 60;
        await admin.from("attendance").insert({
          user_id: uid, date: dateStr,
          check_in: isoAt(dateStr, checkInH, checkInM),
          check_out: Math.random() < 0.1 ? null : isoAt(dateStr, 18, 0),
          total_hours: Math.random() < 0.1 ? null : 8 - (lateMin / 60),
          is_late: lateMin > 15,
          is_early_checkout: Math.random() < 0.08,
        });
      }
    }
    log.push("✅ Legacy attendance records seeded");

    // ========== V) PRESENT BY DEFAULT GROUPS ==========
    await admin.from("present_by_default_groups").insert([
      { name: "Management Staff", description: "Auto-present for senior management", criteria: { departments: ["Management"], employment_types: ["Full-Time"] }, is_active: true, created_by: sa1 },
      { name: "Remote Workers", description: "Auto-present for remote employees", criteria: { locations: ["Remote"] }, is_active: true, created_by: sa1 },
    ]);
    log.push("✅ Present-by-default groups configured");

    // ========== W) SPRINT RETROSPECTIVES ==========
    for (const [projName, pid] of Object.entries(projIds).slice(0, 2)) {
      await admin.from("sprint_retrospectives").insert({
        project_id: pid,
        sprint_name: "Sprint 1",
        what_went_well: ["Good team collaboration", "Met all deadlines", "Clean code reviews"],
        what_could_improve: ["Better estimation", "More unit tests", "Reduce meeting time"],
        action_items: ["Add estimation buffer", "Setup test coverage threshold", "Implement async standups"],
        team_mood: "positive",
        created_by: m1,
      });
    }
    log.push("✅ Sprint retrospectives seeded");

    log.push("🎉 Full demo data seeding complete!");

    return new Response(JSON.stringify({ success: true, log }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
