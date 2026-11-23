import { redirect } from "next/navigation";

/** `/admin` no tiene contenido propio: la entrada del área es la gestión de usuarios. */
export default function AdminIndexPage() {
  redirect("/admin/users");
}
