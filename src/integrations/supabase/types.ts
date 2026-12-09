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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      academic_years: {
        Row: {
          archived: boolean
          code: string
          code_new: string
          created_at: string
          id: string
          is_current: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          code?: string
          code_new: string
          created_at?: string
          id?: string
          is_current?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          archived?: boolean
          code?: string
          code_new?: string
          created_at?: string
          id?: string
          is_current?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      app_config: {
        Row: {
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          value: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: number
          new_value: Json | null
          old_value: Json | null
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: never
          new_value?: Json | null
          old_value?: Json | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: never
          new_value?: Json | null
          old_value?: Json | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      contacts: {
        Row: {
          contact_type: string
          created_at: string
          id: string
          info: string
          label: string | null
          published: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          contact_type: string
          created_at?: string
          id?: string
          info: string
          label?: string | null
          published?: boolean
          sort_order?: number
        }
        Update: {
          contact_type?: string
          created_at?: string
          id?: string
          info?: string
          label?: string | null
          published?: boolean
          sort_order?: number
        }
        Relationships: []
      }
      exams: {
        Row: {
          academic_year_id: string
          ca_max: number
          class_year_ids: string[]
          created_at: string
          created_by: string | null
          department: Database["public"]["Enums"]["department"]
          exam_date: string
          exam_max: number
          id: string
          name: string
          published_at: string | null
          published_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          ca_max?: number
          class_year_ids?: string[]
          created_at?: string
          created_by?: string | null
          department: Database["public"]["Enums"]["department"]
          exam_date?: string
          exam_max?: number
          id?: string
          name: string
          published_at?: string | null
          published_by?: string | null
          status?: string
        }
        Update: {
          academic_year_id?: string
          ca_max?: number
          class_year_ids?: string[]
          created_at?: string
          created_by?: string | null
          department?: Database["public"]["Enums"]["department"]
          exam_date?: string
          exam_max?: number
          id?: string
          name?: string
          published_at?: string | null
          published_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "exams_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_configs: {
        Row: {
          amount: number
          department: Database["public"]["Enums"]["department"]
          duration_days: number
          id: string
          kind: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          department: Database["public"]["Enums"]["department"]
          duration_days?: number
          id?: string
          kind: string
          updated_at?: string
        }
        Update: {
          amount?: number
          department?: Database["public"]["Enums"]["department"]
          duration_days?: number
          id?: string
          kind?: string
          updated_at?: string
        }
        Relationships: []
      }
      fee_periods: {
        Row: {
          amount_due: number
          amount_paid: number
          created_at: string
          id: string
          period_end: string
          period_start: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount_due: number
          amount_paid?: number
          created_at?: string
          id?: string
          period_end: string
          period_start: string
          student_id: string
        }
        Update: {
          amount_due?: number
          amount_paid?: number
          created_at?: string
          id?: string
          period_end?: string
          period_start?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      gallery: {
        Row: {
          caption: string
          created_at: string
          id: string
          image_url: string
          published: boolean
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          id?: string
          image_url: string
          published?: boolean
          storage_path: string
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          image_url?: string
          published?: boolean
          storage_path?: string
        }
        Relationships: []
      }
      headmaster_departments: {
        Row: {
          department: Database["public"]["Enums"]["department"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          department: Database["public"]["Enums"]["department"]
          user_id: string
        }
        Update: {
          department?: Database["public"]["Enums"]["department"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "headmaster_departments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      headmaster_permissions: {
        Row: {
          action: string
          allowed: boolean
          module: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          allowed?: boolean
          module: string
          updated_at?: string
        }
        Update: {
          action?: string
          allowed?: boolean
          module?: string
          updated_at?: string
        }
        Relationships: []
      }
      hero_slides: {
        Row: {
          caption: string
          created_at: string
          id: string
          image_url: string
          published: boolean
          sort_order: number
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          id?: string
          image_url: string
          published?: boolean
          sort_order?: number
          storage_path?: string | null
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          image_url?: string
          published?: boolean
          sort_order?: number
          storage_path?: string | null
        }
        Relationships: []
      }
      news: {
        Row: {
          author_id: string | null
          content_html: string
          created_at: string
          description: string
          header_image_url: string | null
          id: string
          published_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          content_html?: string
          created_at?: string
          description?: string
          header_image_url?: string | null
          id?: string
          published_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          content_html?: string
          created_at?: string
          description?: string
          header_image_url?: string | null
          id?: string
          published_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          channel: string
          created_at: string
          delivery_status: string
          id: string
          link: string | null
          push_status: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          channel?: string
          created_at?: string
          delivery_status?: string
          id?: string
          link?: string | null
          push_status?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          delivery_status?: string
          id?: string
          link?: string | null
          push_status?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_accounts: {
        Row: {
          account_name: string
          account_number: string
          bank_name: string
          department: Database["public"]["Enums"]["department"] | null
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_name?: string
          account_number?: string
          bank_name?: string
          department?: Database["public"]["Enums"]["department"] | null
          id?: number
          updated_at?: string
        }
        Update: {
          account_name?: string
          account_number?: string
          bank_name?: string
          department?: Database["public"]["Enums"]["department"] | null
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      payment_allocations: {
        Row: {
          amount: number
          fee_period_id: string
          id: string
          payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          fee_period_id: string
          id?: string
          payment_id: string
        }
        Update: {
          amount?: number
          fee_period_id?: string
          id?: string
          payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_fee_period_id_fkey"
            columns: ["fee_period_id"]
            isOneToOne: false
            referencedRelation: "fee_periods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          department: Database["public"]["Enums"]["department"]
          id: string
          kind: string
          note: string | null
          proof_path: string
          status: string
          student_id: string
          submitted_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          department: Database["public"]["Enums"]["department"]
          id?: string
          kind: string
          note?: string | null
          proof_path: string
          status?: string
          student_id: string
          submitted_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount?: number
          department?: Database["public"]["Enums"]["department"]
          id?: string
          kind?: string
          note?: string | null
          proof_path?: string
          status?: string
          student_id?: string
          submitted_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          must_change_password: boolean
          status: Database["public"]["Enums"]["account_status"]
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          must_change_password?: boolean
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          username?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          must_change_password?: boolean
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      programmes: {
        Row: {
          created_at: string
          description: string
          details_html: string
          id: string
          image_url: string | null
          published: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          details_html?: string
          id?: string
          image_url?: string | null
          published?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          details_html?: string
          id?: string
          image_url?: string | null
          published?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      reg_no_pool: {
        Row: {
          department: Database["public"]["Enums"]["department"]
          seq: number
          year_code: string
        }
        ComputedFields: never
        Insert: {
          department: Database["public"]["Enums"]["department"]
          seq: number
          year_code: string
        }
        Update: {
          department?: Database["public"]["Enums"]["department"]
          seq?: number
          year_code?: string
        }
        Relationships: []
      }
      reg_sequences: {
        Row: {
          department: Database["public"]["Enums"]["department"]
          last_value: number
          year_code: string
        }
        ComputedFields: never
        Insert: {
          department: Database["public"]["Enums"]["department"]
          last_value?: number
          year_code: string
        }
        Update: {
          department?: Database["public"]["Enums"]["department"]
          last_value?: number
          year_code?: string
        }
        Relationships: []
      }
      reg_sequences_new: {
        Row: {
          department: Database["public"]["Enums"]["department"]
          last_value: number
          year_code: string
        }
        ComputedFields: never
        Insert: {
          department: Database["public"]["Enums"]["department"]
          last_value?: number
          year_code: string
        }
        Update: {
          department?: Database["public"]["Enums"]["department"]
          last_value?: number
          year_code?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          channel: string
          created_at: string
          delivery_status: string
          error: string | null
          id: string
          sent_by: string | null
          sent_on: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          delivery_status: string
          error?: string | null
          id?: string
          sent_by?: string | null
          sent_on?: string
          student_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          delivery_status?: string
          error?: string | null
          id?: string
          sent_by?: string | null
          sent_on?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      result_amendments: {
        Row: {
          amended_by: string
          created_at: string
          id: string
          new_ca: number | null
          new_exam: number | null
          old_ca: number | null
          old_exam: number | null
          reason: string
          result_item_id: string
        }
        ComputedFields: never
        Insert: {
          amended_by: string
          created_at?: string
          id?: string
          new_ca?: number | null
          new_exam?: number | null
          old_ca?: number | null
          old_exam?: number | null
          reason: string
          result_item_id: string
        }
        Update: {
          amended_by?: string
          created_at?: string
          id?: string
          new_ca?: number | null
          new_exam?: number | null
          old_ca?: number | null
          old_exam?: number | null
          reason?: string
          result_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "result_amendments_result_item_id_fkey"
            columns: ["result_item_id"]
            isOneToOne: false
            referencedRelation: "result_items"
            referencedColumns: ["id"]
          },
        ]
      }
      result_items: {
        Row: {
          ca: number | null
          class_year_id: string | null
          exam: number | null
          exam_id: string
          grade: string | null
          id: string
          status: string
          student_id: string
          subject_id: string
          subject_position: number | null
          submitted_at: string | null
          teacher_id: string | null
          total: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ca?: number | null
          class_year_id?: string | null
          exam?: number | null
          exam_id: string
          grade?: string | null
          id?: string
          status?: string
          student_id: string
          subject_id: string
          subject_position?: number | null
          submitted_at?: string | null
          teacher_id?: string | null
          total?: never
          updated_at?: string
        }
        Update: {
          ca?: number | null
          class_year_id?: string | null
          exam?: number | null
          exam_id?: string
          grade?: string | null
          id?: string
          status?: string
          student_id?: string
          subject_id?: string
          subject_position?: number | null
          submitted_at?: string | null
          teacher_id?: string | null
          total?: never
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "result_items_class_year_id_fkey"
            columns: ["class_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_items_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_items_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_items_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_items_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      results: {
        Row: {
          average: number
          class_year_id: string | null
          exam_id: string
          id: string
          position: number
          published_at: string
          student_id: string
          subjects_count: number
          total: number
        }
        ComputedFields: never
        Insert: {
          average: number
          class_year_id?: string | null
          exam_id: string
          id?: string
          position: number
          published_at?: string
          student_id: string
          subjects_count: number
          total: number
        }
        Update: {
          average?: number
          class_year_id?: string | null
          exam_id?: string
          id?: string
          position?: number
          published_at?: string
          student_id?: string
          subjects_count?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "results_class_year_id_fkey"
            columns: ["class_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      site_pages: {
        Row: {
          content_html: string
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content_html?: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          content_html?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff: {
        Row: {
          contact_info: string | null
          contact_label: string | null
          contact_type: string | null
          created_at: string
          description: string
          id: string
          image_url: string | null
          name: string
          published: boolean
          rank: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_info?: string | null
          contact_label?: string | null
          contact_type?: string | null
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          name: string
          published?: boolean
          rank?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          contact_info?: string | null
          contact_label?: string | null
          contact_type?: string | null
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          name?: string
          published?: boolean
          rank?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      staff_cards: {
        Row: {
          created_at: string
          phone: string | null
          photo_path: string | null
          staff_no: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          phone?: string | null
          photo_path?: string | null
          staff_no?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          phone?: string | null
          photo_path?: string | null
          staff_no?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_cards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_enrollments: {
        Row: {
          academic_year_id: string
          ended_at: string | null
          id: string
          started_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          ended_at?: string | null
          id?: string
          started_at?: string
          student_id: string
        }
        Update: {
          academic_year_id?: string
          ended_at?: string | null
          id?: string
          started_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_enrollments_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_forms: {
        Row: {
          address_line1: string
          address_line2: string | null
          address_line3: string | null
          created_at: string
          date_of_birth: string
          email: string | null
          first_name: string
          guardian_address: string
          guardian_name: string
          guardian_phone: string
          guardian_relationship: string
          other_name: string | null
          parent_accepted: boolean
          parent_undertaking_name: string
          phone: string
          second_name: string
          student_accepted: boolean
          student_id: string
          student_undertaking_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_line1: string
          address_line2?: string | null
          address_line3?: string | null
          created_at?: string
          date_of_birth: string
          email?: string | null
          first_name: string
          guardian_address: string
          guardian_name: string
          guardian_phone: string
          guardian_relationship: string
          other_name?: string | null
          parent_accepted?: boolean
          parent_undertaking_name: string
          phone: string
          second_name: string
          student_accepted?: boolean
          student_id: string
          student_undertaking_name: string
          updated_at?: string
        }
        Update: {
          address_line1?: string
          address_line2?: string | null
          address_line3?: string | null
          created_at?: string
          date_of_birth?: string
          email?: string | null
          first_name?: string
          guardian_address?: string
          guardian_name?: string
          guardian_phone?: string
          guardian_relationship?: string
          other_name?: string | null
          parent_accepted?: boolean
          parent_undertaking_name?: string
          phone?: string
          second_name?: string
          student_accepted?: boolean
          student_id?: string
          student_undertaking_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_forms_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          academic_year_id: string
          created_at: string
          department: Database["public"]["Enums"]["department"]
          enrolled_at: string
          first_name: string
          graduated_at: string | null
          id: string
          other_name: string | null
          phone: string | null
          photo_path: string | null
          reg_no: string
          registration_verified: boolean
          second_name: string
          status: Database["public"]["Enums"]["account_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          created_at?: string
          department: Database["public"]["Enums"]["department"]
          enrolled_at?: string
          first_name: string
          graduated_at?: string | null
          id?: string
          other_name?: string | null
          phone?: string | null
          photo_path?: string | null
          reg_no: string
          registration_verified?: boolean
          second_name: string
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          academic_year_id?: string
          created_at?: string
          department?: Database["public"]["Enums"]["department"]
          enrolled_at?: string
          first_name?: string
          graduated_at?: string | null
          id?: string
          other_name?: string | null
          phone?: string | null
          photo_path?: string | null
          reg_no?: string
          registration_verified?: boolean
          second_name?: string
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          academic_year_id: string | null
          created_at: string
          department: Database["public"]["Enums"]["department"]
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id?: string | null
          created_at?: string
          department: Database["public"]["Enums"]["department"]
          id?: string
          name: string
        }
        Update: {
          academic_year_id?: string | null
          created_at?: string
          department?: Database["public"]["Enums"]["department"]
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestions: {
        Row: {
          body: string
          created_at: string
          email: string
          full_name: string
          id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      teacher_assignments: {
        Row: {
          academic_year_id: string
          id: string
          subject_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          id?: string
          subject_id: string
          teacher_id: string
        }
        Update: {
          academic_year_id?: string
          id?: string
          subject_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_assignments_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_departments: {
        Row: {
          department: Database["public"]["Enums"]["department"]
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          department: Database["public"]["Enums"]["department"]
          teacher_id: string
        }
        Update: {
          department?: Database["public"]["Enums"]["department"]
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_departments_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teachers: {
        Row: {
          active: boolean
          created_at: string
          email: string
          full_name: string
          id: string
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          full_name: string
          id?: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      amend_result_item: {
        Args: { _ca: number; _exam: number; _item: string; _reason: string }
        Returns: undefined
      }
      can: {
        Args: { _action: string; _module: string; _uid: string }
        Returns: boolean
      }
      can_access_department: {
        Args: {
          _department: Database["public"]["Enums"]["department"]
          _uid: string
        }
        Returns: boolean
      }
      create_department_exam: {
        Args: {
          _ca_max: number
          _department: Database["public"]["Enums"]["department"]
          _exam_date: string
          _exam_max: number
          _name: string
        }
        Returns: string
      }
      dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      delete_academic_year_contents: { Args: { _year: string }; Returns: Json }
      delete_student_record: { Args: { _student: string }; Returns: Json }
      delete_unpublished_exam: { Args: { _exam: string }; Returns: undefined }
      ensure_fee_periods: { Args: { _student: string }; Returns: undefined }
      exam_completeness: {
        Args: { _exam: string }
        Returns: {
          missing: number
          required: number
          submitted: number
        }[]
      }
      exam_teacher_progress: {
        Args: { _exam: string }
        Returns: {
          class_name: string
          required: number
          subject_name: string
          submitted: number
          teacher_id: string
          teacher_name: string
          year_id: string
        }[]
      }
      grade_for: { Args: { _score: number }; Returns: string }
      guard_headmaster_department: {
        Args: { _department: Database["public"]["Enums"]["department"] }
        Returns: undefined
      }
      has_my_exam_result: { Args: { _exam: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      headmaster_teacher_access: {
        Args: { _teacher: string; _uid: string; _write?: boolean }
        Returns: boolean
      }
      is_staff: { Args: { _uid: string }; Returns: boolean }
      my_student_id: { Args: Record<PropertyKey, never>; Returns: string }
      my_teacher_id: { Args: Record<PropertyKey, never>; Returns: string }
      next_reg_no: {
        Args: {
          _dept: Database["public"]["Enums"]["department"]
          _year: string
        }
        Returns: string
      }
      notify_all_users: {
        Args: { _body: string; _link: string; _title: string }
        Returns: undefined
      }
      promote_student: {
        Args: { _student: string; _year: string }
        Returns: undefined
      }
      publish_exam: { Args: { _exam: string }; Returns: number }
      refresh_all_fees: { Args: Record<PropertyKey, never>; Returns: undefined }
      refresh_my_fees: { Args: Record<PropertyKey, never>; Returns: undefined }
      reject_payment: {
        Args: { _note: string; _payment: string }
        Returns: undefined
      }
      release_reg_no: {
        Args: {
          _dept: Database["public"]["Enums"]["department"]
          _reg: string
          _year: string
        }
        Returns: undefined
      }
      remove_academic_year: { Args: { _year: string }; Returns: undefined }
      return_exam_sheet: {
        Args: {
          _exam: string
          _subject: string
          _teacher: string
          _year: string
        }
        Returns: undefined
      }
      save_teacher_exam_marks: {
        Args: { _exam: string; _marks: Json; _submit: boolean }
        Returns: number
      }
      save_teacher_exam_sheet: {
        Args: {
          _exam: string
          _marks: Json
          _subject: string
          _submit: boolean
          _year: string
        }
        Returns: number
      }
      set_my_photo: { Args: { _path: string }; Returns: undefined }
      set_my_staff_profile: {
        Args: { _phone: string; _photo_path?: string }
        Returns: undefined
      }
      staff_id_cards: {
        Args: Record<PropertyKey, never>
        Returns: {
          departments: Database["public"]["Enums"]["department"][]
          enrolled_at: string
          full_name: string
          phone: string
          photo_path: string
          staff_no: string
          status: string
          title: string
          user_id: string
        }[]
      }
      staff_qr_details: { Args: { _staff_no: string }; Returns: Json }
      student_qr_details: { Args: { _reg_no: string }; Returns: Json }
      teacher_can_read_exam_item: {
        Args: { _exam: string; _student: string; _subject: string }
        Returns: boolean
      }
      teacher_class_students: {
        Args: {
          _department: Database["public"]["Enums"]["department"]
          _year: string
        }
        Returns: {
          first_name: string
          id: string
          other_name: string
          reg_no: string
          second_name: string
          status: Database["public"]["Enums"]["account_status"]
        }[]
      }
      teacher_has_dept: {
        Args: { _d: Database["public"]["Enums"]["department"] }
        Returns: boolean
      }
      verify_payment: { Args: { _payment: string }; Returns: undefined }
    }
    Enums: {
      account_status: "active" | "suspended" | "graduated"
      app_role: "admin" | "headmaster" | "teacher" | "student"
      department: "islamiyya" | "tahfiz" | "extra"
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
      account_status: ["active", "suspended", "graduated"],
      app_role: ["admin", "headmaster", "teacher", "student"],
      department: ["islamiyya", "tahfiz", "extra"],
    },
  },
} as const
