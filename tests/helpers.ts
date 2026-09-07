import { createElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

export async function renderHook<P, R>(hook: (props: P) => R, initial: NoInfer<P>) {
  let result!: R;
  let renderer!: ReactTestRenderer;
  function Harness({ value }: { value: P }) {
    result = hook(value);
    return null;
  }
  await act(async () => {
    renderer = create(createElement(Harness, { value: initial }));
  });
  return {
    get result() {
      return result;
    },
    async rerender(value: P) {
      await act(async () => {
        renderer.update(createElement(Harness, { value }));
      });
    },
    async unmount() {
      await act(async () => {
        renderer.unmount();
      });
    },
  };
}
