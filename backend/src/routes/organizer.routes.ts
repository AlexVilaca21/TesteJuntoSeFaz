import { Router } from 'express';
import multer from 'multer';
import { authenticate, requireOrganizer } from 'middlewares/auth';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { SearchEventsQueryDto } from 'modules/events/dto/search-events-query.dto';
import {
  bannerMulterOptions,
} from 'modules/organizer/banner-storage';
import { CreateCustomEventDto } from 'modules/organizer/dto/create-custom-event.dto';
import { PublishEventDto } from 'modules/organizer/dto/publish-event.dto';
import { UpdatePublishedEventDto } from 'modules/organizer/dto/update-event.dto';
import { organizerService } from 'modules/organizer/organizer.service';
import { AppError } from 'shared/http/app-error';
import { routeParam } from 'shared/utils/route-param';

export const organizerRouter = Router();

const upload = multer(bannerMulterOptions);

function uploadBanner(fieldName: string) {
  return (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => {
    upload.single(fieldName)(req, res, (err: unknown) => {
      if (err) {
        if (err instanceof AppError) {
          next(err);
          return;
        }

        const message =
          err instanceof Error ? err.message : 'Falha ao enviar o banner';
        next(new AppError(400, message));
        return;
      }

      next();
    });
  };
}

organizerRouter.use(authenticate, requireOrganizer);

organizerRouter.get(
  '/catalog',
  validateDto(SearchEventsQueryDto, 'query'),
  asyncHandler(async (req, res) => {
    res.json(
      await organizerService.searchCatalog(req.query as SearchEventsQueryDto),
    );
  }),
);

organizerRouter.get(
  '/catalog/:id',
  asyncHandler(async (req, res) => {
    res.json(await organizerService.getCatalogEvent(routeParam(req, 'id')));
  }),
);

organizerRouter.get(
  '/events',
  asyncHandler(async (_req, res) => {
    res.json(await organizerService.listEvents());
  }),
);

organizerRouter.get(
  '/events/:id',
  asyncHandler(async (req, res) => {
    res.json(await organizerService.getPublishedEvent(routeParam(req, 'id')));
  }),
);

organizerRouter.post(
  '/events/custom',
  uploadBanner('banner'),
  validateDto(CreateCustomEventDto),
  asyncHandler(async (req, res) => {
    res.json(
      await organizerService.createCustom(req.body, req.file),
    );
  }),
);

organizerRouter.post(
  '/events',
  validateDto(PublishEventDto),
  asyncHandler(async (req, res) => {
    res.json(await organizerService.publish(req.body));
  }),
);

organizerRouter.patch(
  '/events/:id',
  uploadBanner('banner'),
  validateDto(UpdatePublishedEventDto),
  asyncHandler(async (req, res) => {
    res.json(
      await organizerService.update(routeParam(req, 'id'), req.body, req.file),
    );
  }),
);

organizerRouter.delete(
  '/events/:id',
  asyncHandler(async (req, res) => {
    await organizerService.unpublish(routeParam(req, 'id'));
    res.status(204).send();
  }),
);