import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UserRowActions } from "@/features/admin/components/user-row-actions";
import { UserStatusBadge } from "@/features/admin/components/user-status-badge";
import { formatDate, fullName } from "@/features/admin/format";
import type { Role, UserSummary } from "@/types/admin";

type UsersTableProps = {
  users: readonly UserSummary[];
  roles: readonly Role[];
  canWrite: boolean;
  currentUserId: string;
  caption: string;
};

function RoleBadges({ roles }: { roles: readonly string[] }) {
  if (roles.length === 0)
    return <span className="text-muted-foreground">Sin rol</span>;
  return (
    <ul className="flex flex-wrap gap-1" aria-label="Roles">
      {roles.map((role) => (
        <li key={role}>
          <Badge variant="outline" className="font-normal">
            {role}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

/**
 * Tabla de usuarios. En móvil se ocultan columnas secundarias y los roles pasan bajo el correo,
 * de modo que la tabla cabe sin scroll horizontal a 390 px.
 */
export function UsersTable({
  users,
  roles,
  canWrite,
  currentUserId,
  caption,
}: UsersTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      <Table
        className="max-sm:table-fixed"
        containerClassName="max-h-[min(70vh,48rem)] overflow-y-auto"
      >
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader className="max-sm:sr-only sm:sticky sm:top-0 sm:z-10 bg-card shadow-[0_1px_0_var(--border)] [&_tr]:bg-muted/50">
          <TableRow>
            <TableHead scope="col" className="pl-4">
              Usuario
            </TableHead>
            <TableHead scope="col" className="hidden md:table-cell">
              Roles
            </TableHead>
            <TableHead scope="col" className="hidden sm:table-cell">
              Estado
            </TableHead>
            <TableHead scope="col" className="hidden lg:table-cell">
              Creado
            </TableHead>
            <TableHead scope="col" className="w-12 pr-4 text-right">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => {
            const name = fullName(user);
            return (
              <TableRow key={user.id}>
                <TableCell className="max-w-0 py-3 pl-4 whitespace-normal md:max-w-none">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate font-medium">
                      {name}
                      {user.id === currentUserId ? (
                        <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                          (tú)
                        </span>
                      ) : null}
                    </span>
                    <span className="truncate text-[0.8125rem] text-muted-foreground">
                      {user.email}
                    </span>
                    <span className="text-xs text-muted-foreground lg:hidden">
                      Creado{" "}
                      <time dateTime={user.createdAt}>
                        {formatDate(user.createdAt)}
                      </time>
                    </span>
                    <div className="mt-1.5 flex flex-col items-start gap-1.5 md:hidden">
                      <RoleBadges roles={user.roles} />
                      <span className="sm:hidden">
                        <UserStatusBadge user={user} />
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <RoleBadges roles={user.roles} />
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <UserStatusBadge user={user} />
                </TableCell>
                <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                  <time dateTime={user.createdAt}>
                    {formatDate(user.createdAt)}
                  </time>
                </TableCell>
                <TableCell className="w-14 pr-4 text-right">
                  {canWrite ? (
                    <UserRowActions
                      user={user}
                      roles={roles}
                      isSelf={user.id === currentUserId}
                    />
                  ) : null}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
