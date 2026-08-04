import { Hono } from "hono";
import { prisma } from "../prisma";

const router = new Hono();

router.get("/", async (c) => {
  const trails = await prisma.storyTrail.findMany({
    include: {
      items: {
        include: { story: true },
        orderBy: { order: "asc" },
      },
    },
  });

  return c.json({ data: trails });
});

router.get("/:id", async (c) => {
  const id = c.req.param("id");
  const trail = await prisma.storyTrail.findUnique({
    where: { id },
    include: {
      items: {
        include: { story: true },
        orderBy: { order: "asc" },
      },
    },
  });
  if (!trail)
    return c.json(
      { error: { message: "Trail not found", code: "NOT_FOUND" } },
      404
    );
  return c.json({ data: trail });
});

export default router;
