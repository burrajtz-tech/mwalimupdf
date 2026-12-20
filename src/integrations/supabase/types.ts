export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Announcement = {
  id: string;
  kind: "news" | "promo";
  title_en: string;
  title_sw: string;
  body_en: string;
  body_sw: string;
  destination:
    "" | "tools" | "pricing" | "contact" | "recover" | "scheme-of-work" | "lesson-plan" | "logbook";
  is_published: boolean;
  starts_on: string | null;
  ends_on: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      announcements: {
        Row: Announcement;
        Insert: Pick<Announcement, "kind" | "title_en" | "body_en"> & Partial<Announcement>;
        Update: Partial<Announcement>;
        Relationships: [];
        ComputedFields: never;
      };
      app_settings: {
        Row: {
          default_year: number;
          id: boolean;
          bulk_discount: number;
          bulk_minimum: number;
          lipa_namba: string;
          lipa_name: string;
          payment_methods: NonNullable<Json>;
          payment_note: string;
          teacher_sms_template: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          default_year?: number;
          id?: boolean;
          bulk_discount?: number;
          bulk_minimum?: number;
          lipa_namba?: string;
          lipa_name?: string;
          payment_methods?: NonNullable<Json>;
          payment_note?: string;
          teacher_sms_template?: string;
          updated_at?: string;
        };
        Update: {
          default_year?: number;
          id?: boolean;
          bulk_discount?: number;
          bulk_minimum?: number;
          lipa_namba?: string;
          lipa_name?: string;
          payment_methods?: NonNullable<Json>;
          payment_note?: string;
          teacher_sms_template?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          details: NonNullable<Json>;
          entity: string | null;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          entity?: string | null;
          id?: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          entity?: string | null;
          id?: string;
        };
        Relationships: [];
      };
      calendar_terms: {
        Row: {
          end_date: string;
          id: string;
          name: string;
          period_type: string;
          start_date: string;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          end_date: string;
          id?: string;
          name: string;
          period_type?: string;
          start_date: string;
          year: number;
        };
        Update: {
          end_date?: string;
          id?: string;
          name?: string;
          period_type?: string;
          start_date?: string;
          year?: number;
        };
        Relationships: [];
      };
      classes: {
        Row: {
          id: string;
          level: string;
          name: string;
          rank: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          level?: string;
          name: string;
          rank: number;
        };
        Update: {
          id?: string;
          level?: string;
          name?: string;
          rank?: number;
        };
        Relationships: [];
      };
      content_items: {
        Row: {
          assessment: string;
          class_id: string;
          created_at: string;
          document_data: NonNullable<Json>;
          id: string;
          is_published: boolean;
          language: string;
          main_activity: string;
          main_competence: string;
          methods: string;
          periods: number;
          reference: string;
          resources: string;
          sequence_order: number;
          specific_activities: string[];
          specific_competence: string;
          subject_id: string;
        };
        ComputedFields: never;
        Insert: {
          assessment?: string;
          class_id: string;
          created_at?: string;
          document_data?: NonNullable<Json>;
          id?: string;
          is_published?: boolean;
          language?: string;
          main_activity?: string;
          main_competence?: string;
          methods?: string;
          periods?: number;
          reference?: string;
          resources?: string;
          sequence_order?: number;
          specific_activities?: string[];
          specific_competence?: string;
          subject_id: string;
        };
        Update: {
          assessment?: string;
          class_id?: string;
          created_at?: string;
          document_data?: NonNullable<Json>;
          id?: string;
          is_published?: boolean;
          language?: string;
          main_activity?: string;
          main_competence?: string;
          methods?: string;
          periods?: number;
          reference?: string;
          resources?: string;
          sequence_order?: number;
          specific_activities?: string[];
          specific_competence?: string;
          subject_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "content_items_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_items_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      document_categories: {
        Row: {
          base_price_tzs: number;
          created_at: string;
          description_en: string | null;
          description_sw: string | null;
          id: string;
          is_active: boolean;
          layout: string;
          name_en: string;
          name_sw: string;
          orientation: string;
          requires_calendar: boolean;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          base_price_tzs?: number;
          created_at?: string;
          description_en?: string | null;
          description_sw?: string | null;
          id?: string;
          is_active?: boolean;
          layout?: string;
          name_en: string;
          name_sw: string;
          orientation?: string;
          requires_calendar?: boolean;
          slug: string;
          sort_order?: number;
        };
        Update: {
          base_price_tzs?: number;
          created_at?: string;
          description_en?: string | null;
          description_sw?: string | null;
          id?: string;
          is_active?: boolean;
          layout?: string;
          name_en?: string;
          name_sw?: string;
          orientation?: string;
          requires_calendar?: boolean;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      document_orders: {
        Row: {
          amount_tzs: number;
          arrangement: string[];
          category_id: string;
          class_id: string;
          created_at: string;
          email: string | null;
          id: string;
          options: NonNullable<Json>;
          paid_at: string | null;
          payment_reference: string | null;
          payment_submitted_at: string | null;
          checkout_at: string | null;
          latest_activity_at: string;
          previewed_at: string | null;
          phone_number: string;
          provider: string | null;
          recovery_token: string;
          reference: string;
          school_name: string;
          status: string;
          subject_id: string;
          teacher_name: string;
          user_id: string | null;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          amount_tzs: number;
          arrangement?: string[];
          category_id: string;
          class_id: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          options?: NonNullable<Json>;
          paid_at?: string | null;
          payment_reference?: string | null;
          payment_submitted_at?: string | null;
          checkout_at?: string | null;
          previewed_at?: string | null;
          phone_number: string;
          provider?: string | null;
          recovery_token: string;
          reference: string;
          school_name: string;
          status?: string;
          subject_id: string;
          teacher_name: string;
          user_id?: string | null;
          year: number;
        };
        Update: {
          amount_tzs?: number;
          arrangement?: string[];
          category_id?: string;
          class_id?: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          options?: NonNullable<Json>;
          paid_at?: string | null;
          payment_reference?: string | null;
          payment_submitted_at?: string | null;
          checkout_at?: string | null;
          previewed_at?: string | null;
          phone_number?: string;
          provider?: string | null;
          recovery_token?: string;
          reference?: string;
          school_name?: string;
          status?: string;
          subject_id?: string;
          teacher_name?: string;
          user_id?: string | null;
          year?: number;
        };
        Relationships: [
          {
            foreignKeyName: "document_orders_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "document_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_orders_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_orders_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      period_configs: {
        Row: {
          class_id: string;
          id: string;
          period_minutes: number;
          periods_per_week: number;
          subject_id: string;
        };
        ComputedFields: never;
        Insert: {
          class_id: string;
          id?: string;
          period_minutes?: number;
          periods_per_week?: number;
          subject_id: string;
        };
        Update: {
          class_id?: string;
          id?: string;
          period_minutes?: number;
          periods_per_week?: number;
          subject_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "period_configs_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "period_configs_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          full_name: string | null;
          id: string;
          phone_number: string | null;
          school_name: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          full_name?: string | null;
          id: string;
          phone_number?: string | null;
          school_name?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          full_name?: string | null;
          id?: string;
          phone_number?: string | null;
          school_name?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      subjects: {
        Row: {
          code: string | null;
          id: string;
          name: string;
          registered_class_ids: string[];
          syllabus_metadata: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          code?: string | null;
          id?: string;
          name: string;
          registered_class_ids?: string[];
          syllabus_metadata?: NonNullable<Json>;
        };
        Update: {
          code?: string | null;
          id?: string;
          name?: string;
          registered_class_ids?: string[];
          syllabus_metadata?: NonNullable<Json>;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      publish_subject_workbook: {
        Args: { p_payload: Json; p_subject: string };
        Returns: number;
      };
    };
    Enums: {
      app_role: "admin" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const;
