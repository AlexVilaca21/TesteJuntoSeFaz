import { Router } from 'express';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { SearchEventsQueryDto } from 'modules/events/dto/search-events-query.dto';
import { eventsService } from 'modules/events/events.service';
import { seatingLiveService } from 'modules/events/seating-live.service';
import { routeParam } from 'shared/utils/route-param';

export const eventsRouter = Router();

eventsRouter.get(
  '/',
  validateDto(SearchEventsQueryDto, 'query'),
  asyncHandler(async (req, res) => {
    res.json(await eventsService.searchEvents(req.query as SearchEventsQueryDto));
  }),
);

eventsRouter.get('/:id/seating/stream', (req, res, next) => {
  try {
    seatingLiveService.watch(routeParam(req, 'id'), res);
  } catch (error) {
    next(error);
  }
});

eventsRouter.get(
  '/:id/seating',
  asyncHandler(async (req, res) => {
    res.json(await eventsService.getEventSeating(routeParam(req, 'id')));
  }),
);

eventsRouter.get(
  '/:id/images',
  asyncHandler(async (req, res) => {
    res.json(await eventsService.getEventImages(routeParam(req, 'id')));
  }),
);

eventsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await eventsService.getEventById(routeParam(req, 'id')));
  }),
);