declare module 'react-test-renderer' {
  import type * as React from 'react';

  export type ReactTestInstance = {
    type: unknown;
    props: any;
    children: Array<ReactTestInstance | string>;
    findAll: (
      predicate: (node: ReactTestInstance) => boolean,
    ) => ReactTestInstance[];
  };

  export type ReactTestRenderer = {
    root: ReactTestInstance;
    unmount: () => void;
  };

  export function act(callback: () => void | Promise<void>): Promise<void>;

  const TestRenderer: {
    create: (element: React.ReactElement) => ReactTestRenderer;
  };

  export default TestRenderer;
}
