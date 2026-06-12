/**
 * Hand-written `Database` type matching supabase/migrations/0001_init_schema.sql.
 *
 * This project has no local Supabase CLI / Docker, so this file is maintained by
 * hand rather than generated via `supabase gen types typescript`. Keep it in sync
 * with the migrations. Shape mirrors supabase-js generated output (Row/Insert/
 * Update/Relationships per table + Functions/Enums/Views/CompositeTypes).
 *
 * Conventions:
 *   uuid -> string, text -> string, integer -> number, date -> string,
 *   timestamptz -> string, boolean -> boolean.
 *   Nullable columns are `T | null` in Row, optional + nullable in Insert/Update.
 *   Columns with DB defaults are optional in Insert.
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string
          name: string
          created_at: string
        }
        Insert: {
          id?: string
          name?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          created_at?: string
        }
        Relationships: []
      }
      workspace_members: {
        Row: {
          workspace_id: string
          user_id: string
          role: string
          created_at: string
        }
        Insert: {
          workspace_id: string
          user_id: string
          role?: string
          created_at?: string
        }
        Update: {
          workspace_id?: string
          user_id?: string
          role?: string
          created_at?: string
        }
        Relationships: []
      }
      platforms: {
        Row: {
          id: string
          workspace_id: string
          name: string
          created_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          name: string
          created_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          name?: string
          created_at?: string
        }
        Relationships: []
      }
      ideas: {
        Row: {
          id: string
          workspace_id: string
          platform_id: string | null
          theme: string
          reference_url: string | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          platform_id?: string | null
          theme: string
          reference_url?: string | null
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          platform_id?: string | null
          theme?: string
          reference_url?: string | null
          notes?: string | null
          created_at?: string
        }
        Relationships: []
      }
      planner_posts: {
        Row: {
          id: string
          workspace_id: string
          platform_id: string
          post_date: string
          post_month: string
          theme: string
          reference_url: string | null
          notes: string | null
          goal: string
          status: string
          metric_views: number
          metric_likes: number
          metric_comments: number
          metric_reposts: number
          metric_saved: number
          created_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          platform_id: string
          post_date: string
          post_month: string
          theme: string
          reference_url?: string | null
          notes?: string | null
          goal?: string
          status?: string
          metric_views?: number
          metric_likes?: number
          metric_comments?: number
          metric_reposts?: number
          metric_saved?: number
          created_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          platform_id?: string
          post_date?: string
          post_month?: string
          theme?: string
          reference_url?: string | null
          notes?: string | null
          goal?: string
          status?: string
          metric_views?: number
          metric_likes?: number
          metric_comments?: number
          metric_reposts?: number
          metric_saved?: number
          created_at?: string
        }
        Relationships: []
      }
      follower_targets: {
        Row: {
          id: string
          workspace_id: string
          platform_id: string
          year: number
          target: number
        }
        Insert: {
          id?: string
          workspace_id: string
          platform_id: string
          year: number
          target?: number
        }
        Update: {
          id?: string
          workspace_id?: string
          platform_id?: string
          year?: number
          target?: number
        }
        Relationships: []
      }
      followers_tracking: {
        Row: {
          id: string
          workspace_id: string
          platform_id: string
          year: number
          month: string
          actual_followers: number
        }
        Insert: {
          id?: string
          workspace_id: string
          platform_id: string
          year: number
          month: string
          actual_followers?: number
        }
        Update: {
          id?: string
          workspace_id?: string
          platform_id?: string
          year?: number
          month?: string
          actual_followers?: number
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      is_workspace_member: {
        Args: { ws_id: string }
        Returns: boolean
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

/** Convenience helpers mirroring the supabase-js generated-type ergonomics. */
export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']

export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']

export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']
