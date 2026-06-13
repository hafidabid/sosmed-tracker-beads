// import { useState } from "react";

// import { AppShell } from "@/components/AppShell";
// import { ToastProvider } from "@/components/ui/toast";
// import { AuthProvider } from "@/features/auth/AuthProvider";
// import { RequireAuth } from "@/features/auth/RequireAuth";
// import { WorkspaceProvider } from "@/features/auth/WorkspaceProvider";
// import { PANELS } from "@/features/PANELS";
import Iseng from "./components/Iseng";

/**
 * The authenticated app frame: nav shell + the panel for the active tab.
 * Panels are resolved from the PANELS map (src/features/PANELS.tsx) — that map
 * is the single seam feature modules slot into.
 */
// function Shell() {
//   const [activeTab, setActiveTab] = useState("dashboard");
//   const Panel = PANELS[activeTab] ?? PANELS.dashboard;

//   return (
//     <AppShell activeTab={activeTab} onTabChange={setActiveTab}>
//       <Panel />
//     </AppShell>
//   );
// }

/**
 * Provider stack: ToastProvider is outermost so auth screens can toast.
 * AuthProvider supplies the session; RequireAuth gates on it, rendering the
 * auth screen when signed out and the workspace-scoped Shell when signed in.
 */
export default function App() {
  // return (
  //   <ToastProvider>
  //     <AuthProvider>
  //       <RequireAuth>
  //         <WorkspaceProvider>
  //           <Shell />
  //         </WorkspaceProvider>
  //       </RequireAuth>
  //     </AuthProvider>
  //   </ToastProvider>
  // );

  return <Iseng />;
}
