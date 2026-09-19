import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import * as blogService from "./blog.service";

export const blogRouter = Router();

blogRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string>;
    res.json(
      await blogService.listPublished({
        tag: q.tag,
        page: q.page ? Number(q.page) : undefined,
        limit: q.limit ? Number(q.limit) : undefined,
      })
    );
  })
);

blogRouter.get("/tags", asyncHandler(async (_req, res) => res.json(await blogService.listTags())));

blogRouter.get("/:slug", asyncHandler(async (req, res) => res.json(await blogService.getPublishedBySlug(req.params.slug))));
