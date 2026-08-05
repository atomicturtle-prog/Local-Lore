import { Hono } from "hono";
import { getStory } from "../data/storyStore";

const router = new Hono();

router.get("/:id", (c) => {
  const id = c.req.param("id");
  const story = getStory(id);
  if (!story)
    return c.json(
      { error: { message: "Story not found", code: "NOT_FOUND" } },
      404
    );
  return c.json({ data: story });
});

export default router;
