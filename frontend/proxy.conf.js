const BACKEND_TARGET = process.env.BACKEND_API_URL || 'http://localhost:5283';
const isHttpsTarget = BACKEND_TARGET.startsWith('https://');

module.exports = {
  '^/health/ready(?:[?]|$)': {
    target: BACKEND_TARGET,
    secure: isHttpsTarget,
    changeOrigin: true
  },
  '/api': {
    target: BACKEND_TARGET,
    secure: isHttpsTarget,
    changeOrigin: true,
    logLevel: 'debug'
  },
  '/hubs': {
    target: BACKEND_TARGET,
    secure: isHttpsTarget,
    ws: true,
    changeOrigin: true,
    logLevel: 'debug'
  }
};
