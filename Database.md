# Database Design

Database

Supabase PostgreSQL

---

# Entity Relationship Diagram

```
Users
 │
 ├────────── PDFs
 │              │
 │              ├──── Chunks
 │              │
 │              └──── Embeddings
 │
 ├────────── Chats
 │
 ├────────── Quizzes
 │
 ├────────── Flashcards
 │
 ├────────── Progress
 │
 └────────── Study Plans
```

---

# Tables

## users

| Field | Type |
|---------|------|
| id | UUID |
| name | text |
| email | text |
| avatar | text |
| created_at | timestamp |

---

## pdfs

| Field | Type |
|---------|------|
| id | UUID |
| user_id | UUID |
| title | text |
| file_url | text |
| subject | text |
| pages | integer |
| uploaded_at | timestamp |

---

## pdf_chunks

Stores text chunks for semantic search.

| Field | Type |
|---------|------|
| id | UUID |
| pdf_id | UUID |
| content | text |
| chunk_number | integer |

---

## embeddings

Stores vector embeddings.

| Field | Type |
|---------|------|
| id | UUID |
| chunk_id | UUID |
| embedding | vector |

---

## chats

| Field | Type |
|---------|------|
| id | UUID |
| user_id | UUID |
| question | text |
| answer | text |
| created_at | timestamp |

---

## quizzes

| Field | Type |
|---------|------|
| id | UUID |
| user_id | UUID |
| title | text |
| score | integer |
| total | integer |
| completed_at | timestamp |

---

## quiz_questions

| Field | Type |
|---------|------|
| id | UUID |
| quiz_id | UUID |
| question | text |
| option_a | text |
| option_b | text |
| option_c | text |
| option_d | text |
| correct_answer | text |

---

## flashcards

| Field | Type |
|---------|------|
| id | UUID |
| user_id | UUID |
| front | text |
| back | text |

---

## study_plans

| Field | Type |
|---------|------|
| id | UUID |
| user_id | UUID |
| subject | text |
| start_date | date |
| end_date | date |

---

## progress

| Field | Type |
|---------|------|
| id | UUID |
| user_id | UUID |
| subject | text |
| completion | integer |
| weak_topics | json |
| strong_topics | json |

---

## notifications

| Field | Type |
|---------|------|
| id | UUID |
| user_id | UUID |
| title | text |
| message | text |
| read | boolean |

---

# Relationships

users

↓

pdfs

↓

pdf_chunks

↓

embeddings

users

↓

quizzes

↓

quiz_questions

users

↓

study_plans

users

↓

flashcards

users

↓

progress

users

↓

notifications

---

# Indexes

Create indexes on

- user_id
- pdf_id
- created_at
- uploaded_at
- subject

Vector Index

- ivfflat
- pgvector

---

# Storage Buckets

```
avatars/

pdfs/

notes/

question-papers/

generated-quizzes/

exports/
```

---

# Row Level Security

Each user can

✅ Read own data

✅ Insert own data

✅ Update own data

❌ Cannot access another user's data

---

# Backup Strategy

Daily Database Backup

Weekly Full Backup

Storage Backup

Point-in-Time Recovery

---

# Future Tables

bookmarks

study_groups

live_sessions

achievements

badges

leaderboards

subscriptions

payments

api_usage

activity_logs

feedback

announcements

revision_history