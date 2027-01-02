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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      api_keys: {
        Row: {
          company_id: string
          created_at: string
          created_by: string
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by: string
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          revoked_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
        }
        Relationships: []
      }
      asset_failure_events: {
        Row: {
          asset_id: string
          company_id: string
          created_at: string
          downtime_minutes: number | null
          failed_at: string
          id: string
          notes: string | null
          resolved_at: string | null
          root_cause: string | null
          severity: string
          updated_at: string
          work_order_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          company_id: string
          created_at?: string
          downtime_minutes?: number | null
          failed_at?: string
          id?: string
          notes?: string | null
          resolved_at?: string | null
          root_cause?: string | null
          severity?: string
          updated_at?: string
          work_order_id?: string | null
        }
        Update: {
          asset_id?: string
          company_id?: string
          created_at?: string
          downtime_minutes?: number | null
          failed_at?: string
          id?: string
          notes?: string | null
          resolved_at?: string | null
          root_cause?: string | null
          severity?: string
          updated_at?: string
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_failure_events_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_failure_events_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_failure_events_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_health_metrics: {
        Row: {
          asset_id: string
          company_id: string
          created_at: string
          id: string
          metric_type: string
          notes: string | null
          recorded_at: string
          source: string
          unit: string | null
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          company_id: string
          created_at?: string
          id?: string
          metric_type: string
          notes?: string | null
          recorded_at?: string
          source?: string
          unit?: string | null
          updated_at?: string
          value: number
        }
        Update: {
          asset_id?: string
          company_id?: string
          created_at?: string
          id?: string
          metric_type?: string
          notes?: string | null
          recorded_at?: string
          source?: string
          unit?: string | null
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "asset_health_metrics_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_health_metrics_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_meters: {
        Row: {
          asset_id: string
          company_id: string
          created_at: string
          current_reading: number
          id: string
          name: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          company_id: string
          created_at?: string
          current_reading?: number
          id?: string
          name: string
          unit?: string
          updated_at?: string
        }
        Update: {
          asset_id?: string
          company_id?: string
          created_at?: string
          current_reading?: number
          id?: string
          name?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_meters_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_meters_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_risk_score_runs: {
        Row: {
          actor_id: string | null
          company_id: string
          created_at: string
          duration_ms: number | null
          error_message: string | null
          id: string
          model_version: string
          snapshot: NonNullable<Json>
          status: string
          summary: NonNullable<Json>
          triggered_by: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          company_id: string
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          model_version?: string
          snapshot?: NonNullable<Json>
          status?: string
          summary?: NonNullable<Json>
          triggered_by: string
        }
        Update: {
          actor_id?: string | null
          company_id?: string
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          model_version?: string
          snapshot?: NonNullable<Json>
          status?: string
          summary?: NonNullable<Json>
          triggered_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_risk_score_runs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_risk_scores: {
        Row: {
          asset_id: string
          company_id: string
          computed_at: string
          contributing_factors: NonNullable<Json>
          created_at: string
          failure_probability: number
          id: string
          model_version: string
          predicted_failure_date: string | null
          recommended_action: string | null
          remaining_useful_life_days: number | null
          risk_level: string
          risk_score: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          company_id: string
          computed_at?: string
          contributing_factors?: NonNullable<Json>
          created_at?: string
          failure_probability?: number
          id?: string
          model_version?: string
          predicted_failure_date?: string | null
          recommended_action?: string | null
          remaining_useful_life_days?: number | null
          risk_level?: string
          risk_score?: number
          updated_at?: string
        }
        Update: {
          asset_id?: string
          company_id?: string
          computed_at?: string
          contributing_factors?: NonNullable<Json>
          created_at?: string
          failure_probability?: number
          id?: string
          model_version?: string
          predicted_failure_date?: string | null
          recommended_action?: string | null
          remaining_useful_life_days?: number | null
          risk_level?: string
          risk_score?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_risk_scores_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: true
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_risk_scores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          company_id: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          location: string | null
          location_id: string | null
          model: string | null
          name: string
          parent_id: string | null
          purchase_date: string | null
          serial_number: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          location_id?: string | null
          model?: string | null
          name: string
          parent_id?: string | null
          purchase_date?: string | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          location_id?: string | null
          model?: string | null
          name?: string
          parent_id?: string | null
          purchase_date?: string | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_asset_parent"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      attachment_audit_log: {
        Row: {
          action: string
          actor_id: string
          attachment_id: string | null
          company_id: string
          created_at: string
          details: NonNullable<Json>
          entity_id: string
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          attachment_id?: string | null
          company_id: string
          created_at?: string
          details?: NonNullable<Json>
          entity_id: string
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string
          attachment_id?: string | null
          company_id?: string
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      attachments: {
        Row: {
          caption: string | null
          company_id: string
          content_type: string | null
          created_at: string
          description: string | null
          entity_id: string
          entity_type: string
          file_name: string | null
          id: string
          size_bytes: number | null
          sort_order: number
          storage_path: string
          uploaded_by: string
          url: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          company_id: string
          content_type?: string | null
          created_at?: string
          description?: string | null
          entity_id: string
          entity_type: string
          file_name?: string | null
          id?: string
          size_bytes?: number | null
          sort_order?: number
          storage_path: string
          uploaded_by: string
          url: string
        }
        Update: {
          caption?: string | null
          company_id?: string
          content_type?: string | null
          created_at?: string
          description?: string | null
          entity_id?: string
          entity_type?: string
          file_name?: string | null
          id?: string
          size_bytes?: number | null
          sort_order?: number
          storage_path?: string
          uploaded_by?: string
          url?: string
        }
        Relationships: []
      }
      backlink_prospects: {
        Row: {
          authority: number | null
          company_id: string
          contact_email: string | null
          contact_name: string | null
          created_at: string
          created_by: string
          domain: string
          id: string
          notes: string | null
          status: string
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          authority?: number | null
          company_id: string
          contact_email?: string | null
          contact_name?: string | null
          created_at?: string
          created_by?: string
          domain: string
          id?: string
          notes?: string | null
          status?: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          authority?: number | null
          company_id?: string
          contact_email?: string | null
          contact_name?: string | null
          created_at?: string
          created_by?: string
          domain?: string
          id?: string
          notes?: string | null
          status?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      billing_checkout_authorizations: {
        Row: {
          company_id: string
          created_at: string
          environment: string
          expires_at: string
          id: string
          paddle_subscription_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          environment: string
          expires_at?: string
          id?: string
          paddle_subscription_id?: string | null
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          environment?: string
          expires_at?: string
          id?: string
          paddle_subscription_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_checkout_authorizations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          content_html: string | null
          content_markdown: string | null
          created_at: string | null
          faq_schema: Json | null
          hero_image_alt: string | null
          hero_image_url: string | null
          id: number
          infographic_url: string | null
          language: string | null
          meta_description: string | null
          meta_keywords: string | null
          published_at: string | null
          reading_time: number | null
          received_at: string | null
          slug: string
          tags: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          content_html?: string | null
          content_markdown?: string | null
          created_at?: string | null
          faq_schema?: Json | null
          hero_image_alt?: string | null
          hero_image_url?: string | null
          id: number
          infographic_url?: string | null
          language?: string | null
          meta_description?: string | null
          meta_keywords?: string | null
          published_at?: string | null
          reading_time?: number | null
          received_at?: string | null
          slug: string
          tags?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          content_html?: string | null
          content_markdown?: string | null
          created_at?: string | null
          faq_schema?: Json | null
          hero_image_alt?: string | null
          hero_image_url?: string | null
          id?: number
          infographic_url?: string | null
          language?: string | null
          meta_description?: string | null
          meta_keywords?: string | null
          published_at?: string | null
          reading_time?: number | null
          received_at?: string | null
          slug?: string
          tags?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      checklist_assets: {
        Row: {
          asset_id: string
          checklist_id: string
          created_at: string
          id: string
          start_offset_minutes: number
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          checklist_id: string
          created_at?: string
          id?: string
          start_offset_minutes?: number
        }
        Update: {
          asset_id?: string
          checklist_id?: string
          created_at?: string
          id?: string
          start_offset_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "checklist_assets_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_assets_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_items: {
        Row: {
          checklist_id: string
          created_at: string
          description: string | null
          id: string
          is_required: boolean
          item_type: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          checklist_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_required?: boolean
          item_type?: string
          sort_order?: number
          title: string
        }
        Update: {
          checklist_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_required?: boolean
          item_type?: string
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_items_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_meter_rules: {
        Row: {
          checklist_id: string
          company_id: string
          created_at: string
          interval_units: number
          last_service_reading: number
          meter_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checklist_id: string
          company_id: string
          created_at?: string
          interval_units: number
          last_service_reading?: number
          meter_id: string
          updated_at?: string
        }
        Update: {
          checklist_id?: string
          company_id?: string
          created_at?: string
          interval_units?: number
          last_service_reading?: number
          meter_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_meter_rules_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: true
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_meter_rules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_meter_rules_meter_id_fkey"
            columns: ["meter_id"]
            isOneToOne: false
            referencedRelation: "asset_meters"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_schedules: {
        Row: {
          checklist_id: string
          created_at: string
          id: string
          last_submitted_at: string | null
          next_due_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checklist_id: string
          created_at?: string
          id?: string
          last_submitted_at?: string | null
          next_due_at?: string | null
          updated_at?: string
        }
        Update: {
          checklist_id?: string
          created_at?: string
          id?: string
          last_submitted_at?: string | null
          next_due_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_schedules_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: true
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_submission_items: {
        Row: {
          asset_id: string | null
          checklist_item_id: string
          created_at: string
          id: string
          is_checked: boolean | null
          notes: string | null
          response_value: string | null
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          checklist_item_id: string
          created_at?: string
          id?: string
          is_checked?: boolean | null
          notes?: string | null
          response_value?: string | null
          submission_id: string
        }
        Update: {
          asset_id?: string | null
          checklist_item_id?: string
          created_at?: string
          id?: string
          is_checked?: boolean | null
          notes?: string | null
          response_value?: string | null
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_submission_items_checklist_item_id_fkey"
            columns: ["checklist_item_id"]
            isOneToOne: false
            referencedRelation: "checklist_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_submission_items_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "checklist_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_submissions: {
        Row: {
          checklist_id: string
          id: string
          notes: string | null
          status: string
          submitted_at: string
          submitted_by: string
        }
        ComputedFields: never
        Insert: {
          checklist_id: string
          id?: string
          notes?: string | null
          status?: string
          submitted_at?: string
          submitted_by: string
        }
        Update: {
          checklist_id?: string
          id?: string
          notes?: string | null
          status?: string
          submitted_at?: string
          submitted_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_submissions_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      checklists: {
        Row: {
          company_id: string
          created_at: string
          created_by: string
          description: string | null
          frequency: string | null
          id: string
          is_active: boolean
          name: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by: string
          description?: string | null
          frequency?: string | null
          id?: string
          is_active?: boolean
          name: string
          type?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          frequency?: string | null
          id?: string
          is_active?: boolean
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          industry: string | null
          logo: string | null
          name: string
          phone: string | null
          public_slug: string | null
          state: string | null
          temp_max_c: number | null
          temp_min_c: number | null
          temp_unit: string
          timezone: string
          updated_at: string
          weather_alerts_enabled: boolean
          website: string | null
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          logo?: string | null
          name: string
          phone?: string | null
          public_slug?: string | null
          state?: string | null
          temp_max_c?: number | null
          temp_min_c?: number | null
          temp_unit?: string
          timezone?: string
          updated_at?: string
          weather_alerts_enabled?: boolean
          website?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          logo?: string | null
          name?: string
          phone?: string | null
          public_slug?: string | null
          state?: string | null
          temp_max_c?: number | null
          temp_min_c?: number | null
          temp_unit?: string
          timezone?: string
          updated_at?: string
          weather_alerts_enabled?: boolean
          website?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      daily_logs: {
        Row: {
          company_id: string | null
          created_at: string
          date: string
          equipment_readings: Json | null
          id: string
          incidents: Json | null
          notes: string | null
          shift_end: string | null
          shift_start: string | null
          tasks: Json | null
          technician: string | null
          updated_at: string
          user_id: string
          weather_conditions: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          date: string
          equipment_readings?: Json | null
          id?: string
          incidents?: Json | null
          notes?: string | null
          shift_end?: string | null
          shift_start?: string | null
          tasks?: Json | null
          technician?: string | null
          updated_at?: string
          user_id: string
          weather_conditions?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          date?: string
          equipment_readings?: Json | null
          id?: string
          incidents?: Json | null
          notes?: string | null
          shift_end?: string | null
          shift_start?: string | null
          tasks?: Json | null
          technician?: string | null
          updated_at?: string
          user_id?: string
          weather_conditions?: string | null
        }
        Relationships: []
      }
      device_tokens: {
        Row: {
          created_at: string
          device_type: string
          id: string
          last_used_at: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_type: string
          id?: string
          last_used_at?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_type?: string
          id?: string
          last_used_at?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      email_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          occurred_at: string
          provider_message_id: string
          raw: Json | null
          recipient_email: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          occurred_at?: string
          provider_message_id: string
          raw?: Json | null
          recipient_email?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          occurred_at?: string
          provider_message_id?: string
          raw?: Json | null
          recipient_email?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      energy_ingest_tokens: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          last_used_at: string | null
          rate_count: number
          rate_window_start: string | null
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_used_at?: string | null
          rate_count?: number
          rate_window_start?: string | null
          token?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_used_at?: string | null
          rate_count?: number
          rate_window_start?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "energy_ingest_tokens_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      energy_readings: {
        Row: {
          asset_id: string | null
          company_id: string
          cost: number | null
          created_at: string
          created_by: string | null
          currency: string
          external_id: string | null
          id: string
          kwh: number
          meter_label: string | null
          notes: string | null
          reading_date: string
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          company_id: string
          cost?: number | null
          created_at?: string
          created_by?: string | null
          currency?: string
          external_id?: string | null
          id?: string
          kwh: number
          meter_label?: string | null
          notes?: string | null
          reading_date?: string
          source?: string
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          company_id?: string
          cost?: number | null
          created_at?: string
          created_by?: string | null
          currency?: string
          external_id?: string | null
          id?: string
          kwh?: number
          meter_label?: string | null
          notes?: string | null
          reading_date?: string
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "energy_readings_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "energy_readings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      floor_plan_markers: {
        Row: {
          asset_id: string | null
          company_id: string
          created_at: string
          floor_plan_id: string
          id: string
          label: string | null
          updated_at: string
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          company_id: string
          created_at?: string
          floor_plan_id: string
          id?: string
          label?: string | null
          updated_at?: string
          x?: number
          y?: number
        }
        Update: {
          asset_id?: string | null
          company_id?: string
          created_at?: string
          floor_plan_id?: string
          id?: string
          label?: string | null
          updated_at?: string
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "floor_plan_markers_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "floor_plan_markers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "floor_plan_markers_floor_plan_id_fkey"
            columns: ["floor_plan_id"]
            isOneToOne: false
            referencedRelation: "floor_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      floor_plans: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          storage_path: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "floor_plans_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      google_ads_connections: {
        Row: {
          access_token: string | null
          account_descriptive_name: string | null
          company_id: string | null
          connected_by: string
          created_at: string
          customer_id: string | null
          id: string
          login_customer_id: string | null
          refresh_token: string
          scope: string | null
          token_expires_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          account_descriptive_name?: string | null
          company_id?: string | null
          connected_by: string
          created_at?: string
          customer_id?: string | null
          id?: string
          login_customer_id?: string | null
          refresh_token: string
          scope?: string | null
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          account_descriptive_name?: string | null
          company_id?: string | null
          connected_by?: string
          created_at?: string
          customer_id?: string | null
          id?: string
          login_customer_id?: string | null
          refresh_token?: string
          scope?: string | null
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      google_ads_oauth_states: {
        Row: {
          created_at: string
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          state: string
          user_id: string
        }
        Update: {
          created_at?: string
          state?: string
          user_id?: string
        }
        Relationships: []
      }
      google_analytics_connections: {
        Row: {
          access_token: string | null
          account_display_name: string | null
          company_id: string | null
          connected_by: string
          created_at: string
          id: string
          property_display_name: string | null
          property_id: string | null
          refresh_token: string
          scope: string | null
          token_expires_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          account_display_name?: string | null
          company_id?: string | null
          connected_by: string
          created_at?: string
          id?: string
          property_display_name?: string | null
          property_id?: string | null
          refresh_token: string
          scope?: string | null
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          account_display_name?: string | null
          company_id?: string | null
          connected_by?: string
          created_at?: string
          id?: string
          property_display_name?: string | null
          property_id?: string | null
          refresh_token?: string
          scope?: string | null
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      google_analytics_oauth_states: {
        Row: {
          created_at: string
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          state: string
          user_id: string
        }
        Update: {
          created_at?: string
          state?: string
          user_id?: string
        }
        Relationships: []
      }
      locations: {
        Row: {
          company_id: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          latitude: number | null
          longitude: number | null
          name: string
          parent_id: string | null
          updated_at: string
          weather_alerts_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          latitude?: number | null
          longitude?: number | null
          name: string
          parent_id?: string | null
          updated_at?: string
          weather_alerts_enabled?: boolean
        }
        Update: {
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          parent_id?: string | null
          updated_at?: string
          weather_alerts_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "locations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locations_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      lubricant_assets: {
        Row: {
          asset_id: string
          company_id: string
          created_at: string
          lubricant_id: string
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          company_id: string
          created_at?: string
          lubricant_id: string
        }
        Update: {
          asset_id?: string
          company_id?: string
          created_at?: string
          lubricant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lubricant_assets_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_assets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_assets_lubricant_id_fkey"
            columns: ["lubricant_id"]
            isOneToOne: false
            referencedRelation: "lubricants"
            referencedColumns: ["id"]
          },
        ]
      }
      lubricant_checklists: {
        Row: {
          checklist_id: string
          company_id: string
          created_at: string
          lubricant_id: string
        }
        ComputedFields: never
        Insert: {
          checklist_id: string
          company_id: string
          created_at?: string
          lubricant_id: string
        }
        Update: {
          checklist_id?: string
          company_id?: string
          created_at?: string
          lubricant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lubricant_checklists_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_checklists_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_checklists_lubricant_id_fkey"
            columns: ["lubricant_id"]
            isOneToOne: false
            referencedRelation: "lubricants"
            referencedColumns: ["id"]
          },
        ]
      }
      lubricant_stock_adjustments: {
        Row: {
          adjustment_type: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          lubricant_id: string
          notes: string | null
          quantity_after: number
          quantity_before: number
          quantity_delta: number
        }
        ComputedFields: never
        Insert: {
          adjustment_type: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          lubricant_id: string
          notes?: string | null
          quantity_after: number
          quantity_before: number
          quantity_delta: number
        }
        Update: {
          adjustment_type?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          lubricant_id?: string
          notes?: string | null
          quantity_after?: number
          quantity_before?: number
          quantity_delta?: number
        }
        Relationships: [
          {
            foreignKeyName: "lubricant_stock_adjustments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_stock_adjustments_lubricant_id_fkey"
            columns: ["lubricant_id"]
            isOneToOne: false
            referencedRelation: "lubricants"
            referencedColumns: ["id"]
          },
        ]
      }
      lubricant_usage_logs: {
        Row: {
          asset_id: string | null
          checklist_id: string | null
          checklist_submission_id: string | null
          company_id: string
          id: string
          lubricant_id: string
          notes: string | null
          quantity: number
          used_at: string
          used_by: string | null
          work_order_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          checklist_id?: string | null
          checklist_submission_id?: string | null
          company_id: string
          id?: string
          lubricant_id: string
          notes?: string | null
          quantity: number
          used_at?: string
          used_by?: string | null
          work_order_id?: string | null
        }
        Update: {
          asset_id?: string | null
          checklist_id?: string | null
          checklist_submission_id?: string | null
          company_id?: string
          id?: string
          lubricant_id?: string
          notes?: string | null
          quantity?: number
          used_at?: string
          used_by?: string | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lubricant_usage_logs_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_usage_logs_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_usage_logs_checklist_submission_id_fkey"
            columns: ["checklist_submission_id"]
            isOneToOne: false
            referencedRelation: "checklist_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_usage_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_usage_logs_lubricant_id_fkey"
            columns: ["lubricant_id"]
            isOneToOne: false
            referencedRelation: "lubricants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubricant_usage_logs_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      lubricants: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          lubricant_type: string | null
          manufacturer: string | null
          name: string
          notes: string | null
          quantity_on_hand: number
          reorder_level: number
          unit_of_measure: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          lubricant_type?: string | null
          manufacturer?: string | null
          name: string
          notes?: string | null
          quantity_on_hand?: number
          reorder_level?: number
          unit_of_measure?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          lubricant_type?: string | null
          manufacturer?: string | null
          name?: string
          notes?: string | null
          quantity_on_hand?: number
          reorder_level?: number
          unit_of_measure?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lubricants_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_codes: {
        Row: {
          code: string
          code_type: string
          company_id: string
          created_at: string
          description: string | null
          id: string
          label: string
        }
        ComputedFields: never
        Insert: {
          code: string
          code_type: string
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          label: string
        }
        Update: {
          code?: string
          code_type?: string
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          label?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_codes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_costs: {
        Row: {
          amount: number
          asset_id: string | null
          category: string
          company_id: string
          created_at: string
          created_by: string | null
          currency: string
          description: string | null
          id: string
          incurred_at: string
          maintenance_type: string
          updated_at: string
          work_order_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          asset_id?: string | null
          category?: string
          company_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          id?: string
          incurred_at?: string
          maintenance_type?: string
          updated_at?: string
          work_order_id?: string | null
        }
        Update: {
          amount?: number
          asset_id?: string | null
          category?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          id?: string
          incurred_at?: string
          maintenance_type?: string
          updated_at?: string
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_costs_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_costs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_costs_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_leads: {
        Row: {
          company: string | null
          created_at: string
          email: string
          id: string
          message: string | null
          name: string
          phone: string | null
          source_slug: string | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          id?: string
          message?: string | null
          name: string
          phone?: string | null
          source_slug?: string | null
          source_url?: string | null
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string | null
          name?: string
          phone?: string | null
          source_slug?: string | null
          source_url?: string | null
        }
        Relationships: []
      }
      marketing_page_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
          page_slug: string
          page_url: string | null
          referrer: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          page_slug: string
          page_url?: string | null
          referrer?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          page_slug?: string
          page_url?: string | null
          referrer?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read: boolean
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          read?: boolean
          recipient_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read?: boolean
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      meter_readings: {
        Row: {
          company_id: string
          id: string
          meter_id: string
          notes: string | null
          reading_value: number
          recorded_at: string
          recorded_by: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          id?: string
          meter_id: string
          notes?: string | null
          reading_value: number
          recorded_at?: string
          recorded_by?: string | null
        }
        Update: {
          company_id?: string
          id?: string
          meter_id?: string
          notes?: string | null
          reading_value?: number
          recorded_at?: string
          recorded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meter_readings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meter_readings_meter_id_fkey"
            columns: ["meter_id"]
            isOneToOne: false
            referencedRelation: "asset_meters"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_dispatch_log: {
        Row: {
          event_type: string
          id: string
          recipient_id: string
          reference_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          event_type: string
          id?: string
          recipient_id: string
          reference_id: string
          sent_at?: string
        }
        Update: {
          event_type?: string
          id?: string
          recipient_id?: string
          reference_id?: string
          sent_at?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          created_at: string
          digest_frequency: string
          email_address: string | null
          email_enabled: boolean
          id: string
          phone_number: string | null
          push_enabled: boolean
          sms_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          digest_frequency?: string
          email_address?: string | null
          email_enabled?: boolean
          id?: string
          phone_number?: string | null
          push_enabled?: boolean
          sms_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          digest_frequency?: string
          email_address?: string | null
          email_enabled?: boolean
          id?: string
          phone_number?: string | null
          push_enabled?: boolean
          sms_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          company_id: string | null
          created_at: string
          event_type: string | null
          id: string
          provider_message_id: string | null
          read: boolean
          reference_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          company_id?: string | null
          created_at?: string
          event_type?: string | null
          id?: string
          provider_message_id?: string | null
          read?: boolean
          reference_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          company_id?: string | null
          created_at?: string
          event_type?: string | null
          id?: string
          provider_message_id?: string | null
          read?: boolean
          reference_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      onboarding_documents: {
        Row: {
          company_id: string
          created_at: string
          doc_kind: string
          file_name: string
          id: string
          mime_type: string | null
          notes: string | null
          size_bytes: number | null
          status: string
          storage_path: string
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          doc_kind?: string
          file_name: string
          id?: string
          mime_type?: string | null
          notes?: string | null
          size_bytes?: number | null
          status?: string
          storage_path: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          doc_kind?: string
          file_name?: string
          id?: string
          mime_type?: string | null
          notes?: string | null
          size_bytes?: number | null
          status?: string
          storage_path?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_documents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_profiles: {
        Row: {
          company_id: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          goals: string[]
          id: string
          industry: string | null
          plan: NonNullable<Json>
          team_size: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          goals?: string[]
          id?: string
          industry?: string | null
          plan?: NonNullable<Json>
          team_size?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          goals?: string[]
          id?: string
          industry?: string | null
          plan?: NonNullable<Json>
          team_size?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_progress: {
        Row: {
          checklist_dismissed: boolean
          company_id: string
          created_at: string
          id: string
          tasks_completed: NonNullable<Json>
          tour_complete: boolean
          updated_at: string
          user_id: string
          wizard_complete: boolean
          wizard_step: number
        }
        ComputedFields: never
        Insert: {
          checklist_dismissed?: boolean
          company_id: string
          created_at?: string
          id?: string
          tasks_completed?: NonNullable<Json>
          tour_complete?: boolean
          updated_at?: string
          user_id: string
          wizard_complete?: boolean
          wizard_step?: number
        }
        Update: {
          checklist_dismissed?: boolean
          company_id?: string
          created_at?: string
          id?: string
          tasks_completed?: NonNullable<Json>
          tour_complete?: boolean
          updated_at?: string
          user_id?: string
          wizard_complete?: boolean
          wizard_step?: number
        }
        Relationships: []
      }
      organization_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string
          organization_id: string
          role: string
          status: string
          token: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by: string
          organization_id: string
          role?: string
          status?: string
          token?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string
          organization_id?: string
          role?: string
          status?: string
          token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      part_assets: {
        Row: {
          asset_id: string
          company_id: string
          created_at: string
          part_id: string
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          company_id: string
          created_at?: string
          part_id: string
        }
        Update: {
          asset_id?: string
          company_id?: string
          created_at?: string
          part_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "part_assets_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_assets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_assets_part_id_fkey"
            columns: ["part_id"]
            isOneToOne: false
            referencedRelation: "parts"
            referencedColumns: ["id"]
          },
        ]
      }
      part_stock_adjustments: {
        Row: {
          adjustment_type: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          part_id: string
          quantity_after: number
          quantity_before: number
          quantity_delta: number
        }
        ComputedFields: never
        Insert: {
          adjustment_type: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          part_id: string
          quantity_after: number
          quantity_before: number
          quantity_delta: number
        }
        Update: {
          adjustment_type?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          part_id?: string
          quantity_after?: number
          quantity_before?: number
          quantity_delta?: number
        }
        Relationships: [
          {
            foreignKeyName: "part_stock_adjustments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_stock_adjustments_part_id_fkey"
            columns: ["part_id"]
            isOneToOne: false
            referencedRelation: "parts"
            referencedColumns: ["id"]
          },
        ]
      }
      part_usage_logs: {
        Row: {
          asset_id: string | null
          company_id: string
          id: string
          notes: string | null
          part_id: string
          quantity: number
          used_at: string
          used_by: string | null
          work_order_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          company_id: string
          id?: string
          notes?: string | null
          part_id: string
          quantity: number
          used_at?: string
          used_by?: string | null
          work_order_id?: string | null
        }
        Update: {
          asset_id?: string | null
          company_id?: string
          id?: string
          notes?: string | null
          part_id?: string
          quantity?: number
          used_at?: string
          used_by?: string | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "part_usage_logs_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_usage_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_usage_logs_part_id_fkey"
            columns: ["part_id"]
            isOneToOne: false
            referencedRelation: "parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_usage_logs_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      parts: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          manufacturer: string | null
          min_quantity: number
          name: string
          notes: string | null
          part_number: string | null
          quantity_on_hand: number
          unit_of_measure: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          manufacturer?: string | null
          min_quantity?: number
          name: string
          notes?: string | null
          part_number?: string | null
          quantity_on_hand?: number
          unit_of_measure?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          manufacturer?: string | null
          min_quantity?: number
          name?: string
          notes?: string | null
          part_number?: string | null
          quantity_on_hand?: number
          unit_of_measure?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "parts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: string
          avatar_url: string | null
          company_id: string | null
          company_name: string | null
          created_at: string
          email: string
          first_name: string | null
          id: string
          last_name: string | null
          phone_number: string | null
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          avatar_url?: string | null
          company_id?: string | null
          company_name?: string | null
          created_at?: string
          email: string
          first_name?: string | null
          id: string
          last_name?: string | null
          phone_number?: string | null
          role?: string
          updated_at?: string
        }
        Update: {
          account_type?: string
          avatar_url?: string | null
          company_id?: string | null
          company_name?: string | null
          created_at?: string
          email?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone_number?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      public_request_authorizations: {
        Row: {
          company_id: string
          created_at: string
          expires_at: string
          id: string
          upload_prefix: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          expires_at?: string
          id?: string
          upload_prefix: string
          used_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          upload_prefix?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_request_authorizations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      public_request_triage: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          category: string | null
          company_id: string
          created_at: string
          error_message: string | null
          id: string
          model_version: string | null
          reasoning: string | null
          request_id: string
          status: string
          suggested_assignee_role: string | null
          summary: string | null
          updated_at: string
          urgency: string | null
          work_order_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          category?: string | null
          company_id: string
          created_at?: string
          error_message?: string | null
          id?: string
          model_version?: string | null
          reasoning?: string | null
          request_id: string
          status?: string
          suggested_assignee_role?: string | null
          summary?: string | null
          updated_at?: string
          urgency?: string | null
          work_order_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          category?: string | null
          company_id?: string
          created_at?: string
          error_message?: string | null
          id?: string
          model_version?: string | null
          reasoning?: string | null
          request_id?: string
          status?: string
          suggested_assignee_role?: string | null
          summary?: string | null
          updated_at?: string
          urgency?: string | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_request_triage_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "public_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      public_requests: {
        Row: {
          company_id: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          description: string
          id: string
          location_text: string | null
          photos: NonNullable<Json>
          status: string
          submitter_ip: string | null
          title: string
          type: string
          updated_at: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string
          id?: string
          location_text?: string | null
          photos?: NonNullable<Json>
          status?: string
          submitter_ip?: string | null
          title: string
          type?: string
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          company_id?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string
          id?: string
          location_text?: string | null
          photos?: NonNullable<Json>
          status?: string
          submitter_ip?: string | null
          title?: string
          type?: string
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      purchase_order_lines: {
        Row: {
          company_id: string
          description: string
          id: string
          part_id: string | null
          purchase_order_id: string
          qty_received: number
          quantity: number
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          description: string
          id?: string
          part_id?: string | null
          purchase_order_id: string
          qty_received?: number
          quantity: number
          unit_cost?: number
        }
        Update: {
          company_id?: string
          description?: string
          id?: string
          part_id?: string | null
          purchase_order_id?: string
          qty_received?: number
          quantity?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_lines_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_lines_part_id_fkey"
            columns: ["part_id"]
            isOneToOne: false
            referencedRelation: "parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_lines_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          request_id: string | null
          status: string
          subtotal: number
          tax_amount: number
          tax_rate_percent: number
          total: number
          vendor_id: string | null
          vendor_name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          request_id?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_rate_percent?: number
          total?: number
          vendor_id?: string | null
          vendor_name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          request_id?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_rate_percent?: number
          total?: number
          vendor_id?: string | null
          vendor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "purchase_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_requests: {
        Row: {
          company_id: string
          created_at: string
          id: string
          notes: string | null
          requested_by: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          notes?: string | null
          requested_by?: string | null
          status?: string
          title: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          requested_by?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      self_healing_actions: {
        Row: {
          action: string
          after: Json | null
          before: Json | null
          company_id: string
          created_at: string
          details: string | null
          entity_id: string | null
          entity_type: string
          healer: string
          id: string
          requires_review: boolean
          reviewed_at: string | null
          reviewed_by: string | null
          run_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          after?: Json | null
          before?: Json | null
          company_id: string
          created_at?: string
          details?: string | null
          entity_id?: string | null
          entity_type: string
          healer: string
          id?: string
          requires_review?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_id: string
        }
        Update: {
          action?: string
          after?: Json | null
          before?: Json | null
          company_id?: string
          created_at?: string
          details?: string | null
          entity_id?: string | null
          entity_type?: string
          healer?: string
          id?: string
          requires_review?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "self_healing_actions_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "self_healing_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      self_healing_runs: {
        Row: {
          actor_id: string | null
          company_id: string
          created_at: string
          duration_ms: number | null
          error_message: string | null
          fixed: number
          flagged: number
          healer: string
          id: string
          scanned: number
          snapshot: NonNullable<Json>
          status: string
          triggered_by: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          company_id: string
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          fixed?: number
          flagged?: number
          healer: string
          id?: string
          scanned?: number
          snapshot?: NonNullable<Json>
          status?: string
          triggered_by?: string
        }
        Update: {
          actor_id?: string | null
          company_id?: string
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          fixed?: number
          flagged?: number
          healer?: string
          id?: string
          scanned?: number
          snapshot?: NonNullable<Json>
          status?: string
          triggered_by?: string
        }
        Relationships: []
      }
      self_healing_settings: {
        Row: {
          ai_triage_enabled: boolean
          company_id: string
          created_at: string
          data_integrity_enabled: boolean
          risk_scoring_enabled: boolean
          updated_at: string
          work_orders_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          ai_triage_enabled?: boolean
          company_id: string
          created_at?: string
          data_integrity_enabled?: boolean
          risk_scoring_enabled?: boolean
          updated_at?: string
          work_orders_enabled?: boolean
        }
        Update: {
          ai_triage_enabled?: boolean
          company_id?: string
          created_at?: string
          data_integrity_enabled?: boolean
          risk_scoring_enabled?: boolean
          updated_at?: string
          work_orders_enabled?: boolean
        }
        Relationships: []
      }
      signup_reminders_sent: {
        Row: {
          sent_at: string
          stage: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          sent_at?: string
          stage: string
          user_id: string
        }
        Update: {
          sent_at?: string
          stage?: string
          user_id?: string
        }
        Relationships: []
      }
      sms_optins: {
        Row: {
          consent: boolean
          created_at: string
          id: string
          ip_address: string | null
          phone_number: string
          source: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          consent?: boolean
          created_at?: string
          id?: string
          ip_address?: string | null
          phone_number: string
          source?: string | null
          user_agent?: string | null
        }
        Update: {
          consent?: boolean
          created_at?: string
          id?: string
          ip_address?: string | null
          phone_number?: string
          source?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          billing_interval: Database["public"]["Enums"]["billing_interval"]
          cancel_at_period_end: boolean
          company_id: string
          created_at: string
          current_period_end: string | null
          environment: string
          id: string
          included_seats: number
          paddle_customer_id: string | null
          paddle_price_id: string | null
          paddle_product_id: string | null
          paddle_subscription_id: string | null
          paid_seats: number
          status: Database["public"]["Enums"]["subscription_status"]
          tier: Database["public"]["Enums"]["subscription_tier"]
          trial_ends_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: Database["public"]["Enums"]["billing_interval"]
          cancel_at_period_end?: boolean
          company_id: string
          created_at?: string
          current_period_end?: string | null
          environment?: string
          id?: string
          included_seats?: number
          paddle_customer_id?: string | null
          paddle_price_id?: string | null
          paddle_product_id?: string | null
          paddle_subscription_id?: string | null
          paid_seats?: number
          status?: Database["public"]["Enums"]["subscription_status"]
          tier?: Database["public"]["Enums"]["subscription_tier"]
          trial_ends_at?: string | null
          updated_at?: string
        }
        Update: {
          billing_interval?: Database["public"]["Enums"]["billing_interval"]
          cancel_at_period_end?: boolean
          company_id?: string
          created_at?: string
          current_period_end?: string | null
          environment?: string
          id?: string
          included_seats?: number
          paddle_customer_id?: string | null
          paddle_price_id?: string | null
          paddle_product_id?: string | null
          paddle_subscription_id?: string | null
          paid_seats?: number
          status?: Database["public"]["Enums"]["subscription_status"]
          tier?: Database["public"]["Enums"]["subscription_tier"]
          trial_ends_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          asset_categories: Json | null
          company_info: Json | null
          created_at: string | null
          dashboard_customization: Json | null
          id: string
          integrations: Json | null
          locations: Json | null
          maintenance_schedules: Json | null
          notifications: Json | null
          setup_completed: boolean | null
          updated_at: string | null
          user_id: string | null
          user_roles: Json | null
        }
        ComputedFields: never
        Insert: {
          asset_categories?: Json | null
          company_info?: Json | null
          created_at?: string | null
          dashboard_customization?: Json | null
          id?: string
          integrations?: Json | null
          locations?: Json | null
          maintenance_schedules?: Json | null
          notifications?: Json | null
          setup_completed?: boolean | null
          updated_at?: string | null
          user_id?: string | null
          user_roles?: Json | null
        }
        Update: {
          asset_categories?: Json | null
          company_info?: Json | null
          created_at?: string | null
          dashboard_customization?: Json | null
          id?: string
          integrations?: Json | null
          locations?: Json | null
          maintenance_schedules?: Json | null
          notifications?: Json | null
          setup_completed?: boolean | null
          updated_at?: string | null
          user_id?: string | null
          user_roles?: Json | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sessions: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          session_data: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          session_data?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          session_data?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          created_at: string
          dashboard_layout: string | null
          display_settings: Json | null
          id: string
          notification_preferences: Json | null
          setup_completed: boolean | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dashboard_layout?: string | null
          display_settings?: Json | null
          id?: string
          notification_preferences?: Json | null
          setup_completed?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dashboard_layout?: string | null
          display_settings?: Json | null
          id?: string
          notification_preferences?: Json | null
          setup_completed?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vendor_assets: {
        Row: {
          asset_id: string
          created_at: string
          id: string
          notes: string | null
          relationship_type: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          created_at?: string
          id?: string
          notes?: string | null
          relationship_type?: string
          vendor_id: string
        }
        Update: {
          asset_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          relationship_type?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_assets_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_assets_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_contracts: {
        Row: {
          contract_number: string | null
          contract_type: string
          contract_value: number | null
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          start_date: string | null
          status: string
          terms: string | null
          title: string
          updated_at: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          contract_number?: string | null
          contract_type?: string
          contract_value?: number | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: string
          terms?: string | null
          title: string
          updated_at?: string
          vendor_id: string
        }
        Update: {
          contract_number?: string | null
          contract_type?: string
          contract_value?: number | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: string
          terms?: string | null
          title?: string
          updated_at?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_contracts_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          address: string | null
          city: string | null
          company_id: string | null
          contact_person: string | null
          contact_title: string | null
          created_at: string
          description: string | null
          email: string | null
          id: string
          name: string
          phone: string | null
          rating: number | null
          state: string | null
          status: string
          updated_at: string
          vendor_type: string
          website: string | null
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          company_id?: string | null
          contact_person?: string | null
          contact_title?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          rating?: number | null
          state?: string | null
          status?: string
          updated_at?: string
          vendor_type?: string
          website?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          company_id?: string | null
          contact_person?: string | null
          contact_title?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          rating?: number | null
          state?: string | null
          status?: string
          updated_at?: string
          vendor_type?: string
          website?: string | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      weather_alert_state: {
        Row: {
          company_id: string
          last_alert_at: string | null
          last_kind: string
          last_temperature_c: number | null
          location_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          last_alert_at?: string | null
          last_kind?: string
          last_temperature_c?: number | null
          location_id: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          last_alert_at?: string | null
          last_kind?: string
          last_temperature_c?: number | null
          location_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      weather_readings: {
        Row: {
          company_id: string
          fetched_at: string
          id: string
          location_id: string
          raw: Json | null
          temperature_c: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          fetched_at?: string
          id?: string
          location_id: string
          raw?: Json | null
          temperature_c: number
        }
        Update: {
          company_id?: string
          fetched_at?: string
          id?: string
          location_id?: string
          raw?: Json | null
          temperature_c?: number
        }
        Relationships: []
      }
      work_order_comments: {
        Row: {
          comment: string
          created_at: string
          id: string
          user_id: string
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          id?: string
          user_id: string
          work_order_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          user_id?: string
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_comments_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_orders: {
        Row: {
          asset_id: string | null
          assigned_to: string | null
          company_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          description: string
          downtime_code_id: string | null
          downtime_minutes: number | null
          due_date: string | null
          failure_code_id: string | null
          id: string
          priority: Database["public"]["Enums"]["work_order_priority"]
          status: Database["public"]["Enums"]["work_order_status"]
          title: string
          updated_at: string
          vendor_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          assigned_to?: string | null
          company_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by: string
          description: string
          downtime_code_id?: string | null
          downtime_minutes?: number | null
          due_date?: string | null
          failure_code_id?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["work_order_priority"]
          status?: Database["public"]["Enums"]["work_order_status"]
          title: string
          updated_at?: string
          vendor_id?: string | null
        }
        Update: {
          asset_id?: string | null
          assigned_to?: string | null
          company_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          description?: string
          downtime_code_id?: string | null
          downtime_minutes?: number | null
          due_date?: string | null
          failure_code_id?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["work_order_priority"]
          status?: Database["public"]["Enums"]["work_order_status"]
          title?: string
          updated_at?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_orders_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_downtime_code_id_fkey"
            columns: ["downtime_code_id"]
            isOneToOne: false
            referencedRelation: "maintenance_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_failure_code_id_fkey"
            columns: ["failure_code_id"]
            isOneToOne: false
            referencedRelation: "maintenance_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: {
        Args: {
          _first_name?: string
          _last_name?: string
          _phone?: string
          _token: string
        }
        Returns: Json
      }
      adjust_lubricant_stock: {
        Args: {
          _adjustment_type: string
          _lubricant_id: string
          _notes?: string
          _quantity_delta: number
        }
        Returns: {
          adjustment_type: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          lubricant_id: string
          notes: string | null
          quantity_after: number
          quantity_before: number
          quantity_delta: number
        }
        SetofOptions: {
          from: "*"
          to: "lubricant_stock_adjustments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      adjust_part_stock: {
        Args: {
          _adjustment_type: string
          _notes?: string
          _part_id: string
          _quantity_delta: number
        }
        Returns: {
          adjustment_type: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          part_id: string
          quantity_after: number
          quantity_before: number
          quantity_delta: number
        }
        SetofOptions: {
          from: "*"
          to: "part_stock_adjustments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      call_internal_function: {
        Args: { _body?: Json; _name: string }
        Returns: number
      }
      can_approve_purchases: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      claim_internal_call: {
        Args: { _function_name: string; _ticket: string }
        Returns: boolean
      }
      company_within_limit: { Args: { _resource: string }; Returns: boolean }
      company_within_limit_for: {
        Args: { _company: string; _resource: string }
        Returns: boolean
      }
      complete_owner_onboarding: {
        Args: {
          _company_name: string
          _first_name?: string
          _last_name?: string
          _phone?: string
        }
        Returns: Json
      }
      complete_owner_onboarding_with_timezone: {
        Args: {
          _company_name: string
          _first_name?: string
          _last_name?: string
          _phone?: string
          _timezone?: string
        }
        Returns: Json
      }
      complete_personal_onboarding: {
        Args: { _first_name?: string; _last_name?: string; _phone?: string }
        Returns: Json
      }
      consume_energy_ingest_token: {
        Args: {
          _max_per_window?: number
          _token: string
          _window_seconds?: number
        }
        Returns: {
          allowed: boolean
          company_id: string
        }[]
      }
      create_pm_work_orders_from_preview: {
        Args: { _items: Json }
        Returns: number
      }
      create_public_request_from_authorization: {
        Args: {
          _authorization_id: string
          _contact_email: string
          _contact_name: string
          _contact_phone: string
          _description: string
          _location_text: string
          _photo_paths: Json
          _storage_base_url: string
          _title: string
          _type: string
          _user_agent: string
        }
        Returns: Json
      }
      dispatch_notification_event: {
        Args: { _event_type: string; _payload: Json }
        Returns: undefined
      }
      get_company_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          company_id: string
          company_name: string
          created_at: string
          email: string
          first_name: string
          id: string
          last_name: string
          role: string
          updated_at: string
        }[]
      }
      get_company_subscription: {
        Args: Record<PropertyKey, never>
        Returns: {
          asset_limit: number
          billing_interval: Database["public"]["Enums"]["billing_interval"]
          cancel_at_period_end: boolean
          current_period_end: string
          included_seats: number
          is_active: boolean
          paid_seats: number
          status: Database["public"]["Enums"]["subscription_status"]
          tier: Database["public"]["Enums"]["subscription_tier"]
          total_seats: number
          trial_ends_at: string
          work_order_limit: number
        }[]
      }
      get_google_ads_connection_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_descriptive_name: string
          company_id: string
          connected_by: string
          created_at: string
          customer_id: string
          id: string
          login_customer_id: string
          scope: string
          token_expires_at: string
          updated_at: string
        }[]
      }
      get_invitation_by_token: {
        Args: { _token: string }
        Returns: {
          company_name: string
          created_at: string
          email: string
          id: string
          organization_id: string
          role: string
          status: string
        }[]
      }
      get_mttr_summary: { Args: { _days?: number }; Returns: Json }
      get_or_create_energy_ingest_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_public_company_by_slug: {
        Args: { _slug: string }
        Returns: {
          id: string
          logo: string
          name: string
          public_slug: string
        }[]
      }
      get_user_company: { Args: { _user_id: string }; Returns: string }
      get_user_company_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_user_role: { Args: Record<PropertyKey, never>; Returns: string }
      has_feature: {
        Args: { _company_id: string; _feature: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      log_attachment_event: {
        Args: {
          _action: string
          _attachment_id?: string
          _details?: Json
          _entity_id: string
          _entity_type: string
        }
        Returns: undefined
      }
      migrate_company_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      next_checklist_due: {
        Args: { _frequency: string; _from: string; _timezone: string }
        Returns: string
      }
      preview_pm_work_orders: { Args: { _days_ahead?: number }; Returns: Json }
      recalculate_purchase_order_totals: {
        Args: { _po_id: string }
        Returns: undefined
      }
      receive_purchase_order_line: {
        Args: { _line_id: string; _qty: number }
        Returns: undefined
      }
      record_asset_meter_reading: {
        Args: { _meter_id: string; _notes?: string; _reading_value: number }
        Returns: {
          company_id: string
          id: string
          meter_id: string
          notes: string | null
          reading_value: number
          recorded_at: string
          recorded_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "meter_readings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      record_lubricant_usage: {
        Args: {
          _checklist_id?: string
          _checklist_submission_id?: string
          _lines: Json
          _notes?: string
          _work_order_id?: string
        }
        Returns: number
      }
      record_part_usage: {
        Args: {
          _asset_id?: string
          _lines: Json
          _notes?: string
          _work_order_id?: string
        }
        Returns: number
      }
      regenerate_energy_ingest_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      set_checklist_schedule: {
        Args: { _checklist_id: string }
        Returns: undefined
      }
      submit_checklist_atomic: {
        Args: { _checklist_id: string; _items: Json; _notes?: string }
        Returns: Json
      }
      sync_purchase_order_status: {
        Args: { _po_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "administrator"
        | "manager"
        | "technician"
        | "viewer"
        | "super_admin"
      billing_interval: "month" | "year"
      subscription_status:
        | "trialing"
        | "active"
        | "past_due"
        | "canceled"
        | "incomplete"
      subscription_tier: "starter" | "pro" | "business"
      work_order_priority: "low" | "medium" | "high" | "urgent"
      work_order_status: "pending" | "in_progress" | "completed" | "cancelled"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
        "administrator",
        "manager",
        "technician",
        "viewer",
        "super_admin",
      ],
      billing_interval: ["month", "year"],
      subscription_status: [
        "trialing",
        "active",
        "past_due",
        "canceled",
        "incomplete",
      ],
      subscription_tier: ["starter", "pro", "business"],
      work_order_priority: ["low", "medium", "high", "urgent"],
      work_order_status: ["pending", "in_progress", "completed", "cancelled"],
    },
  },
} as const
