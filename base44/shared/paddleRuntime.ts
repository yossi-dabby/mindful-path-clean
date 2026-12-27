import { Environment, Paddle } from 'npm:@paddle/paddle-node-sdk@3.13.0';
import { credentials } from './paddleSettings.ts';

export const read = (key: string) => Deno.env.get(key);
export function sdk() {
  const { apiKey, environment } = credentials(read);
  const paddle = new Paddle(apiKey, { environment: environment === 'live' ? Environment.production : Environment.sandbox });
  return { paddle, environment };
}
