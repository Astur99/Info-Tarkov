import { getStore } from '@netlify/blobs';
import { refresh } from '../shared/fuel.js';

export default async function update() {
  await refresh(getStore('untar-control'));
}

export const config = { schedule: '*/5 * * * *' };
