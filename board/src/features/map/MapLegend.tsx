/** What the pin colors and numbers mean. The colors are set in BoardMap.css. */
export function MapLegend() {
  return (
    <p className="map-legend">
      <i className="open" />
      Open <i className="unknown" />
      Unknown <i className="full" />
      Full <span>Number shows open spaces</span>
    </p>
  );
}
