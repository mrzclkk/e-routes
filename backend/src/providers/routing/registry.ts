import type { RoutingProvider } from './RoutingProvider.ts';
import { MockRoutingProvider } from './mock/MockRoutingProvider.ts';

/** Faz 5'te gerçek adaptörle değiştirilecek tek satır. */
export function getRoutingProvider(): RoutingProvider {
  return new MockRoutingProvider();
}
