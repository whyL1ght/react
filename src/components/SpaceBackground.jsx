// Animated space background: three layers of twinkling stars and three slow planets.
// It is only decoration: it does not take clicks and screen readers skip it.
// All animation is done with CSS (transform and opacity), so it does not load the processor.
export default function SpaceBackground() {
  return (
    <div className="space-bg" aria-hidden="true">
      <div className="stars stars-1" />
      <div className="stars stars-2" />
      <div className="stars stars-3" />
      <div className="space-planet planet-gas" />
      <div className="space-planet planet-ice" />
      <div className="space-planet planet-rock" />
    </div>
  );
}
