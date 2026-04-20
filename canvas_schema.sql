-- Canvas items table for mood board functionality
create table public.canvas_items (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null default 'image' check (type in ('image', 'text')),
  src text,
  text_content text,
  font_size integer default 24,
  font_color text default '#000000',
  x integer not null default 0,
  y integer not null default 0,
  width integer not null default 300,
  height integer not null default 300,
  z_index integer not null default 0,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- Indexes for performance
create index canvas_items_user_id_idx on public.canvas_items(user_id);
create index canvas_items_created_at_idx on public.canvas_items(created_at);

-- Enable RLS
alter table public.canvas_items enable row level security;

-- RLS Policies - Users can only access their own canvas items
create policy "Users can view own canvas items"
  on public.canvas_items for select
  using (auth.uid() = user_id);

create policy "Users can insert own canvas items"
  on public.canvas_items for insert
  with check (auth.uid() = user_id);

create policy "Users can update own canvas items"
  on public.canvas_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own canvas items"
  on public.canvas_items for delete
  using (auth.uid() = user_id);
