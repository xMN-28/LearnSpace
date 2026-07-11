"use client";

import { LiveWorkspace } from "../../components/live-workspace";
import { AuthGate } from "../../components/auth-gate";

export default function WorkspacePage() { return <AuthGate>{(user) => <LiveWorkspace user={user} />}</AuthGate>; }
