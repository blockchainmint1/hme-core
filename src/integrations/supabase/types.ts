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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      assets: {
        Row: {
          created_at: string
          name: string
          site_url: string | null
          sort_order: number
          symbol: string
          tagline: string | null
        }
        Insert: {
          created_at?: string
          name: string
          site_url?: string | null
          sort_order?: number
          symbol: string
          tagline?: string | null
        }
        Update: {
          created_at?: string
          name?: string
          site_url?: string | null
          sort_order?: number
          symbol?: string
          tagline?: string | null
        }
        Relationships: []
      }
      build_notes: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          link: string | null
          title: string
          updated_at: string
        }
        Insert: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          link?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          link?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      chain_snapshots: {
        Row: {
          asset: string
          best_block_hash: string | null
          captured_at: string
          connections: number | null
          difficulty: number | null
          height: number | null
          id: number
          mempool_bytes: number | null
          mempool_tx_count: number | null
          network_hashrate: number | null
          source_target_id: string | null
        }
        Insert: {
          asset?: string
          best_block_hash?: string | null
          captured_at?: string
          connections?: number | null
          difficulty?: number | null
          height?: number | null
          id?: number
          mempool_bytes?: number | null
          mempool_tx_count?: number | null
          network_hashrate?: number | null
          source_target_id?: string | null
        }
        Update: {
          asset?: string
          best_block_hash?: string | null
          captured_at?: string
          connections?: number | null
          difficulty?: number | null
          height?: number | null
          id?: number
          mempool_bytes?: number | null
          mempool_tx_count?: number | null
          network_hashrate?: number | null
          source_target_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chain_snapshots_asset_fkey"
            columns: ["asset"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["symbol"]
          },
          {
            foreignKeyName: "chain_snapshots_source_target_id_fkey"
            columns: ["source_target_id"]
            isOneToOne: false
            referencedRelation: "monitor_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_payouts: {
        Row: {
          asset: string
          payout_date: string
          raw: Json
          recipient_count: number
          recorded_at: string
          source: string | null
          status: string
          total_txc: number
          tx_count: number
        }
        Insert: {
          asset?: string
          payout_date: string
          raw?: Json
          recipient_count?: number
          recorded_at?: string
          source?: string | null
          status?: string
          total_txc?: number
          tx_count?: number
        }
        Update: {
          asset?: string
          payout_date?: string
          raw?: Json
          recipient_count?: number
          recorded_at?: string
          source?: string | null
          status?: string
          total_txc?: number
          tx_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_payouts_asset_fkey"
            columns: ["asset"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["symbol"]
          },
        ]
      }
      monitor_checks: {
        Row: {
          checked_at: string
          error: string | null
          id: number
          latency_ms: number | null
          metrics: Json
          ok: boolean
          status_code: number | null
          target_id: string
        }
        Insert: {
          checked_at?: string
          error?: string | null
          id?: number
          latency_ms?: number | null
          metrics?: Json
          ok: boolean
          status_code?: number | null
          target_id: string
        }
        Update: {
          checked_at?: string
          error?: string | null
          id?: number
          latency_ms?: number | null
          metrics?: Json
          ok?: boolean
          status_code?: number | null
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitor_checks_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "monitor_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      monitor_poll_slots: {
        Row: {
          claimed_at: string
          slot: number
        }
        Insert: {
          claimed_at?: string
          slot: number
        }
        Update: {
          claimed_at?: string
          slot?: number
        }
        Relationships: []
      }
      monitor_scheduler_secret: {
        Row: {
          id: boolean
          signing_key: string
        }
        Insert: {
          id?: boolean
          signing_key: string
        }
        Update: {
          id?: boolean
          signing_key?: string
        }
        Relationships: []
      }
      monitor_targets: {
        Row: {
          asset: string
          auto_discovered: boolean
          created_at: string
          enabled: boolean
          id: string
          kind: Database["public"]["Enums"]["target_kind"]
          method: Database["public"]["Enums"]["check_method"]
          name: string
          notes: string | null
          operator: string | null
          region: string | null
          rpc_method: string | null
          updated_at: string
          url: string
        }
        Insert: {
          asset?: string
          auto_discovered?: boolean
          created_at?: string
          enabled?: boolean
          id?: string
          kind: Database["public"]["Enums"]["target_kind"]
          method?: Database["public"]["Enums"]["check_method"]
          name: string
          notes?: string | null
          operator?: string | null
          region?: string | null
          rpc_method?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          asset?: string
          auto_discovered?: boolean
          created_at?: string
          enabled?: boolean
          id?: string
          kind?: Database["public"]["Enums"]["target_kind"]
          method?: Database["public"]["Enums"]["check_method"]
          name?: string
          notes?: string | null
          operator?: string | null
          region?: string | null
          rpc_method?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitor_targets_asset_fkey"
            columns: ["asset"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["symbol"]
          },
        ]
      }
      node_report_credentials: {
        Row: {
          asset: string
          created_at: string
          enabled: boolean
          node_key: string
          token_sha256: string
        }
        Insert: {
          asset: string
          created_at?: string
          enabled?: boolean
          node_key: string
          token_sha256: string
        }
        Update: {
          asset?: string
          created_at?: string
          enabled?: boolean
          node_key?: string
          token_sha256?: string
        }
        Relationships: []
      }
      node_reports: {
        Row: {
          agent_version: string | null
          asset: string
          banned_count: number | null
          binary_path: string | null
          blocks: number | null
          build_date: string | null
          chain_tip_time: string | null
          conf_path: string | null
          connections: number | null
          cpu_count: number | null
          datadir: string | null
          difficulty: number | null
          disk_free: string | null
          disk_pct: number | null
          extra: Json
          failures: number | null
          feature19_active: boolean | null
          has_send_to_many: boolean | null
          headers: number | null
          hostname: string | null
          id: number
          listen_port: number | null
          load1: number | null
          load15: number | null
          load5: number | null
          log_errors: number | null
          mem_available_mb: number | null
          mem_total_mb: number | null
          mempool_bytes: number | null
          mempool_tx_count: number | null
          network_hashrate: number | null
          node_key: string
          node_name: string | null
          omni_block: number | null
          omni_consensus_hash: string | null
          omni_version: string | null
          peers_in: number | null
          peers_out: number | null
          pruned: boolean | null
          public_ip: string | null
          raw: string | null
          reported_at: string
          service_state: string | null
          size_on_disk: number | null
          subversion: string | null
          swap_used_mb: number | null
          sync_lag: number | null
          txindex: boolean | null
          uptime: string | null
          verdict: string | null
          verification_progress: number | null
          warnings: number | null
        }
        Insert: {
          agent_version?: string | null
          asset?: string
          banned_count?: number | null
          binary_path?: string | null
          blocks?: number | null
          build_date?: string | null
          chain_tip_time?: string | null
          conf_path?: string | null
          connections?: number | null
          cpu_count?: number | null
          datadir?: string | null
          difficulty?: number | null
          disk_free?: string | null
          disk_pct?: number | null
          extra?: Json
          failures?: number | null
          feature19_active?: boolean | null
          has_send_to_many?: boolean | null
          headers?: number | null
          hostname?: string | null
          id?: number
          listen_port?: number | null
          load1?: number | null
          load15?: number | null
          load5?: number | null
          log_errors?: number | null
          mem_available_mb?: number | null
          mem_total_mb?: number | null
          mempool_bytes?: number | null
          mempool_tx_count?: number | null
          network_hashrate?: number | null
          node_key: string
          node_name?: string | null
          omni_block?: number | null
          omni_consensus_hash?: string | null
          omni_version?: string | null
          peers_in?: number | null
          peers_out?: number | null
          pruned?: boolean | null
          public_ip?: string | null
          raw?: string | null
          reported_at?: string
          service_state?: string | null
          size_on_disk?: number | null
          subversion?: string | null
          swap_used_mb?: number | null
          sync_lag?: number | null
          txindex?: boolean | null
          uptime?: string | null
          verdict?: string | null
          verification_progress?: number | null
          warnings?: number | null
        }
        Update: {
          agent_version?: string | null
          asset?: string
          banned_count?: number | null
          binary_path?: string | null
          blocks?: number | null
          build_date?: string | null
          chain_tip_time?: string | null
          conf_path?: string | null
          connections?: number | null
          cpu_count?: number | null
          datadir?: string | null
          difficulty?: number | null
          disk_free?: string | null
          disk_pct?: number | null
          extra?: Json
          failures?: number | null
          feature19_active?: boolean | null
          has_send_to_many?: boolean | null
          headers?: number | null
          hostname?: string | null
          id?: number
          listen_port?: number | null
          load1?: number | null
          load15?: number | null
          load5?: number | null
          log_errors?: number | null
          mem_available_mb?: number | null
          mem_total_mb?: number | null
          mempool_bytes?: number | null
          mempool_tx_count?: number | null
          network_hashrate?: number | null
          node_key?: string
          node_name?: string | null
          omni_block?: number | null
          omni_consensus_hash?: string | null
          omni_version?: string | null
          peers_in?: number | null
          peers_out?: number | null
          pruned?: boolean | null
          public_ip?: string | null
          raw?: string | null
          reported_at?: string
          service_state?: string | null
          size_on_disk?: number | null
          subversion?: string | null
          swap_used_mb?: number | null
          sync_lag?: number | null
          txindex?: boolean | null
          uptime?: string | null
          verdict?: string | null
          verification_progress?: number | null
          warnings?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "node_reports_asset_fkey"
            columns: ["asset"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["symbol"]
          },
        ]
      }
      spinner_install_links: {
        Row: {
          chain: string
          created_at: string
          expires_at: string
          id: string
          label: string | null
          script: string
        }
        Insert: {
          chain: string
          created_at?: string
          expires_at?: string
          id: string
          label?: string | null
          script: string
        }
        Update: {
          chain?: string
          created_at?: string
          expires_at?: string
          id?: string
          label?: string | null
          script?: string
        }
        Relationships: []
      }
      upgrade_tasks: {
        Row: {
          area: string
          created_at: string
          created_by: string | null
          detail: string | null
          id: string
          position: number
          priority: number
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          area?: string
          created_at?: string
          created_by?: string | null
          detail?: string | null
          id?: string
          position?: number
          priority?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          area?: string
          created_at?: string
          created_by?: string | null
          detail?: string | null
          id?: string
          position?: number
          priority?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_monitor_poll: { Args: { p_slot: number }; Returns: boolean }
      dispatch_monitor_poll: { Args: never; Returns: number }
    }
    Enums: {
      check_method: "rpc" | "http_json" | "http_head"
      target_kind:
        | "node"
        | "rpc"
        | "pool"
        | "mining_site"
        | "mempool"
        | "block_explorer"
        | "token_explorer"
        | "payout_service"
        | "ecosystem"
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
      check_method: ["rpc", "http_json", "http_head"],
      target_kind: [
        "node",
        "rpc",
        "pool",
        "mining_site",
        "mempool",
        "block_explorer",
        "token_explorer",
        "payout_service",
        "ecosystem",
      ],
    },
  },
} as const
