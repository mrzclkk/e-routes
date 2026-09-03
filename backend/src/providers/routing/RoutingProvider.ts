import type { Route, RoutePoint } from '../../../../shared/src/index.ts';

export interface RoutingProvider {
  buildRoute(origin: RoutePoint, destination: RoutePoint): Promise<Route>;
}
