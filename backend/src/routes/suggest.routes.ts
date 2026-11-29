import { Router } from 'express';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { SuggestQueryDto } from 'modules/suggest/dto/suggest-query.dto';
import { suggestService } from 'modules/suggest/suggest.service';

export const suggestRouter = Router();

suggestRouter.get(
  '/',
  validateDto(SuggestQueryDto, 'query'),
  asyncHandler(async (req, res) => {
    res.json(await suggestService.suggest(req.query as SuggestQueryDto));
  }),
);