import { Hono } from "hono";
import { prisma } from "../prisma";

const router = new Hono();

router.get("/", async (c) => {
  const user = c.get("user" as never) as {
    id: string;
    name: string;
    email: string;
  } | null;
  if (!user)
    return c.json(
      { error: { message: "Unauthorized", code: "UNAUTHORIZED" } },
      401
    );

  const searches = await prisma.search.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return c.json({ data: searches });
});

router.delete("/:id", async (c) => {
  const user = c.get("user" as never) as {
    id: string;
    name: string;
    email: string;
  } | null;
  if (!user)
    return c.json(
      { error: { message: "Unauthorized", code: "UNAUTHORIZED" } },
      401
    );

  const id = c.req.param("id");
  await prisma.search.delete({ where: { id, userId: user.id } });
  return c.json({ data: { success: true } });
});

export default router;
