import { Hono } from "hono";
import { prisma } from "../prisma";

const router = new Hono();

router.get("/:id", async (c) => {
  const id = c.req.param("id");
  const story = await prisma.storyResult.findUnique({ where: { id } });
  if (!story)
    return c.json(
      { error: { message: "Story not found", code: "NOT_FOUND" } },
      404
    );
  return c.json({ data: story });
});

export default router;
