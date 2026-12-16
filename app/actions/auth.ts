"use server"

import { redirect } from "next/navigation"

import { SIGN_IN_PATH } from "@/lib/auth/paths"
import { auth } from "@/lib/auth/server"

export async function signOut() {
  await auth.signOut()
  redirect(SIGN_IN_PATH)
}
