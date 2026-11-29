import { Router } from 'express';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { SearchAttractionsQueryDto } from 'modules/attractions/dto/search-attractions-query.dto';
import { attractionsService } from 'modules/attractions/attractions.service';
import { routeParam } from 'shared/utils/route-param';

export const attractionsRouter = Router();

attractionsRouter.get(
  '/',
  validateDto(SearchAttractionsQueryDto, 'query'),
  asyncHandler(async (req, res) => {
    res.json(
      await attractionsService.searchAttractions(
        req.query as SearchAttractionsQueryDto,
      ),
    );
  }),
);

attractionsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await attractionsService.getAttractionById(routeParam(req, 'id')));
  }),
);