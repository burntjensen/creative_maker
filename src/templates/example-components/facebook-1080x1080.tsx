export default function Ad({ width, height }: { width: number; height: number }) {
  const scale = width / 1080;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width,
        height,
        backgroundImage: 'linear-gradient(135deg, #0C1B54 0%, #1a2d6e 100%)',
        fontFamily: 'Inter',
        padding: 80 * scale,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative circle */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: -100 * scale,
          right: -100 * scale,
          width: 400 * scale,
          height: 400 * scale,
          borderRadius: 200 * scale,
          backgroundColor: '#00AEEF',
          opacity: 0.15,
        }}
      />

      {/* Content */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          justifyContent: 'center',
        }}
      >
        <p
          style={{
            color: '#FFA440',
            fontSize: 18 * scale,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: 2,
            marginBottom: 16 * scale,
          }}
        >
          Mentorship Platform
        </p>
        <p
          style={{
            color: '#FFFFFF',
            fontSize: 52 * scale,
            fontWeight: 700,
            lineHeight: 1.15,
            marginBottom: 24 * scale,
          }}
        >
          Connect. Mentor. Grow.
        </p>
        <p
          style={{
            color: '#B8C5E8',
            fontSize: 22 * scale,
            fontWeight: 400,
            lineHeight: 1.5,
            maxWidth: 700 * scale,
          }}
        >
          Pair employees with the right mentors automatically. Drive engagement, retention, and professional growth at scale.
        </p>
      </div>

      {/* CTA */}
      <div style={{ display: 'flex' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#FFA440',
            borderRadius: 12 * scale,
            padding: `${18 * scale}px ${40 * scale}px`,
          }}
        >
          <span
            style={{
              color: '#0C1B54',
              fontSize: 20 * scale,
              fontWeight: 700,
            }}
          >
            Start Free Trial
          </span>
        </div>
      </div>
    </div>
  );
}
