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
      advent_doors: {
        Row: {
          calendar: string
          day: string
          items: string[]
          xp: number
        }
        ComputedFields: never
        Insert: {
          calendar: string
          day: string
          items?: string[]
          xp?: number
        }
        Update: {
          calendar?: string
          day?: string
          items?: string[]
          xp?: number
        }
        Relationships: []
      }
      advent_opened: {
        Row: {
          calendar: string
          day: string
          got: NonNullable<Json>
          opened_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calendar: string
          day: string
          got?: NonNullable<Json>
          opened_at?: string
          user_id: string
        }
        Update: {
          calendar?: string
          day?: string
          got?: NonNullable<Json>
          opened_at?: string
          user_id?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          event: string
          id: string
          occurred_at: string
          properties: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event: string
          id?: string
          occurred_at?: string
          properties?: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          occurred_at?: string
          properties?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      behavioral_stories: {
        Row: {
          action: string | null
          ai_feedback: Json | null
          created_at: string
          id: string
          market_id: string
          quality_score: number | null
          result: string | null
          situation: string | null
          tags: string[] | null
          task: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          ai_feedback?: Json | null
          created_at?: string
          id?: string
          market_id: string
          quality_score?: number | null
          result?: string | null
          situation?: string | null
          tags?: string[] | null
          task?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action?: string | null
          ai_feedback?: Json | null
          created_at?: string
          id?: string
          market_id?: string
          quality_score?: number | null
          result?: string | null
          situation?: string | null
          tags?: string[] | null
          task?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "behavioral_stories_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      collectible_catalog: {
        Row: {
          created_at: string
          fluency: number
          id: string
          insight: string
          judgment: number
          market_id: string
          name: string
          power: number
          rarity: string
          role: string
          set_name: string
          sort_order: number
          specialty: string
          unlock_threshold: number
          unlock_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fluency?: number
          id: string
          insight: string
          judgment?: number
          market_id: string
          name: string
          power?: number
          rarity: string
          role: string
          set_name: string
          sort_order?: number
          specialty: string
          unlock_threshold?: number
          unlock_type: string
        }
        Update: {
          created_at?: string
          fluency?: number
          id?: string
          insight?: string
          judgment?: number
          market_id?: string
          name?: string
          power?: number
          rarity?: string
          role?: string
          set_name?: string
          sort_order?: number
          specialty?: string
          unlock_threshold?: number
          unlock_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "collectible_catalog_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      concept_mastery: {
        Row: {
          attempts: number
          concept_key: string
          concept_label: string | null
          confident_wrong_count: number
          correct_attempts: number
          created_at: string
          evidence_score: number
          id: string
          last_misconception: string | null
          last_seen_at: string | null
          market_id: string
          state: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          concept_key: string
          concept_label?: string | null
          confident_wrong_count?: number
          correct_attempts?: number
          created_at?: string
          evidence_score?: number
          id?: string
          last_misconception?: string | null
          last_seen_at?: string | null
          market_id: string
          state?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          concept_key?: string
          concept_label?: string | null
          confident_wrong_count?: number
          correct_attempts?: number
          created_at?: string
          evidence_score?: number
          id?: string
          last_misconception?: string | null
          last_seen_at?: string | null
          market_id?: string
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "concept_mastery_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      crown_wins: {
        Row: {
          month: string
          monthly_xp: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          month: string
          monthly_xp: number
          user_id: string
        }
        Update: {
          month?: string
          monthly_xp?: number
          user_id?: string
        }
        Relationships: []
      }
      curriculum_generation_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          current_day: number | null
          days_completed: number
          days_failed: number
          days_target: number
          error_log: Json | null
          id: string
          market_id: string
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          current_day?: number | null
          days_completed?: number
          days_failed?: number
          days_target?: number
          error_log?: Json | null
          id?: string
          market_id: string
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          current_day?: number | null
          days_completed?: number
          days_failed?: number
          days_target?: number
          error_log?: Json | null
          id?: string
          market_id?: string
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      curriculum_rewrite_queue: {
        Row: {
          attempts: number
          claimed_at: string | null
          completed_at: string | null
          created_at: string
          day_number: number
          goal: string
          id: string
          last_error: string | null
          market_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          day_number: number
          goal: string
          id?: string
          last_error?: string | null
          market_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          day_number?: number
          goal?: string
          id?: string
          last_error?: string | null
          market_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      curriculum_rewrite_state: {
        Row: {
          id: boolean
          last_run_at: string | null
          lease_until: string | null
          pause_reason: string | null
          paused: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          last_run_at?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          paused?: boolean
          updated_at?: string
        }
        Update: {
          id?: boolean
          last_run_at?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          paused?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      daily_completions: {
        Row: {
          completed_stack_id: string | null
          completion_date: string
          created_at: string
          demo_completed: boolean
          drills_completed: number
          games_completed: number
          id: string
          lesson_completed: boolean
          market_id: string
          updated_at: string
          user_id: string
          xp_earned: number
        }
        ComputedFields: never
        Insert: {
          completed_stack_id?: string | null
          completion_date?: string
          created_at?: string
          demo_completed?: boolean
          drills_completed?: number
          games_completed?: number
          id?: string
          lesson_completed?: boolean
          market_id: string
          updated_at?: string
          user_id: string
          xp_earned?: number
        }
        Update: {
          completed_stack_id?: string | null
          completion_date?: string
          created_at?: string
          demo_completed?: boolean
          drills_completed?: number
          games_completed?: number
          id?: string
          lesson_completed?: boolean
          market_id?: string
          updated_at?: string
          user_id?: string
          xp_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_completions_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      decision_attempts: {
        Row: {
          concept_key: string
          confidence: string
          created_at: string
          evidence_delta: number
          id: string
          is_correct: boolean
          market_id: string
          misconception_tag: string | null
          scenario_id: string
          selected_option: number
          time_spent_seconds: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          concept_key: string
          confidence?: string
          created_at?: string
          evidence_delta?: number
          id?: string
          is_correct: boolean
          market_id: string
          misconception_tag?: string | null
          scenario_id: string
          selected_option: number
          time_spent_seconds?: number | null
          user_id: string
        }
        Update: {
          concept_key?: string
          confidence?: string
          created_at?: string
          evidence_delta?: number
          id?: string
          is_correct?: boolean
          market_id?: string
          misconception_tag?: string | null
          scenario_id?: string
          selected_option?: number
          time_spent_seconds?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "decision_attempts_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "decision_attempts_scenario_id_fkey"
            columns: ["scenario_id"]
            isOneToOne: false
            referencedRelation: "decision_scenarios"
            referencedColumns: ["id"]
          },
        ]
      }
      decision_scenarios: {
        Row: {
          concept_key: string
          concept_label: string | null
          consequence: string
          correct_option_index: number
          created_at: string
          day_number: number | null
          difficulty: string
          era_tag: string | null
          id: string
          is_active: boolean
          market_id: string
          mechanism: string
          misconception_tags: Json | null
          options: NonNullable<Json>
          prompt: string
          situation: string | null
          stack_id: string | null
          surface: string
        }
        ComputedFields: never
        Insert: {
          concept_key: string
          concept_label?: string | null
          consequence: string
          correct_option_index: number
          created_at?: string
          day_number?: number | null
          difficulty?: string
          era_tag?: string | null
          id?: string
          is_active?: boolean
          market_id: string
          mechanism: string
          misconception_tags?: Json | null
          options: NonNullable<Json>
          prompt: string
          situation?: string | null
          stack_id?: string | null
          surface?: string
        }
        Update: {
          concept_key?: string
          concept_label?: string | null
          consequence?: string
          correct_option_index?: number
          created_at?: string
          day_number?: number | null
          difficulty?: string
          era_tag?: string | null
          id?: string
          is_active?: boolean
          market_id?: string
          mechanism?: string
          misconception_tags?: Json | null
          options?: NonNullable<Json>
          prompt?: string
          situation?: string | null
          stack_id?: string | null
          surface?: string
        }
        Relationships: [
          {
            foreignKeyName: "decision_scenarios_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "decision_scenarios_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      deep_cases: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          day: number
          id: string
          market_id: string
          slot: number
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          created_at?: string
          day: number
          id: string
          market_id: string
          slot: number
          tags?: string[]
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          day?: number
          id?: string
          market_id?: string
          slot?: number
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deep_cases_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverable_entries: {
        Row: {
          content: string
          created_at: string
          day_number: number | null
          goal_key: string
          id: string
          market_id: string
          section_key: string
          source: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          day_number?: number | null
          goal_key?: string
          id?: string
          market_id: string
          section_key: string
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          day_number?: number | null
          goal_key?: string
          id?: string
          market_id?: string
          section_key?: string
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliverable_entries_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      double_xp_grants: {
        Row: {
          case_id: string
          granted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          granted_at?: string
          user_id: string
        }
        Update: {
          case_id?: string
          granted_at?: string
          user_id?: string
        }
        Relationships: []
      }
      drill_questions: {
        Row: {
          category: string
          created_at: string
          day_number: number
          difficulty: string
          explanation: string
          id: string
          is_true: boolean
          market_id: string
          question_number: number
          set_number: number
          source_label: string | null
          stack_id: string | null
          statement: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          day_number: number
          difficulty?: string
          explanation: string
          id?: string
          is_true: boolean
          market_id: string
          question_number?: number
          set_number?: number
          source_label?: string | null
          stack_id?: string | null
          statement: string
        }
        Update: {
          category?: string
          created_at?: string
          day_number?: number
          difficulty?: string
          explanation?: string
          id?: string
          is_true?: boolean
          market_id?: string
          question_number?: number
          set_number?: number
          source_label?: string | null
          stack_id?: string | null
          statement?: string
        }
        Relationships: [
          {
            foreignKeyName: "drill_questions_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drill_questions_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      drills_progress: {
        Row: {
          average_time_seconds: number | null
          completed_count: number | null
          correct_count: number | null
          created_at: string
          drill_type: string
          id: string
          last_completed_at: string | null
          market_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          average_time_seconds?: number | null
          completed_count?: number | null
          correct_count?: number | null
          created_at?: string
          drill_type: string
          id?: string
          last_completed_at?: string | null
          market_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          average_time_seconds?: number | null
          completed_count?: number | null
          correct_count?: number | null
          created_at?: string
          drill_type?: string
          id?: string
          last_completed_at?: string | null
          market_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drills_progress_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          description: string | null
          enabled: boolean
          key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          enabled?: boolean
          key: string
          updated_at?: string
        }
        Update: {
          description?: string | null
          enabled?: boolean
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      friend_nudges: {
        Row: {
          created_at: string
          created_on: string
          id: string
          read_at: string | null
          receiver_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_on?: string
          id?: string
          read_at?: string | null
          receiver_id: string
          sender_id: string
        }
        Update: {
          created_at?: string
          created_on?: string
          id?: string
          read_at?: string | null
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      friend_quests: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          initiator_id: string
          initiator_progress: number
          market_id: string
          partner_id: string
          partner_progress: number
          quest_key: string
          status: string
          target: number
          title: string
          updated_at: string
          week_of: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          initiator_id: string
          initiator_progress?: number
          market_id: string
          partner_id: string
          partner_progress?: number
          quest_key: string
          status?: string
          target: number
          title: string
          updated_at?: string
          week_of: string
          xp_reward?: number
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          initiator_id?: string
          initiator_progress?: number
          market_id?: string
          partner_id?: string
          partner_progress?: number
          quest_key?: string
          status?: string
          target?: number
          title?: string
          updated_at?: string
          week_of?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "friend_quests_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      friend_race_rewards: {
        Row: {
          created_at: string
          outcome: string
          race_id: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          outcome: string
          race_id: string
          user_id: string
          xp: number
        }
        Update: {
          created_at?: string
          outcome?: string
          race_id?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "friend_race_rewards_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "friend_races"
            referencedColumns: ["id"]
          },
        ]
      }
      friend_races: {
        Row: {
          challenger: string
          created_at: string
          ends_at: string | null
          id: string
          opponent: string
          starts_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          challenger: string
          created_at?: string
          ends_at?: string | null
          id?: string
          opponent: string
          starts_at?: string | null
          status?: string
        }
        Update: {
          challenger?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          opponent?: string
          starts_at?: string | null
          status?: string
        }
        Relationships: []
      }
      friend_social_notifications: {
        Row: {
          created_at: string
          kind: string
          sent_by: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          sent_by: string
          subject_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          sent_by?: string
          subject_id?: string
        }
        Relationships: []
      }
      friend_streak_rewards: {
        Row: {
          created_at: string
          milestone: number
          streak_id: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          milestone: number
          streak_id: string
          user_id: string
          xp: number
        }
        Update: {
          created_at?: string
          milestone?: number
          streak_id?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "friend_streak_rewards_streak_id_fkey"
            columns: ["streak_id"]
            isOneToOne: false
            referencedRelation: "friend_streaks"
            referencedColumns: ["id"]
          },
        ]
      }
      friend_streaks: {
        Row: {
          best_length: number
          created_at: string
          ended_at: string | null
          id: string
          invited_by: string
          responded_at: string | null
          started_on: string | null
          status: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          best_length?: number
          created_at?: string
          ended_at?: string | null
          id?: string
          invited_by: string
          responded_at?: string | null
          started_on?: string | null
          status?: string
          user_a: string
          user_b: string
        }
        Update: {
          best_length?: number
          created_at?: string
          ended_at?: string | null
          id?: string
          invited_by?: string
          responded_at?: string | null
          started_on?: string | null
          status?: string
          user_a?: string
          user_b?: string
        }
        Relationships: []
      }
      friendship_notifications: {
        Row: {
          created_at: string
          friendship_id: string
          id: string
          kind: string
          sent_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          friendship_id: string
          id?: string
          kind: string
          sent_by: string
        }
        Update: {
          created_at?: string
          friendship_id?: string
          id?: string
          kind?: string
          sent_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendship_notifications_friendship_id_fkey"
            columns: ["friendship_id"]
            isOneToOne: false
            referencedRelation: "friendships"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          created_at: string
          friend_id: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          friend_id: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      games_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          game_type: string
          id: string
          level: number | null
          market_id: string
          progress_data: Json | null
          score: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          game_type: string
          id?: string
          level?: number | null
          market_id: string
          progress_data?: Json | null
          score?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          game_type?: string
          id?: string
          level?: number | null
          market_id?: string
          progress_data?: Json | null
          score?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "games_progress_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      industry_stats: {
        Row: {
          created_at: string
          id: string
          insight: string | null
          is_active: boolean
          is_approximate: boolean
          label: string
          market_id: string
          max_value: number
          metric_key: string
          min_value: number
          period_label: string | null
          source_name: string | null
          source_url: string | null
          trend: string
          trend_note: string | null
          unit: string | null
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          insight?: string | null
          is_active?: boolean
          is_approximate?: boolean
          label: string
          market_id: string
          max_value: number
          metric_key: string
          min_value: number
          period_label?: string | null
          source_name?: string | null
          source_url?: string | null
          trend?: string
          trend_note?: string | null
          unit?: string | null
          updated_at?: string
          value: number
        }
        Update: {
          created_at?: string
          id?: string
          insight?: string | null
          is_active?: boolean
          is_approximate?: boolean
          label?: string
          market_id?: string
          max_value?: number
          metric_key?: string
          min_value?: number
          period_label?: string | null
          source_name?: string | null
          source_url?: string | null
          trend?: string
          trend_note?: string | null
          unit?: string | null
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "industry_stats_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_analytics: {
        Row: {
          avg_content_score: number | null
          avg_persona_score: number | null
          avg_score: number | null
          avg_structure_score: number | null
          cases_completed: number | null
          created_at: string
          id: string
          market_id: string
          mcqs_attempted: number | null
          mcqs_correct: number | null
          path: string
          session_date: string
          strong_areas: string[] | null
          total_mocks: number | null
          updated_at: string
          user_id: string
          weak_areas: string[] | null
        }
        ComputedFields: never
        Insert: {
          avg_content_score?: number | null
          avg_persona_score?: number | null
          avg_score?: number | null
          avg_structure_score?: number | null
          cases_completed?: number | null
          created_at?: string
          id?: string
          market_id: string
          mcqs_attempted?: number | null
          mcqs_correct?: number | null
          path: string
          session_date?: string
          strong_areas?: string[] | null
          total_mocks?: number | null
          updated_at?: string
          user_id: string
          weak_areas?: string[] | null
        }
        Update: {
          avg_content_score?: number | null
          avg_persona_score?: number | null
          avg_score?: number | null
          avg_structure_score?: number | null
          cases_completed?: number | null
          created_at?: string
          id?: string
          market_id?: string
          mcqs_attempted?: number | null
          mcqs_correct?: number | null
          path?: string
          session_date?: string
          strong_areas?: string[] | null
          total_mocks?: number | null
          updated_at?: string
          user_id?: string
          weak_areas?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "interview_analytics_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_lab_attempts: {
        Row: {
          attempt_type: string
          buzzwords_missed: string[] | null
          buzzwords_used: string[] | null
          content_score: number | null
          created_at: string
          feedback: Json | null
          id: string
          market_id: string
          path: string
          persona: string | null
          persona_score: number | null
          scenario_question: string | null
          score: number | null
          stage: number
          structure_score: number | null
          time_spent_seconds: number | null
          user_id: string
          user_response: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_type: string
          buzzwords_missed?: string[] | null
          buzzwords_used?: string[] | null
          content_score?: number | null
          created_at?: string
          feedback?: Json | null
          id?: string
          market_id: string
          path: string
          persona?: string | null
          persona_score?: number | null
          scenario_question?: string | null
          score?: number | null
          stage: number
          structure_score?: number | null
          time_spent_seconds?: number | null
          user_id: string
          user_response?: string | null
        }
        Update: {
          attempt_type?: string
          buzzwords_missed?: string[] | null
          buzzwords_used?: string[] | null
          content_score?: number | null
          created_at?: string
          feedback?: Json | null
          id?: string
          market_id?: string
          path?: string
          persona?: string | null
          persona_score?: number | null
          scenario_question?: string | null
          score?: number | null
          stage?: number
          structure_score?: number | null
          time_spent_seconds?: number | null
          user_id?: string
          user_response?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interview_lab_attempts_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_leaderboard: {
        Row: {
          avg_score: number | null
          best_score: number | null
          created_at: string
          id: string
          market_id: string
          mocks_completed: number | null
          rank_percentile: number | null
          total_score: number | null
          updated_at: string
          user_id: string
          week_of: string
        }
        ComputedFields: never
        Insert: {
          avg_score?: number | null
          best_score?: number | null
          created_at?: string
          id?: string
          market_id: string
          mocks_completed?: number | null
          rank_percentile?: number | null
          total_score?: number | null
          updated_at?: string
          user_id: string
          week_of?: string
        }
        Update: {
          avg_score?: number | null
          best_score?: number | null
          created_at?: string
          id?: string
          market_id?: string
          mocks_completed?: number | null
          rank_percentile?: number | null
          total_score?: number | null
          updated_at?: string
          user_id?: string
          week_of?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_leaderboard_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_questions: {
        Row: {
          buzzwords: string[] | null
          correct_index: number | null
          created_at: string
          difficulty: string | null
          explanation: string | null
          hero_problem: string | null
          hints: Json | null
          id: string
          is_active: boolean | null
          market_id: string
          options: Json | null
          path: string
          persona_focus: string | null
          question: string
          question_type: string
          reasonable_range: string | null
          sample_answer: string | null
          scenario: string | null
          sort_order: number | null
          stage: number
        }
        ComputedFields: never
        Insert: {
          buzzwords?: string[] | null
          correct_index?: number | null
          created_at?: string
          difficulty?: string | null
          explanation?: string | null
          hero_problem?: string | null
          hints?: Json | null
          id?: string
          is_active?: boolean | null
          market_id: string
          options?: Json | null
          path?: string
          persona_focus?: string | null
          question: string
          question_type?: string
          reasonable_range?: string | null
          sample_answer?: string | null
          scenario?: string | null
          sort_order?: number | null
          stage?: number
        }
        Update: {
          buzzwords?: string[] | null
          correct_index?: number | null
          created_at?: string
          difficulty?: string | null
          explanation?: string | null
          hero_problem?: string | null
          hints?: Json | null
          id?: string
          is_active?: boolean | null
          market_id?: string
          options?: Json | null
          path?: string
          persona_focus?: string | null
          question?: string
          question_type?: string
          reasonable_range?: string | null
          sample_answer?: string | null
          scenario?: string | null
          sort_order?: number | null
          stage?: number
        }
        Relationships: [
          {
            foreignKeyName: "interview_questions_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_attempts: {
        Row: {
          created_at: string
          id: string
          is_correct: boolean
          scenario_id: string
          selected_option: number
          time_spent_seconds: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_correct: boolean
          scenario_id: string
          selected_option: number
          time_spent_seconds?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_correct?: boolean
          scenario_id?: string
          selected_option?: number
          time_spent_seconds?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "investment_attempts_scenario_id_fkey"
            columns: ["scenario_id"]
            isOneToOne: false
            referencedRelation: "investment_scenarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "investment_attempts_scenario_id_fkey"
            columns: ["scenario_id"]
            isOneToOne: false
            referencedRelation: "investment_scenarios_public"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_lab_progress: {
        Row: {
          certified_at: string | null
          created_at: string
          due_diligence_score: number | null
          id: string
          investment_certified: boolean | null
          investment_xp: number | null
          learned_concepts: string[] | null
          market_id: string
          module_progress: Json | null
          paper_trades_completed: number | null
          portfolio_construction_score: number | null
          risk_assessment_score: number | null
          simulation_accuracy: number | null
          thesis_submissions: number | null
          updated_at: string
          user_id: string
          valuation_score: number | null
          watchlist_companies: Json | null
        }
        ComputedFields: never
        Insert: {
          certified_at?: string | null
          created_at?: string
          due_diligence_score?: number | null
          id?: string
          investment_certified?: boolean | null
          investment_xp?: number | null
          learned_concepts?: string[] | null
          market_id: string
          module_progress?: Json | null
          paper_trades_completed?: number | null
          portfolio_construction_score?: number | null
          risk_assessment_score?: number | null
          simulation_accuracy?: number | null
          thesis_submissions?: number | null
          updated_at?: string
          user_id: string
          valuation_score?: number | null
          watchlist_companies?: Json | null
        }
        Update: {
          certified_at?: string | null
          created_at?: string
          due_diligence_score?: number | null
          id?: string
          investment_certified?: boolean | null
          investment_xp?: number | null
          learned_concepts?: string[] | null
          market_id?: string
          module_progress?: Json | null
          paper_trades_completed?: number | null
          portfolio_construction_score?: number | null
          risk_assessment_score?: number | null
          simulation_accuracy?: number | null
          thesis_submissions?: number | null
          updated_at?: string
          user_id?: string
          valuation_score?: number | null
          watchlist_companies?: Json | null
        }
        Relationships: []
      }
      investment_scenarios: {
        Row: {
          correct_option_index: number
          created_at: string
          difficulty: string | null
          explanation: string | null
          id: string
          market_id: string
          options: NonNullable<Json>
          question: string
          real_world_example: string | null
          scenario: string
          scenario_type: string
          tags: string[] | null
          title: string
          valuation_model: string | null
        }
        ComputedFields: never
        Insert: {
          correct_option_index: number
          created_at?: string
          difficulty?: string | null
          explanation?: string | null
          id?: string
          market_id: string
          options?: NonNullable<Json>
          question: string
          real_world_example?: string | null
          scenario: string
          scenario_type: string
          tags?: string[] | null
          title: string
          valuation_model?: string | null
        }
        Update: {
          correct_option_index?: number
          created_at?: string
          difficulty?: string | null
          explanation?: string | null
          id?: string
          market_id?: string
          options?: NonNullable<Json>
          question?: string
          real_world_example?: string | null
          scenario?: string
          scenario_type?: string
          tags?: string[] | null
          title?: string
          valuation_model?: string | null
        }
        Relationships: []
      }
      league_memberships: {
        Row: {
          created_at: string
          final_rank: number | null
          id: string
          market_id: string
          result: string | null
          tier: string
          updated_at: string
          user_id: string
          week_of: string
          weekly_xp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          final_rank?: number | null
          id?: string
          market_id: string
          result?: string | null
          tier?: string
          updated_at?: string
          user_id: string
          week_of: string
          weekly_xp?: number
        }
        Update: {
          created_at?: string
          final_rank?: number | null
          id?: string
          market_id?: string
          result?: string | null
          tier?: string
          updated_at?: string
          user_id?: string
          week_of?: string
          weekly_xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "league_memberships_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      learner_focus: {
        Row: {
          chosen_day: number | null
          created_at: string
          focus_key: string
          focus_label: string
          id: string
          market_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chosen_day?: number | null
          created_at?: string
          focus_key: string
          focus_label: string
          id?: string
          market_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          chosen_day?: number | null
          created_at?: string
          focus_key?: string
          focus_label?: string
          id?: string
          market_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lesson_deep_dives: {
        Row: {
          case_study: NonNullable<Json>
          concept: string
          created_at: string
          goal_key: string
          id: string
          key_terms: NonNullable<Json>
          market_id: string
          mechanism: NonNullable<Json>
          model: string | null
          sources: NonNullable<Json>
          stack_id: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          case_study?: NonNullable<Json>
          concept: string
          created_at?: string
          goal_key?: string
          id?: string
          key_terms?: NonNullable<Json>
          market_id: string
          mechanism?: NonNullable<Json>
          model?: string | null
          sources?: NonNullable<Json>
          stack_id: string
          summary: string
          updated_at?: string
        }
        Update: {
          case_study?: NonNullable<Json>
          concept?: string
          created_at?: string
          goal_key?: string
          id?: string
          key_terms?: NonNullable<Json>
          market_id?: string
          mechanism?: NonNullable<Json>
          model?: string | null
          sources?: NonNullable<Json>
          stack_id?: string
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_deep_dives_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_deep_dives_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      markets: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id: string
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      news_items: {
        Row: {
          category_tag: string | null
          created_at: string
          id: string
          image_url: string | null
          market_id: string
          published_at: string
          source_name: string
          source_url: string
          stack_id: string | null
          summary: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          category_tag?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          market_id: string
          published_at?: string
          source_name: string
          source_url: string
          stack_id?: string | null
          summary?: string | null
          title: string
        }
        Update: {
          category_tag?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          market_id?: string
          published_at?: string
          source_name?: string
          source_url?: string
          stack_id?: string | null
          summary?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_items_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          content: string
          created_at: string
          id: string
          linked_label: string | null
          market_id: string | null
          slide_id: string | null
          stack_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          linked_label?: string | null
          market_id?: string | null
          slide_id?: string | null
          stack_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          linked_label?: string | null
          market_id?: string | null
          slide_id?: string | null
          stack_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_slide_id_fkey"
            columns: ["slide_id"]
            isOneToOne: false
            referencedRelation: "slides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      perk_waitlist: {
        Row: {
          consent_email: boolean
          created_at: string
          item_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consent_email?: boolean
          created_at?: string
          item_id: string
          user_id: string
        }
        Update: {
          consent_email?: boolean
          created_at?: string
          item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "perk_waitlist_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_snapshots: {
        Row: {
          category_breakdown: Json | null
          created_at: string
          id: string
          market_id: string
          positions: NonNullable<Json>
          snapshot_name: string
          strategy_notes: string | null
          total_allocation: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_breakdown?: Json | null
          created_at?: string
          id?: string
          market_id: string
          positions?: NonNullable<Json>
          snapshot_name?: string
          strategy_notes?: string | null
          total_allocation?: number | null
          user_id: string
        }
        Update: {
          category_breakdown?: Json | null
          created_at?: string
          id?: string
          market_id?: string
          positions?: NonNullable<Json>
          snapshot_name?: string
          strategy_notes?: string | null
          total_allocation?: number | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          ai_consent_at: string | null
          ai_consent_declined_at: string | null
          avatar_url: string | null
          created_at: string
          demo_onboarding_status: string
          display_name: string | null
          familiarity_level: string | null
          featured_collectible_id: string | null
          friend_code: string | null
          id: string
          is_pro_user: boolean
          notification_preferences: Json | null
          pro_plan_type: string | null
          pro_subscription_date: string | null
          pro_trial_end_date: string | null
          pro_trial_start_date: string | null
          push_token: string | null
          selected_market: string | null
          timezone: string | null
          updated_at: string
          use_industry_mascots: boolean
          username: string | null
          voice_consent_at: string | null
        }
        ComputedFields: never
        Insert: {
          ai_consent_at?: string | null
          ai_consent_declined_at?: string | null
          avatar_url?: string | null
          created_at?: string
          demo_onboarding_status?: string
          display_name?: string | null
          familiarity_level?: string | null
          featured_collectible_id?: string | null
          friend_code?: string | null
          id: string
          is_pro_user?: boolean
          notification_preferences?: Json | null
          pro_plan_type?: string | null
          pro_subscription_date?: string | null
          pro_trial_end_date?: string | null
          pro_trial_start_date?: string | null
          push_token?: string | null
          selected_market?: string | null
          timezone?: string | null
          updated_at?: string
          use_industry_mascots?: boolean
          username?: string | null
          voice_consent_at?: string | null
        }
        Update: {
          ai_consent_at?: string | null
          ai_consent_declined_at?: string | null
          avatar_url?: string | null
          created_at?: string
          demo_onboarding_status?: string
          display_name?: string | null
          familiarity_level?: string | null
          featured_collectible_id?: string | null
          friend_code?: string | null
          id?: string
          is_pro_user?: boolean
          notification_preferences?: Json | null
          pro_plan_type?: string | null
          pro_subscription_date?: string | null
          pro_trial_end_date?: string | null
          pro_trial_start_date?: string | null
          push_token?: string | null
          selected_market?: string | null
          timezone?: string | null
          updated_at?: string
          use_industry_mascots?: boolean
          username?: string | null
          voice_consent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_featured_collectible_id_fkey"
            columns: ["featured_collectible_id"]
            isOneToOne: false
            referencedRelation: "collectible_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_selected_market_fkey"
            columns: ["selected_market"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      review_queue: {
        Row: {
          concept: string
          created_at: string
          ease_factor: number
          id: string
          interval_days: number
          last_grade: number | null
          market_id: string
          next_review_at: string
          review_count: number
          slide_number: number | null
          stack_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          concept: string
          created_at?: string
          ease_factor?: number
          id?: string
          interval_days?: number
          last_grade?: number | null
          market_id: string
          next_review_at?: string
          review_count?: number
          slide_number?: number | null
          stack_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          concept?: string
          created_at?: string
          ease_factor?: number
          id?: string
          interval_days?: number
          last_grade?: number | null
          market_id?: string
          next_review_at?: string
          review_count?: number
          slide_number?: number | null
          stack_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_queue_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_queue_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_evaluations: {
        Row: {
          activity_type: string
          created_at: string
          id: string
          market_id: string
          result: NonNullable<Json>
          source_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          created_at?: string
          id?: string
          market_id: string
          result?: NonNullable<Json>
          source_key: string
          user_id: string
        }
        Update: {
          activity_type?: string
          created_at?: string
          id?: string
          market_id?: string
          result?: NonNullable<Json>
          source_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_evaluations_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_insights: {
        Row: {
          content: string | null
          created_at: string
          id: string
          slide_id: string | null
          stack_id: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          slide_id?: string | null
          stack_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          slide_id?: string | null
          stack_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_insights_slide_id_fkey"
            columns: ["slide_id"]
            isOneToOne: false
            referencedRelation: "slides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_insights_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      seminar_chat_messages: {
        Row: {
          created_at: string
          id: string
          is_pinned: boolean
          like_count: number
          message: string
          parent_id: string | null
          reply_count: number
          seminar_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_pinned?: boolean
          like_count?: number
          message: string
          parent_id?: string | null
          reply_count?: number
          seminar_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_pinned?: boolean
          like_count?: number
          message?: string
          parent_id?: string | null
          reply_count?: number
          seminar_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seminar_chat_messages_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "seminar_chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seminar_chat_messages_seminar_id_fkey"
            columns: ["seminar_id"]
            isOneToOne: false
            referencedRelation: "seminars"
            referencedColumns: ["id"]
          },
        ]
      }
      seminar_message_likes: {
        Row: {
          created_at: string
          id: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seminar_message_likes_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "seminar_chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      seminar_prep_modules: {
        Row: {
          content: string | null
          correct_index: number | null
          created_at: string
          estimated_minutes: number
          flashcards: Json | null
          id: string
          key_takeaways: Json | null
          module_type: string
          quiz_options: Json | null
          quiz_question: string | null
          reflection_prompt: string | null
          scenario_brief: string | null
          seminar_id: string
          sort_order: number
          title: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          correct_index?: number | null
          created_at?: string
          estimated_minutes?: number
          flashcards?: Json | null
          id?: string
          key_takeaways?: Json | null
          module_type?: string
          quiz_options?: Json | null
          quiz_question?: string | null
          reflection_prompt?: string | null
          scenario_brief?: string | null
          seminar_id: string
          sort_order?: number
          title: string
          xp_reward?: number
        }
        Update: {
          content?: string | null
          correct_index?: number | null
          created_at?: string
          estimated_minutes?: number
          flashcards?: Json | null
          id?: string
          key_takeaways?: Json | null
          module_type?: string
          quiz_options?: Json | null
          quiz_question?: string | null
          reflection_prompt?: string | null
          scenario_brief?: string | null
          seminar_id?: string
          sort_order?: number
          title?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "seminar_prep_modules_seminar_id_fkey"
            columns: ["seminar_id"]
            isOneToOne: false
            referencedRelation: "seminars"
            referencedColumns: ["id"]
          },
        ]
      }
      seminar_registrations: {
        Row: {
          attended: boolean
          id: string
          prep_completed: boolean
          prep_modules_done: number
          registered_at: string
          seminar_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attended?: boolean
          id?: string
          prep_completed?: boolean
          prep_modules_done?: number
          registered_at?: string
          seminar_id: string
          user_id: string
        }
        Update: {
          attended?: boolean
          id?: string
          prep_completed?: boolean
          prep_modules_done?: number
          registered_at?: string
          seminar_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seminar_registrations_seminar_id_fkey"
            columns: ["seminar_id"]
            isOneToOne: false
            referencedRelation: "seminars"
            referencedColumns: ["id"]
          },
        ]
      }
      seminars: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          is_pro_only: boolean
          key_takeaways: Json | null
          market_id: string
          mini_case: string | null
          post_content_at: string | null
          prep_start_at: string | null
          scheduled_at: string
          speaker_avatar_url: string | null
          speaker_name: string | null
          speaker_title: string | null
          status: string
          tags: string[] | null
          title: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          is_pro_only?: boolean
          key_takeaways?: Json | null
          market_id: string
          mini_case?: string | null
          post_content_at?: string | null
          prep_start_at?: string | null
          scheduled_at: string
          speaker_avatar_url?: string | null
          speaker_name?: string | null
          speaker_title?: string | null
          status?: string
          tags?: string[] | null
          title: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          is_pro_only?: boolean
          key_takeaways?: Json | null
          market_id?: string
          mini_case?: string | null
          post_content_at?: string | null
          prep_start_at?: string | null
          scheduled_at?: string
          speaker_avatar_url?: string | null
          speaker_name?: string | null
          speaker_title?: string | null
          status?: string
          tags?: string[] | null
          title?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seminars_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_deals: {
        Row: {
          deal_date: string
          item_id: string
          price: number
        }
        ComputedFields: never
        Insert: {
          deal_date: string
          item_id: string
          price: number
        }
        Update: {
          deal_date?: string
          item_id?: string
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "shop_deals_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_items: {
        Row: {
          acquisition: string
          art_ready: boolean
          created_at: string
          hidden: boolean
          id: string
          kind: string
          meta: NonNullable<Json>
          name: string
          price: number | null
          rarity: string | null
          requirements: NonNullable<Json>
          slot: string | null
          status: string
          stock_left: number | null
          stock_total: number | null
        }
        ComputedFields: never
        Insert: {
          acquisition?: string
          art_ready?: boolean
          created_at?: string
          hidden?: boolean
          id: string
          kind: string
          meta?: NonNullable<Json>
          name: string
          price?: number | null
          rarity?: string | null
          requirements?: NonNullable<Json>
          slot?: string | null
          status?: string
          stock_left?: number | null
          stock_total?: number | null
        }
        Update: {
          acquisition?: string
          art_ready?: boolean
          created_at?: string
          hidden?: boolean
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          name?: string
          price?: number | null
          rarity?: string | null
          requirements?: NonNullable<Json>
          slot?: string | null
          status?: string
          stock_left?: number | null
          stock_total?: number | null
        }
        Relationships: []
      }
      slides: {
        Row: {
          body: string
          created_at: string
          id: string
          slide_number: number
          sources: Json | null
          stack_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          slide_number: number
          sources?: Json | null
          stack_id: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          slide_number?: number
          sources?: Json | null
          stack_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "slides_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      spend_ledger: {
        Row: {
          amount: number
          created_at: string
          id: string
          idem_key: string
          item_id: string
          reason: string
          ref_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          idem_key: string
          item_id: string
          reason?: string
          ref_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          idem_key?: string
          item_id?: string
          reason?: string
          ref_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spend_ledger_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spend_ledger_ref_id_fkey"
            columns: ["ref_id"]
            isOneToOne: false
            referencedRelation: "spend_ledger"
            referencedColumns: ["id"]
          },
        ]
      }
      stacks: {
        Row: {
          authored_lesson: Json | null
          created_at: string
          duration_minutes: number | null
          id: string
          market_id: string
          metadata: Json | null
          published_at: string | null
          stack_type: string
          tags: string[] | null
          title: string
        }
        ComputedFields: never
        Insert: {
          authored_lesson?: Json | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          market_id: string
          metadata?: Json | null
          published_at?: string | null
          stack_type: string
          tags?: string[] | null
          title: string
        }
        Update: {
          authored_lesson?: Json | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          market_id?: string
          metadata?: Json | null
          published_at?: string | null
          stack_type?: string
          tags?: string[] | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "stacks_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_freezes: {
        Row: {
          created_at: string
          freeze_date: string | null
          id: string
          kind: string
          market_id: string
          used_at: string
          user_id: string
          week_of: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          freeze_date?: string | null
          id?: string
          kind?: string
          market_id: string
          used_at?: string
          user_id: string
          week_of?: string
        }
        Update: {
          created_at?: string
          freeze_date?: string | null
          id?: string
          kind?: string
          market_id?: string
          used_at?: string
          user_id?: string
          week_of?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_freezes_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      summaries: {
        Row: {
          content: string
          created_at: string
          for_date: string
          id: string
          key_takeaways: Json | null
          market_id: string
          summary_type: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          for_date: string
          id?: string
          key_takeaways?: Json | null
          market_id: string
          summary_type: string
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          for_date?: string
          id?: string
          key_takeaways?: Json | null
          market_id?: string
          summary_type?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "summaries_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_attempts: {
        Row: {
          created_at: string
          id: string
          is_correct: boolean
          scenario_id: string
          selected_option: number
          time_spent_seconds: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_correct: boolean
          scenario_id: string
          selected_option: number
          time_spent_seconds?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_correct?: boolean
          scenario_id?: string
          selected_option?: number
          time_spent_seconds?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trainer_attempts_scenario_id_fkey"
            columns: ["scenario_id"]
            isOneToOne: false
            referencedRelation: "trainer_scenarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainer_attempts_scenario_id_fkey"
            columns: ["scenario_id"]
            isOneToOne: false
            referencedRelation: "trainer_scenarios_public"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_scenarios: {
        Row: {
          correct_option_index: number
          created_at: string
          feedback_common_mistake: string | null
          feedback_mental_model: string | null
          feedback_pro_reasoning: string | null
          follow_up_question: string | null
          id: string
          market_id: string
          options: NonNullable<Json>
          question: string
          scenario: string
          sources: Json | null
          tags: string[] | null
        }
        ComputedFields: never
        Insert: {
          correct_option_index: number
          created_at?: string
          feedback_common_mistake?: string | null
          feedback_mental_model?: string | null
          feedback_pro_reasoning?: string | null
          follow_up_question?: string | null
          id?: string
          market_id: string
          options?: NonNullable<Json>
          question: string
          scenario: string
          sources?: Json | null
          tags?: string[] | null
        }
        Update: {
          correct_option_index?: number
          created_at?: string
          feedback_common_mistake?: string | null
          feedback_mental_model?: string | null
          feedback_pro_reasoning?: string | null
          follow_up_question?: string | null
          id?: string
          market_id?: string
          options?: NonNullable<Json>
          question?: string
          scenario?: string
          sources?: Json | null
          tags?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "trainer_scenarios_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          id: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_activity_patterns: {
        Row: {
          hour_counts: number[]
          last_open_at: string | null
          preferred_hour: number | null
          sample_count: number
          updated_at: string
          user_id: string
          utc_offset_minutes: number
        }
        ComputedFields: never
        Insert: {
          hour_counts?: number[]
          last_open_at?: string | null
          preferred_hour?: number | null
          sample_count?: number
          updated_at?: string
          user_id: string
          utc_offset_minutes?: number
        }
        Update: {
          hour_counts?: number[]
          last_open_at?: string | null
          preferred_hour?: number | null
          sample_count?: number
          updated_at?: string
          user_id?: string
          utc_offset_minutes?: number
        }
        Relationships: []
      }
      user_boosts: {
        Row: {
          double_xp_until: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          double_xp_until?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          double_xp_until?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_collectibles: {
        Row: {
          collectible_id: string
          id: string
          market_id: string
          reward_source_key: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          collectible_id: string
          id?: string
          market_id: string
          reward_source_key: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          collectible_id?: string
          id?: string
          market_id?: string
          reward_source_key?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_collectibles_collectible_id_fkey"
            columns: ["collectible_id"]
            isOneToOne: false
            referencedRelation: "collectible_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_collectibles_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_equipped: {
        Row: {
          item_id: string | null
          slot: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          item_id?: string | null
          slot: string
          updated_at?: string
          user_id: string
        }
        Update: {
          item_id?: string | null
          slot?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_equipped_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      user_inventory: {
        Row: {
          acquired_at: string
          item_id: string
          qty: number
          seen_at: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          item_id: string
          qty?: number
          seen_at?: string | null
          source: string
          user_id: string
        }
        Update: {
          acquired_at?: string
          item_id?: string
          qty?: number
          seen_at?: string | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_inventory_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      user_market_milestones: {
        Row: {
          description: string
          id: string
          market_id: string
          milestone_key: string
          reward_source_key: string
          title: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          description: string
          id?: string
          market_id: string
          milestone_key: string
          reward_source_key: string
          title: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          description?: string
          id?: string
          market_id?: string
          milestone_key?: string
          reward_source_key?: string
          title?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_market_milestones_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_milestones: {
        Row: {
          milestone: number
          reached_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          milestone: number
          reached_at?: string
          user_id: string
        }
        Update: {
          milestone?: number
          reached_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_progress: {
        Row: {
          completed_stacks: string[] | null
          created_at: string
          current_day: number | null
          current_streak: number | null
          familiarity_level: string | null
          id: string
          last_activity_at: string | null
          learning_goal: string | null
          longest_streak: number | null
          market_id: string
          start_date: string
          streak_expires_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_stacks?: string[] | null
          created_at?: string
          current_day?: number | null
          current_streak?: number | null
          familiarity_level?: string | null
          id?: string
          last_activity_at?: string | null
          learning_goal?: string | null
          longest_streak?: number | null
          market_id: string
          start_date?: string
          streak_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_stacks?: string[] | null
          created_at?: string
          current_day?: number | null
          current_streak?: number | null
          familiarity_level?: string | null
          id?: string
          last_activity_at?: string | null
          learning_goal?: string | null
          longest_streak?: number | null
          market_id?: string
          start_date?: string
          streak_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_progress_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_shop_goal: {
        Row: {
          item_id: string
          set_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          item_id: string
          set_at?: string
          user_id: string
        }
        Update: {
          item_id?: string
          set_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_shop_goal_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      user_xp: {
        Row: {
          created_at: string
          current_level: number
          id: string
          market_id: string
          startup_stage: number
          total_xp: number
          updated_at: string
          user_id: string
          xp_to_next_level: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_level?: number
          id?: string
          market_id: string
          startup_stage?: number
          total_xp?: number
          updated_at?: string
          user_id: string
          xp_to_next_level?: number
        }
        Update: {
          created_at?: string
          current_level?: number
          id?: string
          market_id?: string
          startup_stage?: number
          total_xp?: number
          updated_at?: string
          user_id?: string
          xp_to_next_level?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_xp_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      watchlist_theses: {
        Row: {
          company_id: string
          company_name: string
          created_at: string
          id: string
          last_reviewed_at: string | null
          market_id: string
          review_count: number | null
          review_due_at: string
          still_valid: boolean | null
          thesis: string
          ticker: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          company_name: string
          created_at?: string
          id?: string
          last_reviewed_at?: string | null
          market_id: string
          review_count?: number | null
          review_due_at?: string
          still_valid?: boolean | null
          thesis: string
          ticker?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          company_name?: string
          created_at?: string
          id?: string
          last_reviewed_at?: string | null
          market_id?: string
          review_count?: number | null
          review_due_at?: string
          still_valid?: boolean | null
          thesis?: string
          ticker?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weekly_case_placements: {
        Row: {
          board_size: number
          case_id: string
          created_at: string
          rank: number
          score: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          board_size: number
          case_id: string
          created_at?: string
          rank: number
          score?: number | null
          user_id: string
        }
        Update: {
          board_size?: number
          case_id?: string
          created_at?: string
          rank?: number
          score?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_case_placements_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "weekly_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_case_scoring: {
        Row: {
          case_id: string
          common_traps: NonNullable<Json>
          facts: NonNullable<Json>
          model_answer: NonNullable<Json>
          rubric: NonNullable<Json>
          stale_after: string | null
          time_sensitive: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          case_id: string
          common_traps?: NonNullable<Json>
          facts?: NonNullable<Json>
          model_answer: NonNullable<Json>
          rubric: NonNullable<Json>
          stale_after?: string | null
          time_sensitive?: NonNullable<Json>
        }
        Update: {
          case_id?: string
          common_traps?: NonNullable<Json>
          facts?: NonNullable<Json>
          model_answer?: NonNullable<Json>
          rubric?: NonNullable<Json>
          stale_after?: string | null
          time_sensitive?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "weekly_case_scoring_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "weekly_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_case_submissions: {
        Row: {
          answers: NonNullable<Json>
          breakdown: Json | null
          case_id: string
          expert_flag: boolean
          id: string
          released_at: string | null
          score: number | null
          score_attempts: number
          score_error: string | null
          scored_at: string | null
          scoring_started_at: string | null
          seconds_spent: number | null
          sharpen: string | null
          status: string
          strongest_move: string | null
          submitted_at: string
          user_id: string
          word_count: number
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          breakdown?: Json | null
          case_id: string
          expert_flag?: boolean
          id?: string
          released_at?: string | null
          score?: number | null
          score_attempts?: number
          score_error?: string | null
          scored_at?: string | null
          scoring_started_at?: string | null
          seconds_spent?: number | null
          sharpen?: string | null
          status?: string
          strongest_move?: string | null
          submitted_at?: string
          user_id: string
          word_count: number
        }
        Update: {
          answers?: NonNullable<Json>
          breakdown?: Json | null
          case_id?: string
          expert_flag?: boolean
          id?: string
          released_at?: string | null
          score?: number | null
          score_attempts?: number
          score_error?: string | null
          scored_at?: string | null
          scoring_started_at?: string | null
          seconds_spent?: number | null
          sharpen?: string | null
          status?: string
          strongest_move?: string | null
          submitted_at?: string
          user_id?: string
          word_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekly_case_submissions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "weekly_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_cases: {
        Row: {
          closes_at: string
          content: NonNullable<Json>
          created_at: string
          id: string
          kind: string
          market_id: string | null
          opens_at: string
          presented_by: string
          status: string
          title: string
          topic: string
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          closes_at: string
          content: NonNullable<Json>
          created_at?: string
          id: string
          kind?: string
          market_id?: string | null
          opens_at: string
          presented_by?: string
          status?: string
          title: string
          topic: string
          updated_at?: string
          week_start: string
        }
        Update: {
          closes_at?: string
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          kind?: string
          market_id?: string | null
          opens_at?: string
          presented_by?: string
          status?: string
          title?: string
          topic?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_cases_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_transactions: {
        Row: {
          created_at: string
          description: string | null
          id: string
          market_id: string
          source_id: string | null
          source_type: string
          user_id: string
          xp_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          market_id: string
          source_id?: string | null
          source_type: string
          user_id: string
          xp_amount: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          market_id?: string
          source_id?: string | null
          source_type?: string
          user_id?: string
          xp_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "xp_transactions_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      investment_scenarios_public: {
        Row: {
          created_at: string | null
          difficulty: string | null
          id: string | null
          market_id: string | null
          options: Json | null
          question: string | null
          scenario: string | null
          scenario_type: string | null
          tags: string[] | null
          title: string | null
          valuation_model: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          difficulty?: string | null
          id?: string | null
          market_id?: string | null
          options?: Json | null
          question?: string | null
          scenario?: string | null
          scenario_type?: string | null
          tags?: string[] | null
          title?: string | null
          valuation_model?: string | null
        }
        Update: {
          created_at?: string | null
          difficulty?: string | null
          id?: string | null
          market_id?: string | null
          options?: Json | null
          question?: string | null
          scenario?: string | null
          scenario_type?: string | null
          tags?: string[] | null
          title?: string | null
          valuation_model?: string | null
        }
        Relationships: []
      }
      leaderboard_period_xp: {
        Row: {
          market_id: string | null
          monthly_xp: number | null
          user_id: string | null
          weekly_xp: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "xp_transactions_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      leaderboard_progress: {
        Row: {
          current_streak: number | null
          last_activity_at: string | null
          market_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          current_streak?: number | null
          last_activity_at?: string | null
          market_id?: string | null
          user_id?: string | null
        }
        Update: {
          current_streak?: number | null
          last_activity_at?: string | null
          market_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_progress_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      leaderboard_xp: {
        Row: {
          current_level: number | null
          market_id: string | null
          total_xp: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          current_level?: number | null
          market_id?: string | null
          total_xp?: number | null
          user_id?: string | null
        }
        Update: {
          current_level?: number | null
          market_id?: string | null
          total_xp?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_xp_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      public_profiles: {
        Row: {
          avatar_url: string | null
          display_name: string | null
          friend_code: string | null
          id: string | null
          selected_market: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          display_name?: string | null
          friend_code?: string | null
          id?: string | null
          selected_market?: string | null
        }
        Update: {
          avatar_url?: string | null
          display_name?: string | null
          friend_code?: string | null
          id?: string | null
          selected_market?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_selected_market_fkey"
            columns: ["selected_market"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_scenarios_public: {
        Row: {
          created_at: string | null
          id: string | null
          market_id: string | null
          options: Json | null
          question: string | null
          scenario: string | null
          sources: Json | null
          tags: string[] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          market_id?: string | null
          options?: Json | null
          question?: string | null
          scenario?: string | null
          sources?: Json | null
          tags?: string[] | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          market_id?: string | null
          options?: Json | null
          question?: string | null
          scenario?: string | null
          sources?: Json | null
          tags?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "trainer_scenarios_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _are_friends: { Args: { p_a: string; p_b: string }; Returns: boolean }
      _award_social_xp: {
        Args: {
          p_amount: number
          p_description: string
          p_source: string
          p_source_id: string
          p_user: string
        }
        Returns: undefined
      }
      _did_lesson: { Args: { p_day: string; p_user: string }; Returns: boolean }
      _friend_streak_length: {
        Args: { p_a: string; p_b: string; p_started: string }
        Returns: number
      }
      _friend_streak_milestones: {
        Args: Record<PropertyKey, never>
        Returns: {
          milestone: number
          xp: number
        }[]
      }
      _local_today: { Args: { p_user: string }; Returns: string }
      _race_xp: {
        Args: { p_from: string; p_to: string; p_user: string }
        Returns: number
      }
      accept_invite: { Args: { p_code: string }; Returns: Json }
      assign_day_tags_to_market: {
        Args: { p_market_id: string }
        Returns: number
      }
      calculate_level: { Args: { xp: number }; Returns: number }
      calculate_startup_stage: { Args: { xp: number }; Returns: number }
      cancel_friend_race: { Args: { p_race: string }; Returns: undefined }
      challenge_friend_race: { Args: { p_friend: string }; Returns: string }
      claim_curriculum_rewrite_batch: {
        Args: { p_lease_seconds?: number; p_limit?: number }
        Returns: {
          attempts: number
          claimed_at: string | null
          completed_at: string | null
          created_at: string
          day_number: number
          goal: string
          id: string
          last_error: string | null
          market_id: string
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "curriculum_rewrite_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_demo_onboarding_reward: {
        Args: { p_market_id: string; p_today: string }
        Returns: number
      }
      claim_friend_race_reward: { Args: { p_race: string }; Returns: Json }
      claim_friend_streak_rewards: { Args: { p_streak: string }; Returns: Json }
      current_league_season_start: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      current_week_start: { Args: Record<PropertyKey, never>; Returns: string }
      decay_concept_mastery: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      end_friend_streak: { Args: { p_streak: string }; Returns: undefined }
      evaluate_market_rewards: {
        Args: {
          p_accuracy?: number
          p_activity_type: string
          p_market_id: string
          p_source_key: string
        }
        Returns: Json
      }
      finalize_weekly_case: { Args: { p_case_id: string }; Returns: number }
      friend_quest_progress: {
        Args: {
          p_key: string
          p_market: string
          p_user: string
          p_week: string
        }
        Returns: number
      }
      generate_friend_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_available_day: { Args: { p_start_date: string }; Returns: number }
      get_equipped_looks: {
        Args: { p_user_ids: string[] }
        Returns: {
          look: Json
          user_id: string
          wears_crown: boolean
        }[]
      }
      get_friend_social: { Args: Record<PropertyKey, never>; Returns: Json }
      get_friends_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          current_level: number
          current_streak: number
          display_name: string
          friend_code: string
          friend_id: string
          friendship_id: string
          last_activity_at: string
          lesson_done_today: boolean
          month_xp: number
          nudged_today: boolean
          selected_market: string
        }[]
      }
      get_invite_preview: {
        Args: { p_code: string }
        Returns: {
          avatar_url: string
          first_name: string
        }[]
      }
      get_monthly_standings: {
        Args: { p_market_id: string; p_season_start: string }
        Returns: {
          avatar_url: string
          current_level: number
          current_streak: number
          display_name: string
          last_activity_at: string
          monthly_xp: number
          tier: string
          user_id: string
        }[]
      }
      get_public_looks: {
        Args: { p_market_id: string; p_user_ids: string[] }
        Returns: {
          look: Json
          user_id: string
          wears_crown: boolean
        }[]
      }
      get_weekly_case_board: {
        Args: { p_case_id: string }
        Returns: {
          display_name: string
          friend_code: string
          is_me: boolean
          rank: number
          score: number
          user_id: string
        }[]
      }
      get_weekly_case_result: { Args: { p_case_id: string }; Returns: Json }
      get_weekly_case_reveal: { Args: { p_case_id: string }; Returns: Json }
      grant_crown_keepsakes: { Args: { p_month: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_user_xp: {
        Args: { p_amount: number; p_market_id: string; p_user_id: string }
        Returns: {
          created_at: string
          current_level: number
          id: string
          market_id: string
          startup_stage: number
          total_xp: number
          updated_at: string
          user_id: string
          xp_to_next_level: number
        }
        SetofOptions: {
          from: "*"
          to: "user_xp"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      league_group_size: {
        Args: { p_market_id: string; p_tier: string }
        Returns: number
      }
      leo_streak_gift: {
        Args: { p_claim?: boolean; p_market_id: string; p_today: string }
        Returns: Json
      }
      next_league_tier: {
        Args: { p_direction: number; p_tier: string }
        Returns: string
      }
      record_app_open: {
        Args: { p_local_hour: number; p_utc_offset_minutes: number }
        Returns: number
      }
      record_weekly_case_placements: {
        Args: { p_case_id: string }
        Returns: number
      }
      release_curriculum_rewrite_lease: {
        Args: { p_pause_reason?: string }
        Returns: undefined
      }
      respond_friend_quest: {
        Args: { p_accept: boolean; p_quest_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          id: string
          initiator_id: string
          initiator_progress: number
          market_id: string
          partner_id: string
          partner_progress: number
          quest_key: string
          status: string
          target: number
          title: string
          updated_at: string
          week_of: string
          xp_reward: number
        }
        SetofOptions: {
          from: "*"
          to: "friend_quests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      respond_friend_race: {
        Args: { p_accept: boolean; p_race: string }
        Returns: string
      }
      respond_friend_streak: {
        Args: { p_accept: boolean; p_streak: string }
        Returns: string
      }
      run_league_rollover: { Args: Record<PropertyKey, never>; Returns: number }
      safe_tz: { Args: { p_tz: string }; Returns: string }
      search_public_profiles: {
        Args: { p_query: string }
        Returns: {
          avatar_url: string
          display_name: string
          friend_code: string
          id: string
          selected_market: string
        }[]
      }
      set_featured_collectible: {
        Args: { p_collectible_id: string }
        Returns: undefined
      }
      shop_advent_open: {
        Args: { p_calendar: string; p_day: string; p_today: string }
        Returns: Json
      }
      shop_advent_state: {
        Args: { p_calendar: string }
        Returns: {
          day: string
          got: Json
        }[]
      }
      shop_balance: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance: number
          earned: number
          gifted: number
          spent: number
        }[]
      }
      shop_check_rewards: {
        Args: Record<PropertyKey, never>
        Returns: {
          item_id: string
          name: string
        }[]
      }
      shop_claim_gift: { Args: { p_gift: string }; Returns: Json }
      shop_daily_deals: {
        Args: { p_date: string }
        Returns: {
          deal_price: number
          item_id: string
          price: number
        }[]
      }
      shop_equip: { Args: { p_item_id: string; p_slot: string }; Returns: Json }
      shop_join_waitlist: {
        Args: { p_consent?: boolean; p_item_id: string }
        Returns: number
      }
      shop_mark_seen: { Args: { p_item_ids: string[] }; Returns: undefined }
      shop_perks: {
        Args: Record<PropertyKey, never>
        Returns: {
          email_ok: boolean
          item_id: string
          joined: boolean
          waitlist: number
        }[]
      }
      shop_purchase: {
        Args: { p_deal_date?: string; p_idem_key: string; p_item_id: string }
        Returns: Json
      }
      shop_repair_check: {
        Args: { p_market_id: string; p_today: string; p_user: string }
        Returns: Json
      }
      shop_repair_status: {
        Args: { p_market_id: string; p_today: string }
        Returns: Json
      }
      shop_repair_streak: {
        Args: { p_idem_key: string; p_market_id: string; p_today: string }
        Returns: Json
      }
      shop_set_price: { Args: { p_item_id: string }; Returns: number }
      shop_set_price_for: {
        Args: { p_item_id: string; p_user: string }
        Returns: number
      }
      shop_unmet_requirement: {
        Args: { p_req: Json; p_user: string }
        Returns: string
      }
      shop_use_double_xp: { Args: Record<PropertyKey, never>; Returns: Json }
      shop_use_freeze: {
        Args: { p_local_date: string; p_market_id: string }
        Returns: boolean
      }
      shop_wears_crown: {
        Args: { p_month?: string; p_user: string }
        Returns: boolean
      }
      shop_weekly_case_placement: {
        Args: { p_case_id: string; p_user: string }
        Returns: {
          board_size: number
          rank: number
          score: number
        }[]
      }
      shop_weekly_case_top3: { Args: { p_user: string }; Returns: boolean }
      shop_xp_earned: { Args: { p_user: string }; Returns: number }
      start_friend_streak: { Args: { p_friend: string }; Returns: string }
      stop_curriculum_rewrite_schedule: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      streak_day_kept: {
        Args: { p_day: string; p_market_id: string; p_user: string }
        Returns: boolean
      }
      submit_decision_answer: {
        Args: {
          p_confidence?: string
          p_scenario_id: string
          p_selected_option: number
          p_time_spent?: number
        }
        Returns: Json
      }
      submit_investment_answer: {
        Args: {
          p_scenario_id: string
          p_selected_option: number
          p_time_spent?: number
        }
        Returns: Json
      }
      submit_trainer_answer: {
        Args: {
          p_scenario_id: string
          p_selected_option: number
          p_time_spent?: number
        }
        Returns: Json
      }
      submit_weekly_case: {
        Args: { p_answers: Json; p_case_id: string; p_seconds?: number }
        Returns: Json
      }
      sync_friend_quests: { Args: { p_market_id: string }; Returns: number }
      sync_local_streak: {
        Args: { p_market_id: string; p_today: string }
        Returns: {
          completed_stacks: string[] | null
          created_at: string
          current_day: number | null
          current_streak: number | null
          familiarity_level: string | null
          id: string
          last_activity_at: string | null
          learning_goal: string | null
          longest_streak: number | null
          market_id: string
          start_date: string
          streak_expires_at: string | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "user_progress"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sync_my_league: {
        Args: { p_market_id: string }
        Returns: {
          created_at: string
          final_rank: number | null
          id: string
          market_id: string
          result: string | null
          tier: string
          updated_at: string
          user_id: string
          week_of: string
          weekly_xp: number
        }
        SetofOptions: {
          from: "*"
          to: "league_memberships"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sync_my_monthly_league: {
        Args: { p_market_id: string; p_season_start: string }
        Returns: {
          created_at: string
          final_rank: number | null
          id: string
          market_id: string
          result: string | null
          tier: string
          updated_at: string
          user_id: string
          week_of: string
          weekly_xp: number
        }
        SetofOptions: {
          from: "*"
          to: "league_memberships"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
