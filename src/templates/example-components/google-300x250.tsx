export default function Ad({ width, height }: { width: number; height: number }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width,
        height,
        backgroundColor: '#0C1B54',
        padding: 24,
        fontFamily: 'Inter',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Accent bar */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: 4,
          backgroundColor: '#FFA440',
        }}
      />

      {/* Headline */}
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
            color: '#FFFFFF',
            fontSize: 22,
            fontWeight: 700,
            lineHeight: 1.2,
            margin: 0,
          }}
        >
          Build Stronger Teams
        </p>
        <p
          style={{
            color: '#00AEEF',
            fontSize: 14,
            fontWeight: 400,
            marginTop: 8,
            lineHeight: 1.4,
          }}
        >
          Enterprise mentorship software that drives retention and growth
        </p>
      </div>

      {/* CTA */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFA440',
          borderRadius: 6,
          padding: '10px 20px',
        }}
      >
        <span
          style={{
            color: '#0C1B54',
            fontSize: 14,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}
        >
          Get a Demo
        </span>
      </div>
    </div>
  );
}
