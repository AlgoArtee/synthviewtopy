import type { Object3D } from 'three';

/** The synchronous and interactive paths consume the exact same construction work. */
export type BuildSteps<T> = Generator<void, T, void>;

export function finishBuild<T>(steps: BuildSteps<T>): T {
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value;
}

export function eachBuildStep<K, T>(items: Map<K, T>, visit: (item: T, key: K) => unknown): BuildSteps<void>;
export function eachBuildStep<T extends readonly unknown[]>(items: T, visit: (item: T[number], index: number) => unknown): BuildSteps<void>;
export function eachBuildStep<T>(items: Iterable<T>, visit: (item: T, index: number) => unknown): BuildSteps<void>;
export function* eachBuildStep(items: Iterable<any>, visit: (item: any, key: any) => unknown): BuildSteps<void> {
  if (items instanceof Map) {
    for (const [key, value] of items) { visit(value, key); yield; }
    return;
  }
  if (Array.isArray(items)) {
    const length = items.length;
    for (let index = 0; index < length; index++) {
      if (index in items) visit(items[index], index);
      yield;
    }
    return;
  }
  let index = 0;
  for (const item of items) {
    visit(item, index++);
    yield;
  }
}

export function* mapBuildSteps<T extends readonly unknown[], U>(items: T, visit: (item: T[number], index: number) => U): BuildSteps<U[]> {
  const result: U[] = [];
  for (let index = 0; index < items.length; index++) {
    result.push(visit(items[index], index));
    yield;
  }
  return result;
}

export function* traverseBuildSteps(root: Object3D, visit: (object: Object3D) => unknown): BuildSteps<void> {
  const stack = [root];
  while (stack.length) {
    const object = stack.pop()!;
    visit(object);
    for (let index = object.children.length - 1; index >= 0; index--) stack.push(object.children[index]);
    yield;
  }
}

export function yieldBuildTask(signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const onAbort = () => { clearTimeout(timer); reject(signal!.reason); };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, 0);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/** Yield actual geometry/batching work, rather than touching already-built descriptors. */
export async function finishBuildAsync<T>(steps: BuildSteps<T>, signal?: AbortSignal, budgetMs = 4): Promise<T> {
  try {
    for (;;) {
      signal?.throwIfAborted();
      const startedAt = performance.now();
      do {
        const next = steps.next();
        if (next.done) return next.value;
        signal?.throwIfAborted();
      } while (performance.now() - startedAt < budgetMs);
      await yieldBuildTask(signal);
    }
  } catch (error) {
    steps.return(undefined as T);
    throw error;
  }
}
