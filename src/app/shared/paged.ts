import { computed, signal } from '@angular/core';

/** Shows a long list a page at a time. When the list gets shorter, the last page there is stays on the screen. */
export const paged = <T>(all: () => T[], size = 25) => {
  const wanted = signal(1);
  const total = computed(() => all().length);
  const page = computed(() => Math.min(wanted(), Math.max(1, Math.ceil(total() / size))));
  return { size, total, page, rows: computed(() => all().slice((page() - 1) * size, page() * size)), goTo: (p: number) => wanted.set(p) };
};
