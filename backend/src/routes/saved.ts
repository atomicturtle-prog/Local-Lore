import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { prisma } from "../prisma";

const router = new Hono();

// Get saved stories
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

  const saved = await prisma.savedStory.findMany({
    where: { userId: user.id },
    include: { story: true },
    orderBy: { createdAt: "desc" },
  });

  return c.json({ data: saved });
});

// Save a story
router.post(
  "/",
  zValidator("json", z.object({ storyId: z.string() })),
  async (c) => {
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

    const { storyId } = c.req.valid("json");

    const existing = await prisma.savedStory.findUnique({
      where: { userId_storyId: { userId: user.id, storyId } },
    });
    if (existing) return c.json({ data: existing });

    const saved = await prisma.savedStory.create({
      data: { userId: user.id, storyId },
      include: { story: true },
    });
    return c.json({ data: saved });
  }
);

// Remove saved story
router.delete("/:storyId", async (c) => {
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

  const storyId = c.req.param("storyId");
  await prisma.savedStory.deleteMany({
    where: { userId: user.id, storyId },
  });
  return c.json({ data: { success: true } });
});

// Check if stories are saved (bulk)
router.post(
  "/check",
  zValidator("json", z.object({ storyIds: z.array(z.string()) })),
  async (c) => {
    const user = c.get("user" as never) as {
      id: string;
      name: string;
      email: string;
    } | null;
    if (!user) return c.json({ data: { savedIds: [] as string[] } });

    const { storyIds } = c.req.valid("json");
    const saved = await prisma.savedStory.findMany({
      where: { userId: user.id, storyId: { in: storyIds } },
      select: { storyId: true },
    });

    return c.json({ data: { savedIds: saved.map((s) => s.storyId) } });
  }
);

export default router;
