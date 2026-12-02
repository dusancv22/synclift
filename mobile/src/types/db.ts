export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      admin_activity_events: {
        Row: {
          actor_profile_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          event_type: string
          group_id: string
          id: string
          payload: Json
        }
        Insert: {
          actor_profile_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          event_type: string
          group_id: string
          id?: string
          payload?: Json
        }
        Update: {
          actor_profile_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          event_type?: string
          group_id?: string
          id?: string
          payload?: Json
        }
        Relationships: [
          {
            foreignKeyName: "admin_activity_events_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_activity_events_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_logs: {
        Row: {
          created_at: string
          exercise_id: string | null
          id: string
          metric_label: string | null
          metric_value: string | null
          notes: string | null
          result_entry_id: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          exercise_id?: string | null
          id?: string
          metric_label?: string | null
          metric_value?: string | null
          notes?: string | null
          result_entry_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          exercise_id?: string | null
          id?: string
          metric_label?: string | null
          metric_value?: string | null
          notes?: string | null
          result_entry_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "exercise_logs_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_logs_result_entry_id_fkey"
            columns: ["result_entry_id"]
            isOneToOne: false
            referencedRelation: "result_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          aliases: string[]
          canonical_name: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          status: Database["public"]["Enums"]["exercise_status"]
          tutorial_url: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          aliases?: string[]
          canonical_name: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          status?: Database["public"]["Enums"]["exercise_status"]
          tutorial_url?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          aliases?: string[]
          canonical_name?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          status?: Database["public"]["Enums"]["exercise_status"]
          tutorial_url?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercises_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercises_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          id: string
          joined_at: string
          profile_id: string
          role: Database["public"]["Enums"]["group_role"]
          status: Database["public"]["Enums"]["member_status"]
          updated_at: string
        }
        Insert: {
          group_id: string
          id?: string
          joined_at?: string
          profile_id: string
          role?: Database["public"]["Enums"]["group_role"]
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
        }
        Update: {
          group_id?: string
          id?: string
          joined_at?: string
          profile_id?: string
          role?: Database["public"]["Enums"]["group_role"]
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          name: string
          slug: string
          story_upload_policy: string
          timezone: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          slug: string
          story_upload_policy?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          slug?: string
          story_upload_policy?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      story_upload_batches: {
        Row: {
          created_at: string
          created_by: string | null
          error_message: string | null
          group_id: string
          id: string
          linked_import_run_id: string | null
          notes: string | null
          source_type: string
          status: string
          target_week_start: string
          updated_at: string
          updated_by: string | null
          upload_count: number
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          group_id: string
          id?: string
          linked_import_run_id?: string | null
          notes?: string | null
          source_type: string
          status?: string
          target_week_start: string
          updated_at?: string
          updated_by?: string | null
          upload_count?: number
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          group_id?: string
          id?: string
          linked_import_run_id?: string | null
          notes?: string | null
          source_type?: string
          status?: string
          target_week_start?: string
          updated_at?: string
          updated_by?: string | null
          upload_count?: number
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "story_upload_batches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_upload_batches_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_upload_batches_linked_import_run_id_fkey"
            columns: ["linked_import_run_id"]
            isOneToOne: false
            referencedRelation: "ocr_import_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_upload_batches_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_upload_batches_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      story_upload_files: {
        Row: {
          batch_id: string
          byte_size: number | null
          created_at: string
          day_hint: string
          group_id: string
          id: string
          mime_type: string | null
          original_name: string
          sort_order: number
          storage_path: string
          updated_at: string
          uploaded_by: string | null
        }
        Insert: {
          batch_id: string
          byte_size?: number | null
          created_at?: string
          day_hint: string
          group_id: string
          id?: string
          mime_type?: string | null
          original_name: string
          sort_order: number
          storage_path: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          batch_id?: string
          byte_size?: number | null
          created_at?: string
          day_hint?: string
          group_id?: string
          id?: string
          mime_type?: string | null
          original_name?: string
          sort_order?: number
          storage_path?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "story_upload_files_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "story_upload_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_upload_files_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_upload_files_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ocr_import_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string | null
          group_id: string
          id: string
          import_mode: string
          parser_version: string
          source_payload: Json
          source_ref: string | null
          started_at: string
          status: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          group_id: string
          id?: string
          import_mode: string
          parser_version: string
          source_payload?: Json
          source_ref?: string | null
          started_at?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          group_id?: string
          id?: string
          import_mode?: string
          parser_version?: string
          source_payload?: Json
          source_ref?: string | null
          started_at?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ocr_import_runs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocr_import_runs_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocr_import_runs_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_draft_exercise_mappings: {
        Row: {
          created_at: string
          created_by: string | null
          draft_id: string
          exercise_id: string | null
          group_id: string
          id: string
          import_run_id: string
          line_index: number
          mapping_status: string
          match_method: string | null
          match_score: number | null
          matched_text: string | null
          normalized_text: string
          segment_heading: string | null
          segment_index: number
          segment_type: string | null
          source_text: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          draft_id: string
          exercise_id?: string | null
          group_id: string
          id?: string
          import_run_id: string
          line_index: number
          mapping_status?: string
          match_method?: string | null
          match_score?: number | null
          matched_text?: string | null
          normalized_text: string
          segment_heading?: string | null
          segment_index: number
          segment_type?: string | null
          source_text: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          draft_id?: string
          exercise_id?: string | null
          group_id?: string
          id?: string
          import_run_id?: string
          line_index?: number
          mapping_status?: string
          match_method?: string | null
          match_score?: number | null
          matched_text?: string | null
          normalized_text?: string
          segment_heading?: string | null
          segment_index?: number
          segment_type?: string | null
          source_text?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_draft_exercise_mappings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_draft_exercise_mappings_draft_id_fkey"
            columns: ["draft_id"]
            isOneToOne: false
            referencedRelation: "workout_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_draft_exercise_mappings_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_draft_exercise_mappings_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_draft_exercise_mappings_import_run_id_fkey"
            columns: ["import_run_id"]
            isOneToOne: false
            referencedRelation: "ocr_import_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_draft_exercise_mappings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          is_active: boolean
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      result_entries: {
        Row: {
          id: string
          notes: string | null
          primary_value: number | null
          profile_id: string
          score_display: string
          score_type: Database["public"]["Enums"]["score_type"]
          secondary_value: number | null
          submitted_at: string
          updated_at: string
          workout_id: string
        }
        Insert: {
          id?: string
          notes?: string | null
          primary_value?: number | null
          profile_id: string
          score_display: string
          score_type: Database["public"]["Enums"]["score_type"]
          secondary_value?: number | null
          submitted_at?: string
          updated_at?: string
          workout_id: string
        }
        Update: {
          id?: string
          notes?: string | null
          primary_value?: number | null
          profile_id?: string
          score_display?: string
          score_type?: Database["public"]["Enums"]["score_type"]
          secondary_value?: number | null
          submitted_at?: string
          updated_at?: string
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "result_entries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_entries_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_exercises: {
        Row: {
          created_at: string
          exercise_id: string
          id: string
          notes: string | null
          sort_order: number
          workout_id: string
        }
        Insert: {
          created_at?: string
          exercise_id: string
          id?: string
          notes?: string | null
          sort_order?: number
          workout_id: string
        }
        Update: {
          created_at?: string
          exercise_id?: string
          id?: string
          notes?: string | null
          sort_order?: number
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_drafts: {
        Row: {
          context: Json
          created_at: string
          created_by: string | null
          detected_day: string
          draft_payload: Json
          group_id: string
          id: string
          import_run_id: string
          normalized_file: string | null
          ocr_lines: Json
          published_workout_id: string | null
          raw_text: string | null
          recognition_mode: string
          review_notes: string | null
          review_status: string
          rx_plus: string | null
          score_hint: string | null
          segments: Json
          source_file: string
          source_image_path: string | null
          template_alignment: Json
          time_cap: string | null
          title: string
          updated_at: string
          updated_by: string | null
          workout_date: string | null
        }
        Insert: {
          context?: Json
          created_at?: string
          created_by?: string | null
          detected_day: string
          draft_payload?: Json
          group_id: string
          id?: string
          import_run_id: string
          normalized_file?: string | null
          ocr_lines?: Json
          published_workout_id?: string | null
          raw_text?: string | null
          recognition_mode: string
          review_notes?: string | null
          review_status?: string
          rx_plus?: string | null
          score_hint?: string | null
          segments?: Json
          source_file: string
          source_image_path?: string | null
          template_alignment?: Json
          time_cap?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          workout_date?: string | null
        }
        Update: {
          context?: Json
          created_at?: string
          created_by?: string | null
          detected_day?: string
          draft_payload?: Json
          group_id?: string
          id?: string
          import_run_id?: string
          normalized_file?: string | null
          ocr_lines?: Json
          published_workout_id?: string | null
          raw_text?: string | null
          recognition_mode?: string
          review_notes?: string | null
          review_status?: string
          rx_plus?: string | null
          score_hint?: string | null
          segments?: Json
          source_file?: string
          source_image_path?: string | null
          template_alignment?: Json
          time_cap?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          workout_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_drafts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_drafts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_drafts_import_run_id_fkey"
            columns: ["import_run_id"]
            isOneToOne: false
            referencedRelation: "ocr_import_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_drafts_published_workout_id_fkey"
            columns: ["published_workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_drafts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          group_id: string
          id: string
          published_at: string | null
          raw_text: string | null
          source_type: Database["public"]["Enums"]["workout_source"]
          status: Database["public"]["Enums"]["workout_status"]
          title: string
          updated_at: string
          updated_by: string | null
          workout_date: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          group_id: string
          id?: string
          published_at?: string | null
          raw_text?: string | null
          source_type?: Database["public"]["Enums"]["workout_source"]
          status?: Database["public"]["Enums"]["workout_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
          workout_date: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          group_id?: string
          id?: string
          published_at?: string | null
          raw_text?: string | null
          source_type?: Database["public"]["Enums"]["workout_source"]
          status?: Database["public"]["Enums"]["workout_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
          workout_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "workouts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workouts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workouts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_can_read_workout: {
        Args: { target_workout_id: string }
        Returns: boolean
      }
      current_user_is_any_admin: { Args: never; Returns: boolean }
      current_user_is_group_admin: {
        Args: { target_group_id: string }
        Returns: boolean
      }
      current_user_is_group_member: {
        Args: { target_group_id: string }
        Returns: boolean
      }
      current_user_can_upload_story_screenshots: {
        Args: { target_group_id: string }
        Returns: boolean
      }
      current_user_owns_result_entry: {
        Args: { target_result_entry_id: string }
        Returns: boolean
      }
      current_user_shares_group_with_profile: {
        Args: { target_profile_id: string }
        Returns: boolean
      }
      ensure_default_group_membership: {
        Args: never
        Returns: {
          created_default_group: boolean
          group_id: string
          promoted_to_admin: boolean
          role: Database["public"]["Enums"]["group_role"]
        }[]
      }
      list_group_members: {
        Args: { p_group_id: string }
        Returns: {
          avatar_url: string | null
          display_name: string | null
          email: string | null
          joined_at: string
          profile_id: string
          role: Database["public"]["Enums"]["group_role"]
          status: Database["public"]["Enums"]["member_status"]
        }[]
      }
      get_leaderboard_standings: {
        Args: { p_group_id: string; p_from: string; p_to: string }
        Returns: {
          profile_id: string
          display_name: string | null
          avatar_url: string | null
          total_points: number
          workout_count: number
          rank: number
        }[]
      }
      get_admin_dashboard_stats: {
        Args: { p_group_id: string }
        Returns: {
          active_admin_count: number
          active_member_count: number
          approved_draft_count: number
          archived_workout_count: number
          draft_workout_count: number
          failed_import_run_count: number
          group_id: string
          import_run_count: number
          mapping_count: number
          pending_draft_count: number
          pending_import_run_count: number
          published_draft_count: number
          published_this_week_count: number
          published_workout_count: number
          rejected_draft_count: number
          result_count: number
          timezone: string
          total_workout_count: number
          unresolved_draft_count: number
          unresolved_mapping_count: number
        }[]
      }
      get_admin_exercise_detail: {
        Args: { p_exercise_id: string }
        Returns: {
          aliases: string[]
          canonical_name: string
          created_at: string
          description: string | null
          draft_mapping_count: number
          exercise_id: string
          linked_workout_count: number
          published_workout_count: number
          recent_workouts: Json
          status: Database["public"]["Enums"]["exercise_status"]
          tutorial_url: string | null
          unresolved_mapping_count: number
          updated_at: string
        }[]
      }
      get_admin_attention_feed: {
        Args: { p_group_id: string }
        Returns: {
          created_at: string
          entity_id: string | null
          entity_type: string
          href: string
          item_key: string
          kind: string
          message: string
          severity: string
          title: string
        }[]
      }
      get_member_attention_feed: {
        Args: { p_group_id?: string | null }
        Returns: {
          created_at: string
          entity_id: string | null
          entity_type: string
          href: string
          item_key: string
          kind: string
          message: string
          severity: string
          title: string
        }[]
      }
      get_admin_workout_detail: {
        Args: { p_workout_id: string }
        Returns: {
          created_at: string
          description: string | null
          group_id: string
          import_run_id: string | null
          latest_result_at: string | null
          linked_exercise_count: number
          linked_exercises: Json
          linked_result_count: number
          published_at: string | null
          raw_text: string | null
          source_draft_id: string | null
          source_type: Database["public"]["Enums"]["workout_source"]
          status: Database["public"]["Enums"]["workout_status"]
          title: string
          updated_at: string
          workout_date: string
          workout_id: string
        }[]
      }
      get_current_profile_stats: {
        Args: { p_group_id?: string | null }
        Returns: {
          avatar_url: string | null
          display_name: string | null
          email: string | null
          first_result_at: string | null
          group_id: string | null
          is_active: boolean
          joined_at: string | null
          last_result_at: string | null
          notes_count: number
          profile_id: string
          results_this_week_count: number
          role: Database["public"]["Enums"]["group_role"] | null
          status: Database["public"]["Enums"]["member_status"] | null
          top_score_type: Database["public"]["Enums"]["score_type"] | null
          total_result_count: number
          unique_workout_count: number
        }[]
      }
      get_group_member_detail: {
        Args: { p_group_id: string; p_profile_id: string }
        Returns: {
          avatar_url: string | null
          display_name: string | null
          email: string | null
          first_result_at: string | null
          group_id: string
          is_active: boolean
          joined_at: string
          last_result_at: string | null
          notes_count: number
          profile_id: string
          recent_results: Json
          results_this_week_count: number
          role: Database["public"]["Enums"]["group_role"]
          status: Database["public"]["Enums"]["member_status"]
          top_score_type: Database["public"]["Enums"]["score_type"] | null
          total_result_count: number
          unique_workout_count: number
        }[]
      }
      get_group_member_stats: {
        Args: { p_group_id: string; p_profile_id: string }
        Returns: {
          avatar_url: string | null
          display_name: string | null
          email: string | null
          first_result_at: string | null
          group_id: string
          is_active: boolean
          joined_at: string
          last_result_at: string | null
          notes_count: number
          profile_id: string
          results_this_week_count: number
          role: Database["public"]["Enums"]["group_role"]
          status: Database["public"]["Enums"]["member_status"]
          top_score_type: Database["public"]["Enums"]["score_type"] | null
          total_result_count: number
          unique_workout_count: number
        }[]
      }
      get_primary_group_id_for_profile: {
        Args: { p_profile_id: string }
        Returns: string | null
      }
      get_profile_result_summary: {
        Args: {
          p_group_id: string | null
          p_profile_id: string
          p_timezone?: string
        }
        Returns: {
          first_result_at: string | null
          last_result_at: string | null
          notes_count: number
          results_this_week_count: number
          top_score_type: Database["public"]["Enums"]["score_type"] | null
          total_result_count: number
          unique_workout_count: number
        }[]
      }
      list_admin_activity_events: {
        Args: {
          p_before?: string | null
          p_group_id: string
          p_limit?: number
        }
        Returns: {
          actor_display_name: string | null
          actor_email: string | null
          actor_profile_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          event_id: string
          event_type: string
          group_id: string
          payload: Json
        }[]
      }
      list_entity_admin_activity: {
        Args: {
          p_entity_id: string
          p_entity_type: string
          p_group_id: string
          p_limit?: number
        }
        Returns: {
          actor_display_name: string | null
          actor_email: string | null
          actor_profile_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          event_id: string
          event_type: string
          group_id: string
          payload: Json
        }[]
      }
      get_ocr_import_run_detail: {
        Args: { p_import_run_id: string }
        Returns: {
          approved_count: number
          completed_at: string | null
          created_at: string
          created_by: string | null
          draft_count: number
          group_id: string
          ignored_mapping_count: number
          import_mode: string
          import_run_id: string
          mapping_count: number
          parser_version: string
          pending_count: number
          published_count: number
          rejected_count: number
          resolved_mapping_count: number
          source_payload: Json
          source_ref: string | null
          started_at: string
          status: string
          unresolved_draft_count: number
          unresolved_mapping_count: number
          updated_at: string
          updated_by: string | null
        }[]
      }
      list_draft_exercise_mappings: {
        Args: { p_draft_id: string }
        Returns: {
          aliases: string[]
          canonical_name: string | null
          created_at: string
          description: string | null
          draft_id: string
          exercise_id: string | null
          exercise_status: Database["public"]["Enums"]["exercise_status"] | null
          group_id: string
          import_run_id: string
          line_index: number
          mapping_id: string
          mapping_status: string
          match_method: string | null
          match_score: number | null
          matched_text: string | null
          normalized_text: string
          segment_heading: string | null
          segment_index: number
          segment_type: string | null
          source_text: string
          tutorial_url: string | null
          updated_at: string
        }[]
      }
      list_ocr_import_runs: {
        Args: { p_group_id: string }
        Returns: {
          approved_count: number
          completed_at: string | null
          created_at: string
          created_by: string | null
          draft_count: number
          ignored_mapping_count: number
          import_mode: string
          import_run_id: string
          mapping_count: number
          parser_version: string
          pending_count: number
          published_count: number
          rejected_count: number
          resolved_mapping_count: number
          source_ref: string | null
          started_at: string
          status: string
          unresolved_draft_count: number
          unresolved_mapping_count: number
          updated_at: string
          updated_by: string | null
        }[]
      }
      refresh_draft_exercise_mappings: {
        Args: { p_draft_id: string }
        Returns: number
      }
      create_manual_workout: {
        Args: {
          p_description?: string | null
          p_group_id: string
          p_raw_text?: string | null
          p_status?: Database["public"]["Enums"]["workout_status"]
          p_title: string
          p_workout_date: string
        }
        Returns: string
      }
      create_story_upload_batch: {
        Args: {
          p_group_id: string
          p_notes?: string | null
          p_target_week_start: string
        }
        Returns: string
      }
      create_exercise: {
        Args: {
          p_aliases?: string[]
          p_canonical_name: string
          p_description?: string | null
          p_status?: Database["public"]["Enums"]["exercise_status"]
          p_tutorial_url?: string | null
        }
        Returns: string
      }
      finalize_story_upload_batch: {
        Args: { p_batch_id: string; p_files: Json }
        Returns: string
      }
      publish_workout_draft: {
        Args: { p_draft_id: string }
        Returns: string
      }
      replace_workout_exercises: {
        Args: { p_links?: Json | null; p_workout_id: string }
        Returns: number
      }
      review_workout_draft: {
        Args: {
          p_draft_id: string
          p_review_notes?: string | null
          p_review_status: string
        }
        Returns: string
      }
      should_track_draft_exercise_line: {
        Args: { p_segment_type?: string | null; p_source_text: string }
        Returns: boolean
      }
      upsert_current_user_result: {
        Args: {
          p_notes?: string | null
          p_primary_value?: number | null
          p_score_display: string
          p_score_type: Database["public"]["Enums"]["score_type"]
          p_secondary_value?: number | null
          p_workout_id: string
        }
        Returns: Database["public"]["Tables"]["result_entries"]["Row"]
      }
      set_current_profile_avatar: {
        Args: { p_avatar_url?: string | null }
        Returns: string
      }
      set_group_story_upload_policy: {
        Args: { p_group_id: string; p_policy: string }
        Returns: string
      }
      set_exercise_status: {
        Args: {
          p_exercise_id: string
          p_status: Database["public"]["Enums"]["exercise_status"]
        }
        Returns: string
      }
      set_workout_status: {
        Args: {
          p_status: Database["public"]["Enums"]["workout_status"]
          p_workout_id: string
        }
        Returns: string
      }
      update_draft_exercise_mapping: {
        Args: {
          p_exercise_id?: string | null
          p_mapping_id: string
          p_mapping_status: string
        }
        Returns: string
      }
      update_exercise: {
        Args: {
          p_aliases?: string[]
          p_canonical_name: string
          p_description?: string | null
          p_exercise_id: string
          p_tutorial_url?: string | null
        }
        Returns: string
      }
      update_current_profile: {
        Args: { p_display_name?: string | null }
        Returns: string
      }
      update_group_member_role: {
        Args: {
          p_group_id: string
          p_profile_id: string
          p_role: Database["public"]["Enums"]["group_role"]
        }
        Returns: string
      }
      update_group_member_status: {
        Args: {
          p_group_id: string
          p_profile_id: string
          p_status: Database["public"]["Enums"]["member_status"]
        }
        Returns: string
      }
      update_manual_workout: {
        Args: {
          p_description?: string | null
          p_raw_text?: string | null
          p_title: string
          p_workout_date: string
          p_workout_id: string
        }
        Returns: string
      }
    }
    Enums: {
      exercise_status: "draft" | "published"
      group_role: "member" | "admin"
      member_status: "active" | "inactive"
      score_type:
        | "time"
        | "rounds_reps"
        | "weight"
        | "reps"
        | "distance"
        | "points"
        | "other"
      workout_source: "manual" | "ocr" | "imported"
      workout_status: "draft" | "published" | "archived"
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
      exercise_status: ["draft", "published"],
      group_role: ["member", "admin"],
      member_status: ["active", "inactive"],
      score_type: [
        "time",
        "rounds_reps",
        "weight",
        "reps",
        "distance",
        "points",
        "other",
      ],
      workout_source: ["manual", "ocr", "imported"],
      workout_status: ["draft", "published", "archived"],
    },
  },
} as const
