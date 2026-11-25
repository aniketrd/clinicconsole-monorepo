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
      appointment_events: {
        Row: {
          action: string
          actor_member_id: string | null
          appointment_id: string
          at: string
          from_status: Database["public"]["Enums"]["appointment_status"] | null
          hospital_id: string
          id: number
          reason: string | null
          to_status: Database["public"]["Enums"]["appointment_status"]
        }
        Insert: {
          action: string
          actor_member_id?: string | null
          appointment_id: string
          at?: string
          from_status?: Database["public"]["Enums"]["appointment_status"] | null
          hospital_id: string
          id?: never
          reason?: string | null
          to_status: Database["public"]["Enums"]["appointment_status"]
        }
        Update: {
          action?: string
          actor_member_id?: string | null
          appointment_id?: string
          at?: string
          from_status?: Database["public"]["Enums"]["appointment_status"] | null
          hospital_id?: string
          id?: never
          reason?: string | null
          to_status?: Database["public"]["Enums"]["appointment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "appointment_events_actor_member_id_fkey"
            columns: ["actor_member_id"]
            isOneToOne: false
            referencedRelation: "hospital_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_events_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_events_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        Insert: {
          booked_by: string
          booking_code: string
          called_at?: string | null
          cancel_note?: string | null
          cancel_reason?: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at?: string | null
          client_request_id: string
          completed_at?: string | null
          created_at?: string
          doctor_id: string
          fee?: number | null
          follow_up_of_id?: string | null
          hospital_id: string
          id?: string
          is_late?: boolean
          moved_from_id?: string | null
          patient_id: string
          priority_at?: string | null
          priority_note?: string | null
          priority_reason?:
            | Database["public"]["Enums"]["priority_reason"]
            | null
          queue_key?: number | null
          rescheduled_to_id?: string | null
          session_id: string
          status?: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at?: string
          visit_reason?: string | null
        }
        Update: {
          booked_by?: string
          booking_code?: string
          called_at?: string | null
          cancel_note?: string | null
          cancel_reason?: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at?: string | null
          client_request_id?: string
          completed_at?: string | null
          created_at?: string
          doctor_id?: string
          fee?: number | null
          follow_up_of_id?: string | null
          hospital_id?: string
          id?: string
          is_late?: boolean
          moved_from_id?: string | null
          patient_id?: string
          priority_at?: string | null
          priority_note?: string | null
          priority_reason?:
            | Database["public"]["Enums"]["priority_reason"]
            | null
          queue_key?: number | null
          rescheduled_to_id?: string | null
          session_id?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          token?: number
          updated_at?: string
          visit_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_booked_by_fkey"
            columns: ["booked_by"]
            isOneToOne: false
            referencedRelation: "hospital_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_follow_up_of_id_fkey"
            columns: ["follow_up_of_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_moved_from_id_fkey"
            columns: ["moved_from_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_rescheduled_to_id_fkey"
            columns: ["rescheduled_to_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          at: string
          changes: Json
          hospital_id: string
          id: number
          row_id: string
          table_name: string
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          at?: string
          changes: Json
          hospital_id: string
          id?: never
          row_id: string
          table_name: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          at?: string
          changes?: Json
          hospital_id?: string
          id?: never
          row_id?: string
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      consultation_notes: {
        Row: {
          appointment_id: string
          author_member_id: string
          body: string
          created_at: string
          hospital_id: string
          updated_at: string
        }
        Insert: {
          appointment_id: string
          author_member_id: string
          body: string
          created_at?: string
          hospital_id: string
          updated_at?: string
        }
        Update: {
          appointment_id?: string
          author_member_id?: string
          body?: string
          created_at?: string
          hospital_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultation_notes_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: true
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultation_notes_author_member_id_fkey"
            columns: ["author_member_id"]
            isOneToOne: false
            referencedRelation: "hospital_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultation_notes_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          chamber: string | null
          consultation_fee: number | null
          created_at: string
          full_name: string
          hospital_id: string
          id: string
          is_active: boolean
          late_arrival_gap: number | null
          member_id: string | null
          name_local: Json | null
          qualification: string | null
          registration_no: string | null
          specialty_code: string | null
          specialty_other: string | null
          updated_at: string
        }
        Insert: {
          chamber?: string | null
          consultation_fee?: number | null
          created_at?: string
          full_name: string
          hospital_id: string
          id?: string
          is_active?: boolean
          late_arrival_gap?: number | null
          member_id?: string | null
          name_local?: Json | null
          qualification?: string | null
          registration_no?: string | null
          specialty_code?: string | null
          specialty_other?: string | null
          updated_at?: string
        }
        Update: {
          chamber?: string | null
          consultation_fee?: number | null
          created_at?: string
          full_name?: string
          hospital_id?: string
          id?: string
          is_active?: boolean
          late_arrival_gap?: number | null
          member_id?: string | null
          name_local?: Json | null
          qualification?: string | null
          registration_no?: string | null
          specialty_code?: string | null
          specialty_other?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctors_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctors_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "hospital_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctors_specialty_code_fkey"
            columns: ["specialty_code"]
            isOneToOne: false
            referencedRelation: "specialties"
            referencedColumns: ["code"]
          },
        ]
      }
      hospital_members: {
        Row: {
          app_language: string | null
          created_at: string
          deactivated_at: string | null
          full_name: string
          hospital_id: string
          id: string
          last_seen_at: string | null
          phone: string | null
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["member_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          app_language?: string | null
          created_at?: string
          deactivated_at?: string | null
          full_name: string
          hospital_id: string
          id?: string
          last_seen_at?: string | null
          phone?: string | null
          role: Database["public"]["Enums"]["member_role"]
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          app_language?: string | null
          created_at?: string
          deactivated_at?: string | null
          full_name?: string
          hospital_id?: string
          id?: string
          last_seen_at?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_members_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitals: {
        Row: {
          address_line: string | null
          booking_window_days: number
          cea_reg_no: string | null
          city: string
          client_request_id: string
          close_requested_at: string | null
          close_requested_by: string | null
          closed_at: string | null
          closed_by: string | null
          code: string
          created_at: string
          created_by: string
          hfr_id: string | null
          id: string
          languages: string[]
          late_arrival_gap: number
          logo_path: string | null
          name: string
          name_local: Json | null
          phone: string
          pin: string | null
          state: string | null
          status: Database["public"]["Enums"]["hospital_status"]
          time_zone: string
          type: Database["public"]["Enums"]["hospital_type"] | null
          updated_at: string
          verification_doc_path: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        Insert: {
          address_line?: string | null
          booking_window_days?: number
          cea_reg_no?: string | null
          city: string
          client_request_id: string
          close_requested_at?: string | null
          close_requested_by?: string | null
          closed_at?: string | null
          closed_by?: string | null
          code: string
          created_at?: string
          created_by: string
          hfr_id?: string | null
          id?: string
          languages?: string[]
          late_arrival_gap?: number
          logo_path?: string | null
          name: string
          name_local?: Json | null
          phone: string
          pin?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["hospital_status"]
          time_zone?: string
          type?: Database["public"]["Enums"]["hospital_type"] | null
          updated_at?: string
          verification_doc_path?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          address_line?: string | null
          booking_window_days?: number
          cea_reg_no?: string | null
          city?: string
          client_request_id?: string
          close_requested_at?: string | null
          close_requested_by?: string | null
          closed_at?: string | null
          closed_by?: string | null
          code?: string
          created_at?: string
          created_by?: string
          hfr_id?: string | null
          id?: string
          languages?: string[]
          late_arrival_gap?: number
          logo_path?: string | null
          name?: string
          name_local?: Json | null
          phone?: string
          pin?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["hospital_status"]
          time_zone?: string
          type?: Database["public"]["Enums"]["hospital_type"] | null
          updated_at?: string
          verification_doc_path?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: []
      }
      invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          code: string
          created_at: string
          doctor_id: string | null
          email: string
          expires_at: string
          full_name: string
          hospital_id: string
          id: string
          invited_by: string
          link_token: string
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["invite_status"]
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          code: string
          created_at?: string
          doctor_id?: string | null
          email: string
          expires_at?: string
          full_name: string
          hospital_id: string
          id?: string
          invited_by: string
          link_token: string
          role: Database["public"]["Enums"]["member_role"]
          status?: Database["public"]["Enums"]["invite_status"]
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          code?: string
          created_at?: string
          doctor_id?: string | null
          email?: string
          expires_at?: string
          full_name?: string
          hospital_id?: string
          id?: string
          invited_by?: string
          link_token?: string
          role?: Database["public"]["Enums"]["member_role"]
          status?: Database["public"]["Enums"]["invite_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "hospital_members"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address_line: string
          age_recorded_on: string | null
          age_years: number | null
          allergies: string | null
          alt_phone: string | null
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          blood_group: string | null
          city: string
          created_at: string
          created_by: string
          dob: string | null
          email: string | null
          emergency_name: string | null
          emergency_phone: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender"]
          guardian_name: string | null
          guardian_relation: string | null
          hospital_id: string
          id: string
          is_archived: boolean
          name_key: string | null
          name_phonetic: string
          patient_code: string
          phone: string
          pin: string
          preferred_language: string
          updated_at: string
        }
        Insert: {
          address_line: string
          age_recorded_on?: string | null
          age_years?: number | null
          allergies?: string | null
          alt_phone?: string | null
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          blood_group?: string | null
          city: string
          created_at?: string
          created_by: string
          dob?: string | null
          email?: string | null
          emergency_name?: string | null
          emergency_phone?: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender"]
          guardian_name?: string | null
          guardian_relation?: string | null
          hospital_id: string
          id?: string
          is_archived?: boolean
          name_key?: string | null
          name_phonetic?: string
          patient_code: string
          phone: string
          pin: string
          preferred_language: string
          updated_at?: string
        }
        Update: {
          address_line?: string
          age_recorded_on?: string | null
          age_years?: number | null
          allergies?: string | null
          alt_phone?: string | null
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          blood_group?: string | null
          city?: string
          created_at?: string
          created_by?: string
          dob?: string | null
          email?: string | null
          emergency_name?: string | null
          emergency_phone?: string | null
          full_name?: string
          gender?: Database["public"]["Enums"]["gender"]
          guardian_name?: string | null
          guardian_relation?: string | null
          hospital_id?: string
          id?: string
          is_archived?: boolean
          name_key?: string | null
          name_phonetic?: string
          patient_code?: string
          phone?: string
          pin?: string
          preferred_language?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patients_archived_by_fkey"
            columns: ["archived_by"]
            isOneToOne: false
            referencedRelation: "hospital_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "hospital_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          appointment_id: string
          client_request_id: string
          hospital_id: string
          id: string
          method: string
          recorded_at: string
          recorded_by: string
          reference: string | null
          status: string
          void_note: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          amount: number
          appointment_id: string
          client_request_id: string
          hospital_id: string
          id?: string
          method: string
          recorded_at?: string
          recorded_by: string
          reference?: string | null
          status?: string
          void_note?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          appointment_id?: string
          client_request_id?: string
          hospital_id?: string
          id?: string
          method?: string
          recorded_at?: string
          recorded_by?: string
          reference?: string | null
          status?: string
          void_note?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "hospital_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "hospital_members"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_blocks: {
        Row: {
          created_at: string
          doctor_id: string
          end_time: string
          hospital_id: string
          id: string
          is_active: boolean
          name: string | null
          start_time: string
          token_limit: number | null
          updated_at: string
          weekdays: number[]
        }
        Insert: {
          created_at?: string
          doctor_id: string
          end_time: string
          hospital_id: string
          id?: string
          is_active?: boolean
          name?: string | null
          start_time: string
          token_limit?: number | null
          updated_at?: string
          weekdays: number[]
        }
        Update: {
          created_at?: string
          doctor_id?: string
          end_time?: string
          hospital_id?: string
          id?: string
          is_active?: boolean
          name?: string | null
          start_time?: string
          token_limit?: number | null
          updated_at?: string
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "schedule_blocks_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_blocks_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          auto_cancelled: boolean
          block_id: string | null
          cancel_note: string | null
          created_at: string
          doctor_id: string
          end_time: string
          ended_at: string | null
          hospital_id: string
          id: string
          is_custom: boolean
          name: string | null
          next_token: number
          paused_at: string | null
          session_date: string
          start_time: string
          started_at: string | null
          status: Database["public"]["Enums"]["session_status"]
          token_limit: number | null
          updated_at: string
        }
        Insert: {
          auto_cancelled?: boolean
          block_id?: string | null
          cancel_note?: string | null
          created_at?: string
          doctor_id: string
          end_time: string
          ended_at?: string | null
          hospital_id: string
          id?: string
          is_custom?: boolean
          name?: string | null
          next_token?: number
          paused_at?: string | null
          session_date: string
          start_time: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["session_status"]
          token_limit?: number | null
          updated_at?: string
        }
        Update: {
          auto_cancelled?: boolean
          block_id?: string | null
          cancel_note?: string | null
          created_at?: string
          doctor_id?: string
          end_time?: string
          ended_at?: string | null
          hospital_id?: string
          id?: string
          is_custom?: boolean
          name?: string | null
          next_token?: number
          paused_at?: string | null
          session_date?: string
          start_time?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["session_status"]
          token_limit?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "schedule_blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      specialties: {
        Row: {
          code: string
          created_at: string
          is_active: boolean
          sort_order: number
        }
        Insert: {
          code: string
          created_at?: string
          is_active?: boolean
          sort_order?: number
        }
        Update: {
          code?: string
          created_at?: string
          is_active?: boolean
          sort_order?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      block_archive: {
        Args: { p_block: string }
        Returns: {
          created_at: string
          doctor_id: string
          end_time: string
          hospital_id: string
          id: string
          is_active: boolean
          name: string | null
          start_time: string
          token_limit: number | null
          updated_at: string
          weekdays: number[]
        }
        SetofOptions: {
          from: "*"
          to: "schedule_blocks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      block_save: {
        Args: {
          p_block?: string
          p_doctor: string
          p_end_time: string
          p_name?: string
          p_start_time: string
          p_token_limit?: number
          p_weekdays: number[]
        }
        Returns: {
          created_at: string
          doctor_id: string
          end_time: string
          hospital_id: string
          id: string
          is_active: boolean
          name: string | null
          start_time: string
          token_limit: number | null
          updated_at: string
          weekdays: number[]
        }
        SetofOptions: {
          from: "*"
          to: "schedule_blocks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      book_appointment: {
        Args: {
          p_check_in_now?: boolean
          p_client_request_id: string
          p_follow_up_of?: string
          p_patient: string
          p_session: string
          p_visit_reason?: string
        }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      call_next: {
        Args: { p_finish_current?: boolean; p_session: string }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_appointment: {
        Args: {
          p_appointment: string
          p_note?: string
          p_reason: Database["public"]["Enums"]["cancel_reason"]
        }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      check_in: {
        Args: { p_appointment: string }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      clear_priority: {
        Args: { p_appointment: string }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_hospital: {
        Args: {
          p_address_line?: string
          p_city: string
          p_client_request_id: string
          p_i_am_doctor: boolean
          p_name: string
          p_phone: string
          p_pin?: string
          p_state?: string
        }
        Returns: {
          address_line: string | null
          booking_window_days: number
          cea_reg_no: string | null
          city: string
          client_request_id: string
          close_requested_at: string | null
          close_requested_by: string | null
          closed_at: string | null
          closed_by: string | null
          code: string
          created_at: string
          created_by: string
          hfr_id: string | null
          id: string
          languages: string[]
          late_arrival_gap: number
          logo_path: string | null
          name: string
          name_local: Json | null
          phone: string
          pin: string | null
          state: string | null
          status: Database["public"]["Enums"]["hospital_status"]
          time_zone: string
          type: Database["public"]["Enums"]["hospital_type"] | null
          updated_at: string
          verification_doc_path: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        SetofOptions: {
          from: "*"
          to: "hospitals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      display_board: { Args: { p_hospital?: string }; Returns: Json }
      doctor_cancel_future: {
        Args: { p_doctor: string; p_note?: string }
        Returns: Json
      }
      doctor_update: {
        Args: { p_doctor: string; p_fields: Json }
        Returns: {
          chamber: string | null
          consultation_fee: number | null
          created_at: string
          full_name: string
          hospital_id: string
          id: string
          is_active: boolean
          late_arrival_gap: number | null
          member_id: string | null
          name_local: Json | null
          qualification: string | null
          registration_no: string | null
          specialty_code: string | null
          specialty_other: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "doctors"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      find_patients: {
        Args: { p_hospital: string; p_query: string }
        Returns: {
          address_line: string
          age_recorded_on: string | null
          age_years: number | null
          allergies: string | null
          alt_phone: string | null
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          blood_group: string | null
          city: string
          created_at: string
          created_by: string
          dob: string | null
          email: string | null
          emergency_name: string | null
          emergency_phone: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender"]
          guardian_name: string | null
          guardian_relation: string | null
          hospital_id: string
          id: string
          is_archived: boolean
          name_key: string | null
          name_phonetic: string
          patient_code: string
          phone: string
          pin: string
          preferred_language: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "patients"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_doctor_openings: {
        Args: {
          p_exclude_session?: string
          p_from: string
          p_hospital: string
          p_now: string
          p_to: string
        }
        Returns: {
          block_name: string | null
          doctor_id: string
          end_time: string
          name: string | null
          session_date: string
          session_id: string
          start_time: string
          token_left: number | null
        }[]
      }
      hospital_request_close: {
        Args: { p_confirm_name: string; p_hospital: string }
        Returns: {
          address_line: string | null
          booking_window_days: number
          cea_reg_no: string | null
          city: string
          client_request_id: string
          close_requested_at: string | null
          close_requested_by: string | null
          closed_at: string | null
          closed_by: string | null
          code: string
          created_at: string
          created_by: string
          hfr_id: string | null
          id: string
          languages: string[]
          late_arrival_gap: number
          logo_path: string | null
          name: string
          name_local: Json | null
          phone: string
          pin: string | null
          state: string | null
          status: Database["public"]["Enums"]["hospital_status"]
          time_zone: string
          type: Database["public"]["Enums"]["hospital_type"] | null
          updated_at: string
          verification_doc_path: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        SetofOptions: {
          from: "*"
          to: "hospitals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      hospital_update: {
        Args: { p_fields: Json; p_hospital: string }
        Returns: {
          address_line: string | null
          booking_window_days: number
          cea_reg_no: string | null
          city: string
          client_request_id: string
          close_requested_at: string | null
          close_requested_by: string | null
          closed_at: string | null
          closed_by: string | null
          code: string
          created_at: string
          created_by: string
          hfr_id: string | null
          id: string
          languages: string[]
          late_arrival_gap: number
          logo_path: string | null
          name: string
          name_local: Json | null
          phone: string
          pin: string | null
          state: string | null
          status: Database["public"]["Enums"]["hospital_status"]
          time_zone: string
          type: Database["public"]["Enums"]["hospital_type"] | null
          updated_at: string
          verification_doc_path: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        SetofOptions: {
          from: "*"
          to: "hospitals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      hospital_withdraw_close: {
        Args: { p_hospital: string }
        Returns: {
          address_line: string | null
          booking_window_days: number
          cea_reg_no: string | null
          city: string
          client_request_id: string
          close_requested_at: string | null
          close_requested_by: string | null
          closed_at: string | null
          closed_by: string | null
          code: string
          created_at: string
          created_by: string
          hfr_id: string | null
          id: string
          languages: string[]
          late_arrival_gap: number
          logo_path: string | null
          name: string
          name_local: Json | null
          phone: string
          pin: string | null
          state: string | null
          status: Database["public"]["Enums"]["hospital_status"]
          time_zone: string
          type: Database["public"]["Enums"]["hospital_type"] | null
          updated_at: string
          verification_doc_path: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        SetofOptions: {
          from: "*"
          to: "hospitals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      invite_accept: { Args: { p_code: string }; Returns: Json }
      invite_check: {
        Args: { p_code: string; p_email: string; p_hospital_code: string }
        Returns: Json
      }
      invite_create: {
        Args: {
          p_email: string
          p_full_name: string
          p_hospital: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: {
          accepted_at: string | null
          accepted_by: string | null
          code: string
          created_at: string
          doctor_id: string | null
          email: string
          expires_at: string
          full_name: string
          hospital_id: string
          id: string
          invited_by: string
          link_token: string
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["invite_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "invites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      invite_preview: {
        Args: { p_link_token: string }
        Returns: {
          hospital_name: string
          role: Database["public"]["Enums"]["member_role"]
        }[]
      }
      invite_renew: {
        Args: { p_invite: string }
        Returns: {
          accepted_at: string | null
          accepted_by: string | null
          code: string
          created_at: string
          doctor_id: string | null
          email: string
          expires_at: string
          full_name: string
          hospital_id: string
          id: string
          invited_by: string
          link_token: string
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["invite_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "invites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      invite_revoke: {
        Args: { p_invite: string }
        Returns: {
          accepted_at: string | null
          accepted_by: string | null
          code: string
          created_at: string
          doctor_id: string | null
          email: string
          expires_at: string
          full_name: string
          hospital_id: string
          id: string
          invited_by: string
          link_token: string
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["invite_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "invites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      invite_set_role: {
        Args: {
          p_invite: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: {
          accepted_at: string | null
          accepted_by: string | null
          code: string
          created_at: string
          doctor_id: string | null
          email: string
          expires_at: string
          full_name: string
          hospital_id: string
          id: string
          invited_by: string
          link_token: string
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["invite_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "invites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_done: {
        Args: { p_appointment: string }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_not_here: {
        Args: { p_appointment: string }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_priority: {
        Args: {
          p_appointment: string
          p_note?: string
          p_reason: Database["public"]["Enums"]["priority_reason"]
        }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      member_deactivate: {
        Args: { p_member: string }
        Returns: {
          app_language: string | null
          created_at: string
          deactivated_at: string | null
          full_name: string
          hospital_id: string
          id: string
          last_seen_at: string | null
          phone: string | null
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["member_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "hospital_members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      member_make_owner: {
        Args: { p_member: string }
        Returns: {
          app_language: string | null
          created_at: string
          deactivated_at: string | null
          full_name: string
          hospital_id: string
          id: string
          last_seen_at: string | null
          phone: string | null
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["member_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "hospital_members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      member_set_role: {
        Args: {
          p_member: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: {
          app_language: string | null
          created_at: string
          deactivated_at: string | null
          full_name: string
          hospital_id: string
          id: string
          last_seen_at: string | null
          phone: string | null
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["member_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "hospital_members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      member_touch: { Args: { p_hospital: string }; Returns: undefined }
      member_update_self: {
        Args: { p_fields: Json; p_hospital: string }
        Returns: {
          app_language: string | null
          created_at: string
          deactivated_at: string | null
          full_name: string
          hospital_id: string
          id: string
          last_seen_at: string | null
          phone: string | null
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["member_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "hospital_members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      my_memberships: {
        Args: never
        Returns: {
          app_language: string
          full_name: string
          hospital_city: string
          hospital_id: string
          hospital_name: string
          hospital_status: Database["public"]["Enums"]["hospital_status"]
          last_seen_at: string
          member_id: string
          member_status: Database["public"]["Enums"]["member_status"]
          role: Database["public"]["Enums"]["member_role"]
        }[]
      }
      my_rejoin_invites: {
        Args: never
        Returns: {
          expires_at: string
          hospital_city: string
          hospital_id: string
          hospital_name: string
          invite_id: string
          invited_by: string
          role: Database["public"]["Enums"]["member_role"]
        }[]
      }
      note_save: {
        Args: { p_appointment: string; p_body: string }
        Returns: {
          appointment_id: string
          author_member_id: string
          body: string
          created_at: string
          hospital_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "consultation_notes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      patient_archive: {
        Args: { p_patient: string; p_reason: string }
        Returns: {
          address_line: string
          age_recorded_on: string | null
          age_years: number | null
          allergies: string | null
          alt_phone: string | null
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          blood_group: string | null
          city: string
          created_at: string
          created_by: string
          dob: string | null
          email: string | null
          emergency_name: string | null
          emergency_phone: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender"]
          guardian_name: string | null
          guardian_relation: string | null
          hospital_id: string
          id: string
          is_archived: boolean
          name_key: string | null
          name_phonetic: string
          patient_code: string
          phone: string
          pin: string
          preferred_language: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "patients"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      patient_create: {
        Args: { p_confirm_new?: boolean; p_fields: Json; p_hospital: string }
        Returns: Json
      }
      patient_unarchive: {
        Args: { p_patient: string }
        Returns: {
          address_line: string
          age_recorded_on: string | null
          age_years: number | null
          allergies: string | null
          alt_phone: string | null
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          blood_group: string | null
          city: string
          created_at: string
          created_by: string
          dob: string | null
          email: string | null
          emergency_name: string | null
          emergency_phone: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender"]
          guardian_name: string | null
          guardian_relation: string | null
          hospital_id: string
          id: string
          is_archived: boolean
          name_key: string | null
          name_phonetic: string
          patient_code: string
          phone: string
          pin: string
          preferred_language: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "patients"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      patient_update: {
        Args: { p_confirm_new?: boolean; p_fields: Json; p_patient: string }
        Returns: Json
      }
      record_payment: {
        Args: {
          p_amount: number
          p_appointment: string
          p_client_request_id: string
          p_method: string
          p_reference: string
        }
        Returns: {
          amount: number
          appointment_id: string
          client_request_id: string
          hospital_id: string
          id: string
          method: string
          recorded_at: string
          recorded_by: string
          reference: string | null
          status: string
          void_note: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reschedule_appointment: {
        Args: {
          p_appointment: string
          p_client_request_id: string
          p_new_session: string
        }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      return_to_queue: {
        Args: { p_appointment: string }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      search_patients: {
        Args: { p_hospital: string; p_query: string }
        Returns: {
          address_line: string
          age_recorded_on: string | null
          age_years: number | null
          allergies: string | null
          alt_phone: string | null
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          blood_group: string | null
          city: string
          created_at: string
          created_by: string
          dob: string | null
          email: string | null
          emergency_name: string | null
          emergency_phone: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender"]
          guardian_name: string | null
          guardian_relation: string | null
          hospital_id: string
          id: string
          is_archived: boolean
          name_key: string | null
          name_phonetic: string
          patient_code: string
          phone: string
          pin: string
          preferred_language: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "patients"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      session_add_day: {
        Args: {
          p_date: string
          p_doctor: string
          p_end_time: string
          p_name: string
          p_start_time: string
          p_token_limit?: number
        }
        Returns: {
          auto_cancelled: boolean
          block_id: string | null
          cancel_note: string | null
          created_at: string
          doctor_id: string
          end_time: string
          ended_at: string | null
          hospital_id: string
          id: string
          is_custom: boolean
          name: string | null
          next_token: number
          paused_at: string | null
          session_date: string
          start_time: string
          started_at: string | null
          status: Database["public"]["Enums"]["session_status"]
          token_limit: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      session_cancel_day: {
        Args: { p_move_to_session?: string; p_note?: string; p_session: string }
        Returns: Json
      }
      session_change_day: {
        Args: {
          p_end_time: string
          p_session: string
          p_start_time: string
          p_token_limit?: number
        }
        Returns: {
          auto_cancelled: boolean
          block_id: string | null
          cancel_note: string | null
          created_at: string
          doctor_id: string
          end_time: string
          ended_at: string | null
          hospital_id: string
          id: string
          is_custom: boolean
          name: string | null
          next_token: number
          paused_at: string | null
          session_date: string
          start_time: string
          started_at: string | null
          status: Database["public"]["Enums"]["session_status"]
          token_limit: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      session_end: {
        Args: {
          p_move_to_session?: string
          p_session: string
          p_waiting_action: string
        }
        Returns: {
          auto_cancelled: boolean
          block_id: string | null
          cancel_note: string | null
          created_at: string
          doctor_id: string
          end_time: string
          ended_at: string | null
          hospital_id: string
          id: string
          is_custom: boolean
          name: string | null
          next_token: number
          paused_at: string | null
          session_date: string
          start_time: string
          started_at: string | null
          status: Database["public"]["Enums"]["session_status"]
          token_limit: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      session_pause: {
        Args: { p_session: string }
        Returns: {
          auto_cancelled: boolean
          block_id: string | null
          cancel_note: string | null
          created_at: string
          doctor_id: string
          end_time: string
          ended_at: string | null
          hospital_id: string
          id: string
          is_custom: boolean
          name: string | null
          next_token: number
          paused_at: string | null
          session_date: string
          start_time: string
          started_at: string | null
          status: Database["public"]["Enums"]["session_status"]
          token_limit: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      session_queue: { Args: { p_session: string }; Returns: Json }
      session_restore_day: {
        Args: { p_session: string }
        Returns: {
          auto_cancelled: boolean
          block_id: string | null
          cancel_note: string | null
          created_at: string
          doctor_id: string
          end_time: string
          ended_at: string | null
          hospital_id: string
          id: string
          is_custom: boolean
          name: string | null
          next_token: number
          paused_at: string | null
          session_date: string
          start_time: string
          started_at: string | null
          status: Database["public"]["Enums"]["session_status"]
          token_limit: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      session_resume: {
        Args: { p_session: string }
        Returns: {
          auto_cancelled: boolean
          block_id: string | null
          cancel_note: string | null
          created_at: string
          doctor_id: string
          end_time: string
          ended_at: string | null
          hospital_id: string
          id: string
          is_custom: boolean
          name: string | null
          next_token: number
          paused_at: string | null
          session_date: string
          start_time: string
          started_at: string | null
          status: Database["public"]["Enums"]["session_status"]
          token_limit: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      session_start: {
        Args: { p_session: string }
        Returns: {
          auto_cancelled: boolean
          block_id: string | null
          cancel_note: string | null
          created_at: string
          doctor_id: string
          end_time: string
          ended_at: string | null
          hospital_id: string
          id: string
          is_custom: boolean
          name: string | null
          next_token: number
          paused_at: string | null
          session_date: string
          start_time: string
          started_at: string | null
          status: Database["public"]["Enums"]["session_status"]
          token_limit: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_fee: {
        Args: { p_appointment: string; p_fee: number }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_i_am_doctor: {
        Args: { p_hospital: string; p_on: boolean }
        Returns: {
          chamber: string | null
          consultation_fee: number | null
          created_at: string
          full_name: string
          hospital_id: string
          id: string
          is_active: boolean
          late_arrival_gap: number | null
          member_id: string | null
          name_local: Json | null
          qualification: string | null
          registration_no: string | null
          specialty_code: string | null
          specialty_other: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "doctors"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      staff_members: {
        Args: { p_hospital: string }
        Returns: {
          created_at: string
          doctor_active: boolean
          doctor_id: string
          email: string
          full_name: string
          last_seen_at: string
          member_id: string
          role: Database["public"]["Enums"]["member_role"]
          specialty_code: string
        }[]
      }
      submit_verification: {
        Args: { p_doc_path: string; p_hospital: string }
        Returns: {
          address_line: string | null
          booking_window_days: number
          cea_reg_no: string | null
          city: string
          client_request_id: string
          close_requested_at: string | null
          close_requested_by: string | null
          closed_at: string | null
          closed_by: string | null
          code: string
          created_at: string
          created_by: string
          hfr_id: string | null
          id: string
          languages: string[]
          late_arrival_gap: number
          logo_path: string | null
          name: string
          name_local: Json | null
          phone: string
          pin: string | null
          state: string | null
          status: Database["public"]["Enums"]["hospital_status"]
          time_zone: string
          type: Database["public"]["Enums"]["hospital_type"] | null
          updated_at: string
          verification_doc_path: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        SetofOptions: {
          from: "*"
          to: "hospitals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      today_summary: { Args: { p_hospital: string }; Returns: Json }
      undo_check_in: {
        Args: { p_appointment: string }
        Returns: {
          booked_by: string
          booking_code: string
          called_at: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_in_at: string | null
          client_request_id: string
          completed_at: string | null
          created_at: string
          doctor_id: string
          fee: number | null
          follow_up_of_id: string | null
          hospital_id: string
          id: string
          is_late: boolean
          moved_from_id: string | null
          patient_id: string
          priority_at: string | null
          priority_note: string | null
          priority_reason: Database["public"]["Enums"]["priority_reason"] | null
          queue_key: number | null
          rescheduled_to_id: string | null
          session_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          token: number
          updated_at: string
          visit_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      void_payment: {
        Args: { p_note: string; p_payment: string; p_reason: string }
        Returns: {
          amount: number
          appointment_id: string
          client_request_id: string
          hospital_id: string
          id: string
          method: string
          recorded_at: string
          recorded_by: string
          reference: string | null
          status: string
          void_note: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      appointment_status:
        | "booked"
        | "checked_in"
        | "in_consultation"
        | "completed"
        | "cancelled"
        | "no_show"
        | "not_seen"
        | "skipped"
        | "rescheduled"
      cancel_reason:
        | "patient_request"
        | "doctor_unavailable"
        | "duplicate"
        | "other"
      gender: "male" | "female" | "other"
      hospital_status: "active" | "suspended" | "closed"
      hospital_type: "clinic" | "hospital" | "nursing_home"
      invite_status: "pending" | "accepted" | "revoked"
      member_role: "owner" | "admin" | "doctor" | "staff" | "display"
      member_status: "active" | "deactivated"
      priority_reason: "emergency" | "elderly" | "pregnancy" | "other"
      session_status: "scheduled" | "live" | "paused" | "ended" | "cancelled"
      verification_status: "unverified" | "pending" | "verified" | "rejected"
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
      appointment_status: [
        "booked",
        "checked_in",
        "in_consultation",
        "completed",
        "cancelled",
        "no_show",
        "not_seen",
        "skipped",
        "rescheduled",
      ],
      cancel_reason: [
        "patient_request",
        "doctor_unavailable",
        "duplicate",
        "other",
      ],
      gender: ["male", "female", "other"],
      hospital_status: ["active", "suspended", "closed"],
      hospital_type: ["clinic", "hospital", "nursing_home"],
      invite_status: ["pending", "accepted", "revoked"],
      member_role: ["owner", "admin", "doctor", "staff", "display"],
      member_status: ["active", "deactivated"],
      priority_reason: ["emergency", "elderly", "pregnancy", "other"],
      session_status: ["scheduled", "live", "paused", "ended", "cancelled"],
      verification_status: ["unverified", "pending", "verified", "rejected"],
    },
  },
} as const
