import { Router } from 'express';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { SearchVenuesQueryDto } from 'modules/venues/dto/search-venues-query.dto';
import { venuesService } from 'modules/venues/venues.service';
import { routeParam } from 'shared/utils/route-param';

export const venuesRouter = Router();

venuesRouter.get(
  '/',
  validateDto(SearchVenuesQueryDto, 'query'),
  asyncHandler(async (req, res) => {
    res.json(await venuesService.searchVenues(req.query as SearchVenuesQueryDto));
  }),
);

venuesRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await venuesService.getVenueById(routeParam(req, 'id')));
  }),
);