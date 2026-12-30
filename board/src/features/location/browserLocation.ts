import type { Point } from '../../lib/geo';

/** Asks the browser where the person is. When it can't, the error's message is ready to show as is. */
export function browserLocation(): Promise<Point> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('This browser can’t share a location. Enter an address or ZIP code.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (found) => resolve({ lat: found.coords.latitude, lng: found.coords.longitude }),
      () =>
        reject(new Error('Location is turned off for this page. Enter an address or ZIP code.')),
      { timeout: 10_000 },
    );
  });
}
