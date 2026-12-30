export default (phase) =>
  phase === 'phase-development-server'
    ? {
        devIndicators: false,
        async rewrites() {
          return [{ source: '/api/:path*', destination: 'http://127.0.0.1:5000/api/:path*' }]
        },
      }
    : { output: 'export', images: { unoptimized: true }, experimental: { cpus: 3 } }
