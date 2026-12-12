export interface PwaEnvironment {
  protocol: string;
  supportsServiceWorker: boolean;
  onLoad(callback: () => void): void;
  register(script: string, options: { scope: string }): Promise<unknown>;
}

export function registerPwa(environment: PwaEnvironment): void {
  if ((environment.protocol !== 'http:' && environment.protocol !== 'https:') || !environment.supportsServiceWorker) return;
  environment.onLoad(() => {
    environment.register('./service-worker.js', { scope: './' }).catch(() => undefined);
  });
}
