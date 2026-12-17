import { requirePageUser } from "@/lib/auth/pageGuards.js";
import {
  AdminHome,
  ChiefWardenHome,
  StaffHome,
  StudentHome,
  WardenHome,
} from "@/components/HomeViews.js";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const user = await requirePageUser();

  switch (user.role) {
    case "ADMIN":
      return <AdminHome user={user} />;
    case "CHIEF_WARDEN":
      return <ChiefWardenHome user={user} />;
    case "WARDEN":
      return <WardenHome user={user} />;
    case "STAFF":
      return <StaffHome user={user} />;
    default:
      return <StudentHome user={user} />;
  }
}