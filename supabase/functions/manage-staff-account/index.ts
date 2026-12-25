import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://gccsalon.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...cors, "Content-Type": "application/json" },
  });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!serviceKey) return json({ error: "Server admin key is not configured. Contact the system administrator." }, 503);
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in as the salon owner." }, 401);

    const authClient = createClient(url, anonKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid. Please sign in again." }, 401);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();
    const salonId = String(body.salon_id ?? "");
    const staffId = String(body.staff_id ?? "");
    const action = String(body.action ?? "");
    if (!salonId) return json({ error: "Missing salon ID." }, 400);

    const { data: owner, error: ownerError } = await admin.from("salon_members")
      .select("role,is_active").eq("salon_id", salonId).eq("user_id", authData.user.id).maybeSingle();
    if (ownerError || owner?.role !== "owner" || owner?.is_active !== true) {
      return json({ error: "Only an active salon owner can manage staff accounts." }, 403);
    }

    if (action === "list") {
      const { data, error } = await admin.from("staff_account_links")
        .select("staff_id,email,access_role,staff!inner(profile_id)")
        .eq("salon_id", salonId);
      if (error) throw error;
      const accounts = [];
      for (const link of data ?? []) {
        const staff = Array.isArray(link.staff) ? link.staff[0] : link.staff;
        let enabled = false;
        if (staff?.profile_id) {
          const { data: membership } = await admin.from("salon_members").select("is_active")
            .eq("salon_id", salonId).eq("user_id", staff.profile_id).maybeSingle();
          enabled = membership?.is_active === true;
        }
        accounts.push({ staff_id: link.staff_id, email: link.email, access_role: link.access_role,
          is_linked: Boolean(staff?.profile_id), is_enabled: enabled });
      }
      return json({ accounts });
    }

    if (!staffId) return json({ error: "Missing staff ID." }, 400);
    const { data: staff, error: staffError } = await admin.from("staff")
      .select("id,profile_id,is_active,display_name").eq("id", staffId).eq("salon_id", salonId).maybeSingle();
    if (staffError || !staff) return json({ error: "Staff profile not found." }, 404);

    if (action === "invite") {
      if (!staff.is_active) return json({ error: "Activate the staff profile before sending an invitation." }, 400);
      if (staff.profile_id) return json({ error: "This staff profile is already linked to an account." }, 409);
      const email = String(body.email ?? "").trim().toLowerCase();
      const role = String(body.access_role ?? "staff");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
      if (!["staff", "cashier", "reception", "manager"].includes(role)) return json({ error: "Invalid staff role." }, 400);
      const { error: linkError } = await admin.from("staff_account_links").upsert(
        { staff_id: staffId, salon_id: salonId, email, access_role: role }, { onConflict: "staff_id" });
      if (linkError) throw linkError;
      const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo: "https://gccsalon.vercel.app/?view=team",
        data: { salon_id: salonId, staff_id: staffId, invited_by: authData.user.id },
      });
      if (inviteError) {
        await admin.from("staff_account_links").delete().eq("staff_id", staffId).eq("salon_id", salonId);
        throw inviteError;
      }
      return json({ success: true, message: "Invitation sent." });
    }

    if (action === "create_with_password") {
      if (!staff.is_active) return json({ error: "Activate the staff profile before creating a login." }, 400);
      if (staff.profile_id) return json({ error: "This staff profile is already linked to an account." }, 409);
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");
      const role = String(body.access_role ?? "staff");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
      if (password.length < 8) return json({ error: "Password must be at least 8 characters." }, 400);
      if (!["staff", "cashier", "reception", "manager"].includes(role)) return json({ error: "Invalid staff role." }, 400);

      // Owner confirms the address belongs to the staff member; this action skips email verification.
      const { error: linkError } = await admin.from("staff_account_links").upsert(
        { staff_id: staffId, salon_id: salonId, email, access_role: role }, { onConflict: "staff_id" });
      if (linkError) throw linkError;

      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: { salon_id: salonId, staff_id: staffId, invited_by: authData.user.id,
          staff_password_set: false, must_change_password: true },
      });
      if (createError || !created.user) {
        await admin.from("staff_account_links").delete().eq("staff_id", staffId).eq("salon_id", salonId);
        if (createError) throw createError;
        throw new Error("Unable to create the staff login.");
      }

      const userId = created.user.id;
      const { error: profileError } = await admin.from("profiles").upsert(
        { id: userId, full_name: staff.display_name }, { onConflict: "id" });
      let staffUpdateError: Error | null = null;
      let memberError: Error | null = null;
      if (!profileError) {
        // Use the verified owner's JWT for this protected staff-row change.
        // The database guard checks has_salon_role() and cannot infer the owner
        // when this UPDATE is sent with the service-role JWT.
        const result = await authClient.from("staff").update({ profile_id: userId })
          .eq("id", staffId).eq("salon_id", salonId);
        staffUpdateError = result.error;
      }
      if (!profileError && !staffUpdateError) {
        const result = await admin.from("salon_members").upsert(
          { salon_id: salonId, user_id: userId, role, is_active: true }, { onConflict: "salon_id,user_id" });
        memberError = result.error;
      }
      if (profileError || staffUpdateError || memberError) {
        await authClient.from("staff").update({ profile_id: null }).eq("id", staffId).eq("salon_id", salonId);
        await admin.from("salon_members").delete().eq("salon_id", salonId).eq("user_id", userId);
        await admin.from("staff_account_links").delete().eq("staff_id", staffId).eq("salon_id", salonId);
        await admin.auth.admin.deleteUser(userId);
        throw profileError ?? staffUpdateError ?? memberError;
      }
      return json({ success: true, requires_password_change: true });
    }

    if (action === "update_details") {
      const email = String(body.email ?? "").trim().toLowerCase();
      const role = String(body.access_role ?? "staff");
      if (!/^[^\s@]+@[^\s@]+\\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
      if (!["staff", "cashier", "reception", "manager"].includes(role)) return json({ error: "Invalid staff role." }, 400);

      const { data: existingLink, error: existingLinkError } = await admin.from("staff_account_links")
        .select("email").eq("salon_id", salonId).eq("staff_id", staffId).maybeSingle();
      if (existingLinkError) throw existingLinkError;

      const { error: saveLinkError } = await admin.from("staff_account_links").upsert(
        { staff_id: staffId, salon_id: salonId, email, access_role: role }, { onConflict: "staff_id" });
      if (saveLinkError) throw saveLinkError;

      if (staff.profile_id) {
        const { data: authTarget, error: authTargetError } = await admin.auth.admin.getUserById(staff.profile_id);
        if (authTargetError || !authTarget.user) throw authTargetError ?? new Error("Staff account not found.");
        const { error: authUpdateError } = await admin.auth.admin.updateUserById(staff.profile_id, {
          email, email_confirm: true,
        });
        if (authUpdateError) {
          await admin.from("staff_account_links").update({ email: existingLink?.email ?? null })
            .eq("salon_id", salonId).eq("staff_id", staffId);
          throw authUpdateError;
        }
        const { error: memberRoleError } = await admin.from("salon_members").update({ role })
          .eq("salon_id", salonId).eq("user_id", staff.profile_id);
        if (memberRoleError) throw memberRoleError;
      }
      return json({ success: true });
    }

    if (action === "delete_permanently") {
      const { data: linkedBooking, error: bookingError } = await admin.from("bookings")
        .select("id").eq("salon_id", salonId).eq("staff_id", staffId).limit(1).maybeSingle();
      if (bookingError) throw bookingError;
      if (linkedBooking) {
        return json({ error: "This staff profile has booking history and cannot be permanently deleted. Keep it in Deactivated Staff to preserve records." });
      }

      let targetUserId: string | null = staff.profile_id ?? null;
      if (targetUserId) {
        const { data: target, error: targetError } = await admin.auth.admin.getUserById(targetUserId);
        if (targetError || !target.user) throw targetError ?? new Error("Linked staff login was not found.");
        if (target.user.user_metadata?.salon_id !== salonId || target.user.user_metadata?.staff_id !== staffId) {
          return json({ error: "The linked login could not be safely verified. Contact support before deleting this profile." });
        }
      } else {
        const { data: link, error: linkError } = await admin.from("staff_account_links")
          .select("email").eq("salon_id", salonId).eq("staff_id", staffId).maybeSingle();
        if (linkError) throw linkError;
        if (link?.email) {
          const { data: users, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
          if (usersError) throw usersError;
          const matchingUser = (users.users ?? []).find((user) =>
            user.email?.toLowerCase() === String(link.email).toLowerCase()
            && user.user_metadata?.salon_id === salonId
            && user.user_metadata?.staff_id === staffId
          );
          if (matchingUser) targetUserId = matchingUser.id;
        }
      }

      if (targetUserId) {
        await admin.from("salon_members").update({ is_active: false })
          .eq("salon_id", salonId).eq("user_id", targetUserId);
        const { error: banError } = await admin.auth.admin.updateUserById(targetUserId, { ban_duration: "876000h" });
        if (banError) throw banError;
      }

      // Delete through the verified owner's JWT so staff-table RLS remains enforced.
      const { data: deletedRows, error: deleteStaffError } = await authClient.from("staff")
        .delete().eq("id", staffId).eq("salon_id", salonId).select("id");
      if (deleteStaffError) throw deleteStaffError;
      if (!deletedRows?.length) throw new Error("Staff profile was not deleted. Refresh and try again.");

      if (targetUserId) {
        const { error: memberDeleteError } = await admin.from("salon_members").delete()
          .eq("salon_id", salonId).eq("user_id", targetUserId);
        if (memberDeleteError) throw memberDeleteError;
        const { error: authDeleteError } = await admin.auth.admin.deleteUser(targetUserId);
        if (authDeleteError) throw authDeleteError;
      }
      return json({ success: true, deleted: true });
    }

    if (action === "reset_password") {
      const password = String(body.password ?? "");
      if (password.length < 8) return json({ error: "Password must be at least 8 characters." }, 400);

      let targetUserId = staff.profile_id;
      let targetUser: any = null;

      // A previously invited staff member may have a confirmed Auth user but no
      // staff.profile_id yet. Link only when the saved invitation and Auth
      // metadata both identify this exact salon and staff record.
      if (!targetUserId) {
        const { data: link, error: linkError } = await admin.from("staff_account_links")
          .select("email,access_role").eq("salon_id", salonId).eq("staff_id", staffId).maybeSingle();
        if (linkError) throw linkError;
        if (!link?.email) {
          return json({ error: "No staff login email is assigned yet. Add the staff login email first." }, 400);
        }

        const { data: usersData, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
        if (usersError) throw usersError;
        const invitedUser = (usersData.users ?? []).find((user) =>
          user.email?.toLowerCase() === String(link.email).toLowerCase()
          && user.user_metadata?.salon_id === salonId
          && user.user_metadata?.staff_id === staffId
        );
        if (!invitedUser) {
          return json({ error: "No matching staff login was found for this email. Create the staff login first." }, 400);
        }

        targetUserId = invitedUser.id;
        targetUser = invitedUser;

        const { error: profileError } = await admin.from("profiles").upsert(
          { id: targetUserId, full_name: staff.display_name }, { onConflict: "id" });
        if (profileError) throw profileError;

        // Link through the verified owner's JWT because the staff-row guard
        // checks the owner's salon role, not the service-role JWT.
        const { error: staffLinkError } = await authClient.from("staff").update({ profile_id: targetUserId })
          .eq("id", staffId).eq("salon_id", salonId);
        if (staffLinkError) throw staffLinkError;

        const { error: memberError } = await admin.from("salon_members").upsert(
          { salon_id: salonId, user_id: targetUserId, role: link.access_role ?? "staff", is_active: true },
          { onConflict: "salon_id,user_id" });
        if (memberError) {
          await authClient.from("staff").update({ profile_id: null }).eq("id", staffId).eq("salon_id", salonId);
          throw memberError;
        }
      } else {
        const { data: target, error: targetError } = await admin.auth.admin.getUserById(targetUserId);
        if (targetError || !target.user) throw targetError ?? new Error("Staff account not found.");
        targetUser = target.user;
      }

      const { error } = await admin.auth.admin.updateUserById(targetUserId, {
        password,
        user_metadata: { ...targetUser.user_metadata, staff_password_set: false, must_change_password: true },
      });
      if (error) throw error;
      return json({ success: true, requires_password_change: true, account_linked: true });
    }

    if (action === "disable" || action === "enable") {
      if (!staff.profile_id) return json({ error: "No linked login account exists for this staff profile." }, 400);
      const enabled = action === "enable";
      const { error: membershipError } = await admin.from("salon_members")
        .update({ is_active: enabled }).eq("salon_id", salonId).eq("user_id", staff.profile_id);
      if (membershipError) throw membershipError;
      const { error: authAdminError } = await admin.auth.admin.updateUserById(staff.profile_id, {
        ban_duration: enabled ? "none" : "876000h",
      });
      if (authAdminError) {
        await admin.from("salon_members").update({ is_active: !enabled })
          .eq("salon_id", salonId).eq("user_id", staff.profile_id);
        throw authAdminError;
      }
      return json({ success: true, enabled });
    }

    if (action === "role") {
      const role = String(body.access_role ?? "");
      if (!staff.profile_id || !["staff", "cashier", "reception", "manager"].includes(role)) {
        return json({ error: "Cannot update role for this account." }, 400);
      }
      const { error } = await admin.from("salon_members").update({ role })
        .eq("salon_id", salonId).eq("user_id", staff.profile_id);
      if (error) throw error;
      const { error: linkError } = await admin.from("staff_account_links")
        .update({ access_role: role }).eq("salon_id", salonId).eq("staff_id", staffId);
      if (linkError) throw linkError;
      return json({ success: true });
    }

    return json({ error: "Unsupported action." }, 400);
  } catch (error) {
    console.error("manage-staff-account:", error);
    return json({ error: error instanceof Error ? error.message : "Unable to manage staff account." }, 400);
  }
});
