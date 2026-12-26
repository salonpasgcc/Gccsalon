create table if not exists public.customer_notifications (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  customer_email text not null,
  event_type text not null check (event_type in ('confirmed','cancelled','completed','rescheduled','in_service','no_show','updated')),
  title_en text not null,
  title_ar text not null,
  body_en text not null,
  body_ar text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists customer_notifications_email_created_idx on public.customer_notifications (lower(customer_email), created_at desc);
alter table public.customer_notifications enable row level security;
revoke all on public.customer_notifications from anon, public;
grant select on public.customer_notifications to authenticated;
grant update (read_at) on public.customer_notifications to authenticated;
create policy "Customers read their own notifications" on public.customer_notifications for select to authenticated
using (lower(customer_email) = lower(coalesce(auth.jwt() ->> 'email','')) and coalesce(auth.jwt() ->> 'is_anonymous','true') = 'false');
create policy "Customers mark their own notifications read" on public.customer_notifications for update to authenticated
using (lower(customer_email) = lower(coalesce(auth.jwt() ->> 'email','')) and coalesce(auth.jwt() ->> 'is_anonymous','true') = 'false')
with check (lower(customer_email) = lower(coalesce(auth.jwt() ->> 'email','')) and coalesce(auth.jwt() ->> 'is_anonymous','true') = 'false');
create or replace function public.notify_customer_booking_changes()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_type text; v_title_en text; v_title_ar text; v_body_en text; v_body_ar text;
begin
  if new.customer_email is null or btrim(new.customer_email) = '' then return new; end if;
  if new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at then
    v_type := 'rescheduled'; v_title_en := 'Appointment rescheduled'; v_title_ar := 'تم تغيير موعدك';
    v_body_en := 'Your appointment time has been changed. Check Your Visits for the updated schedule.';
    v_body_ar := 'تم تغيير وقت موعدك. تحقق من زياراتك لمعرفة الجدول المحدّث.';
  elsif new.status is distinct from old.status then
    v_type := lower(new.status::text);
    if v_type = 'confirmed' then
      v_title_en := 'Booking confirmed'; v_title_ar := 'تم تأكيد الحجز';
      v_body_en := 'Your appointment has been confirmed by the salon.'; v_body_ar := 'قام الصالون بتأكيد موعدك.';
    elsif v_type = 'cancelled' then
      v_title_en := 'Booking cancelled'; v_title_ar := 'تم إلغاء الحجز';
      v_body_en := 'Your appointment has been cancelled. Open Your Visits for details.'; v_body_ar := 'تم إلغاء موعدك. افتح زياراتك لمعرفة التفاصيل.';
    elsif v_type = 'completed' then
      v_title_en := 'Service completed'; v_title_ar := 'اكتملت الخدمة';
      v_body_en := 'Your salon appointment has been marked as completed. Thank you for visiting us.'; v_body_ar := 'تم تحديد موعدك في الصالون كمكتمل. شكراً لزيارتك.';
    elsif v_type = 'in_service' then
      v_title_en := 'Your service has started'; v_title_ar := 'بدأت خدمتك';
      v_body_en := 'The salon has started your appointment.'; v_body_ar := 'بدأ الصالون تقديم خدمتك.';
    elsif v_type = 'no_show' then
      v_title_en := 'Appointment marked as no-show'; v_title_ar := 'تم تسجيل عدم الحضور';
      v_body_en := 'The salon updated your appointment status. Open Your Visits for details.'; v_body_ar := 'قام الصالون بتحديث حالة موعدك. افتح زياراتك لمعرفة التفاصيل.';
    else
      v_type := 'updated'; v_title_en := 'Booking updated'; v_title_ar := 'تم تحديث الحجز';
      v_body_en := 'Your appointment details have been updated. Check Your Visits.'; v_body_ar := 'تم تحديث تفاصيل موعدك. تحقق من زياراتك.';
    end if;
  else return new;
  end if;
  insert into public.customer_notifications (salon_id, booking_id, customer_email, event_type, title_en, title_ar, body_en, body_ar)
  values (new.salon_id, new.id, lower(new.customer_email), v_type, v_title_en, v_title_ar, v_body_en, v_body_ar);
  return new;
end; $$;
revoke all on function public.notify_customer_booking_changes() from public, anon, authenticated;
drop trigger if exists customer_booking_change_notification on public.bookings;
create trigger customer_booking_change_notification after update of status, starts_at, ends_at on public.bookings
for each row execute function public.notify_customer_booking_changes();
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='customer_notifications') then
    alter publication supabase_realtime add table public.customer_notifications;
  end if;
end $$;
