Social Media Tracker - Production Specifications (Updated)

1. Project Overview

This project is a migration of a local-storage-based React prototype (Social Media Tracker) to a production-ready, full-stack application. The application allows users to plan, track, and analyze social media content across multiple platforms.

2. Tech Stack

Frontend Framework: React + Vite

Language: TypeScript (Strict typing for Supabase responses and UI state)

Styling: Tailwind CSS (preserving existing #0B4A7B brand identity and UI)

Icons: lucide-react

Backend / BaaS: Supabase (PostgreSQL, Auth, RLS)

State Management: React Context (for Auth) + Zustand (for UI state/filters) or React Query (for server state/caching)

Debouncing: use-debounce or custom hook (for Planner table inputs)

3. Database Schema & ERD (Entity Relationship Diagram)

Crucial Architecture Change: To support multiple accounts (teams/workspaces) sharing data, all core data tables are linked to a workspace_id, NOT directly to a user_id.

3.1. Tables

1. users (Managed by Supabase Auth)

id (UUID, Primary Key)

email (String)

2. workspaces

id (UUID, Primary Key)

name (String) - e.g., "Nicslab Marketing Team"

created_at (Timestamp)

3. workspace_members (Join Table for Multi-user Access)

workspace_id (UUID, Foreign Key -> workspaces.id, ON DELETE CASCADE)

user_id (UUID, Foreign Key -> users.id, ON DELETE CASCADE)

role (String) - Default 'member' (Single role architecture requested)

created_at (Timestamp)

Primary Key: Composite (workspace_id, user_id)

4. platforms (Workspace's active platforms)

id (UUID, Primary Key)

workspace_id (UUID, Foreign Key -> workspaces.id, ON DELETE CASCADE)

name (String) - e.g., "Facebook", "Instagram"

created_at (Timestamp)

Constraint: Unique combination of (workspace_id, name).

5. followers_tracking

id (UUID, Primary Key)

workspace_id (UUID, Foreign Key -> workspaces.id, ON DELETE CASCADE)

platform_id (UUID, Foreign Key -> platforms.id, ON DELETE CASCADE)

year (Integer) - e.g., 2026

month (String) - e.g., 'January'

target_followers (Integer, default 0)

actual_followers (Integer, default 0)

Constraint: Unique combination of (workspace_id, platform_id, year, month).

6. ideas (Idea Bank)

id (UUID, Primary Key)

workspace_id (UUID, Foreign Key -> workspaces.id, ON DELETE CASCADE)

theme (String) - Core idea text

platform_id (UUID, Foreign Key -> platforms.id, ON DELETE CASCADE)

reference_url (String, nullable) - Link only

notes (Text, nullable) - Short description

created_at (Timestamp)

7. planner_posts (Main Kanban/Calendar/Table data)

id (UUID, Primary Key)

workspace_id (UUID, Foreign Key -> workspaces.id, ON DELETE CASCADE)

post_date (Date)

post_month (String) - Derived from date (e.g., 'January')

platform_id (UUID, Foreign Key -> platforms.id, ON DELETE CASCADE)

theme (String)

reference_url (String, nullable) - Link only

notes (Text, nullable) - Short description/caption

goal (String) - e.g., 'Awareness', 'Conversion'

status (String) - e.g., 'Planned', 'In Progress', 'Publish'

metric_views (Integer, default 0)

metric_likes (Integer, default 0)

metric_comments (Integer, default 0)

metric_reposts (Integer, default 0)

metric_saved (Integer, default 0)

created_at (Timestamp)

3.2. Relationships & Cascading (Important)

CASCADE DELETE is enforced on platform_id: If a user deletes "Instagram" from the platforms table, ALL related ideas, planner_posts, and followers_tracking records for "Instagram" in that workspace will be automatically deleted by the database.

4. Application Flow & Interactions

4.1. Authentication & Workspace Flow

Unauthenticated: User sees Login/Signup.

Signup Flow: When a user signs up, a trigger or edge function automatically creates a new workspaces row and adds them to workspace_members.

Authenticated: User loads the app. The app determines their workspace_id (either default or selected via a UI switcher if they belong to multiple).

All subsequent API calls require passing the active workspace_id.

4.2. Specific Module Interactions

Planner (Table) - DEBOUNCED SAVING:

Action: Inline editing of metrics (views, likes) or text fields.

Implementation: Use a debouncing hook (e.g., useDebounce with a ~800ms delay). When the user types, local React state updates instantly for a snappy UI. After 800ms of no typing, an UPDATE request is sent to Supabase planner_posts.

Setup (Platform Deletion):

Action: User clicks delete on a platform.

Warning: Must show a severe warning modal: "Deleting this platform will also delete ALL ideas and planner posts associated with it. This cannot be undone."

API: DELETE FROM platforms WHERE id = platform_id. (Supabase Postgres Cascade handles the rest).

Kanban Drag & Drop:

Action: Dragging from Idea Bank into Kanban.

API: Uses an RPC (Remote Procedure Call) or a coordinated frontend transaction: DELETE FROM ideas followed by INSERT INTO planner_posts.

5. Security Requirements (Supabase RLS)

Row Level Security (RLS) policies must be structured around workspace_id, NOT user_id.

Helper Function (Required for Policies): Create a Postgres function to check if the current user belongs to a specific workspace.

CREATE FUNCTION is_workspace_member(ws_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
RETURN EXISTS (
SELECT 1 FROM workspace_members
WHERE workspace_id = ws_id AND user_id = auth.uid()
);
END;

$$
LANGUAGE plpgsql SECURITY DEFINER;


Policies for Data Tables (platforms, planner_posts, ideas, etc.):

SELECT, INSERT, UPDATE, DELETE Policy:
is_workspace_member(workspace_id)

Explanation: A user can only interact with a row in planner_posts if they exist in the workspace_members table for that row's workspace_id.
$$
