/**
 * Creates (or resets) a user from the command line — useful for bootstrapping
 * the first real administrator in production.
 *
 *   npm run user:create -- --email it.manager@exceed.com.sb --name "Jane Doe" --role ADMIN --password "TempPass123!"
 *
 * The user must change the password at first sign-in.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { parseArgs } from "node:util";
import bcrypt from "bcryptjs";
import { getDb } from "../src/db/client";
import { users } from "../src/db/schema";
import { ROLES, type Role } from "../src/domain/roles";
import { createUserSchema } from "../src/domain/schemas";

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      name: { type: "string" },
      role: { type: "string", default: "ADMIN" },
      password: { type: "string" },
      department: { type: "string" },
    },
  });
  const parsed = createUserSchema.safeParse({
    email: values.email,
    name: values.name,
    role: (values.role ?? "ADMIN").toUpperCase(),
    department: values.department,
    tempPassword: values.password,
  });
  if (!parsed.success) {
    console.error(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n"));
    console.error(`Roles: ${ROLES.join(", ")}`);
    process.exit(1);
  }
  const input = parsed.data;
  const passwordHash = await bcrypt.hash(input.tempPassword, 12);
  const [row] = await getDb()
    .insert(users)
    .values({
      email: input.email,
      name: input.name,
      role: input.role as Role,
      department: input.department ?? null,
      passwordHash,
      mustChangePassword: true,
    })
    .onConflictDoUpdate({
      target: users.email,
      set: { passwordHash, mustChangePassword: true, isActive: true, failedAttempts: 0, lockedUntil: null, role: input.role as Role },
    })
    .returning({ id: users.id, email: users.email, role: users.role });
  console.log(`✓ ${row.email} (${row.role}) ready — must change password at first sign-in.`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
