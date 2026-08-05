import { Hono } from "hono";
import { getTrail, getTrails } from "../data/trailStore";

const router = new Hono();

router.get("/", (c) => {
  return c.json({ data: getTrails() });
});

router.get("/:id", (c) => {
  const id = c.req.param("id");
  const trail = getTrail(id);
  if (!trail)
    return c.json(
      { error: { message: "Trail not found", code: "NOT_FOUND" } },
      404
    );
  return c.json({ data: trail });
});

export default router;
