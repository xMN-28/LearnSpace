"use client";

import { AppWorkspace } from "../../components/app-workspace";
import { AuthGate } from "../../components/auth-gate";

export default function WorkspacePage() { return <AuthGate>{(user) => <AppWorkspace user={user} />}</AuthGate>; }
