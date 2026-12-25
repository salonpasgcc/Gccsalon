drop policy if exists "Team can read expenses with permission" on public.salon_expenses;
create policy "Team can read expenses with permission" on public.salon_expenses for select to authenticated
using (public.has_salon_permission(salon_id,'expenses_manage')
  or public.has_salon_permission(salon_id,'finance_view')
  or public.has_salon_permission(salon_id,'daily_closing_manage'));
