import { Router } from 'express';
import { attractionsRouter } from './attractions.routes';
import { authRouter } from './auth.routes';
import { classificationsRouter } from './classifications.routes';
import { eventsRouter } from './events.routes';
import { gateRouter } from './gate.routes';
import { healthRouter } from './health.routes';
import { organizerRouter } from './organizer.routes';
import { reservationsRouter } from './reservations.routes';
import { suggestRouter } from './suggest.routes';
import { ticketsRouter } from './tickets.routes';
import { usersRouter } from './users.routes';
import { venuesRouter } from './venues.routes';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/events', eventsRouter);
apiRouter.use('/venues', venuesRouter);
apiRouter.use('/attractions', attractionsRouter);
apiRouter.use('/classifications', classificationsRouter);
apiRouter.use('/suggest', suggestRouter);
apiRouter.use('/tickets', ticketsRouter);
apiRouter.use('/gate', gateRouter);
apiRouter.use('/organizer', organizerRouter);
apiRouter.use('/reservations', reservationsRouter);