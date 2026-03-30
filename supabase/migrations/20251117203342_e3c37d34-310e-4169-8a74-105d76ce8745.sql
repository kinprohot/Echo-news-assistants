-- Create profiles table
create table public.profiles (
  id uuid not null references auth.users on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  primary key (id)
);

-- Enable RLS
alter table public.profiles enable row level security;

-- Profiles policies
create policy "Users can view their own profile"
on public.profiles for select
using (auth.uid() = id);

create policy "Users can update their own profile"
on public.profiles for update
using (auth.uid() = id);

create policy "Users can insert their own profile"
on public.profiles for insert
with check (auth.uid() = id);

-- Create liked_articles table
create table public.liked_articles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  article_id text not null,
  article_data jsonb not null,
  created_at timestamp with time zone not null default now(),
  unique(user_id, article_id)
);

-- Enable RLS
alter table public.liked_articles enable row level security;

-- Liked articles policies
create policy "Users can view their own liked articles"
on public.liked_articles for select
using (auth.uid() = user_id);

create policy "Users can insert their own liked articles"
on public.liked_articles for insert
with check (auth.uid() = user_id);

create policy "Users can delete their own liked articles"
on public.liked_articles for delete
using (auth.uid() = user_id);

-- Create read_later_articles table
create table public.read_later_articles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  article_id text not null,
  article_data jsonb not null,
  created_at timestamp with time zone not null default now(),
  unique(user_id, article_id)
);

-- Enable RLS
alter table public.read_later_articles enable row level security;

-- Read later articles policies
create policy "Users can view their own read later articles"
on public.read_later_articles for select
using (auth.uid() = user_id);

create policy "Users can insert their own read later articles"
on public.read_later_articles for insert
with check (auth.uid() = user_id);

create policy "Users can delete their own read later articles"
on public.read_later_articles for delete
using (auth.uid() = user_id);

-- Function to handle new user creation
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

-- Trigger for new user
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Function to update timestamps
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql set search_path = public;

-- Trigger for profiles updated_at
create trigger update_profiles_updated_at
before update on public.profiles
for each row
execute function public.update_updated_at_column();