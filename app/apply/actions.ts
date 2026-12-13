"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSupabase } from "@/lib/supabase/server";
import { parseApplication, type FieldErrors, type ApplicationInput } from "@/lib/validate";
import { emailApplicationReceived, emailTeamNewApplication } from "@/lib/email";

export type ApplyState = { errors?: FieldErrors; message?: string; values?: Partial<ApplicationInput> };

const friendly = (msg: string) =>
  /3 applications/.test(msg) ? "You already have 3 applications being considered. Withdraw one or wait for a decision before sending another."
  : /cohort is not taking/.test(msg) ? "That cohort has stopped taking applications. Choose another option and send again."
  : "We couldn't save your application. Please try again in a moment.";

export async function submitApplication(_prev: ApplyState, form: FormData): Promise<ApplyState> {
  const supabase = await getSupabase();
  if (!supabase) return { message: "Applications aren't switched on yet." };
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { message: "Your session ended. Sign in again, then send your application." };

  const { input, errors } = parseApplication(form);
  if (Object.keys(errors).length) {
    return { errors, values: input, message: "Some answers need attention. Check the highlighted fields." };
  }

  const editId = String(form.get("id") ?? "");
  if (editId) {
    const { data, error } = await supabase
      .from("kiota_applications")
      .update(input)
      .eq("id", editId)
      .eq("status", "submitted")
      .select("id")
      .maybeSingle();
    if (error || !data) {
      return { values: input, message: error ? friendly(error.message) : "This application can no longer be edited because review has started." };
    }
    revalidatePath("/workspace");
    redirect("/workspace?saved=1");
  }

  const { data, error } = await supabase
    .from("kiota_applications")
    .insert({ ...input, consent: true })
    .select("id, project_name, one_liner, contact_name, contact_email")
    .single();
  if (error || !data) return { values: input, message: friendly(error?.message ?? "") };

  await Promise.all([emailApplicationReceived(data), emailTeamNewApplication(data)]);
  revalidatePath("/workspace");
  redirect("/workspace?applied=1");
}
