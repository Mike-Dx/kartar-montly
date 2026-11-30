
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "attendance": {
                  Row: {
                    "meeting_id": string,"member_id": string,"present": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "meeting_id": string,"member_id": string,"present"?: boolean
                  }
                  Update: {
                    "meeting_id"?: string,"member_id"?: string,"present"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_meeting_id_fkey"
      columns: ["meeting_id"]
isOneToOne: false
      referencedRelation: "meetings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"dues_categories": {
                  Row: {
                    "amount": number | null,"created_at": string,"id": string,"is_active": boolean,"name": string,"period_type": Database["public"]['Enums']["period_type_t"],"start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string,"period_type": Database["public"]['Enums']["period_type_t"],"start_date": string
                  }
                  Update: {
                    "amount"?: number | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"period_type"?: Database["public"]['Enums']["period_type_t"],"start_date"?: string
                  }
                  Relationships: [
                    
                  ]
                },"dues_participants": {
                  Row: {
                    "category_id": string,"member_id": string,"start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"member_id": string,"start_date": string
                  }
                  Update: {
                    "category_id"?: string,"member_id"?: string,"start_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dues_participants_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "dues_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dues_participants_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"dues_payments": {
                  Row: {
                    "amount": number,"category_id": string,"created_at": string,"id": string,"member_id": string,"note": string | null,"paid_at": string,"period_key": string,"recorded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category_id": string,"created_at"?: string,"id"?: string,"member_id": string,"note"?: string | null,"paid_at": string,"period_key": string,"recorded_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"category_id"?: string,"created_at"?: string,"id"?: string,"member_id"?: string,"note"?: string | null,"paid_at"?: string,"period_key"?: string,"recorded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "dues_payments_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "dues_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dues_payments_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dues_payments_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "created_at": string,"date": string,"description": string | null,"id": string,"location": string | null,"meeting_id": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"description"?: string | null,"id"?: string,"location"?: string | null,"meeting_id"?: string | null,"title": string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"description"?: string | null,"id"?: string,"location"?: string | null,"meeting_id"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_meeting_id_fkey"
      columns: ["meeting_id"]
isOneToOne: false
      referencedRelation: "meetings"
      referencedColumns: ["id"]
    }
                  ]
                },"meeting_guests": {
                  Row: {
                    "id": string,"meeting_id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"meeting_id": string,"name": string
                  }
                  Update: {
                    "id"?: string,"meeting_id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meeting_guests_meeting_id_fkey"
      columns: ["meeting_id"]
isOneToOne: false
      referencedRelation: "meetings"
      referencedColumns: ["id"]
    }
                  ]
                },"meeting_notes": {
                  Row: {
                    "content": string,"id": string,"meeting_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"id"?: string,"meeting_id": string,"sort_order"?: number
                  }
                  Update: {
                    "content"?: string,"id"?: string,"meeting_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "meeting_notes_meeting_id_fkey"
      columns: ["meeting_id"]
isOneToOne: false
      referencedRelation: "meetings"
      referencedColumns: ["id"]
    }
                  ]
                },"meetings": {
                  Row: {
                    "agenda": string | null,"created_at": string,"date": string,"id": string,"location": string | null,"minutes_html": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agenda"?: string | null,"created_at"?: string,"date": string,"id"?: string,"location"?: string | null,"minutes_html"?: string | null
                  }
                  Update: {
                    "agenda"?: string | null,"created_at"?: string,"date"?: string,"id"?: string,"location"?: string | null,"minutes_html"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"members": {
                  Row: {
                    "auth_user_id": string | null,"created_at": string,"full_name": string,"gender": Database["public"]['Enums']["gender_t"] | null,"id": string,"inactive_at": string | null,"is_active": boolean,"phone": string | null,"position": Database["public"]['Enums']["position_t"],"role": Database["public"]['Enums']["role_t"],"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id"?: string | null,"created_at"?: string,"full_name": string,"gender"?: Database["public"]['Enums']["gender_t"] | null,"id"?: string,"inactive_at"?: string | null,"is_active"?: boolean,"phone"?: string | null,"position"?: Database["public"]['Enums']["position_t"],"role"?: Database["public"]['Enums']["role_t"],"username": string
                  }
                  Update: {
                    "auth_user_id"?: string | null,"created_at"?: string,"full_name"?: string,"gender"?: Database["public"]['Enums']["gender_t"] | null,"id"?: string,"inactive_at"?: string | null,"is_active"?: boolean,"phone"?: string | null,"position"?: Database["public"]['Enums']["position_t"],"role"?: Database["public"]['Enums']["role_t"],"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"savings_deposits": {
                  Row: {
                    "amount": number,"created_at": string,"date": string,"id": string,"member_id": string,"note": string | null,"recorded_by": string | null,"withdrawal_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"date": string,"id"?: string,"member_id": string,"note"?: string | null,"recorded_by"?: string | null,"withdrawal_id"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"date"?: string,"id"?: string,"member_id"?: string,"note"?: string | null,"recorded_by"?: string | null,"withdrawal_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "savings_deposits_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "savings_deposits_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "savings_deposits_withdrawal_id_fkey"
      columns: ["withdrawal_id"]
isOneToOne: false
      referencedRelation: "savings_withdrawals"
      referencedColumns: ["id"]
    }
                  ]
                },"savings_withdrawal_items": {
                  Row: {
                    "amount": number,"member_id": string,"withdrawal_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"member_id": string,"withdrawal_id": string
                  }
                  Update: {
                    "amount"?: number,"member_id"?: string,"withdrawal_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "savings_withdrawal_items_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "savings_withdrawal_items_withdrawal_id_fkey"
      columns: ["withdrawal_id"]
isOneToOne: false
      referencedRelation: "savings_withdrawals"
      referencedColumns: ["id"]
    }
                  ]
                },"savings_withdrawals": {
                  Row: {
                    "created_at": string,"date": string,"id": string,"note": string | null,"recorded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"id"?: string,"note"?: string | null,"recorded_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"id"?: string,"note"?: string | null,"recorded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "savings_withdrawals_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "id": number,"org_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: number,"org_name"?: string
                  }
                  Update: {
                    "id"?: number,"org_name"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "v_dues_bills": {
                  Row: {
                    "amount_billed": number | null,"amount_due": number | null,"amount_paid": number | null,"category_id": string | null,"category_name": string | null,"member_id": string | null,"paid": boolean | null,"paid_at": string | null,"period_key": string | null,"period_start": string | null,"period_type": Database["public"]['Enums']["period_type_t"] | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_savings_balance": {
                  Row: {
                    "balance": number | null,"deposit_count": number | null,"last_deposit": string | null,"member_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "savings_deposits_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "attendance_recap":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "full_name": string,"is_active": boolean,"member_id": string,"percentage": number,"present": number,"total": number
            }[]
                           },
"current_member_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_super_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"period_key_of":
{ Args: { "d": string,"t": Database["public"]['Enums']["period_type_t"] }; Returns: string
                           },
"record_dues_payment":
{ Args: { "p_amount_per_period": number,"p_category_id": string,"p_member_id": string,"p_note"?: string,"p_paid_at": string,"p_period_keys": (string)[] }; Returns: {
              "amount": number,
"category_id": string,
"created_at": string,
"id": string,
"member_id": string,
"note": string | null,
"paid_at": string,
"period_key": string,
"recorded_by": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "dues_payments"
        isOneToOne: false
        isSetofReturn: true
      } },
"today_wib":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"transfer_super_admin":
{ Args: { "p_target_member_id": string }; Returns: {
              "auth_user_id": string | null,
"created_at": string,
"full_name": string,
"gender": Database["public"]['Enums']["gender_t"] | null,
"id": string,
"inactive_at": string | null,
"is_active": boolean,
"phone": string | null,
"position": Database["public"]['Enums']["position_t"],
"role": Database["public"]['Enums']["role_t"],
"username": string
            }
                          SetofOptions: {
        from: "*"
        to: "members"
        isOneToOne: true
        isSetofReturn: false
      } },
"withdraw_all_savings":
{ Args: { "p_date": string,"p_note"?: string }; Returns: {
              "created_at": string,
"date": string,
"id": string,
"note": string | null,
"recorded_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "savings_withdrawals"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "gender_t": "L"|"P","period_type_t": "bulanan"|"tahunan"|"sekali"|"sukarela","position_t": "ketua"|"sekretaris"|"bendahara"|"anggota","role_t": "super_admin"|"admin"|"anggota"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "gender_t": ["L", "P"],"period_type_t": ["bulanan", "tahunan", "sekali", "sukarela"],"position_t": ["ketua", "sekretaris", "bendahara", "anggota"],"role_t": ["super_admin", "admin", "anggota"]
          }
        }
} as const
