import { DashboardNav } from "./nav"

export function Sidebar() {
  return (
    <aside className="hidden w-60 flex-shrink-0 lg:block">
      <DashboardNav />
    </aside>
  )
}
