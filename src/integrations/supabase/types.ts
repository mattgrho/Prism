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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_pins: {
        Row: {
          created_at: string
          failed_attempts: number
          id: string
          is_locked: boolean
          pin_hash: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          failed_attempts?: number
          id?: string
          is_locked?: boolean
          pin_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          failed_attempts?: number
          id?: string
          is_locked?: boolean
          pin_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      atlantis_supplements: {
        Row: {
          carrier: string | null
          client_id: string | null
          company_id: string | null
          created_at: string | null
          id: string
          input_summary: Json | null
          justification_language: Json | null
          line_items: Json | null
          notes: string | null
          pdf_path: string | null
          source_job_id: string | null
          status: string | null
          total_supplement_value: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          carrier?: string | null
          client_id?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          input_summary?: Json | null
          justification_language?: Json | null
          line_items?: Json | null
          notes?: string | null
          pdf_path?: string | null
          source_job_id?: string | null
          status?: string | null
          total_supplement_value?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          carrier?: string | null
          client_id?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          input_summary?: Json | null
          justification_language?: Json | null
          line_items?: Json | null
          notes?: string | null
          pdf_path?: string | null
          source_job_id?: string | null
          status?: string | null
          total_supplement_value?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "atlantis_supplements_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "atlantis_supplements_source_job_id_fkey"
            columns: ["source_job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      atlantis_training_pairs: {
        Row: {
          after_estimate: Json
          before_estimate: Json
          carrier: string | null
          company_id: string | null
          created_at: string
          id: string
          notes: string | null
          trade_category: string | null
          uploaded_by: string
        }
        Insert: {
          after_estimate?: Json
          before_estimate?: Json
          carrier?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          trade_category?: string | null
          uploaded_by: string
        }
        Update: {
          after_estimate?: Json
          before_estimate?: Json
          carrier?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          trade_category?: string | null
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "atlantis_training_pairs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      beta_invites: {
        Row: {
          accepted_at: string | null
          created_at: string | null
          email: string
          expires_at: string
          id: string
          invite_token: string
          invited_by: string
          modules: string[]
          notes: string | null
          status: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string | null
          email: string
          expires_at: string
          id?: string
          invite_token?: string
          invited_by?: string
          modules?: string[]
          notes?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string | null
          email?: string
          expires_at?: string
          id?: string
          invite_token?: string
          invited_by?: string
          modules?: string[]
          notes?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      brochure_downloads: {
        Row: {
          document_name: string
          downloaded_at: string
          file_name: string
          id: string
          referrer: string | null
        }
        Insert: {
          document_name: string
          downloaded_at?: string
          file_name: string
          id?: string
          referrer?: string | null
        }
        Update: {
          document_name?: string
          downloaded_at?: string
          file_name?: string
          id?: string
          referrer?: string | null
        }
        Relationships: []
      }
      client_documents: {
        Row: {
          client_id: string
          company_id: string | null
          created_at: string
          description: string | null
          file_name: string
          file_path: string
          file_type: string
          id: string
          user_id: string
        }
        Insert: {
          client_id: string
          company_id?: string | null
          created_at?: string
          description?: string | null
          file_name: string
          file_path: string
          file_type?: string
          id?: string
          user_id: string
        }
        Update: {
          client_id?: string
          company_id?: string | null
          created_at?: string
          description?: string | null
          file_name?: string
          file_path?: string
          file_type?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_documents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          city: string | null
          claim_number: string | null
          company_id: string | null
          created_at: string
          email: string | null
          first_name: string
          id: string
          insurance_carrier: string | null
          last_name: string
          notes: string | null
          phone: string | null
          policy_number: string | null
          state: string | null
          status: string
          updated_at: string
          user_id: string
          zip: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          claim_number?: string | null
          company_id?: string | null
          created_at?: string
          email?: string | null
          first_name?: string
          id?: string
          insurance_carrier?: string | null
          last_name?: string
          notes?: string | null
          phone?: string | null
          policy_number?: string | null
          state?: string | null
          status?: string
          updated_at?: string
          user_id: string
          zip?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          claim_number?: string | null
          company_id?: string | null
          created_at?: string
          email?: string | null
          first_name?: string
          id?: string
          insurance_carrier?: string | null
          last_name?: string
          notes?: string | null
          phone?: string | null
          policy_number?: string | null
          state?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          zip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          custom_pdf_theme: Json | null
          default_target_margin_percent: number | null
          email: string | null
          id: string
          logo_path: string | null
          name: string
          phone: string | null
          state: string | null
          trade_target_margins: Json | null
          updated_at: string
          website: string | null
          zip: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          custom_pdf_theme?: Json | null
          default_target_margin_percent?: number | null
          email?: string | null
          id?: string
          logo_path?: string | null
          name: string
          phone?: string | null
          state?: string | null
          trade_target_margins?: Json | null
          updated_at?: string
          website?: string | null
          zip?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          custom_pdf_theme?: Json | null
          default_target_margin_percent?: number | null
          email?: string | null
          id?: string
          logo_path?: string | null
          name?: string
          phone?: string | null
          state?: string | null
          trade_target_margins?: Json | null
          updated_at?: string
          website?: string | null
          zip?: string | null
        }
        Relationships: []
      }
      compliance_audit_log: {
        Row: {
          carrier: string | null
          created_at: string
          id: string
          mode: string | null
          session_id: string
          trigger_content: string | null
          user_id: string
          warning_type: string
        }
        Insert: {
          carrier?: string | null
          created_at?: string
          id?: string
          mode?: string | null
          session_id: string
          trigger_content?: string | null
          user_id: string
          warning_type: string
        }
        Update: {
          carrier?: string | null
          created_at?: string
          id?: string
          mode?: string | null
          session_id?: string
          trigger_content?: string | null
          user_id?: string
          warning_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_audit_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "kronos_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_trades: {
        Row: {
          color_bg: string
          color_border: string
          color_text: string
          company_id: string
          created_at: string
          display_order: number
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          color_bg?: string
          color_border?: string
          color_text?: string
          company_id: string
          created_at?: string
          display_order?: number
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          color_bg?: string
          color_border?: string
          color_text?: string
          company_id?: string
          created_at?: string
          display_order?: number
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_trades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      email_leads: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          client_id: string | null
          created_at: string
          id: string
          last_saved: string
          property_photo_path: string | null
          raw_input: string
          saved_pdf_path: string | null
          structured_result: Json
          title: string
          trade_inclusion_status: Json
          user_id: string
        }
        Insert: {
          client_id?: string | null
          created_at?: string
          id?: string
          last_saved?: string
          property_photo_path?: string | null
          raw_input?: string
          saved_pdf_path?: string | null
          structured_result?: Json
          title: string
          trade_inclusion_status?: Json
          user_id: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          id?: string
          last_saved?: string
          property_photo_path?: string | null
          raw_input?: string
          saved_pdf_path?: string | null
          structured_result?: Json
          title?: string
          trade_inclusion_status?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      kronos_base_prompts: {
        Row: {
          key: string
          prompt_text: string
          updated_at: string | null
        }
        Insert: {
          key: string
          prompt_text: string
          updated_at?: string | null
        }
        Update: {
          key?: string
          prompt_text?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      kronos_messages: {
        Row: {
          attachments: Json | null
          content: string
          created_at: string | null
          id: string
          role: string
          session_id: string | null
        }
        Insert: {
          attachments?: Json | null
          content: string
          created_at?: string | null
          id?: string
          role: string
          session_id?: string | null
        }
        Update: {
          attachments?: Json | null
          content?: string
          created_at?: string | null
          id?: string
          role?: string
          session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kronos_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "kronos_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      kronos_prompt_modules: {
        Row: {
          carrier: string
          id: string
          is_active: boolean | null
          mode: string
          prompt_text: string
          state: string | null
          updated_at: string | null
          version: number | null
        }
        Insert: {
          carrier: string
          id?: string
          is_active?: boolean | null
          mode: string
          prompt_text: string
          state?: string | null
          updated_at?: string | null
          version?: number | null
        }
        Update: {
          carrier?: string
          id?: string
          is_active?: boolean | null
          mode?: string
          prompt_text?: string
          state?: string | null
          updated_at?: string | null
          version?: number | null
        }
        Relationships: []
      }
      kronos_sessions: {
        Row: {
          carrier: string
          client_id: string | null
          created_at: string | null
          id: string
          job_id: string | null
          mode: string
          user_id: string
        }
        Insert: {
          carrier: string
          client_id?: string | null
          created_at?: string | null
          id?: string
          job_id?: string | null
          mode: string
          user_id: string
        }
        Update: {
          carrier?: string
          client_id?: string | null
          created_at?: string | null
          id?: string
          job_id?: string | null
          mode?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kronos_sessions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kronos_sessions_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      labor_adjustments: {
        Row: {
          adder_per_unit: number
          adjustment_type: string
          company_id: string
          created_at: string
          id: string
          threshold: string
          unit: string
          updated_at: string
        }
        Insert: {
          adder_per_unit?: number
          adjustment_type: string
          company_id: string
          created_at?: string
          id?: string
          threshold: string
          unit?: string
          updated_at?: string
        }
        Update: {
          adder_per_unit?: number
          adjustment_type?: string
          company_id?: string
          created_at?: string
          id?: string
          threshold?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "labor_adjustments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      master_admin: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      module_access: {
        Row: {
          created_at: string
          granted_by: string
          id: string
          module: string
          user_id: string
        }
        Insert: {
          created_at?: string
          granted_by: string
          id?: string
          module: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string
          id?: string
          module?: string
          user_id?: string
        }
        Relationships: []
      }
      pending_invites: {
        Row: {
          company: string | null
          company_id: string | null
          completed_at: string | null
          email: string
          email_id: string | null
          email_status: string | null
          email_status_updated_at: string | null
          first_name: string | null
          id: string
          invited_at: string
          invited_by: string | null
          last_name: string | null
          status: string
        }
        Insert: {
          company?: string | null
          company_id?: string | null
          completed_at?: string | null
          email: string
          email_id?: string | null
          email_status?: string | null
          email_status_updated_at?: string | null
          first_name?: string | null
          id?: string
          invited_at?: string
          invited_by?: string | null
          last_name?: string | null
          status?: string
        }
        Update: {
          company?: string | null
          company_id?: string | null
          completed_at?: string | null
          email?: string
          email_id?: string | null
          email_status?: string | null
          email_status_updated_at?: string | null
          first_name?: string | null
          id?: string
          invited_at?: string
          invited_by?: string | null
          last_name?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_invites_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      price_list_items: {
        Row: {
          created_at: string
          id: string
          is_labor: boolean
          item_name: string
          price_list_id: string
          trade_category: string
          unit: string
          unit_price: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_labor?: boolean
          item_name: string
          price_list_id: string
          trade_category: string
          unit: string
          unit_price?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_labor?: boolean
          item_name?: string
          price_list_id?: string
          trade_category?: string
          unit?: string
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_list_items_price_list_id_fkey"
            columns: ["price_list_id"]
            isOneToOne: false
            referencedRelation: "price_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      price_lists: {
        Row: {
          company_id: string
          created_at: string
          id: string
          is_default: boolean
          name: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_lists_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          default_scope_template_id: string | null
          email: string
          first_login_at: string | null
          first_name: string | null
          id: string
          is_active: boolean
          last_name: string | null
          onboarding_dismissed: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          default_scope_template_id?: string | null
          email: string
          first_login_at?: string | null
          first_name?: string | null
          id: string
          is_active?: boolean
          last_name?: string | null
          onboarding_dismissed?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_scope_template_id?: string | null
          email?: string
          first_login_at?: string | null
          first_name?: string | null
          id?: string
          is_active?: boolean
          last_name?: string | null
          onboarding_dismissed?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_default_scope_template_id_fkey"
            columns: ["default_scope_template_id"]
            isOneToOne: false
            referencedRelation: "scope_summary_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      retail_proposals: {
        Row: {
          client_id: string | null
          company_id: string | null
          created_at: string
          customer_address: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          eaves_lf: number | null
          hips_lf: number | null
          id: string
          last_saved: string
          line_items: Json
          notes: string | null
          predominant_pitch: string | null
          property_photo_path: string | null
          rakes_lf: number | null
          raw_eagleview_text: string | null
          ridges_lf: number | null
          roof_squares: number | null
          saved_pdf_path: string | null
          stories: number | null
          title: string
          trade_inclusion_status: Json
          user_id: string
          waste_factor_percent: number | null
        }
        Insert: {
          client_id?: string | null
          company_id?: string | null
          created_at?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          eaves_lf?: number | null
          hips_lf?: number | null
          id?: string
          last_saved?: string
          line_items?: Json
          notes?: string | null
          predominant_pitch?: string | null
          property_photo_path?: string | null
          rakes_lf?: number | null
          raw_eagleview_text?: string | null
          ridges_lf?: number | null
          roof_squares?: number | null
          saved_pdf_path?: string | null
          stories?: number | null
          title: string
          trade_inclusion_status?: Json
          user_id: string
          waste_factor_percent?: number | null
        }
        Update: {
          client_id?: string | null
          company_id?: string | null
          created_at?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          eaves_lf?: number | null
          hips_lf?: number | null
          id?: string
          last_saved?: string
          line_items?: Json
          notes?: string | null
          predominant_pitch?: string | null
          property_photo_path?: string | null
          rakes_lf?: number | null
          raw_eagleview_text?: string | null
          ridges_lf?: number | null
          roof_squares?: number | null
          saved_pdf_path?: string | null
          stories?: number | null
          title?: string
          trade_inclusion_status?: Json
          user_id?: string
          waste_factor_percent?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "retail_proposals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "retail_proposals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      roof_templates: {
        Row: {
          company_id: string
          created_at: string
          created_by: string
          description: string
          id: string
          items: Json
          name: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by: string
          description?: string
          id?: string
          items?: Json
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          items?: Json
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "roof_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      scope_summary_templates: {
        Row: {
          company_id: string | null
          content: string
          created_at: string
          id: string
          is_company_template: boolean
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id?: string | null
          content: string
          created_at?: string
          id?: string
          is_company_template?: boolean
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_company_template?: boolean
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scope_summary_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string | null
          current_period_end: string | null
          id: string
          plan: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          current_period_end?: string | null
          id?: string
          plan?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_period_end?: string | null
          id?: string
          plan?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      supplement_estimates: {
        Row: {
          claim_number: string | null
          client_id: string | null
          company_id: string | null
          created_at: string
          customer_address: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          insurance_carrier: string | null
          last_saved: string
          line_items: Json
          notes: string | null
          policy_number: string | null
          property_photo_path: string | null
          raw_input: string | null
          saved_pdf_path: string | null
          source_job_id: string | null
          structured_result: Json | null
          title: string
          trade_inclusion_status: Json
          user_id: string
        }
        Insert: {
          claim_number?: string | null
          client_id?: string | null
          company_id?: string | null
          created_at?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          insurance_carrier?: string | null
          last_saved?: string
          line_items?: Json
          notes?: string | null
          policy_number?: string | null
          property_photo_path?: string | null
          raw_input?: string | null
          saved_pdf_path?: string | null
          source_job_id?: string | null
          structured_result?: Json | null
          title: string
          trade_inclusion_status?: Json
          user_id: string
        }
        Update: {
          claim_number?: string | null
          client_id?: string | null
          company_id?: string | null
          created_at?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          insurance_carrier?: string | null
          last_saved?: string
          line_items?: Json
          notes?: string | null
          policy_number?: string | null
          property_photo_path?: string | null
          raw_input?: string | null
          saved_pdf_path?: string | null
          source_job_id?: string | null
          structured_result?: Json | null
          title?: string
          trade_inclusion_status?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplement_estimates_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplement_estimates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_companies: {
        Row: {
          company_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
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
      xactimate_catalog_items: {
        Row: {
          carrier: string | null
          company_id: string
          created_at: string
          created_by: string
          date_recorded: string | null
          format_type: string | null
          id: string
          is_blocked: boolean
          item_name: string
          source_id: string
          source_type: string
          state: string
          trade_category: string
          unit: string
          unit_price: number
          xactimate_code: string | null
          zip_code: string | null
        }
        Insert: {
          carrier?: string | null
          company_id: string
          created_at?: string
          created_by: string
          date_recorded?: string | null
          format_type?: string | null
          id?: string
          is_blocked?: boolean
          item_name: string
          source_id: string
          source_type: string
          state?: string
          trade_category: string
          unit?: string
          unit_price?: number
          xactimate_code?: string | null
          zip_code?: string | null
        }
        Update: {
          carrier?: string | null
          company_id?: string
          created_at?: string
          created_by?: string
          date_recorded?: string | null
          format_type?: string | null
          id?: string
          is_blocked?: boolean
          item_name?: string
          source_id?: string
          source_type?: string
          state?: string
          trade_category?: string
          unit?: string
          unit_price?: number
          xactimate_code?: string | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "xactimate_catalog_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_invite_exists: { Args: { check_email: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_master_admin: { Args: { _user_id: string }; Returns: boolean }
      set_admin_pin: { Args: { new_pin: string }; Returns: Json }
      transfer_master_admin: {
        Args: { new_master_user_id: string }
        Returns: Json
      }
      unlock_admin_account: { Args: { target_user_id: string }; Returns: Json }
      verify_admin_pin: { Args: { pin_input: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "member"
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
      app_role: ["admin", "member"],
    },
  },
} as const
