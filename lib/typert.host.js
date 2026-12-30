// Authored strict reflection, matching the DSH Typert loader contract.
import { VPET_WATCH_DESCRIPTOR, VPET_FRAME_SCHEMA } from './remote.js';
export const TYPERT = {
  package: 'dsh-plugin-vpet', face: 'host',
  schemas: [
    { name: 'VPetBoundaryFrame', create: () => VPET_FRAME_SCHEMA },
  ],
  invocations: [VPET_WATCH_DESCRIPTOR],
  model: {
    services: [{
      key: 'vpet', exportName: 'VPetBoundaryService',
      description: 'Read-only live turn boundaries; no content, history, approval handling or model calls.',
      summary: 'VPet companion live boundaries', tags: [],
      members: [
        { kind: 'method', name: 'watch', signature: 'watch(signal: AbortSignal): AsyncIterable<VPetBoundaryFrame>' },
      ],
      types: [],
    }],
    events: [], objects: [],
  },
};
export default TYPERT;
