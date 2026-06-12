/**
 * Idea query functions — pure-ish data access for the `ideas` table.
 *
 * Workspace-scoped: list filters by `workspace_id`, add sets it. `platform_id`
 * is nullable — `null` represents the prototype's "Multiple" platform.
 */
import { supabase } from '@/lib/supabase';
import type { Tables, TablesUpdate } from '@/lib/database.types';

export type Idea = Tables<'ideas'>;

/** Fields accepted when creating an idea (workspace_id is supplied separately). */
export interface AddIdeaInput {
  theme: string;
  /** null = "Multiple". */
  platform_id: string | null;
  reference_url: string | null;
  notes: string | null;
}

/** List all ideas for a workspace, newest first. */
export async function listIdeas(wsId: string): Promise<Idea[]> {
  const { data, error } = await supabase
    .from('ideas')
    .select('*')
    .eq('workspace_id', wsId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** Insert an idea under a workspace; returns the created row. */
export async function addIdea(
  wsId: string,
  input: AddIdeaInput
): Promise<Idea> {
  const { data, error } = await supabase
    .from('ideas')
    .insert({
      workspace_id: wsId,
      theme: input.theme,
      platform_id: input.platform_id,
      reference_url: input.reference_url,
      notes: input.notes,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Patch an idea by id. `workspace_id` is never changed here. */
export async function updateIdea(
  id: string,
  patch: TablesUpdate<'ideas'>
): Promise<Idea> {
  const { data, error } = await supabase
    .from('ideas')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Delete an idea by id. */
export async function deleteIdea(id: string): Promise<void> {
  const { error } = await supabase.from('ideas').delete().eq('id', id);
  if (error) throw error;
}
