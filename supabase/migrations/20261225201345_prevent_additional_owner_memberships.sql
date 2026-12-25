create or replace function public.prevent_owner_membership_mutation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='INSERT' and new.role='owner'::public.salon_role then
    if new.user_id is distinct from auth.uid()
       or exists(select 1 from public.salon_members m where m.salon_id=new.salon_id) then
      raise exception 'Owner role can only be claimed once during initial salon setup.';
    end if;
    return new;
  end if;
  if tg_op='DELETE' and old.role='owner'::public.salon_role then raise exception 'The owner account cannot be deleted or deactivated here.'; end if;
  if tg_op='UPDATE' and old.role='owner'::public.salon_role then raise exception 'The owner account is locked and cannot be modified here.'; end if;
  if tg_op='UPDATE' and new.role='owner'::public.salon_role then raise exception 'Owner role cannot be assigned through team management.'; end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
drop trigger if exists protect_owner_membership on public.salon_members;
create trigger protect_owner_membership before insert or update or delete on public.salon_members
for each row execute function public.prevent_owner_membership_mutation();
revoke all on function public.prevent_owner_membership_mutation() from public, anon, authenticated;
