import { getStationProvider } from '../../../src/providers/stations/registry.ts';
import { handleStationsSearch, parseBboxFromParams } from '../../../src/handlers/stationsSearch.ts';

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const bbox = parseBboxFromParams(url.searchParams);
  if (bbox === null) {
    return new Response(
      JSON.stringify({ error: 'minLat, minLon, maxLat, maxLon zorunlu' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }
  const response = await handleStationsSearch(bbox, getStationProvider());
  return new Response(JSON.stringify(response), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
