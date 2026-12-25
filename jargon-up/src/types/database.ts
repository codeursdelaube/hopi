/**
 * Types de la base, écrits à la main d'après supabase/migrations/.
 * À tenir à jour à chaque migration (ou à régénérer avec `supabase gen types typescript`).
 */

export type Level = "A2" | "B1" | "B2";
export type Plan = "free" | "premium";
export type ExerciseType =
  "multiple_choice" | "match_pairs" | "fill_blank" | "order_words" | "listen_type" | "dialogue";
export type XpSource = "lesson" | "review" | "word_of_day" | "streak_bonus" | "challenge";

type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      fields: Table<
        {
          id: string;
          slug: string;
          name_fr: string;
          name_en: string;
          icon: string | null;
          is_published: boolean;
        },
        "slug" | "name_fr" | "name_en"
      >;
      units: Table<
        {
          id: string;
          field_id: string;
          level: Level;
          position: number;
          title_en: string;
          title_fr: string;
        },
        "field_id" | "level" | "position" | "title_en" | "title_fr"
      >;
      lessons: Table<
        { id: string; unit_id: string; position: number; title_en: string; xp_reward: number },
        "unit_id" | "position" | "title_en"
      >;
      terms: Table<
        {
          id: string;
          field_id: string;
          term: string;
          part_of_speech: string | null;
          definition_en: string;
          explanation_fr: string;
          example_en: string;
          example_fr: string | null;
          pronunciation_ipa: string | null;
          level: Level | null;
        },
        "field_id" | "term" | "definition_en" | "explanation_fr" | "example_en"
      >;
      exercises: Table<
        {
          id: string;
          lesson_id: string;
          term_id: string | null;
          type: ExerciseType;
          position: number;
          payload: unknown;
          explanation_fr: string | null;
        },
        "lesson_id" | "type" | "position" | "payload"
      >;
      daily_words: Table<
        { field_id: string; day: string; term_id: string },
        "field_id" | "day" | "term_id"
      >;
      badges: Table<
        {
          id: string;
          slug: string;
          name_fr: string;
          description_fr: string;
          icon: string | null;
          /** Badge réservé à l'offre Premium (cadenas pour les autres). */
          premium: boolean;
        },
        "slug" | "name_fr" | "description_fr"
      >;
      profiles: Table<
        {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          field_id: string | null;
          level: Level;
          daily_goal_xp: number;
          total_xp: number;
          current_streak: number;
          longest_streak: number;
          last_activity_date: string | null;
          plan: Plan;
          sound_enabled: boolean;
          notify_word_of_day: boolean;
          notify_reviews: boolean;
          reminder_hours: number[];
          tz_offset_minutes: number;
          last_reminder_at: string | null;
          last_seen_at: string;
          last_inactivity_push_at: string | null;
          inactivity_push_count: number;
          created_at: string;
        },
        "id"
      >;
      lesson_progress: Table<
        {
          user_id: string;
          lesson_id: string;
          best_score: number | null;
          completed_at: string | null;
        },
        "user_id" | "lesson_id"
      >;
      term_reviews: Table<
        {
          user_id: string;
          term_id: string;
          ease_factor: number;
          interval_days: number;
          repetitions: number;
          next_review_at: string;
          last_result: boolean | null;
        },
        "user_id" | "term_id"
      >;
      xp_events: Table<
        { id: number; user_id: string; amount: number; source: XpSource; created_at: string },
        "user_id" | "amount" | "source"
      >;
      push_subscriptions: Table<
        {
          id: number;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at: string;
        },
        "user_id" | "endpoint" | "p256dh" | "auth"
      >;
      user_badges: Table<
        { user_id: string; badge_id: string; earned_at: string },
        "user_id" | "badge_id"
      >;
      challenge_rooms: Table<
        {
          id: string;
          creator_id: string;
          field_id: string;
          puzzle: unknown;
          time_limit_seconds: number;
          /** Départ commun fixé par l'hôte ; null = salle d'attente. */
          started_at: string | null;
          created_at: string;
          ends_at: string;
        },
        "creator_id" | "field_id" | "puzzle" | "ends_at"
      >;
      weekly_champions: Table<
        {
          week_start: string;
          user_id: string;
          display_name: string | null;
          weekly_xp: number;
          crowned_at: string;
          celebrated_at: string | null;
        },
        "week_start" | "user_id" | "weekly_xp"
      >;
      ai_explanations: Table<{ id: number; user_id: string; created_at: string }, "user_id">;
      challenge_room_hidden: Table<
        { user_id: string; room_id: string; hidden_at: string },
        "user_id" | "room_id"
      >;
      challenge_room_players: Table<
        {
          room_id: string;
          user_id: string;
          started_at: string;
          finished_at: string | null;
          correct: number | null;
          total: number | null;
          duration_ms: number | null;
          xp: number | null;
          placements: Record<string, string> | null;
          ready: boolean;
        },
        "room_id" | "user_id"
      >;
      payments: Table<
        {
          id: string;
          user_id: string;
          amount: number;
          currency: string;
          reference: string | null;
          checkout_url: string | null;
          status: "pending" | "completed" | "failed";
          environment: string | null;
          created_at: string;
          completed_at: string | null;
        },
        "user_id" | "amount"
      >;
      promo_codes: Table<
        {
          id: string;
          code: string;
          max_uses: number;
          used_count: number;
          expires_at: string;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
        },
        "code" | "max_uses" | "expires_at"
      >;
      promo_redemptions: Table<
        {
          id: string;
          promo_code_id: string;
          user_id: string;
          redeemed_at: string;
        },
        "promo_code_id" | "user_id"
      >;
    };
    Views: Record<never, never>;
    Functions: {
      complete_payment: { Args: { p_reference: string }; Returns: boolean };
      redeem_promo_code: {
        Args: { p_code: string; p_user_id: string };
        Returns: string;
      };
      crown_weekly_champion: { Args: { p_now?: string }; Returns: undefined };
      launch_challenge_room: {
        Args: { p_room_id: string; p_host_id: string; p_countdown_seconds: number };
        Returns: string;
      };
      weekly_leaderboard: {
        Args: { limit_count?: number };
        Returns: {
          display_name: string | null;
          avatar_url: string | null;
          weekly_xp: number;
          is_me: boolean;
        }[];
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

export type Row<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
