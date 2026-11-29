import { Router } from 'express';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { SearchClassificationsQueryDto } from 'modules/classifications/dto/search-classifications-query.dto';
import { classificationsService } from 'modules/classifications/classifications.service';
import { routeParam } from 'shared/utils/route-param';

export const classificationsRouter = Router();

classificationsRouter.get(
  '/',
  validateDto(SearchClassificationsQueryDto, 'query'),
  asyncHandler(async (req, res) => {
    res.json(
      await classificationsService.searchClassifications(
        req.query as SearchClassificationsQueryDto,
      ),
    );
  }),
);

classificationsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(
      await classificationsService.getClassificationById(routeParam(req, 'id')),
    );
  }),
);