export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      absence_scheduler_config: {
        Row: {
          applicable_departments: string[] | null
          applicable_employment_types: string[] | null
          applicable_locations: string[] | null
          applicable_shifts: string[] | null
          auto_convert_to_leave: boolean
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
          process_same_day: boolean
          run_time: string
          send_email_notification: boolean
          updated_at: string
        }
        Insert: {
          applicable_departments?: string[] | null
          applicable_employment_types?: string[] | null
          applicable_locations?: string[] | null
          applicable_shifts?: string[] | null
          auto_convert_to_leave?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
          process_same_day?: boolean
          run_time?: string
          send_email_notification?: boolean
          updated_at?: string
        }
        Update: {
          applicable_departments?: string[] | null
          applicable_employment_types?: string[] | null
          applicable_locations?: string[] | null
          applicable_shifts?: string[] | null
          auto_convert_to_leave?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
          process_same_day?: boolean
          run_time?: string
          send_email_notification?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      attendance: {
        Row: {
          approved_by: string | null
          check_in: string
          check_out: string | null
          correction_reason: string | null
          correction_status: string
          date: string
          id: string
          is_early_checkout: boolean
          is_late: boolean
          total_hours: number | null
          user_id: string
        }
        Insert: {
          approved_by?: string | null
          check_in?: string
          check_out?: string | null
          correction_reason?: string | null
          correction_status?: string
          date?: string
          id?: string
          is_early_checkout?: boolean
          is_late?: boolean
          total_hours?: number | null
          user_id: string
        }
        Update: {
          approved_by?: string | null
          check_in?: string
          check_out?: string | null
          correction_reason?: string | null
          correction_status?: string
          date?: string
          id?: string
          is_early_checkout?: boolean
          is_late?: boolean
          total_hours?: number | null
          user_id?: string
        }
        Relationships: []
      }
      attendance_audit_log: {
        Row: {
          attendance_id: string
          created_at: string
          edited_by: string
          id: string
          new_check_in: string | null
          new_check_out: string | null
          new_total_hours: number | null
          original_check_in: string | null
          original_check_out: string | null
          original_total_hours: number | null
          reason: string
        }
        Insert: {
          attendance_id: string
          created_at?: string
          edited_by: string
          id?: string
          new_check_in?: string | null
          new_check_out?: string | null
          new_total_hours?: number | null
          original_check_in?: string | null
          original_check_out?: string | null
          original_total_hours?: number | null
          reason: string
        }
        Update: {
          attendance_id?: string
          created_at?: string
          edited_by?: string
          id?: string
          new_check_in?: string | null
          new_check_out?: string | null
          new_total_hours?: number | null
          original_check_in?: string | null
          original_check_out?: string | null
          original_total_hours?: number | null
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_audit_log_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_feature_toggles: {
        Row: {
          config: Json | null
          enabled: boolean
          feature_key: string
          id: string
          label: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          config?: Json | null
          enabled?: boolean
          feature_key: string
          id?: string
          label: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config?: Json | null
          enabled?: boolean
          feature_key?: string
          id?: string
          label?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      attendance_policies: {
        Row: {
          applicable_scope: Json | null
          calculation_method: string
          created_at: string
          created_by: string | null
          effective_from: string
          full_day_hours: number
          grace_early_minutes: number
          grace_late_minutes: number
          half_day_hours: number
          id: string
          is_active: boolean
          max_daily_hours: number
          name: string
          overtime_daily_cap: number | null
          rounding_minutes: number
          rounding_rule: string
          strict_mode: boolean
          updated_at: string
        }
        Insert: {
          applicable_scope?: Json | null
          calculation_method?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          full_day_hours?: number
          grace_early_minutes?: number
          grace_late_minutes?: number
          half_day_hours?: number
          id?: string
          is_active?: boolean
          max_daily_hours?: number
          name?: string
          overtime_daily_cap?: number | null
          rounding_minutes?: number
          rounding_rule?: string
          strict_mode?: boolean
          updated_at?: string
        }
        Update: {
          applicable_scope?: Json | null
          calculation_method?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          full_day_hours?: number
          grace_early_minutes?: number
          grace_late_minutes?: number
          half_day_hours?: number
          id?: string
          is_active?: boolean
          max_daily_hours?: number
          name?: string
          overtime_daily_cap?: number | null
          rounding_minutes?: number
          rounding_rule?: string
          strict_mode?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      attendance_punches: {
        Row: {
          created_at: string
          device_id: string | null
          facial_verified: boolean | null
          geo_fence_id: string | null
          geo_location: Json | null
          geo_verified: boolean | null
          id: string
          ip_address: string | null
          photo_url: string | null
          punch_time: string
          punch_type: string
          record_id: string
          source: string
        }
        Insert: {
          created_at?: string
          device_id?: string | null
          facial_verified?: boolean | null
          geo_fence_id?: string | null
          geo_location?: Json | null
          geo_verified?: boolean | null
          id?: string
          ip_address?: string | null
          photo_url?: string | null
          punch_time?: string
          punch_type: string
          record_id: string
          source?: string
        }
        Update: {
          created_at?: string
          device_id?: string | null
          facial_verified?: boolean | null
          geo_fence_id?: string | null
          geo_location?: Json | null
          geo_verified?: boolean | null
          id?: string
          ip_address?: string | null
          photo_url?: string | null
          punch_time?: string
          punch_type?: string
          record_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_punches_geo_fence_id_fkey"
            columns: ["geo_fence_id"]
            isOneToOne: false
            referencedRelation: "geo_fence_zones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_punches_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "attendance_records"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          approved_by: string | null
          auto_generated: boolean
          calculated_hours: number | null
          correction_reason: string | null
          correction_status: string
          created_at: string
          date: string
          early_exit_flag: boolean
          early_minutes: number | null
          employee_id: string
          id: string
          is_locked: boolean
          late_flag: boolean
          late_minutes: number | null
          overtime_hours: number | null
          paid_hours: number | null
          policy_id: string | null
          remarks: string | null
          shift_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          auto_generated?: boolean
          calculated_hours?: number | null
          correction_reason?: string | null
          correction_status?: string
          created_at?: string
          date?: string
          early_exit_flag?: boolean
          early_minutes?: number | null
          employee_id: string
          id?: string
          is_locked?: boolean
          late_flag?: boolean
          late_minutes?: number | null
          overtime_hours?: number | null
          paid_hours?: number | null
          policy_id?: string | null
          remarks?: string | null
          shift_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          auto_generated?: boolean
          calculated_hours?: number | null
          correction_reason?: string | null
          correction_status?: string
          created_at?: string
          date?: string
          early_exit_flag?: boolean
          early_minutes?: number | null
          employee_id?: string
          id?: string
          is_locked?: boolean
          late_flag?: boolean
          late_minutes?: number | null
          overtime_hours?: number | null
          paid_hours?: number | null
          policy_id?: string | null
          remarks?: string | null
          shift_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "attendance_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "attendance_shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_shifts: {
        Row: {
          active: boolean
          allowance_min_hours: number | null
          color: string | null
          core_end_time: string | null
          core_start_time: string | null
          created_at: string
          description: string | null
          eligibility_criteria: Json | null
          end_time: string
          id: string
          is_default: boolean
          is_night_shift: boolean
          late_night_end: string | null
          late_night_multiplier: number | null
          late_night_start: string | null
          margin_after_minutes: number | null
          margin_before_minutes: number | null
          name: string
          provide_allowance: boolean | null
          shift_weekends: Json | null
          start_time: string
          updated_at: string
          weekend_source: string | null
        }
        Insert: {
          active?: boolean
          allowance_min_hours?: number | null
          color?: string | null
          core_end_time?: string | null
          core_start_time?: string | null
          created_at?: string
          description?: string | null
          eligibility_criteria?: Json | null
          end_time?: string
          id?: string
          is_default?: boolean
          is_night_shift?: boolean
          late_night_end?: string | null
          late_night_multiplier?: number | null
          late_night_start?: string | null
          margin_after_minutes?: number | null
          margin_before_minutes?: number | null
          name: string
          provide_allowance?: boolean | null
          shift_weekends?: Json | null
          start_time?: string
          updated_at?: string
          weekend_source?: string | null
        }
        Update: {
          active?: boolean
          allowance_min_hours?: number | null
          color?: string | null
          core_end_time?: string | null
          core_start_time?: string | null
          created_at?: string
          description?: string | null
          eligibility_criteria?: Json | null
          end_time?: string
          id?: string
          is_default?: boolean
          is_night_shift?: boolean
          late_night_end?: string | null
          late_night_multiplier?: number | null
          late_night_start?: string | null
          margin_after_minutes?: number | null
          margin_before_minutes?: number | null
          name?: string
          provide_allowance?: boolean | null
          shift_weekends?: Json | null
          start_time?: string
          updated_at?: string
          weekend_source?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          detail: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          detail?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          detail?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      auto_shift_config: {
        Row: {
          applicable_criteria: Json | null
          applicable_to: string | null
          applicable_users: string[] | null
          assignment_strategy: string | null
          enabled: boolean | null
          exception_criteria: Json | null
          exception_users: string[] | null
          id: string
          notify_email: boolean | null
          notify_feed: boolean | null
          require_approval: boolean | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          applicable_criteria?: Json | null
          applicable_to?: string | null
          applicable_users?: string[] | null
          assignment_strategy?: string | null
          enabled?: boolean | null
          exception_criteria?: Json | null
          exception_users?: string[] | null
          id?: string
          notify_email?: boolean | null
          notify_feed?: boolean | null
          require_approval?: boolean | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          applicable_criteria?: Json | null
          applicable_to?: string | null
          applicable_users?: string[] | null
          assignment_strategy?: string | null
          enabled?: boolean | null
          exception_criteria?: Json | null
          exception_users?: string[] | null
          id?: string
          notify_email?: boolean | null
          notify_feed?: boolean | null
          require_approval?: boolean | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      bradford_config: {
        Row: {
          alert_on_critical: boolean
          alert_on_high: boolean
          alert_on_medium: boolean
          calculation_period_months: number
          critical_threshold: number
          high_threshold: number
          id: string
          is_active: boolean
          low_threshold: number
          medium_threshold: number
          updated_at: string
        }
        Insert: {
          alert_on_critical?: boolean
          alert_on_high?: boolean
          alert_on_medium?: boolean
          calculation_period_months?: number
          critical_threshold?: number
          high_threshold?: number
          id?: string
          is_active?: boolean
          low_threshold?: number
          medium_threshold?: number
          updated_at?: string
        }
        Update: {
          alert_on_critical?: boolean
          alert_on_high?: boolean
          alert_on_medium?: boolean
          calculation_period_months?: number
          critical_threshold?: number
          high_threshold?: number
          id?: string
          is_active?: boolean
          low_threshold?: number
          medium_threshold?: number
          updated_at?: string
        }
        Relationships: []
      }
      bradford_scores: {
        Row: {
          absence_instances: number
          created_at: string
          employee_id: string
          id: string
          period_end: string
          period_start: string
          score: number
          threshold_band: string | null
          total_days_absent: number
        }
        Insert: {
          absence_instances?: number
          created_at?: string
          employee_id: string
          id?: string
          period_end: string
          period_start: string
          score?: number
          threshold_band?: string | null
          total_days_absent?: number
        }
        Update: {
          absence_instances?: number
          created_at?: string
          employee_id?: string
          id?: string
          period_end?: string
          period_start?: string
          score?: number
          threshold_band?: string | null
          total_days_absent?: number
        }
        Relationships: []
      }
      break_records: {
        Row: {
          break_type_id: string | null
          created_at: string
          duration_minutes: number | null
          end_time: string | null
          id: string
          is_paid: boolean
          record_id: string
          start_time: string
        }
        Insert: {
          break_type_id?: string | null
          created_at?: string
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          is_paid?: boolean
          record_id: string
          start_time?: string
        }
        Update: {
          break_type_id?: string | null
          created_at?: string
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          is_paid?: boolean
          record_id?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "break_records_break_type_id_fkey"
            columns: ["break_type_id"]
            isOneToOne: false
            referencedRelation: "break_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "break_records_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "attendance_records"
            referencedColumns: ["id"]
          },
        ]
      }
      break_types: {
        Row: {
          active: boolean
          category: string
          created_at: string
          id: string
          is_paid: boolean
          max_duration_minutes: number
          name: string
        }
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          id?: string
          is_paid?: boolean
          max_duration_minutes?: number
          name: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          id?: string
          is_paid?: boolean
          max_duration_minutes?: number
          name?: string
        }
        Relationships: []
      }
      budget_predictions: {
        Row: {
          budget: number
          burn_rate_weekly: number | null
          created_at: string
          id: string
          overrun_likelihood: string | null
          overrun_percentage: number | null
          predicted_final_cost: number
          project_id: string
          reason: string | null
          recommendations: Json | null
          remaining_scope_hours: number | null
        }
        Insert: {
          budget?: number
          burn_rate_weekly?: number | null
          created_at?: string
          id?: string
          overrun_likelihood?: string | null
          overrun_percentage?: number | null
          predicted_final_cost?: number
          project_id: string
          reason?: string | null
          recommendations?: Json | null
          remaining_scope_hours?: number | null
        }
        Update: {
          budget?: number
          burn_rate_weekly?: number | null
          created_at?: string
          id?: string
          overrun_likelihood?: string | null
          overrun_percentage?: number | null
          predicted_final_cost?: number
          project_id?: string
          reason?: string | null
          recommendations?: Json | null
          remaining_scope_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_predictions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_integrations: {
        Row: {
          access_token: string | null
          created_at: string
          employee_id: string
          id: string
          is_active: boolean
          last_synced_at: string | null
          provider: string
          refresh_token: string | null
          sync_config: Json | null
          token_expires_at: string | null
          updated_at: string
        }
        Insert: {
          access_token?: string | null
          created_at?: string
          employee_id: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          provider: string
          refresh_token?: string | null
          sync_config?: Json | null
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          provider?: string
          refresh_token?: string | null
          sync_config?: Json | null
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      chat_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_size: number
          file_type: string
          id: string
          message_id: string
          storage_path: string
          uploaded_by: string
        }
        Insert: {
          created_at?: string
          file_name: string
          file_size?: number
          file_type: string
          id?: string
          message_id: string
          storage_path: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number
          file_type?: string
          id?: string
          message_id?: string
          storage_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_groups: {
        Row: {
          created_at: string
          id: string
          name: string
          project_id: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          name?: string
          project_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          project_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_groups_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          chat_group_id: string
          content: string | null
          created_at: string
          edited_at: string | null
          id: string
          is_deleted: boolean
          is_edited: boolean
          message_type: string
          reply_to_id: string | null
          sender_id: string
        }
        Insert: {
          chat_group_id: string
          content?: string | null
          created_at?: string
          edited_at?: string | null
          id?: string
          is_deleted?: boolean
          is_edited?: boolean
          message_type?: string
          reply_to_id?: string | null
          sender_id: string
        }
        Update: {
          chat_group_id?: string
          content?: string | null
          created_at?: string
          edited_at?: string | null
          id?: string
          is_deleted?: boolean
          is_edited?: boolean
          message_type?: string
          reply_to_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_chat_group_id_fkey"
            columns: ["chat_group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      checkout_logs: {
        Row: {
          attendance_id: string | null
          comment: string
          created_at: string
          id: string
          notification_sent: boolean | null
          pending_tasks: Json | null
          user_id: string
        }
        Insert: {
          attendance_id?: string | null
          comment: string
          created_at?: string
          id?: string
          notification_sent?: boolean | null
          pending_tasks?: Json | null
          user_id: string
        }
        Update: {
          attendance_id?: string | null
          comment?: string
          created_at?: string
          id?: string
          notification_sent?: boolean | null
          pending_tasks?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkout_logs_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          billing_details: Json | null
          company_name: string | null
          contact_person: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          phone: string | null
          portal_access: boolean | null
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          billing_details?: Json | null
          company_name?: string | null
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          portal_access?: boolean | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          billing_details?: Json | null
          company_name?: string | null
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          portal_access?: boolean | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      comp_off_records: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          credit_days: number
          employee_id: string
          expires_at: string
          hours_worked: number
          id: string
          reason: string | null
          status: string
          updated_at: string
          used_in_leave_id: string | null
          validity_days: number
          work_date: string
          work_type: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          credit_days?: number
          employee_id: string
          expires_at: string
          hours_worked?: number
          id?: string
          reason?: string | null
          status?: string
          updated_at?: string
          used_in_leave_id?: string | null
          validity_days?: number
          work_date: string
          work_type?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          credit_days?: number
          employee_id?: string
          expires_at?: string
          hours_worked?: number
          id?: string
          reason?: string | null
          status?: string
          updated_at?: string
          used_in_leave_id?: string | null
          validity_days?: number
          work_date?: string
          work_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "comp_off_records_used_in_leave_id_fkey"
            columns: ["used_in_leave_id"]
            isOneToOne: false
            referencedRelation: "leave_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_roles: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_system: boolean | null
          name: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean | null
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean | null
          name?: string
        }
        Relationships: []
      }
      email_alerts: {
        Row: {
          created_at: string
          custom_recipients: string[] | null
          id: string
          is_active: boolean
          name: string
          recipient_type: string
          template_id: string | null
          trigger_event: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          custom_recipients?: string[] | null
          id?: string
          is_active?: boolean
          name: string
          recipient_type?: string
          template_id?: string | null
          trigger_event: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_recipients?: string[] | null
          id?: string
          is_active?: boolean
          name?: string
          recipient_type?: string
          template_id?: string | null
          trigger_event?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_alerts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          body_template: string
          created_at: string
          created_by: string | null
          form_context: string
          id: string
          is_active: boolean
          name: string
          subject_template: string
          updated_at: string
          version: number
        }
        Insert: {
          body_template?: string
          created_at?: string
          created_by?: string | null
          form_context?: string
          id?: string
          is_active?: boolean
          name: string
          subject_template?: string
          updated_at?: string
          version?: number
        }
        Update: {
          body_template?: string
          created_at?: string
          created_by?: string | null
          form_context?: string
          id?: string
          is_active?: boolean
          name?: string
          subject_template?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      employee_documents: {
        Row: {
          created_at: string
          document_type: string
          file_name: string
          id: string
          storage_path: string
          uploaded_by: string
          user_id: string
        }
        Insert: {
          created_at?: string
          document_type: string
          file_name: string
          id?: string
          storage_path: string
          uploaded_by: string
          user_id: string
        }
        Update: {
          created_at?: string
          document_type?: string
          file_name?: string
          id?: string
          storage_path?: string
          uploaded_by?: string
          user_id?: string
        }
        Relationships: []
      }
      employee_education: {
        Row: {
          completion_date: string | null
          created_at: string
          degree: string | null
          field_of_study: string | null
          id: string
          notes: string | null
          school_name: string
          user_id: string
        }
        Insert: {
          completion_date?: string | null
          created_at?: string
          degree?: string | null
          field_of_study?: string | null
          id?: string
          notes?: string | null
          school_name: string
          user_id: string
        }
        Update: {
          completion_date?: string | null
          created_at?: string
          degree?: string | null
          field_of_study?: string | null
          id?: string
          notes?: string | null
          school_name?: string
          user_id?: string
        }
        Relationships: []
      }
      employee_experience: {
        Row: {
          company: string
          created_at: string
          currently_working: boolean | null
          end_date: string | null
          id: string
          occupation: string | null
          start_date: string | null
          summary: string | null
          user_id: string
        }
        Insert: {
          company: string
          created_at?: string
          currently_working?: boolean | null
          end_date?: string | null
          id?: string
          occupation?: string | null
          start_date?: string | null
          summary?: string | null
          user_id: string
        }
        Update: {
          company?: string
          created_at?: string
          currently_working?: boolean | null
          end_date?: string | null
          id?: string
          occupation?: string | null
          start_date?: string | null
          summary?: string | null
          user_id?: string
        }
        Relationships: []
      }
      employee_shift_mappings: {
        Row: {
          assigned_by: string | null
          change_reason: string | null
          created_at: string | null
          effective_from: string
          effective_to: string | null
          employee_id: string
          id: string
          shift_id: string
          updated_at: string | null
        }
        Insert: {
          assigned_by?: string | null
          change_reason?: string | null
          created_at?: string | null
          effective_from?: string
          effective_to?: string | null
          employee_id: string
          id?: string
          shift_id: string
          updated_at?: string | null
        }
        Update: {
          assigned_by?: string | null
          change_reason?: string | null
          created_at?: string | null
          effective_from?: string
          effective_to?: string | null
          employee_id?: string
          id?: string
          shift_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_shift_mappings_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "attendance_shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      geo_fence_zones: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          id: string
          latitude: number
          longitude: number
          name: string
          radius_meters: number
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          latitude: number
          longitude: number
          name: string
          radius_meters?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          latitude?: number
          longitude?: number
          name?: string
          radius_meters?: number
        }
        Relationships: []
      }
      holiday_audit_log: {
        Row: {
          action: string
          entity_id: string
          entity_type: string
          id: string
          new_value: Json | null
          old_value: Json | null
          performed_at: string
          performed_by: string | null
        }
        Insert: {
          action: string
          entity_id: string
          entity_type: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          performed_at?: string
          performed_by?: string | null
        }
        Update: {
          action?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          performed_at?: string
          performed_by?: string | null
        }
        Relationships: []
      }
      holiday_calendars: {
        Row: {
          created_at: string
          created_by: string | null
          end_date: string | null
          id: string
          locations: string[]
          name: string
          notes: string | null
          start_date: string | null
          status: string
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          locations?: string[]
          name: string
          notes?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
          year?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          locations?: string[]
          name?: string
          notes?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
      holidays: {
        Row: {
          affects_comp_off: boolean
          affects_overtime: boolean
          affects_payroll_multiplier: boolean
          applicable_locations: string[] | null
          calendar_id: string | null
          classification: string
          created_at: string
          created_by: string | null
          date: string
          description: string | null
          end_date: string | null
          half_day_part: string | null
          id: string
          is_active: boolean
          is_half_day: boolean
          is_optional: boolean
          is_paid: boolean
          max_optional_per_year: number | null
          name: string
          payroll_multiplier: number | null
          reminder_days_before: number | null
          reminder_enabled: boolean
          updated_at: string
          updated_by: string | null
          year: number
        }
        Insert: {
          affects_comp_off?: boolean
          affects_overtime?: boolean
          affects_payroll_multiplier?: boolean
          applicable_locations?: string[] | null
          calendar_id?: string | null
          classification?: string
          created_at?: string
          created_by?: string | null
          date: string
          description?: string | null
          end_date?: string | null
          half_day_part?: string | null
          id?: string
          is_active?: boolean
          is_half_day?: boolean
          is_optional?: boolean
          is_paid?: boolean
          max_optional_per_year?: number | null
          name: string
          payroll_multiplier?: number | null
          reminder_days_before?: number | null
          reminder_enabled?: boolean
          updated_at?: string
          updated_by?: string | null
          year?: number
        }
        Update: {
          affects_comp_off?: boolean
          affects_overtime?: boolean
          affects_payroll_multiplier?: boolean
          applicable_locations?: string[] | null
          calendar_id?: string | null
          classification?: string
          created_at?: string
          created_by?: string | null
          date?: string
          description?: string | null
          end_date?: string | null
          half_day_part?: string | null
          id?: string
          is_active?: boolean
          is_half_day?: boolean
          is_optional?: boolean
          is_paid?: boolean
          max_optional_per_year?: number | null
          name?: string
          payroll_multiplier?: number | null
          reminder_days_before?: number | null
          reminder_enabled?: boolean
          updated_at?: string
          updated_by?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "holidays_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "holiday_calendars"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string | null
          id: string
          intended_project_id: string | null
          intended_project_role: string | null
          intended_system_role: string
          invited_by: string
          name: string | null
          status: string
        }
        Insert: {
          created_at?: string
          email: string
          expires_at?: string | null
          id?: string
          intended_project_id?: string | null
          intended_project_role?: string | null
          intended_system_role?: string
          invited_by: string
          name?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string | null
          id?: string
          intended_project_id?: string | null
          intended_project_role?: string | null
          intended_system_role?: string
          invited_by?: string
          name?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_intended_project_id_fkey"
            columns: ["intended_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          amount: number
          created_at: string
          description: string
          hours: number
          id: string
          invoice_id: string
          rate: number
          time_log_id: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          description: string
          hours?: number
          id?: string
          invoice_id: string
          rate?: number
          time_log_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          hours?: number
          id?: string
          invoice_id?: string
          rate?: number
          time_log_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_time_log_id_fkey"
            columns: ["time_log_id"]
            isOneToOne: false
            referencedRelation: "time_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          billing_type: string | null
          cancelled_at: string | null
          cancelled_reason: string | null
          client_user_id: string | null
          created_at: string
          created_by: string | null
          due_date: string | null
          id: string
          invoice_number: string
          milestone_id: string | null
          notes: string | null
          payment_date: string | null
          payment_mode: string | null
          period_end: string | null
          period_start: string | null
          project_id: string
          status: string
          tax_rate: number
          total_amount: number
          transaction_reference: string | null
          triggered_by: string | null
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          billing_type?: string | null
          cancelled_at?: string | null
          cancelled_reason?: string | null
          client_user_id?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          invoice_number: string
          milestone_id?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_mode?: string | null
          period_end?: string | null
          period_start?: string | null
          project_id: string
          status?: string
          tax_rate?: number
          total_amount?: number
          transaction_reference?: string | null
          triggered_by?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          billing_type?: string | null
          cancelled_at?: string | null
          cancelled_reason?: string | null
          client_user_id?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          invoice_number?: string
          milestone_id?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_mode?: string | null
          period_end?: string | null
          period_start?: string | null
          project_id?: string
          status?: string
          tax_rate?: number
          total_amount?: number
          transaction_reference?: string | null
          triggered_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_whitelist: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          id: string
          ip_address: string
          label: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          ip_address: string
          label?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          ip_address?: string
          label?: string | null
        }
        Relationships: []
      }
      leave_adjustment_log: {
        Row: {
          adjustment_type: string
          created_at: string
          days: number
          employee_id: string
          id: string
          leave_type_id: string
          performed_by: string
          reason: string
        }
        Insert: {
          adjustment_type: string
          created_at?: string
          days: number
          employee_id: string
          id?: string
          leave_type_id: string
          performed_by: string
          reason: string
        }
        Update: {
          adjustment_type?: string
          created_at?: string
          days?: number
          employee_id?: string
          id?: string
          leave_type_id?: string
          performed_by?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_adjustment_log_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_balances: {
        Row: {
          adjustment: number
          carried_forward: number
          created_at: string
          employee_id: string
          encashed: number
          entitled: number
          id: string
          lapsed: number
          leave_type_id: string
          pending: number
          policy_id: string | null
          taken: number
          updated_at: string
          year: number
        }
        Insert: {
          adjustment?: number
          carried_forward?: number
          created_at?: string
          employee_id: string
          encashed?: number
          entitled?: number
          id?: string
          lapsed?: number
          leave_type_id: string
          pending?: number
          policy_id?: string | null
          taken?: number
          updated_at?: string
          year?: number
        }
        Update: {
          adjustment?: number
          carried_forward?: number
          created_at?: string
          employee_id?: string
          encashed?: number
          entitled?: number
          id?: string
          lapsed?: number
          leave_type_id?: string
          pending?: number
          policy_id?: string | null
          taken?: number
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "leave_balances_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "leave_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_cancellation_rules: {
        Row: {
          allow_partial_cancellation: boolean
          allow_past_cancellation: boolean
          applicable_leave_types: string[] | null
          created_at: string
          employee_can_cancel: boolean
          hr_can_cancel: boolean
          id: string
          is_active: boolean
          manager_can_cancel: boolean
          mandatory_reason: boolean
          name: string
          past_cancellation_window_days: number | null
          requires_approval: boolean
          trigger_payroll_recalc: boolean
          updated_at: string
        }
        Insert: {
          allow_partial_cancellation?: boolean
          allow_past_cancellation?: boolean
          applicable_leave_types?: string[] | null
          created_at?: string
          employee_can_cancel?: boolean
          hr_can_cancel?: boolean
          id?: string
          is_active?: boolean
          manager_can_cancel?: boolean
          mandatory_reason?: boolean
          name?: string
          past_cancellation_window_days?: number | null
          requires_approval?: boolean
          trigger_payroll_recalc?: boolean
          updated_at?: string
        }
        Update: {
          allow_partial_cancellation?: boolean
          allow_past_cancellation?: boolean
          applicable_leave_types?: string[] | null
          created_at?: string
          employee_can_cancel?: boolean
          hr_can_cancel?: boolean
          id?: string
          is_active?: boolean
          manager_can_cancel?: boolean
          mandatory_reason?: boolean
          name?: string
          past_cancellation_window_days?: number | null
          requires_approval?: boolean
          trigger_payroll_recalc?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      leave_policies: {
        Row: {
          allocation_frequency: string
          annual_quota: number
          applicable_departments: string[] | null
          applicable_employment_types: string[] | null
          applicable_locations: string[] | null
          attendance_bonus_days: number | null
          attendance_threshold_percent: number | null
          carry_forward_enabled: boolean
          carry_forward_expiry_months: number | null
          carry_forward_max: number | null
          clubbing_restricted_with: string[] | null
          created_at: string
          created_by: string | null
          effective_from: string
          effective_to: string | null
          encashment_enabled: boolean
          encashment_max_days: number | null
          encashment_min_balance: number | null
          entitlement_model: string
          experience_slabs: Json | null
          future_leave_window_days: number | null
          id: string
          is_active: boolean
          leave_type_id: string
          max_applications_per_month: number | null
          min_gap_between_leaves: number | null
          name: string
          proration_enabled: boolean
          proration_method: string | null
          sandwich_enabled: boolean
          sandwich_include_holidays: boolean | null
          sandwich_include_weekends: boolean | null
          sandwich_threshold_days: number | null
          updated_at: string
        }
        Insert: {
          allocation_frequency?: string
          annual_quota?: number
          applicable_departments?: string[] | null
          applicable_employment_types?: string[] | null
          applicable_locations?: string[] | null
          attendance_bonus_days?: number | null
          attendance_threshold_percent?: number | null
          carry_forward_enabled?: boolean
          carry_forward_expiry_months?: number | null
          carry_forward_max?: number | null
          clubbing_restricted_with?: string[] | null
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string | null
          encashment_enabled?: boolean
          encashment_max_days?: number | null
          encashment_min_balance?: number | null
          entitlement_model?: string
          experience_slabs?: Json | null
          future_leave_window_days?: number | null
          id?: string
          is_active?: boolean
          leave_type_id: string
          max_applications_per_month?: number | null
          min_gap_between_leaves?: number | null
          name: string
          proration_enabled?: boolean
          proration_method?: string | null
          sandwich_enabled?: boolean
          sandwich_include_holidays?: boolean | null
          sandwich_include_weekends?: boolean | null
          sandwich_threshold_days?: number | null
          updated_at?: string
        }
        Update: {
          allocation_frequency?: string
          annual_quota?: number
          applicable_departments?: string[] | null
          applicable_employment_types?: string[] | null
          applicable_locations?: string[] | null
          attendance_bonus_days?: number | null
          attendance_threshold_percent?: number | null
          carry_forward_enabled?: boolean
          carry_forward_expiry_months?: number | null
          carry_forward_max?: number | null
          clubbing_restricted_with?: string[] | null
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string | null
          encashment_enabled?: boolean
          encashment_max_days?: number | null
          encashment_min_balance?: number | null
          entitlement_model?: string
          experience_slabs?: Json | null
          future_leave_window_days?: number | null
          id?: string
          is_active?: boolean
          leave_type_id?: string
          max_applications_per_month?: number | null
          min_gap_between_leaves?: number | null
          name?: string
          proration_enabled?: boolean
          proration_method?: string | null
          sandwich_enabled?: boolean
          sandwich_include_holidays?: boolean | null
          sandwich_include_weekends?: boolean | null
          sandwich_threshold_days?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_policies_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          comp_off_id: string | null
          created_at: string
          document_url: string | null
          duration_type: string
          employee_id: string
          end_date: string
          end_time: string | null
          id: string
          leave_type_id: string
          original_days: number | null
          reason: string
          rejection_reason: string | null
          sandwich_days: number | null
          start_date: string
          start_time: string | null
          status: string
          total_days: number
          total_hours: number | null
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          comp_off_id?: string | null
          created_at?: string
          document_url?: string | null
          duration_type?: string
          employee_id: string
          end_date: string
          end_time?: string | null
          id?: string
          leave_type_id: string
          original_days?: number | null
          reason?: string
          rejection_reason?: string | null
          sandwich_days?: number | null
          start_date: string
          start_time?: string | null
          status?: string
          total_days?: number
          total_hours?: number | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          comp_off_id?: string | null
          created_at?: string
          document_url?: string | null
          duration_type?: string
          employee_id?: string
          end_date?: string
          end_time?: string | null
          id?: string
          leave_type_id?: string
          original_days?: number | null
          reason?: string
          rejection_reason?: string | null
          sandwich_days?: number | null
          start_date?: string
          start_time?: string | null
          status?: string
          total_days?: number
          total_hours?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_types: {
        Row: {
          allow_half_day: boolean
          allow_hourly: boolean
          code: string
          color: string | null
          created_at: string
          description: string | null
          document_after_days: number | null
          gender_restriction: string | null
          icon: string | null
          id: string
          is_active: boolean
          is_comp_off: boolean
          is_paid: boolean
          is_restricted: boolean
          max_consecutive_days: number | null
          min_days_notice: number | null
          name: string
          requires_document: boolean
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          allow_half_day?: boolean
          allow_hourly?: boolean
          code: string
          color?: string | null
          created_at?: string
          description?: string | null
          document_after_days?: number | null
          gender_restriction?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          is_comp_off?: boolean
          is_paid?: boolean
          is_restricted?: boolean
          max_consecutive_days?: number | null
          min_days_notice?: number | null
          name: string
          requires_document?: boolean
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          allow_half_day?: boolean
          allow_hourly?: boolean
          code?: string
          color?: string | null
          created_at?: string
          description?: string | null
          document_after_days?: number | null
          gender_restriction?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          is_comp_off?: boolean
          is_paid?: boolean
          is_restricted?: boolean
          max_consecutive_days?: number | null
          min_days_notice?: number | null
          name?: string
          requires_document?: boolean
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      milestones: {
        Row: {
          amount: number | null
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          completion_percentage: number
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string | null
          id: string
          name: string
          project_id: string
          sort_order: number | null
          start_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          completion_percentage?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          name: string
          project_id: string
          sort_order?: number | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          completion_percentage?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          name?: string
          project_id?: string
          sort_order?: number | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean
          message: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      on_duty_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          date: string
          document_url: string | null
          duration_type: string
          employee_id: string
          end_time: string | null
          hours: number | null
          id: string
          on_duty_type_id: string
          reason: string
          rejection_reason: string | null
          start_time: string | null
          status: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          date: string
          document_url?: string | null
          duration_type?: string
          employee_id: string
          end_time?: string | null
          hours?: number | null
          id?: string
          on_duty_type_id: string
          reason: string
          rejection_reason?: string | null
          start_time?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          date?: string
          document_url?: string | null
          duration_type?: string
          employee_id?: string
          end_time?: string | null
          hours?: number | null
          id?: string
          on_duty_type_id?: string
          reason?: string
          rejection_reason?: string | null
          start_time?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "on_duty_requests_on_duty_type_id_fkey"
            columns: ["on_duty_type_id"]
            isOneToOne: false
            referencedRelation: "on_duty_types"
            referencedColumns: ["id"]
          },
        ]
      }
      on_duty_types: {
        Row: {
          active: boolean
          allow_future_dates: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          requires_document: boolean
        }
        Insert: {
          active?: boolean
          allow_future_dates?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          requires_document?: boolean
        }
        Update: {
          active?: boolean
          allow_future_dates?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          requires_document?: boolean
        }
        Relationships: []
      }
      organization: {
        Row: {
          ai_settings: Json | null
          attendance_rules: Json | null
          created_at: string
          default_currency: string
          default_hourly_rate: number
          default_working_hours: number
          fiscal_year_start: number
          holidays: Json | null
          id: string
          invoice_settings: Json | null
          logo_url: string | null
          name: string
          owner_id: string | null
          password_policy: Json | null
          primary_domain: string | null
          timezone: string
          updated_at: string
        }
        Insert: {
          ai_settings?: Json | null
          attendance_rules?: Json | null
          created_at?: string
          default_currency?: string
          default_hourly_rate?: number
          default_working_hours?: number
          fiscal_year_start?: number
          holidays?: Json | null
          id?: string
          invoice_settings?: Json | null
          logo_url?: string | null
          name?: string
          owner_id?: string | null
          password_policy?: Json | null
          primary_domain?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          ai_settings?: Json | null
          attendance_rules?: Json | null
          created_at?: string
          default_currency?: string
          default_hourly_rate?: number
          default_working_hours?: number
          fiscal_year_start?: number
          holidays?: Json | null
          id?: string
          invoice_settings?: Json | null
          logo_url?: string | null
          name?: string
          owner_id?: string | null
          password_policy?: Json | null
          primary_domain?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      overtime_alerts: {
        Row: {
          alert_type: string
          created_at: string
          current_value: number
          employee_id: string
          id: string
          is_acknowledged: boolean
          message: string
          threshold_value: number
        }
        Insert: {
          alert_type?: string
          created_at?: string
          current_value: number
          employee_id: string
          id?: string
          is_acknowledged?: boolean
          message: string
          threshold_value: number
        }
        Update: {
          alert_type?: string
          created_at?: string
          current_value?: number
          employee_id?: string
          id?: string
          is_acknowledged?: boolean
          message?: string
          threshold_value?: number
        }
        Relationships: []
      }
      overtime_policies: {
        Row: {
          applicable_departments: string[] | null
          applicable_employment_types: string[] | null
          applicable_locations: string[] | null
          created_at: string
          created_by: string | null
          daily_cap: number | null
          daily_multiplier: number
          daily_threshold: number
          effective_from: string
          holiday_multiplier: number
          id: string
          is_active: boolean
          monthly_cap: number | null
          monthly_multiplier: number
          monthly_threshold: number | null
          name: string
          priority_order: number
          updated_at: string
          version: number
          weekend_multiplier: number
          weekly_cap: number | null
          weekly_multiplier: number
          weekly_threshold: number | null
        }
        Insert: {
          applicable_departments?: string[] | null
          applicable_employment_types?: string[] | null
          applicable_locations?: string[] | null
          created_at?: string
          created_by?: string | null
          daily_cap?: number | null
          daily_multiplier?: number
          daily_threshold?: number
          effective_from?: string
          holiday_multiplier?: number
          id?: string
          is_active?: boolean
          monthly_cap?: number | null
          monthly_multiplier?: number
          monthly_threshold?: number | null
          name: string
          priority_order?: number
          updated_at?: string
          version?: number
          weekend_multiplier?: number
          weekly_cap?: number | null
          weekly_multiplier?: number
          weekly_threshold?: number | null
        }
        Update: {
          applicable_departments?: string[] | null
          applicable_employment_types?: string[] | null
          applicable_locations?: string[] | null
          created_at?: string
          created_by?: string | null
          daily_cap?: number | null
          daily_multiplier?: number
          daily_threshold?: number
          effective_from?: string
          holiday_multiplier?: number
          id?: string
          is_active?: boolean
          monthly_cap?: number | null
          monthly_multiplier?: number
          monthly_threshold?: number | null
          name?: string
          priority_order?: number
          updated_at?: string
          version?: number
          weekend_multiplier?: number
          weekly_cap?: number | null
          weekly_multiplier?: number
          weekly_threshold?: number | null
        }
        Relationships: []
      }
      overtime_records: {
        Row: {
          created_at: string
          employee_id: string
          id: string
          is_locked: boolean
          multiplier_applied: number
          overtime_hours: number
          payout_type: string
          period_date: string
          period_type: string
          policy_id: string | null
          regular_hours: number
        }
        Insert: {
          created_at?: string
          employee_id: string
          id?: string
          is_locked?: boolean
          multiplier_applied?: number
          overtime_hours?: number
          payout_type?: string
          period_date: string
          period_type?: string
          policy_id?: string | null
          regular_hours?: number
        }
        Update: {
          created_at?: string
          employee_id?: string
          id?: string
          is_locked?: boolean
          multiplier_applied?: number
          overtime_hours?: number
          payout_type?: string
          period_date?: string
          period_type?: string
          policy_id?: string | null
          regular_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "overtime_records_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "overtime_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      overtime_slabs: {
        Row: {
          created_at: string
          from_hours: number
          id: string
          multiplier: number
          policy_id: string
          slab_type: string
          to_hours: number | null
        }
        Insert: {
          created_at?: string
          from_hours?: number
          id?: string
          multiplier?: number
          policy_id: string
          slab_type?: string
          to_hours?: number | null
        }
        Update: {
          created_at?: string
          from_hours?: number
          id?: string
          multiplier?: number
          policy_id?: string
          slab_type?: string
          to_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "overtime_slabs_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "overtime_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      pay_periods: {
        Row: {
          auto_convert_absence_to_leave: boolean
          auto_reject_pending: boolean
          created_at: string
          created_by: string | null
          cycle_type: string
          end_day: number
          id: string
          include_holidays_payable: boolean
          include_leave_encashment: boolean
          include_weekends_payable: boolean
          is_active: boolean
          lock_attendance: boolean
          lock_leave: boolean
          lock_timesheet: boolean
          lop_handling: string
          name: string
          prevent_retroactive_edits: boolean
          processing_date: number
          report_generation_date: number
          start_day: number
          updated_at: string
        }
        Insert: {
          auto_convert_absence_to_leave?: boolean
          auto_reject_pending?: boolean
          created_at?: string
          created_by?: string | null
          cycle_type?: string
          end_day?: number
          id?: string
          include_holidays_payable?: boolean
          include_leave_encashment?: boolean
          include_weekends_payable?: boolean
          is_active?: boolean
          lock_attendance?: boolean
          lock_leave?: boolean
          lock_timesheet?: boolean
          lop_handling?: string
          name: string
          prevent_retroactive_edits?: boolean
          processing_date?: number
          report_generation_date?: number
          start_day?: number
          updated_at?: string
        }
        Update: {
          auto_convert_absence_to_leave?: boolean
          auto_reject_pending?: boolean
          created_at?: string
          created_by?: string | null
          cycle_type?: string
          end_day?: number
          id?: string
          include_holidays_payable?: boolean
          include_leave_encashment?: boolean
          include_weekends_payable?: boolean
          is_active?: boolean
          lock_attendance?: boolean
          lock_leave?: boolean
          lock_timesheet?: boolean
          lop_handling?: string
          name?: string
          prevent_retroactive_edits?: boolean
          processing_date?: number
          report_generation_date?: number
          start_day?: number
          updated_at?: string
        }
        Relationships: []
      }
      payroll_locks: {
        Row: {
          created_at: string
          id: string
          is_locked: boolean
          locked_at: string
          locked_by: string
          pay_period_id: string | null
          period_end: string
          period_start: string
          unlock_reason: string | null
          unlocked_at: string | null
          unlocked_by: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_locked?: boolean
          locked_at?: string
          locked_by: string
          pay_period_id?: string | null
          period_end: string
          period_start: string
          unlock_reason?: string | null
          unlocked_at?: string | null
          unlocked_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_locked?: boolean
          locked_at?: string
          locked_by?: string
          pay_period_id?: string | null
          period_end?: string
          period_start?: string
          unlock_reason?: string | null
          unlocked_at?: string | null
          unlocked_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payroll_locks_pay_period_id_fkey"
            columns: ["pay_period_id"]
            isOneToOne: false
            referencedRelation: "pay_periods"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          category: string
          created_at: string
          id: string
          key: string
          label: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          key: string
          label: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          key?: string
          label?: string
        }
        Relationships: []
      }
      portfolio_projects: {
        Row: {
          created_at: string
          id: string
          portfolio_id: string
          project_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          portfolio_id: string
          project_id: string
        }
        Update: {
          created_at?: string
          id?: string
          portfolio_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_projects_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portfolio_projects_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolios: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          owner_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          owner_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          owner_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      present_by_default_groups: {
        Row: {
          apply_to_all: boolean
          created_at: string
          created_by: string | null
          effective_from: string
          effective_to: string | null
          id: string
          is_active: boolean
          name: string
          reason: string
          specific_employee_ids: string[] | null
          updated_at: string
        }
        Insert: {
          apply_to_all?: boolean
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          name: string
          reason?: string
          specific_employee_ids?: string[] | null
          updated_at?: string
        }
        Update: {
          apply_to_all?: boolean
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          name?: string
          reason?: string
          specific_employee_ids?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          aadhaar_number: string | null
          address: string | null
          assigned_clients: string[] | null
          avatar_url: string | null
          bank_account_number: string | null
          bank_ifsc: string | null
          bank_name: string | null
          blood_group: string | null
          created_at: string
          current_salary: number | null
          date_of_birth: string | null
          deactivated_at: string | null
          deactivated_by: string | null
          department: string | null
          designation: string | null
          email: string | null
          emergency_contact: string | null
          employee_id: string | null
          employment_type: string | null
          experience_years: number | null
          full_name: string
          gender: string | null
          highest_qualification: string | null
          id: string
          is_active: boolean | null
          joining_date: string | null
          pan_number: string | null
          permanent_address: string | null
          personal_email: string | null
          phone: string | null
          primary_reporting_manager: string | null
          probation_end_date: string | null
          secondary_reporting_manager: string | null
          shift_timing: string | null
          skill_set: string[] | null
          source_of_hire: string | null
          status: string | null
          title: string | null
          uan_number: string | null
          updated_at: string
          user_id: string
          work_location: string | null
        }
        Insert: {
          aadhaar_number?: string | null
          address?: string | null
          assigned_clients?: string[] | null
          avatar_url?: string | null
          bank_account_number?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          blood_group?: string | null
          created_at?: string
          current_salary?: number | null
          date_of_birth?: string | null
          deactivated_at?: string | null
          deactivated_by?: string | null
          department?: string | null
          designation?: string | null
          email?: string | null
          emergency_contact?: string | null
          employee_id?: string | null
          employment_type?: string | null
          experience_years?: number | null
          full_name?: string
          gender?: string | null
          highest_qualification?: string | null
          id?: string
          is_active?: boolean | null
          joining_date?: string | null
          pan_number?: string | null
          permanent_address?: string | null
          personal_email?: string | null
          phone?: string | null
          primary_reporting_manager?: string | null
          probation_end_date?: string | null
          secondary_reporting_manager?: string | null
          shift_timing?: string | null
          skill_set?: string[] | null
          source_of_hire?: string | null
          status?: string | null
          title?: string | null
          uan_number?: string | null
          updated_at?: string
          user_id: string
          work_location?: string | null
        }
        Update: {
          aadhaar_number?: string | null
          address?: string | null
          assigned_clients?: string[] | null
          avatar_url?: string | null
          bank_account_number?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          blood_group?: string | null
          created_at?: string
          current_salary?: number | null
          date_of_birth?: string | null
          deactivated_at?: string | null
          deactivated_by?: string | null
          department?: string | null
          designation?: string | null
          email?: string | null
          emergency_contact?: string | null
          employee_id?: string | null
          employment_type?: string | null
          experience_years?: number | null
          full_name?: string
          gender?: string | null
          highest_qualification?: string | null
          id?: string
          is_active?: boolean | null
          joining_date?: string | null
          pan_number?: string | null
          permanent_address?: string | null
          personal_email?: string | null
          phone?: string | null
          primary_reporting_manager?: string | null
          probation_end_date?: string | null
          secondary_reporting_manager?: string | null
          shift_timing?: string | null
          skill_set?: string[] | null
          source_of_hire?: string | null
          status?: string | null
          title?: string | null
          uan_number?: string | null
          updated_at?: string
          user_id?: string
          work_location?: string | null
        }
        Relationships: []
      }
      project_members: {
        Row: {
          created_at: string
          hourly_rate: number | null
          id: string
          is_billable: boolean
          project_id: string
          project_role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          hourly_rate?: number | null
          id?: string
          is_billable?: boolean
          project_id: string
          project_role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          hourly_rate?: number | null
          id?: string
          is_billable?: boolean
          project_id?: string
          project_role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      project_risks: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          impact: string | null
          mitigation_plan: string | null
          owner_id: string | null
          probability: string | null
          project_id: string
          status: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          impact?: string | null
          mitigation_plan?: string | null
          owner_id?: string | null
          probability?: string | null
          project_id: string
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          impact?: string | null
          mitigation_plan?: string | null
          owner_id?: string | null
          probability?: string | null
          project_id?: string
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_risks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_statuses: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          key: string
          label: string
          project_id: string
          sort_order: number | null
          wip_limit: number | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          key: string
          label: string
          project_id: string
          sort_order?: number | null
          wip_limit?: number | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          key?: string
          label?: string
          project_id?: string
          sort_order?: number | null
          wip_limit?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "project_statuses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          billing_model: string
          budget: number | null
          client_id: string | null
          color: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          description: string | null
          end_date: string | null
          enforce_predecessors: boolean | null
          hourly_rate: number | null
          icon: string | null
          id: string
          lock_on_completion: boolean
          methodology: string
          name: string
          project_code: string | null
          project_type: string
          require_task_approval: boolean
          require_timelog_approval: boolean
          require_worklog_correction_approval: boolean
          start_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          billing_model?: string
          budget?: number | null
          client_id?: string | null
          color?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          description?: string | null
          end_date?: string | null
          enforce_predecessors?: boolean | null
          hourly_rate?: number | null
          icon?: string | null
          id?: string
          lock_on_completion?: boolean
          methodology?: string
          name: string
          project_code?: string | null
          project_type?: string
          require_task_approval?: boolean
          require_timelog_approval?: boolean
          require_worklog_correction_approval?: boolean
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          billing_model?: string
          budget?: number | null
          client_id?: string | null
          color?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          description?: string | null
          end_date?: string | null
          enforce_predecessors?: boolean | null
          hourly_rate?: number | null
          icon?: string | null
          id?: string
          lock_on_completion?: boolean
          methodology?: string
          name?: string
          project_code?: string | null
          project_type?: string
          require_task_approval?: boolean
          require_timelog_approval?: boolean
          require_worklog_correction_approval?: boolean
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      regularization_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          attendance_record_id: string | null
          created_at: string
          date: string
          employee_id: string
          id: string
          original_check_in: string | null
          original_check_out: string | null
          reason: string
          rejection_reason: string | null
          requested_check_in: string
          requested_check_out: string
          status: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          attendance_record_id?: string | null
          created_at?: string
          date: string
          employee_id: string
          id?: string
          original_check_in?: string | null
          original_check_out?: string | null
          reason: string
          rejection_reason?: string | null
          requested_check_in: string
          requested_check_out: string
          status?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          attendance_record_id?: string | null
          created_at?: string
          date?: string
          employee_id?: string
          id?: string
          original_check_in?: string | null
          original_check_out?: string | null
          reason?: string
          rejection_reason?: string | null
          requested_check_in?: string
          requested_check_out?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regularization_requests_attendance_record_id_fkey"
            columns: ["attendance_record_id"]
            isOneToOne: false
            referencedRelation: "attendance_records"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          id: string
          permission_id: string
          role_id: string
        }
        Insert: {
          id?: string
          permission_id: string
          role_id: string
        }
        Update: {
          id?: string
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_audit_log: {
        Row: {
          action: string
          entity_id: string
          entity_type: string
          id: string
          new_value: Json | null
          old_value: Json | null
          performed_at: string | null
          performed_by: string | null
          reason: string | null
        }
        Insert: {
          action: string
          entity_id: string
          entity_type: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          performed_at?: string | null
          performed_by?: string | null
          reason?: string | null
        }
        Update: {
          action?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          performed_at?: string | null
          performed_by?: string | null
          reason?: string | null
        }
        Relationships: []
      }
      shift_mapping_config: {
        Row: {
          allow_dept_view: boolean | null
          edit_by_employee: boolean | null
          edit_by_manager: boolean | null
          edit_past_current_pay_period: boolean | null
          edit_past_current_year: boolean | null
          id: string
          mandatory_reason_for_change: boolean | null
          notify_on_change_email: boolean | null
          notify_on_change_feed: boolean | null
          require_approval_for_change: boolean | null
          updated_at: string | null
          updated_by: string | null
          view_by_employee: boolean | null
          view_by_manager: boolean | null
        }
        Insert: {
          allow_dept_view?: boolean | null
          edit_by_employee?: boolean | null
          edit_by_manager?: boolean | null
          edit_past_current_pay_period?: boolean | null
          edit_past_current_year?: boolean | null
          id?: string
          mandatory_reason_for_change?: boolean | null
          notify_on_change_email?: boolean | null
          notify_on_change_feed?: boolean | null
          require_approval_for_change?: boolean | null
          updated_at?: string | null
          updated_by?: string | null
          view_by_employee?: boolean | null
          view_by_manager?: boolean | null
        }
        Update: {
          allow_dept_view?: boolean | null
          edit_by_employee?: boolean | null
          edit_by_manager?: boolean | null
          edit_past_current_pay_period?: boolean | null
          edit_past_current_year?: boolean | null
          id?: string
          mandatory_reason_for_change?: boolean | null
          notify_on_change_email?: boolean | null
          notify_on_change_feed?: boolean | null
          require_approval_for_change?: boolean | null
          updated_at?: string | null
          updated_by?: string | null
          view_by_employee?: boolean | null
          view_by_manager?: boolean | null
        }
        Relationships: []
      }
      shift_pattern_assignments: {
        Row: {
          assigned_by: string | null
          assignment_type: string
          assignment_value: string
          created_at: string | null
          effective_from: string
          effective_to: string | null
          id: string
          pattern_id: string
        }
        Insert: {
          assigned_by?: string | null
          assignment_type: string
          assignment_value: string
          created_at?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          pattern_id: string
        }
        Update: {
          assigned_by?: string | null
          assignment_type?: string
          assignment_value?: string
          created_at?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          pattern_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shift_pattern_assignments_pattern_id_fkey"
            columns: ["pattern_id"]
            isOneToOne: false
            referencedRelation: "shift_patterns"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_patterns: {
        Row: {
          created_at: string | null
          created_by: string | null
          cycle_days: number | null
          description: string | null
          id: string
          is_active: boolean | null
          mandatory_rest_days: number | null
          max_consecutive_days: number | null
          name: string
          pattern_definition: Json
          pattern_type: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          cycle_days?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          mandatory_rest_days?: number | null
          max_consecutive_days?: number | null
          name: string
          pattern_definition?: Json
          pattern_type?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          cycle_days?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          mandatory_rest_days?: number | null
          max_consecutive_days?: number | null
          name?: string
          pattern_definition?: Json
          pattern_type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      shift_swap_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          from_employee_id: string
          id: string
          reason: string
          shift_date: string
          status: string
          to_employee_id: string | null
          updated_at: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          from_employee_id: string
          id?: string
          reason: string
          shift_date: string
          status?: string
          to_employee_id?: string | null
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          from_employee_id?: string
          id?: string
          reason?: string
          shift_date?: string
          status?: string
          to_employee_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sow_activity: {
        Row: {
          action: string
          created_at: string
          detail: string | null
          id: string
          sow_id: string
          user_id: string | null
          version_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          detail?: string | null
          id?: string
          sow_id: string
          user_id?: string | null
          version_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          detail?: string | null
          id?: string
          sow_id?: string
          user_id?: string | null
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sow_activity_sow_id_fkey"
            columns: ["sow_id"]
            isOneToOne: false
            referencedRelation: "sows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sow_activity_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "sow_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      sow_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_size: number
          file_type: string
          id: string
          sow_id: string
          storage_path: string
          uploaded_by: string
        }
        Insert: {
          created_at?: string
          file_name: string
          file_size?: number
          file_type: string
          id?: string
          sow_id: string
          storage_path: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number
          file_type?: string
          id?: string
          sow_id?: string
          storage_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "sow_attachments_sow_id_fkey"
            columns: ["sow_id"]
            isOneToOne: false
            referencedRelation: "sows"
            referencedColumns: ["id"]
          },
        ]
      }
      sow_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          is_resolved: boolean
          parent_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          section_key: string | null
          sow_id: string
          updated_at: string
          user_id: string
          version_id: string | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_resolved?: boolean
          parent_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          section_key?: string | null
          sow_id: string
          updated_at?: string
          user_id: string
          version_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_resolved?: boolean
          parent_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          section_key?: string | null
          sow_id?: string
          updated_at?: string
          user_id?: string
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sow_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "sow_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sow_comments_sow_id_fkey"
            columns: ["sow_id"]
            isOneToOne: false
            referencedRelation: "sows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sow_comments_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "sow_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      sow_versions: {
        Row: {
          ai_impact_summary: Json | null
          change_summary: string | null
          content: Json
          created_at: string
          created_by: string | null
          id: string
          is_locked: boolean
          sow_id: string
          version_int: number
          version_number: string
        }
        Insert: {
          ai_impact_summary?: Json | null
          change_summary?: string | null
          content?: Json
          created_at?: string
          created_by?: string | null
          id?: string
          is_locked?: boolean
          sow_id: string
          version_int?: number
          version_number?: string
        }
        Update: {
          ai_impact_summary?: Json | null
          change_summary?: string | null
          content?: Json
          created_at?: string
          created_by?: string | null
          id?: string
          is_locked?: boolean
          sow_id?: string
          version_int?: number
          version_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "sow_versions_sow_id_fkey"
            columns: ["sow_id"]
            isOneToOne: false
            referencedRelation: "sows"
            referencedColumns: ["id"]
          },
        ]
      }
      sows: {
        Row: {
          client_name: string | null
          created_at: string
          created_by: string | null
          current_version: number
          effective_date: string | null
          id: string
          is_governing: boolean
          owner_id: string | null
          project_id: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          client_name?: string | null
          created_at?: string
          created_by?: string | null
          current_version?: number
          effective_date?: string | null
          id?: string
          is_governing?: boolean
          owner_id?: string | null
          project_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          client_name?: string | null
          created_at?: string
          created_by?: string | null
          current_version?: number
          effective_date?: string | null
          id?: string
          is_governing?: boolean
          owner_id?: string | null
          project_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sows_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      sprint_retrospectives: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          content: Json
          created_at: string
          generated_at: string
          id: string
          project_id: string
          sprint_id: string
          status: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          content?: Json
          created_at?: string
          generated_at?: string
          id?: string
          project_id: string
          sprint_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          content?: Json
          created_at?: string
          generated_at?: string
          id?: string
          project_id?: string
          sprint_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sprint_retrospectives_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_retrospectives_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "sprints"
            referencedColumns: ["id"]
          },
        ]
      }
      sprints: {
        Row: {
          completed_points: number | null
          created_at: string
          end_date: string
          goal: string | null
          id: string
          name: string
          planned_points: number | null
          project_id: string
          start_date: string
          status: string
          updated_at: string
          velocity: number | null
        }
        Insert: {
          completed_points?: number | null
          created_at?: string
          end_date: string
          goal?: string | null
          id?: string
          name: string
          planned_points?: number | null
          project_id: string
          start_date: string
          status?: string
          updated_at?: string
          velocity?: number | null
        }
        Update: {
          completed_points?: number | null
          created_at?: string
          end_date?: string
          goal?: string | null
          id?: string
          name?: string
          planned_points?: number | null
          project_id?: string
          start_date?: string
          status?: string
          updated_at?: string
          velocity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      task_activity: {
        Row: {
          action: string
          created_at: string
          detail: string | null
          id: string
          task_id: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          detail?: string | null
          id?: string
          task_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          detail?: string | null
          id?: string
          task_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_activity_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          task_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          task_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_dependencies: {
        Row: {
          created_at: string
          dependency_type: string
          depends_on_task_id: string
          id: string
          lag_days: number | null
          task_id: string
        }
        Insert: {
          created_at?: string
          dependency_type?: string
          depends_on_task_id: string
          id?: string
          lag_days?: number | null
          task_id: string
        }
        Update: {
          created_at?: string
          dependency_type?: string
          depends_on_task_id?: string
          id?: string
          lag_days?: number | null
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_dependencies_depends_on_task_id_fkey"
            columns: ["depends_on_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_dependencies_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          assigned_to: string | null
          auto_escalation_flag: boolean | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          escalation_date: string | null
          estimated_hours: number | null
          id: string
          is_billable: boolean
          is_locked: boolean
          is_milestone: boolean
          milestone_id: string | null
          priority: string
          priority_modified_at: string | null
          priority_modified_by: string | null
          progress_percentage: number
          project_id: string
          requires_approval: boolean
          sort_order: number | null
          sprint_id: string | null
          start_date: string | null
          status: string
          story_points: number | null
          task_key: string | null
          title: string
          updated_at: string
        }
        Insert: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          assigned_to?: string | null
          auto_escalation_flag?: boolean | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          escalation_date?: string | null
          estimated_hours?: number | null
          id?: string
          is_billable?: boolean
          is_locked?: boolean
          is_milestone?: boolean
          milestone_id?: string | null
          priority?: string
          priority_modified_at?: string | null
          priority_modified_by?: string | null
          progress_percentage?: number
          project_id: string
          requires_approval?: boolean
          sort_order?: number | null
          sprint_id?: string | null
          start_date?: string | null
          status?: string
          story_points?: number | null
          task_key?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          assigned_to?: string | null
          auto_escalation_flag?: boolean | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          escalation_date?: string | null
          estimated_hours?: number | null
          id?: string
          is_billable?: boolean
          is_locked?: boolean
          is_milestone?: boolean
          milestone_id?: string | null
          priority?: string
          priority_modified_at?: string | null
          priority_modified_by?: string | null
          progress_percentage?: number
          project_id?: string
          requires_approval?: boolean
          sort_order?: number | null
          sprint_id?: string | null
          start_date?: string | null
          status?: string
          story_points?: number | null
          task_key?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "sprints"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          id: string
          role: string | null
          team_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: string | null
          team_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string | null
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          lead_id: string | null
          name: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          lead_id?: string | null
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          lead_id?: string | null
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      time_logs: {
        Row: {
          approval_status: string
          approved_by: string | null
          created_at: string
          duration_minutes: number | null
          end_time: string | null
          id: string
          is_approved: boolean
          is_billable: boolean | null
          is_manual: boolean
          notes: string | null
          rejected_reason: string | null
          start_time: string
          stop_comment: string | null
          stop_reason: string | null
          task_id: string
          user_id: string
        }
        Insert: {
          approval_status?: string
          approved_by?: string | null
          created_at?: string
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          is_approved?: boolean
          is_billable?: boolean | null
          is_manual?: boolean
          notes?: string | null
          rejected_reason?: string | null
          start_time?: string
          stop_comment?: string | null
          stop_reason?: string | null
          task_id: string
          user_id: string
        }
        Update: {
          approval_status?: string
          approved_by?: string | null
          created_at?: string
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          is_approved?: boolean
          is_billable?: boolean | null
          is_manual?: boolean
          notes?: string | null
          rejected_reason?: string | null
          start_time?: string
          stop_comment?: string | null
          stop_reason?: string | null
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_logs_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_custom_roles: {
        Row: {
          created_at: string
          id: string
          project_id: string | null
          role_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          project_id?: string | null
          role_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string | null
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_custom_roles_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_custom_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string
          date_format: string
          default_landing_page: string
          default_task_view: string
          id: string
          notify_chat: boolean
          notify_daily_summary: boolean
          notify_invoice: boolean
          notify_milestone: boolean
          notify_task_assignment: boolean
          notify_task_deadline: boolean
          notify_task_overdue: boolean
          preferred_timezone: string | null
          theme: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date_format?: string
          default_landing_page?: string
          default_task_view?: string
          id?: string
          notify_chat?: boolean
          notify_daily_summary?: boolean
          notify_invoice?: boolean
          notify_milestone?: boolean
          notify_task_assignment?: boolean
          notify_task_deadline?: boolean
          notify_task_overdue?: boolean
          preferred_timezone?: string | null
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date_format?: string
          default_landing_page?: string
          default_task_view?: string
          id?: string
          notify_chat?: boolean
          notify_daily_summary?: boolean
          notify_invoice?: boolean
          notify_milestone?: boolean
          notify_task_assignment?: boolean
          notify_task_deadline?: boolean
          notify_task_overdue?: boolean
          preferred_timezone?: string | null
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_skills: {
        Row: {
          created_at: string
          experience_level: string | null
          id: string
          skill_name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          experience_level?: string | null
          id?: string
          skill_name: string
          user_id: string
        }
        Update: {
          created_at?: string
          experience_level?: string | null
          id?: string
          skill_name?: string
          user_id?: string
        }
        Relationships: []
      }
      work_calendars: {
        Row: {
          alternate_pattern: Json | null
          applicable_departments: string[] | null
          applicable_locations: string[] | null
          created_at: string
          created_by: string | null
          description: string | null
          effective_from: string
          effective_to: string | null
          fixed_weekends: number[] | null
          half_day_enabled: boolean
          half_day_hours: number | null
          half_day_weekday: number | null
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          updated_at: string
          week_start_day: number
          weekend_type: string
          year_type: string
        }
        Insert: {
          alternate_pattern?: Json | null
          applicable_departments?: string[] | null
          applicable_locations?: string[] | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          effective_from?: string
          effective_to?: string | null
          fixed_weekends?: number[] | null
          half_day_enabled?: boolean
          half_day_hours?: number | null
          half_day_weekday?: number | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          updated_at?: string
          week_start_day?: number
          weekend_type?: string
          year_type?: string
        }
        Update: {
          alternate_pattern?: Json | null
          applicable_departments?: string[] | null
          applicable_locations?: string[] | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          effective_from?: string
          effective_to?: string | null
          fixed_weekends?: number[] | null
          half_day_enabled?: boolean
          half_day_hours?: number | null
          half_day_weekday?: number | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          updated_at?: string
          week_start_day?: number
          weekend_type?: string
          year_type?: string
        }
        Relationships: []
      }
      workflow_definitions: {
        Row: {
          actions: Json
          approval_chain: Json
          approval_levels: number
          created_at: string
          created_by: string | null
          entity_type: string
          escalation_enabled: boolean
          escalation_hours: number | null
          escalation_to: string | null
          id: string
          is_active: boolean
          name: string
          trigger_conditions: Json | null
          trigger_event: string
          updated_at: string
        }
        Insert: {
          actions?: Json
          approval_chain?: Json
          approval_levels?: number
          created_at?: string
          created_by?: string | null
          entity_type: string
          escalation_enabled?: boolean
          escalation_hours?: number | null
          escalation_to?: string | null
          id?: string
          is_active?: boolean
          name: string
          trigger_conditions?: Json | null
          trigger_event: string
          updated_at?: string
        }
        Update: {
          actions?: Json
          approval_chain?: Json
          approval_levels?: number
          created_at?: string
          created_by?: string | null
          entity_type?: string
          escalation_enabled?: boolean
          escalation_hours?: number | null
          escalation_to?: string | null
          id?: string
          is_active?: boolean
          name?: string
          trigger_conditions?: Json | null
          trigger_event?: string
          updated_at?: string
        }
        Relationships: []
      }
      workflow_instances: {
        Row: {
          approval_history: Json
          completed_at: string | null
          created_at: string
          current_level: number
          entity_id: string
          entity_type: string
          escalated_at: string | null
          id: string
          initiated_by: string
          status: string
          updated_at: string
          workflow_id: string
        }
        Insert: {
          approval_history?: Json
          completed_at?: string | null
          created_at?: string
          current_level?: number
          entity_id: string
          entity_type: string
          escalated_at?: string | null
          id?: string
          initiated_by: string
          status?: string
          updated_at?: string
          workflow_id: string
        }
        Update: {
          approval_history?: Json
          completed_at?: string | null
          created_at?: string
          current_level?: number
          entity_id?: string
          entity_type?: string
          escalated_at?: string | null
          id?: string
          initiated_by?: string
          status?: string
          updated_at?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_instances_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflow_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      organization_public: {
        Row: {
          default_currency: string | null
          default_working_hours: number | null
          fiscal_year_start: number | null
          id: string | null
          logo_url: string | null
          name: string | null
          timezone: string | null
        }
        Insert: {
          default_currency?: string | null
          default_working_hours?: number | null
          fiscal_year_start?: number | null
          id?: string | null
          logo_url?: string | null
          name?: string | null
          timezone?: string | null
        }
        Update: {
          default_currency?: string | null
          default_working_hours?: number | null
          fiscal_year_start?: number | null
          id?: string | null
          logo_url?: string | null
          name?: string | null
          timezone?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_view_task_dependency: {
        Args: { _task_id: string; _user_id: string }
        Returns: boolean
      }
      get_my_permission_keys: { Args: never; Returns: string[] }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      insert_audit_log: {
        Args: {
          _action: string
          _detail?: Json
          _entity_id?: string
          _entity_type: string
          _user_id: string
        }
        Returns: undefined
      }
      is_chat_member: {
        Args: { _chat_group_id: string; _user_id: string }
        Returns: boolean
      }
      is_project_member: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "manager"
        | "developer"
        | "client"
        | "team_lead"
        | "super_admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "manager",
        "developer",
        "client",
        "team_lead",
        "super_admin",
      ],
    },
  },
} as const
