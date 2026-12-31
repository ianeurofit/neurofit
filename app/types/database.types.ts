
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "ai_provider_keys": {
                  Row: {
                    "hint": string,"id": string,"provider": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "hint": string,"id"?: string,"provider": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "hint"?: string,"id"?: string,"provider"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_provider_keys_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_settings": {
                  Row: {
                    "active": boolean,"id": string,"model": string,"provider": string,"region": string,"retention_days": number,"singleton": boolean,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"id"?: string,"model": string,"provider": string,"region": string,"retention_days": number,"singleton"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"id"?: string,"model"?: string,"provider"?: string,"region"?: string,"retention_days"?: number,"singleton"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"alert_rules": {
                  Row: {
                    "active": boolean,"code": string,"created_at": string,"expression": NonNullable<Json>,"id": string,"level": Database["public"]['Enums']["alert_level"],"message": NonNullable<Json>,"test_code": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"code": string,"created_at"?: string,"expression": NonNullable<Json>,"id"?: string,"level": Database["public"]['Enums']["alert_level"],"message": NonNullable<Json>,"test_code": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"created_at"?: string,"expression"?: NonNullable<Json>,"id"?: string,"level"?: Database["public"]['Enums']["alert_level"],"message"?: NonNullable<Json>,"test_code"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"answer_history": {
                  Row: {
                    "answer_id": string,"answered_at": string | null,"answered_by": string | null,"assessment_id": string,"confidence": number | null,"evidence": string | null,"id": number,"needs_confirmation": boolean,"question_id": string,"replaced_at": string,"score": number | null,"source": Database["public"]['Enums']["answer_source"],"state": Database["public"]['Enums']["answer_state"],"value": Json | null
                  }
                  ComputedFields: never
                  Insert: {
                    "answer_id": string,"answered_at"?: string | null,"answered_by"?: string | null,"assessment_id": string,"confidence"?: number | null,"evidence"?: string | null,"id"?: never,"needs_confirmation"?: boolean,"question_id": string,"replaced_at"?: string,"score"?: number | null,"source": Database["public"]['Enums']["answer_source"],"state": Database["public"]['Enums']["answer_state"],"value"?: Json | null
                  }
                  Update: {
                    "answer_id"?: string,"answered_at"?: string | null,"answered_by"?: string | null,"assessment_id"?: string,"confidence"?: number | null,"evidence"?: string | null,"id"?: never,"needs_confirmation"?: boolean,"question_id"?: string,"replaced_at"?: string,"score"?: number | null,"source"?: Database["public"]['Enums']["answer_source"],"state"?: Database["public"]['Enums']["answer_state"],"value"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "answer_history_answered_by_fkey"
      columns: ["answered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answer_history_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answer_history_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answer_history_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions_public"
      referencedColumns: ["id"]
    }
                  ]
                },"answers": {
                  Row: {
                    "answered_at": string,"answered_by": string | null,"assessment_id": string,"confidence": number | null,"evidence": string | null,"id": string,"needs_confirmation": boolean,"question_id": string,"score": number | null,"source": Database["public"]['Enums']["answer_source"],"state": Database["public"]['Enums']["answer_state"],"value": Json | null
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_at"?: string,"answered_by"?: string | null,"assessment_id": string,"confidence"?: number | null,"evidence"?: string | null,"id"?: string,"needs_confirmation"?: boolean,"question_id": string,"score"?: number | null,"source"?: Database["public"]['Enums']["answer_source"],"state"?: Database["public"]['Enums']["answer_state"],"value"?: Json | null
                  }
                  Update: {
                    "answered_at"?: string,"answered_by"?: string | null,"assessment_id"?: string,"confidence"?: number | null,"evidence"?: string | null,"id"?: string,"needs_confirmation"?: boolean,"question_id"?: string,"score"?: number | null,"source"?: Database["public"]['Enums']["answer_source"],"state"?: Database["public"]['Enums']["answer_state"],"value"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "answers_answered_by_fkey"
      columns: ["answered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answers_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answers_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answers_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions_public"
      referencedColumns: ["id"]
    }
                  ]
                },"assessment_results": {
                  Row: {
                    "alert_level": Database["public"]['Enums']["alert_level"] | null,"assessment_id": string,"brain_index": Json | null,"completeness": number,"findings": NonNullable<Json>,"generated_at": string,"id": string,"model_version": string,"recommendation_plan": Json | null,"risk_factors": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_level"?: Database["public"]['Enums']["alert_level"] | null,"assessment_id": string,"brain_index"?: Json | null,"completeness": number,"findings"?: NonNullable<Json>,"generated_at"?: string,"id"?: string,"model_version": string,"recommendation_plan"?: Json | null,"risk_factors"?: NonNullable<Json>
                  }
                  Update: {
                    "alert_level"?: Database["public"]['Enums']["alert_level"] | null,"assessment_id"?: string,"brain_index"?: Json | null,"completeness"?: number,"findings"?: NonNullable<Json>,"generated_at"?: string,"id"?: string,"model_version"?: string,"recommendation_plan"?: Json | null,"risk_factors"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "assessment_results_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    }
                  ]
                },"assessments": {
                  Row: {
                    "completed_at": string | null,"consent_id": string | null,"created_at": string,"evaluator_id": string | null,"id": string,"mode": Database["public"]['Enums']["assessment_mode"],"patient_id": string | null,"started_at": string | null,"status": Database["public"]['Enums']["assessment_status"],"test_id": string,"test_version": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"consent_id"?: string | null,"created_at"?: string,"evaluator_id"?: string | null,"id"?: string,"mode"?: Database["public"]['Enums']["assessment_mode"],"patient_id"?: string | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["assessment_status"],"test_id": string,"test_version": number,"updated_at"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"consent_id"?: string | null,"created_at"?: string,"evaluator_id"?: string | null,"id"?: string,"mode"?: Database["public"]['Enums']["assessment_mode"],"patient_id"?: string | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["assessment_status"],"test_id"?: string,"test_version"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assessments_consent_id_fkey"
      columns: ["consent_id"]
isOneToOne: false
      referencedRelation: "consents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessments_evaluator_id_fkey"
      columns: ["evaluator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessments_patient_id_fkey"
      columns: ["patient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessments_test_id_fkey"
      columns: ["test_id"]
isOneToOne: false
      referencedRelation: "tests"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"diff": NonNullable<Json>,"entity": string,"entity_id": string | null,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"diff"?: NonNullable<Json>,"entity": string,"entity_id"?: string | null,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"diff"?: NonNullable<Json>,"entity"?: string,"entity_id"?: string | null,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"consent_versions": {
                  Row: {
                    "body": NonNullable<Json>,"published_at": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": NonNullable<Json>,"published_at"?: string,"version": string
                  }
                  Update: {
                    "body"?: NonNullable<Json>,"published_at"?: string,"version"?: string
                  }
                  Relationships: [
                    
                  ]
                },"consents": {
                  Row: {
                    "accepted_at": string,"id": string,"patient_id": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string,"id"?: string,"patient_id": string,"version": string
                  }
                  Update: {
                    "accepted_at"?: string,"id"?: string,"patient_id"?: string,"version"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consents_patient_id_fkey"
      columns: ["patient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consents_version_fkey"
      columns: ["version"]
isOneToOne: false
      referencedRelation: "consent_versions"
      referencedColumns: ["version"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "assessment_id": string,"created_at": string,"id": string,"state": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assessment_id": string,"created_at"?: string,"id"?: string,"state"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "assessment_id"?: string,"created_at"?: string,"id"?: string,"state"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: true
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    }
                  ]
                },"data_requests": {
                  Row: {
                    "completed_at": string | null,"id": string,"kind": string,"patient_id": string | null,"requested_at": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"id"?: string,"kind": string,"patient_id"?: string | null,"requested_at"?: string,"status"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"id"?: string,"kind"?: string,"patient_id"?: string | null,"requested_at"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "data_requests_patient_id_fkey"
      columns: ["patient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"education_programs": {
                  Row: {
                    "created_at": string,"duration": string,"duration_en": string | null,"icon": string,"id": string,"is_published": boolean,"line": Database["public"]['Enums']["education_line"],"modality": string,"objective": string,"objective_en": string | null,"position": number,"slug": string,"title": string,"title_en": string | null,"topics": (string)[],"topics_en": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"duration"?: string,"duration_en"?: string | null,"icon"?: string,"id"?: string,"is_published"?: boolean,"line"?: Database["public"]['Enums']["education_line"],"modality"?: string,"objective": string,"objective_en"?: string | null,"position"?: number,"slug": string,"title": string,"title_en"?: string | null,"topics"?: (string)[],"topics_en"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"duration"?: string,"duration_en"?: string | null,"icon"?: string,"id"?: string,"is_published"?: boolean,"line"?: Database["public"]['Enums']["education_line"],"modality"?: string,"objective"?: string,"objective_en"?: string | null,"position"?: number,"slug"?: string,"title"?: string,"title_en"?: string | null,"topics"?: (string)[],"topics_en"?: (string)[],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"evaluator_patients": {
                  Row: {
                    "assigned_by": string | null,"created_at": string,"evaluator_id": string,"patient_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_by"?: string | null,"created_at"?: string,"evaluator_id": string,"patient_id": string
                  }
                  Update: {
                    "assigned_by"?: string | null,"created_at"?: string,"evaluator_id"?: string,"patient_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evaluator_patients_assigned_by_fkey"
      columns: ["assigned_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evaluator_patients_evaluator_id_fkey"
      columns: ["evaluator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evaluator_patients_patient_id_fkey"
      columns: ["patient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"extraction_events": {
                  Row: {
                    "action": string,"assessment_id": string,"created_at": string,"id": string,"message_id": string | null,"payload": NonNullable<Json>,"question_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"assessment_id": string,"created_at"?: string,"id"?: string,"message_id"?: string | null,"payload"?: NonNullable<Json>,"question_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"assessment_id"?: string,"created_at"?: string,"id"?: string,"message_id"?: string | null,"payload"?: NonNullable<Json>,"question_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "extraction_events_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "extraction_events_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "extraction_events_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "extraction_events_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions_public"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "content": string,"conversation_id": string,"created_at": string,"id": string,"role": string,"tool_calls": Json | null
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: string,"conversation_id": string,"created_at"?: string,"id"?: string,"role": string,"tool_calls"?: Json | null
                  }
                  Update: {
                    "content"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"role"?: string,"tool_calls"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string | null,"id": string,"is_active": boolean,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string | null,"id": string,"is_active"?: boolean,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string | null,"id"?: string,"is_active"?: boolean,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"question_options": {
                  Row: {
                    "created_at": string,"id": string,"is_exclusive": boolean,"label": NonNullable<Json>,"position": number,"question_id": string,"score": number | null,"updated_at": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_exclusive"?: boolean,"label": NonNullable<Json>,"position": number,"question_id": string,"score"?: number | null,"updated_at"?: string,"value": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_exclusive"?: boolean,"label"?: NonNullable<Json>,"position"?: number,"question_id"?: string,"score"?: number | null,"updated_at"?: string,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "question_options_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "question_options_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions_public"
      referencedColumns: ["id"]
    }
                  ]
                },"questions": {
                  Row: {
                    "active": boolean,"alert_rule": Json | null,"allows_decline": boolean,"clinical_note": string | null,"code": string,"config": NonNullable<Json>,"conversational_hint": Json | null,"created_at": string,"depends_on": Json | null,"direction": Database["public"]['Enums']["question_direction"],"doc_ref": string | null,"hint_status": Database["public"]['Enums']["hint_status"],"id": string,"is_draft_content": boolean,"position": number,"prompt": NonNullable<Json>,"required": boolean,"section_id": string,"source": string | null,"test_id": string,"type": Database["public"]['Enums']["question_type"],"updated_at": string,"variable": string | null,"weight": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"alert_rule"?: Json | null,"allows_decline"?: boolean,"clinical_note"?: string | null,"code": string,"config"?: NonNullable<Json>,"conversational_hint"?: Json | null,"created_at"?: string,"depends_on"?: Json | null,"direction"?: Database["public"]['Enums']["question_direction"],"doc_ref"?: string | null,"hint_status"?: Database["public"]['Enums']["hint_status"],"id"?: string,"is_draft_content"?: boolean,"position": number,"prompt": NonNullable<Json>,"required"?: boolean,"section_id": string,"source"?: string | null,"test_id": string,"type": Database["public"]['Enums']["question_type"],"updated_at"?: string,"variable"?: string | null,"weight"?: number | null
                  }
                  Update: {
                    "active"?: boolean,"alert_rule"?: Json | null,"allows_decline"?: boolean,"clinical_note"?: string | null,"code"?: string,"config"?: NonNullable<Json>,"conversational_hint"?: Json | null,"created_at"?: string,"depends_on"?: Json | null,"direction"?: Database["public"]['Enums']["question_direction"],"doc_ref"?: string | null,"hint_status"?: Database["public"]['Enums']["hint_status"],"id"?: string,"is_draft_content"?: boolean,"position"?: number,"prompt"?: NonNullable<Json>,"required"?: boolean,"section_id"?: string,"source"?: string | null,"test_id"?: string,"type"?: Database["public"]['Enums']["question_type"],"updated_at"?: string,"variable"?: string | null,"weight"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "questions_section_fkey"
      columns: ["section_id","test_id"]
isOneToOne: false
      referencedRelation: "test_sections"
      referencedColumns: ["id","test_id"]
    },{
      foreignKeyName: "questions_test_id_fkey"
      columns: ["test_id"]
isOneToOne: false
      referencedRelation: "tests"
      referencedColumns: ["id"]
    }
                  ]
                },"recommendation_templates": {
                  Row: {
                    "body": NonNullable<Json>,"created_at": string,"factor": string,"horizon_days": number,"id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": NonNullable<Json>,"created_at"?: string,"factor": string,"horizon_days": number,"id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: NonNullable<Json>,"created_at"?: string,"factor"?: string,"horizon_days"?: number,"id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reminders": {
                  Row: {
                    "assessment_id": string,"created_at": string,"due_at": string,"enabled": boolean,"id": string,"kind": string,"patient_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assessment_id": string,"created_at"?: string,"due_at": string,"enabled"?: boolean,"id"?: string,"kind"?: string,"patient_id": string
                  }
                  Update: {
                    "assessment_id"?: string,"created_at"?: string,"due_at"?: string,"enabled"?: boolean,"id"?: string,"kind"?: string,"patient_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminders_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reminders_patient_id_fkey"
      columns: ["patient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"roadmap_nodes": {
                  Row: {
                    "created_at": string,"event_date": string,"id": string,"items": NonNullable<Json>,"position": number,"status": Database["public"]['Enums']["roadmap_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_date": string,"id"?: string,"items"?: NonNullable<Json>,"position"?: number,"status"?: Database["public"]['Enums']["roadmap_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"event_date"?: string,"id"?: string,"items"?: NonNullable<Json>,"position"?: number,"status"?: Database["public"]['Enums']["roadmap_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"safety_events": {
                  Row: {
                    "assessment_id": string,"created_at": string,"id": string,"message_id": string | null,"reason": string,"reviewed_at": string | null,"reviewed_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "assessment_id": string,"created_at"?: string,"id"?: string,"message_id"?: string | null,"reason": string,"reviewed_at"?: string | null,"reviewed_by"?: string | null
                  }
                  Update: {
                    "assessment_id"?: string,"created_at"?: string,"id"?: string,"message_id"?: string | null,"reason"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "safety_events_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "safety_events_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "safety_events_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"scale_options": {
                  Row: {
                    "created_at": string,"id": string,"label": NonNullable<Json>,"position": number,"scale_code": string,"score": number | null,"updated_at": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"label": NonNullable<Json>,"position": number,"scale_code": string,"score"?: number | null,"updated_at"?: string,"value": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"label"?: NonNullable<Json>,"position"?: number,"scale_code"?: string,"score"?: number | null,"updated_at"?: string,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scale_options_scale_code_fkey"
      columns: ["scale_code"]
isOneToOne: false
      referencedRelation: "scales"
      referencedColumns: ["code"]
    }
                  ]
                },"scales": {
                  Row: {
                    "code": string,"created_at": string,"name": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"name": NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"name"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"scoring_models": {
                  Row: {
                    "created_at": string,"document": NonNullable<Json>,"id": string,"published_at": string | null,"status": string,"test_code": string,"updated_at": string,"version": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"document": NonNullable<Json>,"id"?: string,"published_at"?: string | null,"status"?: string,"test_code": string,"updated_at"?: string,"version"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"document"?: NonNullable<Json>,"id"?: string,"published_at"?: string | null,"status"?: string,"test_code"?: string,"updated_at"?: string,"version"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"section_notes": {
                  Row: {
                    "assessment_id": string,"created_at": string,"evaluator_id": string,"id": string,"note": string,"section_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assessment_id": string,"created_at"?: string,"evaluator_id"?: string,"id"?: string,"note": string,"section_id": string,"updated_at"?: string
                  }
                  Update: {
                    "assessment_id"?: string,"created_at"?: string,"evaluator_id"?: string,"id"?: string,"note"?: string,"section_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "section_notes_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "section_notes_evaluator_id_fkey"
      columns: ["evaluator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "section_notes_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "test_sections"
      referencedColumns: ["id"]
    }
                  ]
                },"test_sections": {
                  Row: {
                    "code": string,"created_at": string,"domain": string,"id": string,"is_draft_content": boolean,"position": number,"test_id": string,"title": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"domain": string,"id"?: string,"is_draft_content"?: boolean,"position": number,"test_id": string,"title": NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"domain"?: string,"id"?: string,"is_draft_content"?: boolean,"position"?: number,"test_id"?: string,"title"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "test_sections_test_id_fkey"
      columns: ["test_id"]
isOneToOne: false
      referencedRelation: "tests"
      referencedColumns: ["id"]
    }
                  ]
                },"tests": {
                  Row: {
                    "code": string,"created_at": string,"created_by": string | null,"description": Json | null,"id": string,"parent_test_id": string | null,"status": Database["public"]['Enums']["test_status"],"title": NonNullable<Json>,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"created_by"?: string | null,"description"?: Json | null,"id"?: string,"parent_test_id"?: string | null,"status"?: Database["public"]['Enums']["test_status"],"title": NonNullable<Json>,"updated_at"?: string,"version"?: number
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: Json | null,"id"?: string,"parent_test_id"?: string | null,"status"?: Database["public"]['Enums']["test_status"],"title"?: NonNullable<Json>,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "tests_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tests_parent_test_id_fkey"
      columns: ["parent_test_id"]
isOneToOne: false
      referencedRelation: "tests"
      referencedColumns: ["id"]
    }
                  ]
                },"voice_consents": {
                  Row: {
                    "accepted_at": string,"id": string,"patient_id": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string,"id"?: string,"patient_id": string,"version": string
                  }
                  Update: {
                    "accepted_at"?: string,"id"?: string,"patient_id"?: string,"version"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "voice_consents_patient_id_fkey"
      columns: ["patient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "questions_public": {
                  Row: {
                    "allows_decline": boolean | null,"code": string | null,"config": Json | null,"conversational_hint": Json | null,"depends_on": Json | null,"direction": Database["public"]['Enums']["question_direction"] | null,"doc_ref": string | null,"id": string | null,"is_draft_content": boolean | null,"options": Json | null,"position": number | null,"prompt": Json | null,"required": boolean | null,"section_id": string | null,"source": string | null,"test_id": string | null,"type": Database["public"]['Enums']["question_type"] | null,"variable": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "questions_section_fkey"
      columns: ["section_id","test_id"]
isOneToOne: false
      referencedRelation: "test_sections"
      referencedColumns: ["id","test_id"]
    },{
      foreignKeyName: "questions_test_id_fkey"
      columns: ["test_id"]
isOneToOne: false
      referencedRelation: "tests"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "anonymize_patient":
{ Args: { "patient": string }; Returns: undefined
                           },
"create_test_version":
{ Args: { "tree": Json }; Returns: string
                           },
"delete_ai_key":
{ Args: { "p_provider": string }; Returns: undefined
                           },
"import_hints":
{ Args: { "hints": Json,"test": string }; Returns: number
                           },
"import_test":
{ Args: { "questions": Json,"sections": Json,"test": string }; Returns: undefined
                           },
"publish_test":
{ Args: { "test": string }; Returns: undefined
                           },
"read_ai_keys":
{ Args: Record<PropertyKey, never>; Returns: {
              "provider": string,"secret": string
            }[]
                           },
"reorder_section_questions":
{ Args: { "question_ids": (string)[],"section": string }; Returns: undefined
                           },
"reorder_test_sections":
{ Args: { "section_ids": (string)[],"test": string }; Returns: undefined
                           },
"roadmap_items_valid":
{ Args: { "items": Json }; Returns: boolean
                           },
"save_question":
{ Args: { "options": Json,"question": Json,"question_id": string,"test": string }; Returns: string
                           },
"set_ai_key":
{ Args: { "p_provider": string,"p_secret": string }; Returns: undefined
                           },
"set_question_hint":
{ Args: { "hint": Json,"question": string,"status": Database["public"]['Enums']["hint_status"] }; Returns: undefined
                           }
          }
          Enums: {
            "alert_level": "green"|"yellow"|"orange"|"red","answer_source": "form"|"conversation"|"evaluator","answer_state": "answered"|"declined"|"not_applicable","assessment_mode": "form"|"conversation"|"mixed","assessment_status": "not_started"|"in_progress"|"completed"|"abandoned","education_line": "talk"|"workshop"|"program"|"ia","hint_status": "draft"|"approved","question_direction": "higher_is_risk"|"higher_is_protective"|"neutral","question_type": "single_choice"|"multiple_choice"|"true_false"|"numeric_scale"|"agreement"|"numeric_free"|"open_text","roadmap_status": "done"|"in_progress"|"planned","test_status": "draft"|"published"|"archived","user_role": "superuser"|"evaluator"|"user"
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
  "public": {
          Enums: {
            "alert_level": ["green", "yellow", "orange", "red"],"answer_source": ["form", "conversation", "evaluator"],"answer_state": ["answered", "declined", "not_applicable"],"assessment_mode": ["form", "conversation", "mixed"],"assessment_status": ["not_started", "in_progress", "completed", "abandoned"],"education_line": ["talk", "workshop", "program", "ia"],"hint_status": ["draft", "approved"],"question_direction": ["higher_is_risk", "higher_is_protective", "neutral"],"question_type": ["single_choice", "multiple_choice", "true_false", "numeric_scale", "agreement", "numeric_free", "open_text"],"roadmap_status": ["done", "in_progress", "planned"],"test_status": ["draft", "published", "archived"],"user_role": ["superuser", "evaluator", "user"]
          }
        }
} as const
