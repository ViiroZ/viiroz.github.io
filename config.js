// Local demo stays local; GitHub Pages connects to not_viiroz production Worker.
export const API_BASE = ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
  ? '' : 'https://not-viiroz-chat.not-viiroz.workers.dev';
