-- Add indexes on referencing columns so deletes/updates on parent rows do not
-- need to scan every child row. Composite primary keys start with character_id,
-- so they do not cover lookups by material_id.
create index if not exists aa_character_materials_material_id_idx
  on public.aa_character_materials (material_id);

create index if not exists character_ascension_material_id_idx
  on public.character_ascension (material_id);

create index if not exists character_level_costs_material_id_idx
  on public.character_level_costs (material_id);

create index if not exists character_talents_material_id_idx
  on public.character_talents (material_id);
